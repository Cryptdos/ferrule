/**
 * Jumpers (v0.9 E75): a bar across neighbouring terminals of one strip, held once, on the drawing's terminals it goes
 * over (R6), and edited from the schematic or the strip window. A jumper is the connection (v0.9 E152): it joins its
 * terminals' conductors as a wire between them would (`joinGroups`), so nothing need be drawn between them. On blocks
 * of two or three levels it goes level to level (v0.9 E102), and only across blocks of the same number of levels (v0.9
 * E175). Named *Jumper* in the interface (*link* is a wire's link
 * end).
 */
import type { Element, Jumper, Page, Project } from "./model";
import { stripPieces, stripTerminals, terminalSuits } from "./strips";
import type { Vec } from "./geometry";
import { BLOCK_HALF } from "./blocks";
import type { ProjectDevice } from "./devices";
import { displayTag } from "./tags";
import { bareTerminalSize } from "./ga";

/** Each terminal's conductors (its sides'), by element id. */
export function terminalConductors(project: Project): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const c of project.conductors) for (const [id] of c.terminals) out.set(id, (out.get(id) ?? new Set()).add(c.id));
  return out;
}

const els = (project: Project) => new Map(project.pages.flatMap((pg) => (pg.ga ? [] : pg.elements.map((e) => [e.id, e] as const))));
const stripOf = (e: Element) => String(e.params.strip ?? "X1");

/** The jumpers on a strip, in the order they're built (by their first terminal). */
export function stripJumpers(project: Project, strip: string): Jumper[] {
  const order = new Map(stripTerminals(project, strip).map((e, i) => [e.id, i] as const));
  return (project.jumpers ?? []).filter((j) => j.terminals.some((t) => order.has(t))).sort((a, b) => (order.get(a.terminals[0]!) ?? 0) - (order.get(b.terminals[0]!) ?? 0));
}

/** The jumper a terminal is on, if any. */
export const jumperOf = (project: Project, id: string): Jumper | undefined => (project.jumpers ?? []).find((j) => j.terminals.includes(id));

/** Where a terminal is on its strip as built: its block's place along the strip, its level on it (0 the upper) of how many, and the block's device. */
interface Seat {
  id: string;
  block: number;
  level: number;
  levels: number;
  device?: ProjectDevice;
  earth: boolean;
}
/** A strip's blocks in order, each its terminals' seats, and whether an end plate stands between it and the one before. */
function stripSeats(project: Project, strip: string): { seats: Seat[]; plate: boolean }[] {
  const out: { seats: Seat[]; plate: boolean }[] = [];
  let plate = false;
  // Each terminal at its size, so its plates are where the strip's are (v0.9 E344: they go by size).
  for (const p of stripPieces(project, strip, (el) => bareTerminalSize(project, el))) {
    if (p.kind !== "block") {
      plate = plate || p.kind === "plate";
      continue;
    }
    out.push({ seats: p.terminals.map((e, level) => ({ id: e.id, block: out.length, level, levels: p.levels, ...(p.device ? { device: p.device } : {}), earth: terminalSuits(e) === "earthTerminal" })), plate });
    plate = false;
  }
  return out;
}

/** A terminal's level on its block: 0 the upper, or the only one. */
export const jumperLevel = (project: Project, j: Jumper): number => {
  const el = els(project).get(j.terminals[0]!);
  return el ? (stripSeats(project, stripOf(el)).flatMap((b) => b.seats).find((s) => s.id === el.id)?.level ?? 0) : 0;
};

const BLOCK_WORDS: Record<number, string> = { 1: "a single-level", 2: "a double-level", 3: "a triple-level" };
/** Whether two neighbours' blocks take an ordinary jumper (v0.9 E175): the same width and height, where their devices say both. */
const alike = (a: Seat, b: Seat): boolean => !a.device || !b.device || (Math.abs(a.device.w - b.device.w) < 0.05 && Math.abs(a.device.h - b.device.h) < 0.05);

/**
 * Why a jumper can't go over these terminals, or them in the strip's order where it can: two or more terminals, of one
 * strip, neighbours on it, on blocks of the same number of levels (v0.9 E175: a single-level terminal's jumper can't
 * reach any level of a double or a triple one), all on one level of them (v0.9 E102: upper with upper), and none on
 * another jumper (`except` that one, being changed). Wired or not, and on one conductor or not: the jumper joins them (v0.9 E152).
 */
export function jumperProblem(project: Project, ids: string[], except?: string): { problem: string } | { terminals: string[] } {
  const byId = els(project);
  const ts = [...new Set(ids)].map((id) => byId.get(id));
  if (ts.length < 2) return { problem: "Pick two or more terminals next to each other on one strip" };
  if (ts.some((e) => !e || e.symbol !== "terminal" || e.zone === "external")) return { problem: "A jumper goes across the panel's terminals only" };
  const strips = new Set(ts.map((e) => stripOf(e!)));
  if (strips.size > 1) return { problem: `The terminals are on ${[...strips].join(" and ")}: a jumper goes across one strip` };
  const strip = [...strips][0]!;
  const seats = new Map(stripSeats(project, strip).flatMap((b) => b.seats.map((s) => [s.id, s] as const)));
  const at = ts.map((e) => seats.get(e!.id)!).sort((a, b) => a.block - b.block || a.level - b.level);
  const other = at.find((s) => s.levels !== at[0]!.levels);
  if (other) {
    const say = (s: Seat) => `${displayTag(byId.get(s.id)!, project)} is on ${BLOCK_WORDS[s.levels]} block`;
    return { problem: `${say(at[0]!)} and ${say(other)}: a jumper goes across blocks of the same number of levels only` };
  }
  if (new Set(at.map((s) => s.level)).size > 1) return { problem: "The terminals are on different levels of their blocks: a jumper goes level to level, upper with upper" };
  if (at.some((s, k) => k > 0 && s.block !== at[k - 1]!.block + 1)) return { problem: `The terminals aren't next to each other on ${strip}: a jumper goes across neighbours` };
  const sorted = at.map((s) => s.id);
  const on = sorted.map((id) => jumperOf(project, id)).find((j) => j && j.id !== except);
  if (on) return { problem: `A terminal picked is already on a jumper: take that one off first` };
  return { terminals: sorted };
}

/** What's wrong with a jumper as the drawing stands now (Check, CK-120), or null. */
export function jumperFault(project: Project, j: Jumper): string | null {
  const byId = els(project);
  if (j.terminals.some((id) => !byId.has(id))) return "a terminal it went across is no longer on the drawing";
  const r = jumperProblem(project, j.terminals, j.id);
  return "problem" in r ? r.problem : null;
}

/**
 * Neighbours on a jumper whose blocks have the same levels but aren't one size (v0.9 E175), or null: an ordinary jumper
 * won't fit across them (2.5 mm² beside 6 mm²). Check's warning, as a special one may.
 */
export function jumperMisfit(project: Project, j: Jumper): string | null {
  const byId = els(project);
  const el = byId.get(j.terminals[0]!);
  if (!el) return null;
  const seats = stripSeats(project, stripOf(el)).flatMap((b) => b.seats);
  const at = j.terminals.map((id) => seats.find((s) => s.id === id)).filter((s): s is Seat => !!s);
  const k = at.findIndex((s, i) => i > 0 && s.levels === at[i - 1]!.levels && !alike(at[i - 1]!, s));
  if (k < 0) return null;
  const say = (s: Seat) => `${displayTag(byId.get(s.id)!, project)} is ${s.device!.w} × ${s.device!.h} mm (${s.device!.name})`;
  return `${say(at[k - 1]!)} and ${say(at[k]!)}, so an ordinary jumper won't fit across them`;
}

/** The terminals a jumper joins, each by its number (v0.9 E176): *25-37, 25-42, 25-45*. */
export function jumperTags(project: Project, ids: string[]): string {
  const byId = els(project);
  return ids.map((id) => (byId.get(id) ? displayTag(byId.get(id)!, project) : "?")).join(", ");
}

/**
 * Where Ferrule offers a jumper on a strip (v0.9 E75): each run of two or more neighbours already on one conductor with
 * no jumper on any of them, as long as it goes. Level to level on blocks of levels, and none on an earth terminal (the
 * rail joins them), across an end plate (v0.9 E102) or between blocks of different levels or sizes (v0.9 E175).
 */
export function suggestJumpers(project: Project, strip: string): string[][] {
  const blocks = stripSeats(project, strip);
  const order = new Map(stripTerminals(project, strip).map((e, i) => [e.id, i] as const));
  const cond = terminalConductors(project);
  const out: string[][] = [];
  for (let level = 0; level < Math.max(0, ...blocks.map((b) => b.seats.length)); level++) {
    let run: string[] = [];
    let shared = new Set<string>();
    let last: Seat | undefined;
    const flush = () => {
      if (run.length > 1) out.push(run);
      run = [];
      shared = new Set();
    };
    for (const b of blocks) {
      if (b.plate) flush();
      const s = b.seats[level];
      const c = (s && cond.get(s.id)) ?? new Set<string>();
      if (!s || s.earth || c.size === 0 || jumperOf(project, s.id)) {
        flush();
        continue;
      }
      if (last && run.length && (last.levels !== s.levels || !alike(last, s))) flush();
      last = s;
      const both = new Set([...shared].filter((x) => c.has(x)));
      if (run.length && both.size) {
        run.push(s.id);
        shared = both;
      } else {
        flush();
        run = [s.id];
        shared = new Set(c);
      }
    }
    flush();
  }
  return out.sort((a, b) => order.get(a[0]!)! - order.get(b[0]!)!);
}

/** A jumper's name in a list: *Jumper, 4 way*. */
export const jumperName = (j: Jumper): string => `Jumper, ${j.terminals.length} way`;

/**
 * A jumper drawn on a schematic sheet, on its terminals' panel side (v0.9 E104; it was a line under them, on the field
 * side, where it read as another field connection): a dot on each terminal where its panel-side wire meets its top
 * edge, and a dashed line from one to the next just above them, under the wires. **Where its terminals aren't at one
 * height** the line steps to each one's dot, and it goes round any terminal it doesn't join (v0.9 E177): it ran straight
 * past one at its height, and left one drawn lower with a dot by itself. A jumper going on to another sheet is drawn
 * open at that end, the line carried half a column past it.
 */
export interface JumperMark {
  id: string;
  /** The dashed line, a point at each turn, left to right. */
  path: Vec[];
  dots: Vec[];
}
/** How far above the terminals' top edge the dashed line runs: clear of the dots, under the wires' first bend. */
const JUMPER_UP = 0.3;
/** How near the line comes to a terminal it doesn't join, above, below and at its sides. */
const JUMPER_CLEAR = 0.9;
/** Half a terminal's height on the sheet: its cell's on the terminal block, else its leads'. */
const halfOf = (e: Element): number => (e.params.onBlock === true ? (typeof e.params.cellHalf === "number" ? e.params.cellHalf : BLOCK_HALF) : 1);

export function jumperMarks(project: Project, page: Page): JumperMark[] {
  if (page.ga) return [];
  const here = new Map(page.elements.map((e) => [e.id, e] as const));
  const terminals = page.elements.filter((e) => e.symbol === "terminal");
  const out: JumperMark[] = [];
  for (const j of project.jumpers ?? []) {
    const on = j.terminals.map((id) => here.get(id)).filter((e): e is Element => !!e);
    if (!on.length) continue;
    const away = on.length < j.terminals.length;
    const top = (e: Element) => e.pos[1] - halfOf(e);
    const row = [...on].sort((a, b) => a.pos[0] - b.pos[0] || a.pos[1] - b.pos[1]);
    const others = terminals.filter((e) => !j.terminals.includes(e.id));
    const at = (e: Element): Vec => [e.pos[0], top(e) - JUMPER_UP];
    const first = j.terminals.indexOf(row[0]!.id);
    const last = j.terminals.indexOf(row[row.length - 1]!.id);
    const openL = away && first > 0 && !here.has(j.terminals[first - 1]!);
    const openR = away && last < j.terminals.length - 1 && !here.has(j.terminals[last + 1]!);
    const path: Vec[] = [];
    if (openL) path.push([row[0]!.pos[0] - 1, at(row[0]!)[1]]);
    path.push(at(row[0]!));
    for (let i = 1; i < row.length; i++) path.push(...between(at(row[i - 1]!), at(row[i]!), others).slice(1));
    if (openR) path.push([row[row.length - 1]!.pos[0] + 1, at(row[row.length - 1]!)[1]]);
    out.push({ id: j.id, path: straight(path), dots: row.map((e): Vec => [e.pos[0], top(e)]) });
  }
  return out;
}

/** A path with the points that turn nothing left out. */
const straight = (path: Vec[]): Vec[] =>
  path.filter((p, i) => {
    const [a, b] = [path[i - 1], path[i + 1]];
    return !a || !b || !((Math.abs(a[0] - p[0]) < 1e-6 && Math.abs(b[0] - p[0]) < 1e-6) || (Math.abs(a[1] - p[1]) < 1e-6 && Math.abs(b[1] - p[1]) < 1e-6));
  });

/**
 * From one of a jumper's terminals to the next (v0.9 E177): straight across where they're at one height with nothing
 * between; else across, up or down between two columns, and across; where one it doesn't join is in the way, over it,
 * or under it where over is much the longer way round.
 */
function between(a: Vec, b: Vec, others: Element[]): Vec[] {
  const zone = (e: Element) => ({ x1: e.pos[0] - JUMPER_CLEAR, x2: e.pos[0] + JUMPER_CLEAR, y1: e.pos[1] - halfOf(e) - JUMPER_CLEAR + 0.01, y2: e.pos[1] + halfOf(e) + JUMPER_CLEAR - 0.01 });
  const near = others.filter((e) => e.pos[0] > a[0] - 0.01 && e.pos[0] < b[0] + 0.01).sort((p, q) => p.pos[0] - q.pos[0]);
  const zones = near.map(zone);
  const clear = (path: Vec[]) =>
    path.slice(1).every((q, i) => {
      const p = path[i]!;
      const [x1, x2] = [Math.min(p[0], q[0]), Math.max(p[0], q[0])];
      const [y1, y2] = [Math.min(p[1], q[1]), Math.max(p[1], q[1])];
      return zones.every((z) => x2 <= z.x1 || x1 >= z.x2 || y2 <= z.y1 || y1 >= z.y2);
    });
  // Where it can turn: halfway between one column and the next.
  const cols = [...new Set([a[0], ...near.map((e) => e.pos[0]), b[0]])].sort((p, q) => p - q);
  const turns = cols.length > 1 ? cols.slice(1).map((x, i) => (x + cols[i]!) / 2) : [a[0] + 1.3];
  const heights = [a[1], b[1], ...near.flatMap((e) => [e.pos[1] - halfOf(e) - JUMPER_CLEAR, e.pos[1] + halfOf(e) + JUMPER_CLEAR])];
  const tries: Vec[][] = [...(Math.abs(a[1] - b[1]) < 1e-6 ? [[a, b]] : []), ...turns.map((x): Vec[] => [a, [x, a[1]], [x, b[1]], b])];
  for (const x1 of turns) for (const x2 of turns) if (x2 >= x1) for (const y of heights) tries.push([a, [x1, a[1]], [x1, y], [x2, y], [x2, b[1]], b]);
  // Over one it doesn't join sooner than under it, where its field wires are: the jumper is on the panel side.
  const under = (p: Vec, q: Vec) => near.filter((e) => Math.abs(p[1] - q[1]) < 1e-6 && Math.min(p[0], q[0]) < e.pos[0] && Math.max(p[0], q[0]) > e.pos[0] && p[1] > e.pos[1]).length;
  const long = (path: Vec[]) => path.slice(1).reduce((n, q, i) => n + Math.abs(q[0] - path[i]![0]) + Math.abs(q[1] - path[i]![1]) + 10 * under(path[i]!, q), 0);
  return tries.filter(clear).sort((p, q) => long(p) - long(q) || p.length - q.length)[0] ?? tries[0]!;
}
