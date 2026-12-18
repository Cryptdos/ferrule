/**
 * Jumpers (v0.9 E75): a bar across neighbouring terminals of one strip, held once, on the drawing's terminals it goes
 * over (R6), and edited from the schematic or the strip window. A jumper is the connection (v0.9 E152): it joins its
 * terminals' conductors as a wire between them would (`joinGroups`), so nothing need be drawn between them. On blocks
 * of two or three levels it goes level to level (v0.9 E102). Named *Jumper* in the interface (*link* is a wire's link
 * end).
 */
import type { Element, Jumper, Page, Project } from "./model";
import { stripPieces, stripTerminals, terminalSuits } from "./strips";
import type { Vec } from "./geometry";
import { BLOCK_HALF } from "./blocks";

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

/** Where a terminal is on its strip as built: its block's place along the strip, and its level on it (0 the upper). */
interface Seat {
  id: string;
  block: number;
  level: number;
  earth: boolean;
}
/** A strip's blocks in order, each its terminals' seats, and whether an end plate stands between it and the one before. */
function stripSeats(project: Project, strip: string): { seats: Seat[]; plate: boolean }[] {
  const out: { seats: Seat[]; plate: boolean }[] = [];
  let plate = false;
  for (const p of stripPieces(project, strip, () => ({ w: 0, h: 0 }))) {
    if (p.kind !== "block") {
      plate = plate || p.kind === "plate";
      continue;
    }
    out.push({ seats: p.terminals.map((e, level) => ({ id: e.id, block: out.length, level, earth: terminalSuits(e) === "earthTerminal" })), plate });
    plate = false;
  }
  return out;
}

/** A terminal's level on its block: 0 the upper, or the only one. */
export const jumperLevel = (project: Project, j: Jumper): number => {
  const el = els(project).get(j.terminals[0]!);
  return el ? (stripSeats(project, stripOf(el)).flatMap((b) => b.seats).find((s) => s.id === el.id)?.level ?? 0) : 0;
};

/**
 * Why a jumper can't go over these terminals, or them in the strip's order where it can: two or more terminals, of one
 * strip, neighbours on it, all on one level of their blocks (v0.9 E102: upper with upper), and none on another jumper
 * (`except` that one, being changed). Wired or not, and on one conductor or not: the jumper joins them (v0.9 E152).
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
 * Where Ferrule offers a jumper on a strip (v0.9 E75): each run of two or more neighbours already on one conductor with
 * no jumper on any of them, as long as it goes. Level to level on blocks of levels, and none on an earth terminal (the
 * rail joins them) or across an end plate (v0.9 E102).
 */
export function suggestJumpers(project: Project, strip: string): string[][] {
  const blocks = stripSeats(project, strip);
  const order = new Map(stripTerminals(project, strip).map((e, i) => [e.id, i] as const));
  const cond = terminalConductors(project);
  const out: string[][] = [];
  for (let level = 0; level < Math.max(0, ...blocks.map((b) => b.seats.length)); level++) {
    let run: string[] = [];
    let shared = new Set<string>();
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
 * edge, and a dashed line between them just above it, under the wires. Each run of its terminals side by side on one
 * row on the sheet is a mark; a jumper going on to another sheet is drawn open at that end, the line carried half a
 * column past it.
 */
export interface JumperMark {
  id: string;
  /** The dashed line: just above the terminals' top edge. */
  y: number;
  x1: number;
  x2: number;
  dots: Vec[];
}
/** How far above the terminals' top edge the dashed line runs: clear of the dots, under the wires' first bend. */
const JUMPER_UP = 0.3;
export function jumperMarks(project: Project, page: Page): JumperMark[] {
  if (page.ga) return [];
  const here = new Map(page.elements.map((e) => [e.id, e] as const));
  const out: JumperMark[] = [];
  for (const j of project.jumpers ?? []) {
    const on = j.terminals.map((id) => here.get(id)).filter((e): e is Element => !!e);
    if (!on.length) continue;
    const away = on.length < j.terminals.length;
    // A terminal's top: its cell's on the terminal block, else its lead's end.
    const top = (e: Element) => e.pos[1] - (e.params.onBlock === true ? (typeof e.params.cellHalf === "number" ? e.params.cellHalf : BLOCK_HALF) : 1);
    // Rows: terminals at one height together, in order across.
    const rows = new Map<number, Element[]>();
    for (const e of on) rows.set(Math.round(top(e) * 2) / 2, [...(rows.get(Math.round(top(e) * 2) / 2) ?? []), e]);
    for (const [, row] of rows) {
      row.sort((a, b) => a.pos[0] - b.pos[0]);
      const edge = Math.min(...row.map(top));
      const first = j.terminals.indexOf(row[0]!.id);
      const last = j.terminals.indexOf(row[row.length - 1]!.id);
      const openL = away && first > 0 && !here.has(j.terminals[first - 1]!);
      const openR = away && last < j.terminals.length - 1 && !here.has(j.terminals[last + 1]!);
      out.push({ id: j.id, y: edge - JUMPER_UP, x1: row[0]!.pos[0] - (openL ? 1 : 0), x2: row[row.length - 1]!.pos[0] + (openR ? 1 : 0), dots: row.map((e) => [e.pos[0], top(e)] as Vec) });
    }
  }
  return out;
}
