/**
 * What the drawing says of a point's channel (v0.9 E890, asked for 31 Dec 2026, 21:32: "difficult to find the right module etc.
 * that I want from this dropdown list"). Where its wire comes to a channel, straight or by one relay, that's offered first
 * wherever one's picked, and picking it says how it goes there; the rest are under their modules.
 */
import { allocate, channelRefuses, goesTo, moduleLabel, mightTake, pointOnChannel, pointType, straightOnly, updateDesignPoint } from "./design";
import type { IoPoint, PlantItem, Project } from "./model";
import { moduleTypeName } from "./modules";
import { wiredChannels, type WiredTo } from "./wiring";

/** A channel a point can be given, as its cell writes it. */
export interface ChannelChoice {
  text: string;
  /** The heading it's under. */
  group: string;
  /** How the drawing takes it there. */
  says?: string;
  wired?: WiredTo;
}
export const WIRED = "Wired to it on the drawing";
/** How the drawing takes it there, in words. */
export const wiredSays = (w: WiredTo): string => (w.relay ? `via ${w.relay}` : "straight to it");

/** Whether a channel takes a point and has nothing else on it. */
function freeFor(project: Project, m: PlantItem, ch: IoPoint, plant: PlantItem, point: IoPoint): boolean {
  const t = pointType(point.form);
  if (!t || !mightTake(project, m, ch).includes(t)) return false;
  const on = pointOnChannel(project, { module: m.id, point: ch.name });
  return !on || (on.plant.id === plant.id && on.point.name === point.name);
}

/** The channel the drawing takes a point to, where it's free and takes it; undefined where it's on it already, or there's none. */
export function wiredTo(project: Project, plant: PlantItem, point: IoPoint): (WiredTo & { text: string }) | undefined {
  for (const w of wiredChannels(project, plant, point)) {
    const m = project.plant.find((x) => x.id === w.module);
    const ch = m?.points?.find((x) => x.name === w.channel);
    if (!m || !ch || (w.relay && straightOnly(point)) || !freeFor(project, m, ch, plant, point) || channelRefuses(project, m, ch, point)) continue;
    return point.channel?.module === w.module && point.channel.point === w.channel ? undefined : { ...w, text: `${moduleLabel(project, m)} ${ch.name}` };
  }
  return undefined;
}

/** The channels a point can be given, those free that take it and its own: the one it's wired to first, then each module's under its name. */
export function channelChoices(project: Project, plant: PlantItem, point: IoPoint): ChannelChoice[] {
  const first = wiredTo(project, plant, point);
  const out: ChannelChoice[] = first ? [{ text: first.text, group: WIRED, says: wiredSays(first), wired: first }] : [];
  for (const m of project.plant) {
    if (!m.module) continue;
    const its = (m.points ?? []).filter((ch) => freeFor(project, m, ch, plant, point));
    const free = its.filter((ch) => !(point.channel?.module === m.id && point.channel.point === ch.name)).length;
    for (const ch of its) if (first?.module !== m.id || first.channel !== ch.name) out.push({ text: `${moduleLabel(project, m)} ${ch.name}`, group: `${moduleLabel(project, m)} · ${moduleTypeName(m.module)} · ${free} free` });
  }
  return out;
}

/**
 * A point on a channel, said to go there the way the drawing takes it: by a relay, or straight. One not wired there is as it was
 * said. `how`, where it's known already.
 */
export function putOnChannel(project: Project, plantId: string, pointName: string, to: { module: string; channel: string }, how?: WiredTo): void {
  const plant = project.plant.find((x) => x.id === plantId);
  const point = plant?.points?.find((x) => x.name === pointName);
  const w = how ?? (plant && point ? wiredChannels(project, plant, point).find((x) => x.module === to.module && x.channel === to.channel) : undefined);
  if (point && straightOnly(point)) delete point.goesTo;
  else if (point && w && goesTo(point) !== (w.relay ? "relay" : "channel")) updateDesignPoint(project, plantId, pointName, { goesTo: w.relay ? "relay" : "channel" });
  allocate(project, plantId, pointName, { module: to.module, point: to.channel });
}

/** Every point the drawing takes to a channel that isn't on it, those said to stay in the panel among them; one for each channel. */
export function drawnTo(project: Project): { plant: PlantItem; point: IoPoint; w: WiredTo }[] {
  const had = new Set<string>();
  return project.plant.flatMap((plant) =>
    plant.module
      ? []
      : (plant.points ?? []).flatMap((point) => {
          const w = point.channel ? undefined : wiredTo(project, plant, point);
          const k = w ? `${w.module}\u0000${w.channel}` : "";
          return w && !had.has(k) ? (had.add(k), [{ plant, point, w }]) : [];
        }),
  );
}

/** The points the drawing brings to a channel, those said to stay in the panel among them, none that's on another. */
export function pointsWiredTo(project: Project, m: PlantItem, ch: IoPoint): { plant: PlantItem; point: IoPoint; w: WiredTo }[] {
  return project.plant.flatMap((plant) =>
    plant.module
      ? []
      : (plant.points ?? []).flatMap((point) => {
          if (point.channel || !pointType(point.form)) return [];
          const w = wiredChannels(project, plant, point).find((x) => x.module === m.id && x.channel === ch.name);
          return w && !(w.relay && straightOnly(point)) && mightTake(project, m, ch).includes(pointType(point.form)!) && !channelRefuses(project, m, ch, point) ? [{ plant, point, w }] : [];
        }),
  );
}
