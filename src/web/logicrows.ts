/**
 * The *Logic* window's lines as data (v0.9 E863): each with the sheet it's on, how it stands, what's asked of it, and which are
 * listed where. What's read off the wiring is kept apart from what's been said of it, so marking a line on a long drawing
 * reads nothing again. What's drawn of them is `LogicWindow.svelte`'s.
 */
import { asks, deadLines, logicOf, throughLines, type DrawnLogic, type Line, type Logic, type Term, type Through } from "../core/logic";
import { inFull, lineFor, logicSaid, neverHolds, standOf, whileOf, wiredOf, withMissing, withStray, type NotHeld, type Stand } from "../core/logicask";
import { speaker, type Speaker } from "../core/logicsaid";
import type { Wired } from "../core/logicsteady";
import { litFor, viewsFor, type Lit } from "../core/logicwires";
import type { Element, Never, Page, Project } from "../core/model";
import { masterOf } from "../core/xref";
import { chainOf, type ChainNode } from "./logicchain";

/** One line, by the sheet what it works is on; `one`, that it's worked by one thing alone, in a chain. */
export interface Row { l: Line; sheet: number; one?: true }
/** What works by one thing alone, whole. */
export interface Chain { id: string; t: Through; nodes: ChainNode[]; rs: Row[] }
/** What's asked of the wiring: against what, of which line, and whether it's held. Nothing worked yet has no line, and what it's asked against can have gone. */
export interface Asked { n: Never; during?: Term[]; l?: Line; stand?: { ok: true } | NotHeld }

/** What's read off the wiring: the same till the drawing changes. */
export interface Read {
  logic: DrawnLogic;
  speak: Speaker;
  by: Wired;
  rows: Row[];
  chains: Chain[];
  /** How long it took to read, in ms: a long drawing's waits for a pause in the edits. */
  took: number;
}
export interface Listed extends Read {
  project: Project;
  /** Each part, with its sheet. */
  at: Map<string, { e: Element; page: Page }>;
  stands: Map<string, Stand>;
  asked: Asked[];
  issues: Row[];
  /** What each block lights, worked out once. */
  lits: Map<string, Lit>;
}

const partsOf = (project: Project) => new Map(project.pages.flatMap((page) => page.elements.map((e) => [e.id, { e, page }] as const)));

function read(project: Project, at: Listed["at"]): Read {
  const from = performance.now();
  const logic = logicOf(project);
  const speak = speaker(project, logic);
  const first = (ids: readonly string[]) => ids.map((i) => at.get(i)).find(Boolean);
  /** A rail's: where it's made, through a contact, or by the wire or the fuse that joins it; else where it's first drawn. */
  const madeOn = (l: Line): number => {
    const by = new Set(asks(l.when).flatMap((t) => t.by));
    const segs = new Set(by.size ? [] : litFor(project, logic, l, []).segs);
    const on = (f: (p: Page) => boolean) => project.pages.find(f)?.number;
    return on((p) => p.elements.some((e) => by.has(e.id))) ?? on((p) => p.segments.some((s) => segs.has(s.id))) ?? on((p) => p.elements.some((e) => e.symbol === "rail" && e.params.dist === l.out.ref)) ?? 0;
  };
  const whereOf = (l: Line) => first(viewsFor(project, l.out.ref).map((v) => v.id));
  const row = (l: Line): Row => ({ l, sheet: l.out.kind === "rail" ? madeOn(l) : (whereOf(l)?.page.number ?? 0) });
  /** In the drawing's order along its sheet, its rails first, so a line stays where it is as the drawing's worked on. */
  const along = (l: Line) => (l.out.kind === "rail" ? (l.straight || l.fused || l.other ? -2 : -1) : (whereOf(l)?.e.pos[0] ?? 999));
  const chains = logic.through.map((t): Chain => ({ id: "", t, nodes: chainOf(t), rs: throughLines(t).map((l) => ({ ...row(l), one: true as const })) })).filter((c) => c.rs.length);
  for (const c of chains) c.id = c.rs[0]!.l.id;
  const rows = [...[...logic.lines, ...deadLines(logic)].map(row), ...chains.flatMap((c) => c.rs)];
  const x = new Map(rows.map((r) => [r, along(r.l)]));
  const by = wiredOf(project, logic, speak);
  return { logic, speak, by, rows: rows.sort((a, b) => a.sheet - b.sheet || x.get(a)! - x.get(b)!), chains, took: performance.now() - from };
}

/** The whole of it; `had`, what was read already, where only what's been said has changed since. */
export function listLogic(project: Project, had?: Read): Listed {
  const at = partsOf(project);
  const r = had ?? read(project, at);
  const said = logicSaid(project);
  const stands = new Map(said.right.length ? r.rows.map((x) => [x.l.id, standOf(project, said, x.l, r.by)]) : []);
  const asked = said.never.map((n): Asked => {
    const [during, l] = [whileOf(project, n), lineFor(r.logic, n.ref)];
    return { n, ...(during ? { during } : {}), ...(l ? { l } : {}), ...(during && l ? { stand: neverHolds(r.logic, n, during, l, r.by) } : {}) };
  });
  const bad = new Set(asked.flatMap((a) => (a.l && a.stand && !a.stand.ok ? [a.l.id] : [])));
  const v: Listed = { logic: r.logic, speak: r.speak, by: r.by, rows: r.rows, chains: r.chains, took: r.took, project, at, stands, asked, issues: [], lits: new Map() };
  v.issues = r.rows.filter((x) => isIssue(v, x, bad));
  return v;
}

export const standing = (v: Listed, id: string): Stand => v.stands.get(id) ?? { is: "none" };
/** What's flagged (ruled 31 Dec 2026, 18:46): what the wiring does that's never meant, what it does that you've said it shouldn't, and what's changed since it was marked right. */
function isIssue(v: Listed, r: Row, bad: ReadonlySet<string>): boolean {
  return !!(r.l.straight || (r.l.other && !r.l.over) || r.l.back) || r.l.when.op === "never" || standing(v, r.l.id).is === "changed" || bad.has(r.l.id);
}

export type Scope = "issues" | "sheet" | "rails" | "all";
export const isRail = (r: Row): boolean => r.l.out.kind === "rail";
/** How many each tab has. */
export const counts = (v: Listed, here: number): Record<Scope, number> => ({ issues: v.issues.length, sheet: v.rows.filter((r) => r.sheet === here).length, rails: v.rows.filter(isRail).length, all: v.rows.length });

/** A chain's line that has more to it than its chain can say, what's asked of it or how it's changed: drawn as a line too. */
export const ownLine = (v: Listed, r: Row): boolean => !r.one || standing(v, r.l.id).is === "changed" || v.asked.some((a) => a.l?.id === r.l.id);

export interface SheetOf { n: number; title: string; rs: Row[]; chains: Chain[] }
export interface Lists {
  /** Kept at the top, whichever sheet's open. */
  held: ({ r: Row; c?: undefined } | { c: Chain; r?: undefined })[];
  /** What the tab asks for, but those: a line's in one place. */
  shown: Row[];
  /** A sheet at a time: its lines, then what's straight through, each chain whole and there once. */
  sheets: SheetOf[];
  /** On other sheets, of what's picked on this one: the line that works it, then those that ask about it. */
  elsewhere: Row[];
}
export function listsOf(v: Listed, scope: Scope, here: number, kept: readonly string[], picked?: ReadonlySet<string>): Lists {
  const held = kept.flatMap((id): Lists["held"] => {
    const c = v.chains.find((x) => x.id === id);
    const r = c ? undefined : v.rows.find((x) => x.l.id === id);
    return c ? [{ c }] : r ? [{ r }] : [];
  });
  const isHeld = new Set(held.flatMap((h) => (h.c ? h.c.rs : [h.r])));
  const shown = (scope === "issues" ? v.issues : scope === "sheet" ? v.rows.filter((r) => r.sheet === here) : scope === "rails" ? v.rows.filter(isRail) : v.rows).filter((r) => !isHeld.has(r));
  const on = new Map<number, SheetOf>();
  const sheet = (n: number) => on.get(n) ?? on.set(n, { n, title: v.project.pages.find((p) => p.number === n)?.title ?? "", rs: [], chains: [] }).get(n)!;
  for (const r of shown) if (ownLine(v, r)) sheet(r.sheet).rs.push(r);
  const mine = new Set(shown.filter((r) => !ownLine(v, r)));
  for (const c of v.chains) if (c.rs.some((r) => mine.has(r))) sheet(scope === "sheet" ? here : Math.min(...c.rs.map((r) => r.sheet))).chains.push(c);
  const others = scope === "sheet" && picked ? v.rows.filter((r) => r.sheet !== here && !r.one && !isHeld.has(r)) : [];
  const elsewhere = [...others.filter((r) => picked!.has(r.l.out.ref)), ...others.filter((r) => !picked!.has(r.l.out.ref) && asks(r.l.when).some((t) => asksOf(t, picked)))];
  return { held, shown, sheets: [...on.values()].sort((a, b) => a.n - b.n), elsewhere };
}

/** What some parts picked on a sheet are, to the logic: themselves, a plant's points, a contact's coil, a rail's conductor. */
export function refsOf(project: Project, page: Page, ids: readonly string[]): Set<string> | undefined {
  const refs = new Set<string>();
  for (const e of page.elements)
    if (ids.includes(e.id)) {
      refs.add(e.id);
      for (const q of project.plant.find((p) => p.id === e.params.plant)?.points ?? []) refs.add(`plant:${e.params.plant}:${q.name}`);
      const coil = masterOf(project, e)?.el.id;
      if (coil) refs.add(coil);
      if (e.symbol === "rail" && typeof e.params.dist === "string") refs.add(e.params.dist);
    }
  return refs.size ? refs : undefined;
}
/** Whether a block's one of them: itself, the contact it's by, or a relay that stands for it. */
export const asksOf = (t: Term, picked: ReadonlySet<string> | undefined): boolean => !!picked && (picked.has(t.ref) || t.by.some((b) => picked.has(b)) || !!t.via?.some((v) => picked.has(v)));

/** Where *Next* goes (ruled 31 Dec 2026, 18:47: "I assumed it was going to take me to the next sheet"), or ◂ before it: the next sheet with any logic on it, or on *Issues* and *Rails* the next of those. Past the last, the first again. */
export function stepTo(v: Listed, scope: Scope, here: number, at: string, shown: readonly Row[], on: 1 | -1): { sheet: number; line: string } | undefined {
  if (scope === "issues" || scope === "rails") {
    const i = shown.findIndex((r) => r.l.id === at);
    const r = shown[i < 0 ? 0 : (i + on + shown.length) % shown.length];
    return r && { sheet: r.sheet, line: r.l.id };
  }
  const with_ = [...new Set(v.rows.map((r) => r.sheet))].filter(Boolean).sort((a, b) => a - b);
  if (!with_.some((n) => n !== here)) return undefined;
  const n = on > 0 ? (with_.find((x) => x > here) ?? with_[0]!) : (with_.filter((x) => x < here).pop() ?? with_[with_.length - 1]!);
  return { sheet: n, line: v.rows.find((r) => r.sheet === n)?.l.id ?? "" };
}

/** Whether a line has a relay in it that can be opened out (*In full*). */
export const canOpen = (v: Listed, l: Line): boolean => asks(l.when).some((t) => t.kind === "relay" && t.on && t.ref !== l.id && v.logic.lines.some((x) => x.id === t.ref));
/** A line as it's drawn: in full or not, with what's asked of it and isn't wired, and with what's there and shouldn't be. `plain`, as it's wired alone, while Simulate runs. */
export function pictureOf(v: Listed, l: Line, full: boolean, plain = false): Logic {
  const positions = v.by.positions;
  const x: Logic = l.straight ? { ...(l.when as Term), ...(plain ? {} : { stray: true as const }) } : full ? inFull(v.logic, l, positions) : l.when;
  if (plain) return x;
  const missing = v.asked.flatMap((a) => (a.n.ref === l.id && a.during && a.stand && !a.stand.ok && a.stand.blind ? [{ ...(a.n.always ? { always: true as const } : {}), during: a.during }] : []));
  return withStray(withMissing(x, missing, positions), l.over ? undefined : l.other, positions);
}

// --- Where things are, and what's lit --------------------------------------------------------------------------------------
/** What some blocks of a line light, by their places; none, what it works. */
export function litOf(v: Listed, l: Line, paths: readonly string[], full = false): Lit {
  const k = `${l.id}${full ? "+" : ""} ${l.out.ref} ${paths.join(" ")}`;
  return v.lits.get(k) ?? v.lits.set(k, litFor(v.project, v.logic, l, paths, pictureOf(v, l, full))).get(k)!;
}
/** Of some parts, the one to go to: on the sheet that's open where there is one, else the first. */
export const nearest = (v: Listed, ids: readonly string[], open: string): string | undefined => ids.find((i) => v.at.get(i)?.page.id === open) ?? ids.find((i) => v.at.has(i));
/** Where a block's contact is, never its coil (ruled 31 Dec 2026, 19:47); a rail, where its wire into the line leaves it. */
export function siteOf(v: Listed, l: Line, path: string, open: string, full = false): string | undefined {
  const x = litOf(v, l, [path], full);
  const segs = new Set(x.segs);
  const off = x.parts.filter((i) => v.at.get(i)?.e.symbol === "rail" && v.at.get(i)!.page.segments.some((q) => segs.has(q.id) && (q.from[0] === i || q.to[0] === i)));
  return nearest(v, off.length ? off : x.parts, open);
}
/** Where what a line works is drawn. */
export const outSite = (v: Listed, l: Line, open: string): string | undefined => nearest(v, litOf(v, l, []).parts, open);
/** A part's sheet, and whether that's another than the one that's open. */
export const placeOf = (v: Listed, id: string | undefined, open: string): { page: number; away: boolean } | undefined => { const p = id ? v.at.get(id)?.page : undefined; return p ? { page: p.number, away: p.id !== open } : undefined; };

/** What a relay's contacts go into that's more than it: the lines that ask for it in, then those it keeps out. */
export function goesInto(v: Listed, l: Line): { into: Row[]; out: Row[] } {
  const of = l.out.kind === "relay" || l.out.kind === "timer" ? v.rows.filter((r) => !r.one && r.l !== l) : [];
  const by = (on: boolean) => of.filter((r) => asks(r.l.when).some((t) => t.ref === l.out.ref && t.kind === l.out.kind && t.on === on));
  return { into: by(true), out: by(false) };
}
/** What came into a line since it was marked right, and what's gone from it. */
export function sinceRight(was: Logic, now: Logic): { came: (t: Term) => boolean; gone: Term[] } {
  const key = (t: Term) => `${t.kind}:${t.ref}:${t.at ?? t.on}`;
  const [had, has] = [was, now].map((x) => new Set(asks(x).map(key))) as [Set<string>, Set<string>];
  return { came: (t) => !had.has(key(t)), gone: [...new Map(asks(was).map((t) => [key(t), t])).values()].filter((t) => !has.has(key(t))) };
}
