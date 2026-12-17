/**
 * Jumpers (v0.9 E75): a bar across neighbouring terminals of one strip at one potential, held once, on the drawing's
 * terminals it goes over (R6), and edited from the schematic or the strip window. A jumper joins what's already one
 * conductor (each terminal's wires make it so); one over two conductors is refused, and Check says so of one that's
 * come to be. Named *Jumper* in the interface (*link* is a wire's link end).
 */
import type { Element, Jumper, Page, Project } from "./model";
import { stripTerminals } from "./strips";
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

/**
 * Why a jumper can't go over these terminals, or null where it can: two or more terminals, of one strip, neighbours
 * in its order, on one conductor, and none on another jumper (`except` that one, being changed). The terminals come
 * back in the strip's order.
 */
export function jumperProblem(project: Project, ids: string[], except?: string): { problem: string } | { terminals: string[] } {
  const byId = els(project);
  const ts = [...new Set(ids)].map((id) => byId.get(id));
  if (ts.length < 2) return { problem: "Pick two or more terminals next to each other on one strip" };
  if (ts.some((e) => !e || e.symbol !== "terminal" || e.zone === "external")) return { problem: "A jumper goes across the panel's terminals only" };
  const strips = new Set(ts.map((e) => stripOf(e!)));
  if (strips.size > 1) return { problem: `The terminals are on ${[...strips].join(" and ")}: a jumper goes across one strip` };
  const strip = [...strips][0]!;
  const order = stripTerminals(project, strip).map((e) => e.id);
  const at = ts.map((e) => order.indexOf(e!.id)).sort((a, b) => a - b);
  if (at.some((i, k) => k > 0 && i !== at[k - 1]! + 1)) return { problem: `The terminals aren't next to each other on ${strip}: a jumper goes across neighbours` };
  const sorted = at.map((i) => order[i]!);
  const cond = terminalConductors(project);
  const shared = sorted.reduce<Set<string> | null>((acc, id) => {
    const c = cond.get(id) ?? new Set<string>();
    return acc === null ? new Set(c) : new Set([...acc].filter((x) => c.has(x)));
  }, null);
  if (!shared || shared.size === 0) return { problem: "The terminals aren't on one conductor: a jumper would join two, so it's refused (wire them to one first)" };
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
 * Where Ferrule offers a jumper on a strip (v0.9 E75): each run of two or more neighbours on one conductor with no
 * jumper on any of them, longest first where runs overlap (they don't: a run is as long as it goes).
 */
export function suggestJumpers(project: Project, strip: string): string[][] {
  const order = stripTerminals(project, strip);
  const cond = terminalConductors(project);
  const out: string[][] = [];
  let run: string[] = [];
  let shared = new Set<string>();
  const flush = () => {
    if (run.length > 1) out.push(run);
    run = [];
    shared = new Set();
  };
  for (const e of order) {
    const c = cond.get(e.id) ?? new Set<string>();
    if (jumperOf(project, e.id) || c.size === 0) {
      flush();
      continue;
    }
    const both = new Set([...shared].filter((x) => c.has(x)));
    if (run.length && both.size) {
      run.push(e.id);
      shared = both;
    } else {
      flush();
      run = [e.id];
      shared = new Set(c);
    }
  }
  flush();
  return out;
}

/** A jumper's name in a list: *Jumper, 4 way*. */
export const jumperName = (j: Jumper): string => `Jumper, ${j.terminals.length} way`;

/**
 * A jumper drawn on a schematic sheet (v0.9 E75), thin and out of the way: a line just under its terminals there,
 * from the first to the last, with a dot at each, so it reads as their wires joined. Each run of its terminals side by
 * side on one row on the sheet is a mark; a jumper going on to another sheet is drawn open at that end (`openL`,
 * `openR`: the line carried half a column past it).
 */
export interface JumperMark {
  id: string;
  y: number;
  x1: number;
  x2: number;
  dots: Vec[];
}
export function jumperMarks(project: Project, page: Page): JumperMark[] {
  if (page.ga) return [];
  const here = new Map(page.elements.map((e) => [e.id, e] as const));
  const out: JumperMark[] = [];
  for (const j of project.jumpers ?? []) {
    const on = j.terminals.map((id) => here.get(id)).filter((e): e is Element => !!e);
    if (!on.length) continue;
    const away = on.length < j.terminals.length;
    // A terminal's foot: its cell's on the terminal block, else its lead's end.
    const foot = (e: Element) => e.pos[1] + (e.params.onBlock === true ? (typeof e.params.cellHalf === "number" ? e.params.cellHalf : BLOCK_HALF) : 1);
    // Rows: terminals at one height together, in order across.
    const rows = new Map<number, Element[]>();
    for (const e of on) rows.set(Math.round(foot(e) * 2) / 2, [...(rows.get(Math.round(foot(e) * 2) / 2) ?? []), e]);
    for (const [, row] of rows) {
      row.sort((a, b) => a.pos[0] - b.pos[0]);
      const y = Math.max(...row.map(foot)) + 0.7;
      const first = j.terminals.indexOf(row[0]!.id);
      const last = j.terminals.indexOf(row[row.length - 1]!.id);
      const openL = away && first > 0 && !here.has(j.terminals[first - 1]!);
      const openR = away && last < j.terminals.length - 1 && !here.has(j.terminals[last + 1]!);
      out.push({ id: j.id, y, x1: row[0]!.pos[0] - (openL ? 1 : 0), x2: row[row.length - 1]!.pos[0] + (openR ? 1 : 0), dots: row.map((e) => [e.pos[0], y] as Vec) });
    }
  }
  return out;
}
