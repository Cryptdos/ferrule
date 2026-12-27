/**
 * To draw sorted and filtered for laying out a schematic (v0.9 E533, as drafted; not a rule, the user's word): what a
 * plant has, *Power*, *Controls* or *Power and controls*; the IO types a plant's points have or a module's channels
 * give; and *Power first*, the order a panel's schematics are commonly laid out in. The list only: nothing is placed
 * differently.
 */
import { channelTypes, pointType } from "./design";
import type { IoPoint, PlantItem } from "./model";
import { isPowerForm } from "./points";

/** A point's or a channel's IO type as its badge reads it: a channel that takes more than one UI or UIO (v0.9 E198). */
export type IoBadge = "DI" | "DO" | "AI" | "AO" | "UI" | "UIO";
export const IO_BADGES: readonly IoBadge[] = ["DI", "DO", "AI", "AO", "UI", "UIO"];

/** What a plant has: supply points only, IO points only, or both. */
export type DrawsWith = "power" | "controls" | "both";
export const DRAWS_WITH: readonly { value: DrawsWith; label: string; hint: string }[] = [
  { value: "power", label: "Power", hint: "Plant with supply points only: a power supply, a transformer, a socket" },
  { value: "controls", label: "Controls", hint: "Plant with IO points only: inputs and outputs, no supply" },
  { value: "both", label: "Power and controls", hint: "Plant with supply points and IO points: a fan, a pump, a drive" },
];

/** What a plant has (E533's first row of chips), from its points: undefined with neither (comms only, or no points). */
export function drawsWith(item: PlantItem): DrawsWith | undefined {
  if (item.module) return undefined;
  const pts = item.points ?? [];
  const power = pts.some((p) => isPowerForm(p.form));
  const io = pts.some((p) => !!pointType(p.form));
  return power && io ? "both" : power ? "power" : io ? "controls" : undefined;
}

/** A module's channel's badge, as To draw's page and the controller's show it: its type, or UI or UIO (v0.9 E198). */
export function channelBadge(module: PlantItem, channel: IoPoint): IoBadge | undefined {
  const ts = channelTypes(module, channel);
  return ts.length === 1 ? ts[0] : ts.length === 2 ? "UI" : ts.length > 2 ? "UIO" : undefined;
}

/** The IO types it has, in the badges' order: a module's by the channels it gives, a plant's by the points it has. */
export function ioTypesOf(item: PlantItem): IoBadge[] {
  const got = new Set<IoBadge>();
  for (const p of item.points ?? []) {
    const t = item.module ? channelBadge(item, p) : pointType(p.form);
    if (t) got.add(t);
  }
  return IO_BADGES.filter((t) => got.has(t));
}

/** A plant's own IO type, for *Power first*'s plant by IO type: the one most of its IO points have, the earlier on a tie. */
export function mainIoType(item: PlantItem): IoBadge | undefined {
  const n = new Map<IoBadge, number>();
  for (const p of item.points ?? []) {
    const t = pointType(p.form);
    if (t) n.set(t, (n.get(t) ?? 0) + 1);
  }
  let best: IoBadge | undefined;
  for (const t of IO_BADGES) if ((n.get(t) ?? 0) > (best ? n.get(best)! : 0)) best = t;
  return best;
}

/** Where a row of To draw is listed by *Power first*. */
export interface PowerFirstGroup {
  key: string;
  name: string;
  hint: string;
}

/**
 * *Power first* (v0.9 E533): power, power and controls, controls, the controller, then plant by IO type. Plant with
 * supply points only first and both next, field or panel; *Controls* the panel's plant with IO points only (its control
 * circuits); *Controller* its modules; then field plant with IO points only, by its own IO type, *DI* to *AO*; then plant
 * with neither. Network runs, comms-only plant and equipment keep their groups, after.
 */
export const POWER_FIRST: readonly PowerFirstGroup[] = [
  { key: "pf-power", name: "Power", hint: "supply points only" },
  { key: "pf-both", name: "Power and controls", hint: "supply points and IO points" },
  { key: "pf-controls", name: "Controls", hint: "in the panel, IO points only" },
  { key: "pf-controller", name: "Controller", hint: "its modules, in rail order" },
  ...IO_BADGES.slice(0, 4).map((t) => ({ key: `pf-${t}`, name: `Plant · ${t}`, hint: `field plant, IO points only, mostly ${t}` })),
  { key: "pf-other", name: "Other plant", hint: "no supply or IO points yet" },
];

/** A plant's or a module's group by *Power first*; network runs, comms-only plant and equipment keep their own. */
export function powerFirstKey(item: PlantItem, group: "field" | "panel" | "modules"): string {
  if (group === "modules") return "pf-controller";
  const w = drawsWith(item);
  if (w === "power") return "pf-power";
  if (w === "both") return "pf-both";
  if (w === "controls") return group === "panel" ? "pf-controls" : `pf-${mainIoType(item)}`;
  return "pf-other";
}
