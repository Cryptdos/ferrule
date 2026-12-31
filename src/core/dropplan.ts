/**
 * Points dragged in Controller (E730): where each would land, worked out as it's dragged so it's shown before it's let go,
 * and done as shown. One place for every way of dropping one: on a channel, a module, the controller, or off.
 */
import { allocate, channelRefuses, mightTake, moduleLabel, pointOnChannel, pointType, suggestAllocation, suggestAnswersOf, type IoType } from "./design";
import type { ChannelRef, IoPoint, PlantItem, Project } from "./model";
import { modulesOf } from "./modules";
import { plantLabel } from "./model";
import { aType } from "./points";
import { channelText } from "./channeltext";

export interface Carried {
  plant: string;
  point: string;
}
export type DropTo =
  /** On a channel: one goes there, and what's on it goes where that came from; several fill on from it. */
  | { kind: "channel"; module: string; point: string }
  /** Between two: in at this channel, and those from it on down move along to make room, as far as the first gap that takes them. */
  | { kind: "insert"; module: string; point: string }
  /** On a module: its next free channels, and what's over on the modules after it. */
  | { kind: "module"; module: string }
  /** Anywhere: the next free, as *Suggest* has them. */
  | { kind: "controller"; controller: string }
  | { kind: "off" };
export interface Landing extends Carried {
  /** Its channel; none, taken off. */
  to: ChannelRef | null;
}
export interface DropPlan {
  /** Every point that moves, those carried and any that gives way. */
  lands: Landing[];
  /** Those carried that don't move, as nothing there takes them. */
  left: Carried[];
  /** What it does, in a line, or why it can't. */
  says: string;
  ok: boolean;
}

const itemOf = (project: Project, c: Carried) => {
  const plant = project.plant.find((p) => p.id === c.plant);
  const point = plant?.points?.find((q) => q.name === c.point);
  return plant && point ? { plant, point } : undefined;
};
const nameOf = (x: { plant: PlantItem; point: IoPoint }) => `${plantLabel(x.plant)} ${x.point.name}`;
const same = (a: ChannelRef | undefined, b: ChannelRef | undefined) => !!a && !!b && a.module === b.module && a.point === b.point;

/** Why a channel won't take a point; nothing where it does. */
export function wontTake(project: Project, module: PlantItem, channel: IoPoint, point: IoPoint): string | undefined {
  const t = pointType(point.form) as IoType | undefined;
  if (!t) return `${aType(point.form === "comms" ? "COMMS" : "PWR")} point takes no channel`;
  const types = mightTake(project, module, channel);
  if (!types.length) return `${channel.name} isn't a channel`;
  if (!types.includes(t)) return `${channel.name} takes ${types.map(aType).join(" or ")}, not ${aType(t)}`;
  const no = channelRefuses(project, module, channel, point);
  return no ? `${channel.name} ${no.says}` : undefined;
}

export function dropPlan(project: Project, lot: Carried[], to: DropTo): DropPlan {
  const them = lot.map((c) => itemOf(project, c)).filter((x): x is NonNullable<typeof x> => !!x);
  const one = them.length === 1 ? them[0]! : undefined;
  const many = `${them.length} points`;
  const no = (says: string, left: Carried[] = lot): DropPlan => ({ lands: [], left, says, ok: false });
  if (!them.length) return no("Nothing carried");
  if (to.kind === "off") {
    const on = them.filter((x) => x.point.channel);
    return on.length ? { lands: on.map((x) => ({ plant: x.plant.id, point: x.point.name, to: null })), left: [], says: one ? `${nameOf(one)} off its channel` : `${on.length} off their channels`, ok: true } : no("Not on a channel");
  }
  if (to.kind === "controller") {
    const got = suggestAllocation(project, suggestAnswersOf(project), new Set(them.map((x) => `${x.plant.id}:${x.point.name}`)));
    const lands = got.filter((l) => l.channel).map((l) => ({ plant: l.plant, point: l.point, to: l.channel! }));
    const left = got.filter((l) => !l.channel).map((l) => ({ plant: l.plant, point: l.point }));
    if (!lands.length) return no(got.length ? "No free channel takes it and leaves the spare wanted" : "On its channel already: drop it on another to move it", left);
    return { lands, left, says: one ? `${nameOf(one)} to ${refText(project, lands[0]!.to!)}, the next free` : `${many} to the next free channels${left.length ? `: nothing takes ${left.length} of them` : ""}`, ok: true };
  }
  const m = project.plant.find((p) => p.id === to.module);
  if (!m?.module) return no("No such module");
  const carried = (r: { plant: PlantItem; point: IoPoint } | undefined) => !!r && them.some((x) => x.plant === r.plant && x.point === r.point);
  if (to.kind === "insert") return insertAt(project, m, to.point, them, no);
  if (to.kind === "channel" && one) {
    const ch = m.points?.find((q) => q.name === to.point);
    if (!ch) return no("No such channel");
    const ref = { module: m.id, point: ch.name };
    if (same(one.point.channel, ref)) return no(`${nameOf(one)} is there now`);
    const why = wontTake(project, m, ch, one.point);
    if (why) return no(why);
    const on = pointOnChannel(project, ref);
    const lands: Landing[] = [{ plant: one.plant.id, point: one.point.name, to: ref }];
    if (!on) return { lands, left: [], says: `${nameOf(one)} to ${refText(project, ref)}`, ok: true };
    // What's on it goes where this came from, where that takes it; else back to be allocated.
    const from = one.point.channel;
    const fm = from && project.plant.find((p) => p.id === from.module);
    const fc = fm?.points?.find((q) => q.name === from!.point);
    const swaps = !!from && !!fm && !!fc && !wontTake(project, fm, fc, on.point);
    lands.push({ plant: on.plant.id, point: on.point.name, to: swaps ? from! : null });
    return { lands, left: [], says: swaps ? `${nameOf(one)} and ${nameOf(on)} change places` : `${nameOf(one)} to ${refText(project, ref)}: ${nameOf(on)} comes off it`, ok: true };
  }
  // Several, or one on a module: each on the first channel from there that's free and takes it, in the order they're carried;
  // what's over goes on to the modules after it on the rail (ruled 30 Dec 2026, 13:02), so each is on the next it can be.
  const channelsOf = (x: PlantItem) => (x.points ?? []).filter((q) => mightTake(project, x, q).length);
  const own = channelsOf(m);
  if (!own.length) return no(`${nameOfModule(project, m)} has no channels`);
  const start = to.kind === "channel" ? Math.max(0, own.findIndex((q) => q.name === to.point)) : 0;
  const rail: PlantItem[] = project.controllers?.map((c): PlantItem[] => modulesOf(project, c)).find((ms) => ms.includes(m)) ?? [m];
  const from = [m, ...(one ? [] : rail.slice(rail.indexOf(m) + 1))].flatMap((x) => (x === m ? own.slice(start) : channelsOf(x)).map((q) => ({ m: x, q })));
  const taken = new Set(project.plant.flatMap((p) => (p.points ?? []).flatMap((q) => (q.channel && !carried({ plant: p, point: q }) ? [`${q.channel.module}|${q.channel.point}`] : []))));
  const lands: Landing[] = [];
  const left: Carried[] = [];
  for (const x of them) {
    const at = from.find((c) => !taken.has(`${c.m.id}|${c.q.name}`) && !wontTake(project, c.m, c.q, x.point));
    if (at) (taken.add(`${at.m.id}|${at.q.name}`), lands.push({ plant: x.plant.id, point: x.point.name, to: { module: at.m.id, point: at.q.name } }));
    else left.push({ plant: x.plant.id, point: x.point.name });
  }
  // Dropped where none of them can be, it's refused: only what's over goes on.
  if (!lands.some((l) => l.to!.module === m.id)) return no(one ? `Nothing free on ${nameOfModule(project, m)} takes ${nameOf(one)}` : `Nothing free ${to.kind === "channel" ? `from ${to.point} on` : `on ${nameOfModule(project, m)}`} takes them`);
  // One staying where it is isn't a move.
  const moves = lands.filter((l) => !same(itemOf(project, l)?.point.channel, l.to!));
  if (!moves.length) return no(one ? `${nameOf(one)} is there now` : "They're there now");
  const by = from.reduce((a, c) => (a.includes(c.m) ? a : [...a, c.m]), [] as PlantItem[]).flatMap((x) => {
    const its = from.flatMap((c) => (c.m === x && lands.some((l) => l.to!.module === x.id && l.to!.point === c.q.name) ? [c.q.name] : []));
    return its.length ? [{ n: its.length, says: `${nameOfModule(project, x)}, ${its.length === 1 ? its[0] : `${its[0]} to ${its[its.length - 1]}`}` }] : [];
  });
  const where = one ? refText(project, lands[0]!.to!) : by.map((x, k) => (by.length === 1 ? x.says : `${k ? "then " : ""}${x.n} on ${x.says}`)).join(", ");
  const rest = left.length ? `. Nothing after it takes ${left.length === 1 ? "the other one" : `the other ${left.length}`}` : "";
  return { lands: moves, left, says: one ? `${nameOf(one)} to ${where}` : by.length > 1 ? `${where}${rest}` : `${left.length ? `${lands.length} of ${them.length}` : many} on ${where}${rest}`, ok: true };
}

/**
 * Points put in between (ruled 30 Dec 2026, 14:05): each on the channels from this one on, what's there moving down past
 * them, and what that meets moving down in turn, till a free channel takes the last. Nothing past that moves. Over a
 * module's end, the next free after it.
 */
function insertAt(project: Project, m: PlantItem, from: string, them: { plant: PlantItem; point: IoPoint }[], no: (says: string) => DropPlan): DropPlan {
  const rail = project.controllers?.map((c): PlantItem[] => modulesOf(project, c)).find((ms) => ms.includes(m)) ?? [m];
  const channels = (x: PlantItem) => (x.points ?? []).filter((q) => mightTake(project, x, q).length);
  const own = channels(m);
  const at = own.findIndex((q) => q.name === from);
  if (at < 0) return no("No such channel");
  const on = new Map<string, { plant: PlantItem; point: IoPoint }>();
  for (const plant of project.plant) if (!plant.module) for (const point of plant.points ?? []) if (point.channel) on.set(`${point.channel.module}|${point.channel.point}`, { plant, point });
  for (const x of them) if (x.point.channel) on.delete(`${x.point.channel.module}|${x.point.channel.point}`);
  const queue = [...them];
  const to = new Map<IoPoint, ChannelRef>();
  const lands: Landing[] = [];
  const put = (x: { plant: PlantItem; point: IoPoint }, mod: PlantItem, q: IoPoint) => {
    to.set(x.point, { module: mod.id, point: q.name });
    lands.push({ plant: x.plant.id, point: x.point.name, to: { module: mod.id, point: q.name } });
  };
  for (const q of own.slice(at)) {
    if (!queue.length) break;
    // One this channel won't take waits for the next that does; what's on a channel none of them goes to stays.
    const k = queue.findIndex((x) => !wontTake(project, m, q, x.point));
    if (k < 0) continue;
    const was = on.get(`${m.id}|${q.name}`);
    put(queue.splice(k, 1)[0]!, m, q);
    if (was) queue.push(was);
  }
  for (const mod of rail.slice(rail.indexOf(m) + 1)) for (const q of channels(mod)) {
    if (on.has(`${mod.id}|${q.name}`)) continue;
    const k = queue.findIndex((x) => !wontTake(project, mod, q, x.point));
    if (k >= 0) put(queue.splice(k, 1)[0]!, mod, q);
  }
  if (queue.length) return no(`${nameOfModule(project, m)} is full from there, and nothing after it takes ${queue.length === 1 ? nameOf(queue[0]!) : `the last ${queue.length}`}`);
  const moves = lands.filter((l) => !same(itemOf(project, l)?.point.channel, l.to!));
  if (!moves.length) return no(them.length === 1 ? `${nameOf(them[0]!)} is there now` : "They're there now");
  const mine = them.map((x) => to.get(x.point)!);
  const down = moves.filter((l) => !them.some((x) => x.plant.id === l.plant && x.point.name === l.point)).length;
  const where = mine.length === 1 ? refText(project, mine[0]!) : `${nameOfModule(project, m)}, ${mine[0]!.point} to ${mine[mine.length - 1]!.point}`;
  return { lands: moves, left: [], says: `${them.length === 1 ? nameOf(them[0]!) : `${them.length} points`} in at ${where}${down ? `, ${down} below ${down === 1 ? "moves" : "move"} down` : ""}`, ok: true };
}

/** A module in a sentence: its slot, tagged or not (ruled 30 Dec 2026, 14:34: one drawn said its tag beside others' slots). */
function nameOfModule(project: Project, m: PlantItem): string {
  const at = project.controllers?.flatMap((c) => c.slots.map((s, i) => (s.module === m.id ? i + 1 : 0))).find(Boolean);
  return at ? `slot ${at}` : moduleLabel(project, m);
}

/** Done as it was shown. */
export function applyDrop(project: Project, plan: DropPlan): void {
  // Every one that moves is off its channel first, so two can change places.
  for (const l of plan.lands) if (itemOf(project, l)?.point.channel) allocate(project, l.plant, l.point, null);
  for (const l of plan.lands) if (l.to) allocate(project, l.plant, l.point, l.to);
}
function refText(project: Project, ref: ChannelRef): string {
  const m = project.plant.find((p) => p.id === ref.module);
  return m ? `${nameOfModule(project, m)} ${ref.point}` : ref.point;
}
