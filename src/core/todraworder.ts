/**
 * To draw sorted and filtered for laying out a schematic (v0.9 E533, as drafted; not a rule, the user's word): what a
 * plant has, *Power*, *Controls* or *Power and controls*; the IO types a plant's points have or a module's channels
 * give; and *Power first*, the order a panel's schematics are commonly laid out in. The list only: nothing is placed
 * differently.
 */
import { channelTypes, goesTo, pointType } from "./design";
import type { IoPoint, PlantItem, Project } from "./model";
import { goesWith } from "./modules";
import { isPowerForm } from "./points";
import { terminalLabel } from "./terminals";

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

/**
 * To draw's groupings (v0.9 E567, ruled 27 Dec 2026, 06:50): *Group by*, each choice a grouping of the list, in place of
 * E533's *Sort by*. *Type* (*As listed* renamed) and *Power first* as built; *System*, *Prefix*, *Device* and *IO type*
 * group the plant, the modules, network runs, comms-only plant and equipment after it as *Type* has them.
 */
export type DrawGrouping = "type" | "module" | "system" | "prefix" | "device" | "io" | "power";
export const GROUPINGS: readonly { key: DrawGrouping; label: string; hint: string }[] = [
  { key: "module", label: "IO module", hint: "Each module, then what goes straight to it in channel order, a point at a time where its plant is on several; then plant for a sheet of its own: with power, comms, a relay or a panel-only point" },
  { key: "type", label: "Type", hint: "Field plant, panel plant, modules, network runs, on the network, equipment" },
  { key: "system", label: "System", hint: "A group a system, as Design's Equipment lists them, No system after; then the modules, runs, network and equipment" },
  { key: "prefix", label: "Prefix", hint: "A group a tag prefix as typed (AHU, FCU, SEF): the kind of equipment; then the modules, runs, network and equipment" },
  { key: "device", label: "Device", hint: "A group a device given, so the same kit is together, No device after; then the modules, runs, network and equipment" },
  { key: "io", label: "IO type", hint: "A group an IO type, a plant under the one most of its points have, Power for plant with supply points alone; then the modules, runs, network and equipment" },
  { key: "power", label: "Power first", hint: "Power, power and controls, controls, the controller, then plant by IO type: as a panel's schematics are commonly laid out" },
];

/** A group of plant by one of E567's groupings. */
export interface PlantGroup {
  key: string;
  name: string;
  hint?: string;
}

const byText = (a: string, b: string) => a.localeCompare(b, "en", { numeric: true });

/**
 * The plant's groups by *System*, *Prefix*, *Device* or *IO type* (v0.9 E567), in their order, and the group a plant goes
 * under. *System*: as Design's Equipment lists them, the panel's plant first under *Panel*, then each system in the
 * project's order, *No system* after. *Prefix*: a group a tag prefix as typed, in its letters' order, *No prefix* after
 * (Ferrule has no list of kinds, R53: a plant's prefix says what it is). *Device*: a group a device given, by its name,
 * *No device* after. *IO type*: DI to UIO, a plant under the one most of its IO points have; *Power* for plant with
 * supply points alone; *Other plant* with neither.
 */
export function plantGroups(project: Project, by: "system" | "prefix" | "device" | "io", plant: readonly PlantItem[]): { groups: PlantGroup[]; keyOf: (item: PlantItem) => string } {
  if (by === "system") {
    const systems = project.systems ?? [];
    const keyOf = (p: PlantItem) => (p.inPanel ? "sys|panel" : p.system && systems.includes(p.system) ? `sys:${p.system}` : "sys|none");
    return { groups: [{ key: "sys|panel", name: "Panel", hint: "in the panel, whatever its system" }, ...systems.map((s) => ({ key: `sys:${s}`, name: s })), { key: "sys|none", name: "No system" }], keyOf };
  }
  if (by === "prefix") {
    const said = (p: PlantItem) => (p.prefix ?? "").trim();
    const prefixes = [...new Set(plant.map(said).filter(Boolean))].sort(byText);
    return { groups: [...prefixes.map((x) => ({ key: `pre:${x}`, name: x })), { key: "pre|none", name: "No prefix" }], keyOf: (p) => (said(p) ? `pre:${said(p)}` : "pre|none") };
  }
  if (by === "device") {
    const named = new Map((project.devices ?? []).map((d) => [d.id, d.name] as const));
    const given = (p: PlantItem) => (p.device && named.has(p.device) ? p.device : "");
    const ids = [...new Set(plant.map(given).filter(Boolean))].sort((a, b) => byText(named.get(a) ?? "", named.get(b) ?? ""));
    return { groups: [...ids.map((id) => ({ key: `dev:${id}`, name: named.get(id) || "(unnamed device)" })), { key: "dev|none", name: "No device" }], keyOf: (p) => (given(p) ? `dev:${given(p)}` : "dev|none") };
  }
  const keyOf = (p: PlantItem) => {
    if (drawsWith(p) === "power") return "io|power";
    const t = mainIoType(p);
    return t ? `io:${t}` : "io|other";
  };
  return {
    groups: [...IO_BADGES.map((t) => ({ key: `io:${t}`, name: t, hint: `plant mostly ${t} points` })), { key: "io|power", name: "Power", hint: "supply points only" }, { key: "io|other", name: "Other plant", hint: "no supply or IO points yet" }],
    keyOf,
  };
}

// ---------------------------------------------------------------------------
// By IO module (E744, ruled 30 Dec 2026, 13:38 to 13:43): down a module's channels and across its sheet.

/** Why a plant wants a sheet of its own: what it has that isn't straight to a channel; "" where it's all straight. */
export function ownSheet(item: PlantItem): string {
  const pts = item.points ?? [];
  return [
    item.power !== "others" && pts.some((q) => isPowerForm(q.form)) ? "power" : "",
    pts.some((q) => q.form === "comms") ? "comms" : "",
    pts.some((q) => pointType(q.form) && goesTo(q) === "relay") ? "a relay" : "",
    pts.some((q) => pointType(q.form) && goesTo(q) === "panel") ? "a panel-only point" : "",
  ].filter(Boolean).join(", ");
}

/** What's drawn at one place under a module: a plant's points on it, one after another. */
export interface ModulePiece {
  plant: PlantItem;
  points: IoPoint[];
  /** The channels they're on, as they come. */
  channels: string[];
  /** It's all there is of its plant to draw. */
  whole: boolean;
  /** It can't come away from the rest of its plant: the terminal they share, and what it's shared with (*G0 with its Power*). */
  held?: string;
}

/** A module's pieces in channel order: each point that goes straight to it, with those next to it of the same plant, and any that share a terminal with it. */
export function piecesOn(project: Project, module: PlantItem): ModulePiece[] {
  const on = new Map<string, { plant: PlantItem; point: IoPoint }>();
  for (const plant of project.plant) if (!plant.module) for (const point of plant.points ?? []) if (point.channel?.module === module.id && goesTo(point) === "channel") on.set(point.channel.point, { plant, point });
  const out: ModulePiece[] = [];
  const done = new Set<IoPoint>();
  let last: ModulePiece | undefined;
  for (const ch of module.points ?? []) {
    const x = on.get(ch.name);
    if (!x || done.has(x.point)) {
      if (!x) last = undefined;
      continue;
    }
    const mine = goesWith(x.plant, x.point);
    const here = mine.filter((q) => q.channel?.module === module.id && goesTo(q) === "channel");
    const away = mine.find((q) => !here.includes(q));
    if (!last || last.plant !== x.plant) out.push((last = { plant: x.plant, points: [], channels: [], whole: false }));
    for (const q of here) if (!done.has(q)) (done.add(q), last.points.push(q), last.channels.push(q.channel!.point));
    if (away) {
      const t = away.pins.find((p) => mine.some((q) => q !== away && q.pins.includes(p)));
      last.held = `${t ? terminalLabel(x.plant, t) : "a terminal"} with its ${away.name}`;
    }
  }
  for (const p of out) p.whole = (p.plant.points ?? []).every((q) => !q.pins.length || p.points.includes(q));
  return out;
}
/** Channels as they're said together: *IO4*, *IO12–IO13*, *IO1, IO9*. */
export function channelsSaid(module: PlantItem, names: string[]): string {
  const at = names.map((n) => (module.points ?? []).findIndex((q) => q.name === n)).sort((a, b) => a - b);
  const runs: [number, number][] = [];
  for (const i of at) {
    const r = runs[runs.length - 1];
    if (r && r[1] === i - 1) r[1] = i;
    else runs.push([i, i]);
  }
  const n = (i: number) => module.points?.[i]?.name ?? "?";
  return runs.map(([a, b]) => (a === b ? n(a) : `${n(a)}–${n(b)}`)).join(", ");
}
