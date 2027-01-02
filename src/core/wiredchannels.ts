/**
 * What the drawing says of a point's channel (v0.9 E890, asked for 31 Dec 2026, 21:32: "difficult to find the right module etc.
 * that I want from this dropdown list"). Where its wire comes to a channel, straight or through whatever's between, that's
 * offered first wherever one's picked, and picking it says how it goes there; the rest are under their modules. Where it's on
 * another, that's said, with the press that puts it right (v0.9 E927).
 */
import { allocate, channelRefuses, goesTo, moduleLabel, mightTake, pointOnChannel, pointType, straightOnly, updateDesignPoint } from "./design";
import type { IoPoint, PlantItem, Project } from "./model";
import { moduleTypeName } from "./modules";
import { pointName } from "./points";
import { channelsWired, wiredChannels, type Wired, type WiredTo } from "./wiring";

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
  for (const w of channelsWired(project, plant, point)) {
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

/** How a point's wired to its channel, as its *Wired* line says it, under its *Channel*: short, where a press is beside it. */
export function wiringSaid(w: Wired): string {
  switch (w.kind) {
    case "direct": return "Straight to its channel";
    case "via": return w.relay ? `To its channel via ${w.relay}` : "To its channel, through contacts";
    case "confirmed": return "Confirmed by hand";
    case "half": return `Its ${w.missing}`;
    case "part": return "Not wired right through yet";
    case "unsaid": return `Can't be followed: ${w.whose} terminals don't say what each does`;
    case "not":
    case "held": return "Not to it";
    case "unwired": return "Not wired yet";
    default: return "Not drawn yet";
  }
}

/** The channel the drawing takes a point to where it's on another (v0.9 E927), and `swap`, what's on that one. */
export interface PutRight {
  plant: string;
  point: string;
  module: string;
  channel: string;
  swap?: string;
}
/** What's wrong with the channel a point's on, in Check's words and its own line's: which channel it is, and the press that puts it there. */
export function wrongChannel(project: Project, plant: PlantItem, point: IoPoint, w: Extract<Wired, { kind: "not" | "held" }>): { said: string; put?: PutRight } {
  const named = (c: { module: string; channel: string }) => {
    const m = project.plant.find((x) => x.id === c.module);
    const ch = m?.points?.find((x) => x.name === c.channel);
    return m && ch ? pointName(project, m, ch) : c.channel;
  };
  const name = pointName(project, plant, point);
  const on = named({ module: point.channel!.module, channel: point.channel!.point });
  const output = point.form === "dry-in" || point.form === "powered-in";
  if (!w.by) return { said: `${name} ${output ? "isn't worked by" : "doesn't reach"} its channel ${on}${w.kind === "not" && w.bare ? ", which isn't wired yet" : ""}` };
  const by = named(w.by);
  // What's on that one goes to the channel this has: one press changes them over.
  const there = pointOnChannel(project, { module: w.by.module, point: w.by.channel });
  return {
    said:
      w.kind === "held"
        ? `${name} is on ${on}, which only holds it off: ${by} is what brings it on${there ? "" : ", and has nothing on it"}`
        : `${name} is on ${on}, and ${output ? `it's ${by} that works it` : `it's wired to ${by}`}`,
    put: { plant: plant.id, point: point.name, module: w.by.module, channel: w.by.channel, ...(there ? { swap: there.point.name } : {}) },
  };
}
/** The press that puts it right, and what it does. */
export const putSays = (c: PutRight): { label: string; title: string } =>
  c.swap
    ? { label: `Swap with ${c.swap}`, title: `It goes on ${c.channel}, and ${c.swap} on the channel this has` }
    : { label: `Put it on ${c.channel}`, title: "Put it on the channel the drawing takes it to" };

/** A point on the channel the drawing takes it to, whatever's there: what's there by mistake goes to the one this was on (v0.9 E927). */
export function takeChannel(project: Project, plantId: string, pointName: string, to: { module: string; channel: string }): void {
  const point = project.plant.find((x) => x.id === plantId)?.points?.find((x) => x.name === pointName);
  const was = point?.channel && { module: point.channel.module, channel: point.channel.point };
  const there = pointOnChannel(project, { module: to.module, point: to.channel });
  const other = there && there.point !== point ? there : undefined;
  if (other) {
    allocate(project, other.plant.id, other.point.name, null);
    if (was) allocate(project, plantId, pointName, null);
  }
  putOnChannel(project, plantId, pointName, to);
  if (other && was) putOnChannel(project, other.plant.id, other.point.name, was);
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
