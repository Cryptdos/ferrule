/**
 * A panel of the bench finished off, for Check as a whole (v0.9 E929): numbered, each conductor's colour and size set, each part
 * and each plant given a device, each fused terminal its rating, and each of its other points said to need no channel. With
 * nothing left to do Check has nothing to warn of (R62), but a relay that can never come in, where one can't. With one wire
 * taken off, it has; and it's told once.
 */
import { checkProject, type Finding } from "../../core/checks";
import { deviceRows, rowLeft } from "../../core/devicerows";
import type { Takes } from "../../core/devices";
import type { Element, Segment } from "../../core/model";
import { withElementIndex } from "../../core/elementindex";
import { addProjectDevice, deleteSegments } from "../../core/ops";
import { sidesOf } from "../../core/points";
import { renumber } from "../../core/renumber";
import { wiringOf } from "../../core/wiring";
import { everIn, soAsDrawn } from "./asked";
import { ByHand } from "./judges";
import { BESIDE } from "./panel";
import type { Dice, Drawn } from "./random";

/**
 * Whether there's nothing of a panel that's left to do: nothing beside that is, no relay that works nothing, no pole of its
 * selector with no wire, no other plant on a channel and on no sheet, and no second sensor on the one's channel.
 */
export function isWhole(d: Drawn): boolean {
  const { panel } = d;
  const { plant, pages } = panel.project;
  if (d.buzzes || panel.spare || !d.own.size || d.did.some((x) => (BESIDE as readonly string[]).includes(x)) || plant.some((p) => p.description.startsWith("Else"))) return false;
  if (d.plant.description === "one" && d.did.includes("either")) return false;
  const selector = panel.parts.get("SEL")?.id;
  return !selector || new Set(pages.flatMap((pg) => pg.segments.flatMap((s) => [s.from, s.to].flatMap(([id, t]) => (id === selector ? [t] : []))))).size === 4;
}

/** All that's left of a panel that's drawn: done again after something's taken off, it's what that leaves that's said. */
export function finish(d: Drawn): void {
  const { project } = d.panel;
  // The point that's asked about may be fed from the mains: its volts, and what its plant takes.
  const mains = d.did.includes("fed from the mains");
  if (mains) d.point.signal = "230 V AC";
  const [first] = d.own;
  if (first) d.point.channel = { module: d.module.id, point: first };
  if (d.plant.description === "one") d.panel.plant.get("two")!.points![0]!.channel = { module: d.module.id, point: "AI2" };
  for (const it of project.plant) if (!it.module) for (const q of it.points ?? []) if (!q.channel) q.goesTo = "panel";
  for (const x of project.distributions) if (x.id !== "earth") (x.colour ??= "Gy"), (x.size ??= "1.0");
  for (const pg of project.pages) {
    for (const s of pg.segments) s.colour ??= "Gy";
    // A fused terminal takes no device: its fuse is said on itself.
    for (const e of pg.elements) if (e.symbol === "terminal" && e.params.function === "fuse") e.params.rating = "1A";
  }
  for (const row of deviceRows(project).filter(rowLeft)) {
    const takes: Takes = mains && row.key === `plant:${d.plant.id}` ? { v: 230, kind: "ac" } : { v: 24, kind: "dc" };
    const made = addProjectDevice(project, { name: row.type, maker: "", part: "", kind: row.suits[0] ?? "", w: 10, h: 10, d: 10, takes });
    const id = row.key.slice(row.key.indexOf(":") + 1);
    if (row.key.startsWith("plant:")) project.plant.find((p) => p.id === id)!.device = made.id;
    else project.pages.flatMap((pg) => pg.elements).find((e) => e.id === id)!.device = made.id;
  }
  renumber(project);
}
/** What Check warns of. */
export const told = (d: Drawn): Finding[] => checkProject(d.panel.project).filter((f) => f.level !== "info");
/** The relays a line says can never come in, by the names the bench has for them; none where it says something else. */
function never(d: Drawn, f: Finding): string[] {
  if (f.logic === undefined || !/can never come on/.test(f.message)) return [];
  return [...d.panel.coils].filter(([, k]) => f.ids.includes(k.id)).map(([name]) => name);
}

/** What's wrong with what Check says of a panel that's finished. */
export function finishedWrong(d: Drawn): string[] {
  const { panel } = d;
  const hand = new ByHand(panel, [], d.did.includes("locked out"));
  // Those that are never in, whatever's been done by hand before, worked out by hand; each said to be, or waiting on one that is.
  const out = [...panel.coils.keys()].filter((k) => !hand.left.some((s) => s.get(k)));
  const all = told(d);
  const said = new Set(all.flatMap((f) => never(d, f)));
  return [
    ...all.filter((f) => !never(d, f).length).map((f) => `it says ${f.message}`),
    ...[...said].filter((k) => !out.includes(k)).map((k) => `${k} can come in, and it says it never can`),
    // By a contact of the other's, or a plant's that follows it.
    ...out.filter((k) => !said.has(k) && !out.some((x) => said.has(x) && panel.has(panel.nets.get(k)!, new RegExp(`^(IS:)?[KN]:${x}$`)))).map((k) => `${k} never comes in, and it isn't said`),
  ];
}

/** Whether a part may stand in a finished drawing with a side to spare: a strip's terminal, its cable by others, or a breaker. */
const maySpare = (e: Element): boolean => e.symbol === "terminal" || (e.symbol === "isolator" && e.params.function === "breaker");
/** Whether a point on a channel is past either end of a wire, through what's between and the contacts of any relay it comes to. */
function forAPoint(d: Drawn, wire: Segment): boolean {
  const { project } = d.panel;
  const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  const wires = project.pages.flatMap((pg) => pg.segments).filter((s) => s !== wire).flatMap((s) => [[s.from, s.to], [s.to, s.from]] as const);
  const points = project.plant.flatMap((p) => (p.points ?? []).map((q) => ({ p, q })));
  const next: (readonly [string, string])[] = [wire.from, wire.to];
  const seen = new Set<string>();
  for (const [id, t] of next) {
    const e = els.get(id)!;
    const of = e.symbol === "plant-view" ? points.find(({ p, q }) => p.id === e.params.plant && q.pins.includes(t)) : undefined;
    if (seen.has(of ? `${id} ${t}` : id) || e.symbol === "rail") continue;
    seen.add(of ? `${id} ${t}` : id);
    if (of && (of.q.channel || points.some(({ q }) => q.channel?.module === of.p.id && q.channel.point === of.q.name))) return true;
    if (of?.p.module) continue;
    if (of) next.push(...of.q.pins.map((x) => [id, x] as const));
    for (const [from, to] of wires) if (from[0] === id && (!of || from[1] === t)) next.push(to);
    if (e.symbol === "coil") next.push(...e.links.map((x) => [x, ""] as const));
  }
  return false;
}
/**
 * Whether a panel has any need of a wire: not one that's there twice, its two ends joined without it, nor one to a channel of a
 * module's that nothing else is wired to. And not one between two things that stand in a finished drawing with a side to spare;
 * nor one that feeds such a thing where all that's past it is a channel with no point on it, as nobody's said what that's for.
 */
function matters(d: Drawn, wire: Segment): boolean {
  const { project } = d.panel;
  const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  /** A rail's one thing all along it, and so's a plant's terminal wherever it's shown. */
  const at = ([id, t]: readonly [string, string]): string => { const e = els.get(id)!; return e.symbol === "rail" ? `rail ${String(e.params.dist)}` : e.symbol === "plant-view" ? `${String(e.params.plant)} ${t}` : `${id} ${t}`; };
  const rest = project.pages.flatMap((pg) => pg.segments).filter((s) => s !== wire).map((s) => [at(s.from), at(s.to)] as const);
  const seen = new Set([at(wire.from)]);
  for (const k of seen) for (const [a, b] of rest) if (k === a || k === b) seen.add(k === a ? b : a);
  if (seen.has(at(wire.to))) return false;
  const ends = [wire.from, wire.to].map(([id, t]) => ({ e: els.get(id)!, t }));
  for (const { e, t } of ends) {
    const q = e.symbol === "plant-view" ? project.plant.find((p) => p.id === e.params.plant && p.module)?.points?.find((x) => x.pins.includes(t)) : undefined;
    if (!q || q.name === d.point.channel?.point) continue;
    const its = q.pins.filter((x) => x !== t && !project.plant.some((p) => p.points?.some((y) => y !== q && y.pins.includes(x))));
    if (!its.some((x) => rest.some((r) => r.includes(`${String(e.params.plant)} ${x}`)))) return false;
  }
  if (ends.every(({ e }) => maySpare(e))) return false;
  return !ends.every(({ e }) => e.symbol === "rail" || maySpare(e)) || forAPoint(d, wire);
}
/** What's wrong with what Check says of a finished panel with one wire taken off it: nothing, or more than a line for each of the wire's ends, or what isn't so. None where the panel has no need of it. */
export function offWrong(d: Drawn, dice: Dice): { off: string; wrong?: string } | undefined {
  const { project } = d.panel;
  // One that's its channel only by what a contact's said to follow, its output wired to nothing, isn't drawn as any would be.
  const ch = d.module.points!.find((q) => q.name === d.point.channel?.point);
  const wired = new Set(project.pages.flatMap((pg) => pg.segments.flatMap((s) => [s.from, s.to].flatMap(([id, t]) => (pg.elements.find((e) => e.id === id)?.params.plant === d.module.id ? [t] : [])))));
  if (!ch || !sidesOf(d.module, ch).sig.some((t) => wired.has(t))) return undefined;
  const wires = project.pages.flatMap((pg) => pg.segments.map((s) => ({ pg, s }))).filter(({ s }) => matters(d, s));
  if (!wires.length) return undefined;
  const { pg, s } = dice.pick(wires);
  const end = ([id, t]: [string, string]) => { const e = pg.elements.find((x) => x.id === id)!; return `${e.symbol === "plant-view" ? project.plant.find((p) => p.id === e.params.plant)!.description : `${e.symbol} ${e.tag}`} ${t}`; };
  const off = `${end(s.from)} to ${end(s.to)}`;
  deleteSegments(project, pg.id, [s.id]);
  finish(d);
  const all = told(d);
  if (!all.length) return { off, wrong: "it isn't told" };
  const ever = everIn(d);
  const can = all.flatMap((f) => never(d, f)).filter((k) => ever.has(k));
  if (can.length) return { off, wrong: `${can.join(", ")} can come in, and it says it never can` };
  const w = withElementIndex(project, () => wiringOf(project, d.plant, d.point));
  if (!soAsDrawn(d, d.point.channel!.point, w)) return { off, wrong: `it says the point's on the wrong channel: ${JSON.stringify(w)}` };
  // What's left may be all there without it, as one of two ways in side by side is: then that's so as it's drawn, and said of it besides.
  const ends = all.filter((f) => !never(d, f).length && !(f.design?.point === d.point.name && (w.kind === "not" || w.kind === "held")));
  return { off, ...(ends.length > 2 ? { wrong: `it's told ${ends.length} times: ${ends.map((f) => f.message).join("; ")}` } : {}) };
}
