/**
 * Numbers dropped onto connections (v0.9 E401, V32, ruled 23 Dec 2026, 15:40 with 16:20 to 17:08): the drawing says what
 * numbers a strip has (its terminals in Draft), and the designer puts each on a block's connection, from the numbers list
 * or typed in a cell. **The first number on a level sets its potential:** a boundary terminal's (one in the panel's
 * boundary block, with a field side) takes one end as field and its other ends as panel, worked out and shown as the
 * number, dashed; a panel number gives every connection its potential, and any number at it goes on the rest in any
 * order (*C1 1-40, C2 1-42, C3 1-46, C4 1-48, as dragged*). A run of numbers fills the following connections in the
 * order picked. **Nothing checks the arrangement** (R55 withdrawn): no number order, no warnings; the list shows what's
 * still unplaced. A block's levels are taken the lower first (R56).
 */
import type { Element, Project, RailStrip, TermBlock, TermConn, TermFn, TermLevel } from "./model";
import { levelConns, levelName, levelPlace, levelsLowerFirst, numberSeats, stripBlocks, stripSettingsOf, stripTerminals, terminalFn } from "./strips";
import { blockName, stackOf, termSize } from "./termrules";
import { displayTag } from "./tags";
import { CONN_LABELS, potentials, type Potential } from "./termtable";
import { terminalsDo } from "./schedules";

const nat = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });

/** A boundary terminal: one in the panel's boundary block, so it has a field side (the connection below it, DESIGN §7). */
export const isBoundary = (el: Pick<Element, "params"> | undefined): boolean => el?.params.onBlock === true;

/** Where a number sits, as the list says it: *5 · panel 1*, a stacked block's level by its place (*8.1 · field 1*). */
export interface NumberPlace {
  block: string;
  level: number;
  conn: TermConn;
  said: string;
}

/** One of a strip's numbers, as the numbers list shows it (v0.9 E401). */
export interface StripNumber {
  /** Its terminal, by element id. */
  id: string;
  /** Its number, as drawn. */
  tag: string;
  potential?: Potential;
  boundary: boolean;
  /** Where it's placed on this strip, or nothing: *unplaced*. */
  at?: NumberPlace;
  /**
   * What it does (v0.9 E101, kept by `v2-loose-b3.png`'s list, offers and page): its wires' ends on its field side, or
   * on its panel side where it has none out to the field (*P41-9:C*, *U1:DI1 · Fault*).
   */
  does?: string;
  /** Both its sides and where it's drawn, for hover (*panel: 24V · field: P41-9:C · drawn 41 · 9*). */
  doesAll?: string;
}

/** A level's place on its block, as a number's seat names it: the block's number, and a stacked block's level (*8.1*). */
export const seatName = (no: number, levels: number, level: number, conn: TermConn): string => `${levels > 1 ? `${no}.${levelPlace(levels, level)}` : no} · ${CONN_LABELS[conn].toLowerCase()}`;

/** The strip's numbers, the drawing's, in number order (16:33), each with its potential and where it sits. */
export function stripNumbers(project: Project, strip: string): StripNumber[] {
  const pot = potentials(project);
  const seats = numberSeats(project);
  const doing = terminalsDo(project);
  return stripTerminals(project, strip)
    .map((el) => {
      const s = seats.get(el.id);
      const here = s && s.rs.strip === strip;
      const p = pot(el.id);
      const d = doing(el.id);
      // Its potential's name alone says nothing its chip doesn't.
      const does = [d.field || d.panel].find((x) => x && x !== p?.name);
      const all = [d.panel ? `panel: ${d.panel}` : "", d.field ? `field: ${d.field}` : "", d.where ? `drawn ${d.where}` : ""].filter(Boolean).join(" · ");
      return {
        id: el.id,
        tag: displayTag(el, project),
        ...(p ? { potential: p } : {}),
        boundary: isBoundary(el),
        ...(here ? { at: { block: s.block.id, level: s.level, conn: s.conn, said: seatName(s.no, s.block.levels.length, s.level, s.conn) } } : {}),
        ...(does ? { does } : {}),
        ...(all ? { doesAll: all } : {}),
      };
    })
    .sort((a, b) => nat(a.tag, b.tag));
}

/** A potential's identity: its name (a line's *24V 3*, or a wire's own number), or the terminal alone where it has none. */
const potKey = (pot: (id: string | undefined) => Potential | undefined, id: string) => pot(id)?.name ?? `#${id}`;

/** A level's potential, as its first number sets it: none while it has no number. */
export function levelPotential(project: Project, l: Pick<TermLevel, "on">, pot = potentials(project)): string | undefined {
  const first = (["f1", "f2", "p1", "p2"] as TermConn[]).map((c) => l.on?.[c]).find(Boolean);
  return first ? potKey(pot, first) : undefined;
}

/**
 * A level's panel ends worked out (16:33, 17:08): where its first field number is a boundary terminal, or an earth
 * terminal (v0.9 E452, ruled 15:39: an earth's reads as a potential's does), each other end with no number of its own
 * shows that number, dashed, one that can be typed over. By connection.
 */
export function workedEnds(project: Project, l: Pick<TermLevel, "on" | "conns" | "twoOn">, els: Map<string, Element>): Partial<Record<TermConn, string>> {
  const field = (["f1", "f2"] as TermConn[]).map((c) => l.on?.[c]).find(Boolean);
  const el = field ? els.get(field) : undefined;
  if (!field || !(isBoundary(el) || (el?.symbol === "terminal" && terminalFn(el) === "earth"))) return {};
  const out: Partial<Record<TermConn, string>> = {};
  for (const c of levelConns(l)) if (!l.on?.[c] && c !== "f1") out[c] = field;
  // Its own field end is the first field connection that holds it; the other field connection, if any, is panel.
  if (l.on?.f1 !== field) delete out.f1;
  return out;
}

/** A place a number can go: a block's level and connection. */
export interface NumberTarget {
  block: string;
  level: number;
  conn: TermConn;
}

/**
 * Where a number dropped on a connection goes, or null where it can't (V32: only the targets that take it are lit): the
 * connection must be there and free (a worked-out end is free to a panel number); a level with numbers takes only a
 * number at its potential; a boundary terminal goes on a field end (its other ends are its panel ends), so dropped on an
 * empty level's panel end it goes on its first free field connection, and on a level with numbers only on a field end.
 * The number itself is free to move: where it's placed already doesn't count against it.
 */
export function numberGoes(project: Project, rs: Pick<RailStrip, "pieces">, t: NumberTarget, id: string, els?: Map<string, Element>, pot = potentials(project)): NumberTarget | null {
  const b = stripBlocks(rs).find((x) => x.id === t.block);
  const l = b?.levels[t.level];
  if (!b || !l) return null;
  const has = levelConns(l);
  if (!has.includes(t.conn)) return null;
  // The level as it'd be without this number (it moves where it's dropped).
  const others = Object.fromEntries(Object.entries(l.on ?? {}).filter(([, v]) => v !== id)) as Partial<Record<TermConn, string>>;
  const was = levelPotential(project, { on: others }, pot);
  if (was !== undefined && was !== potKey(pot, id)) return null;
  const el = (els ?? elementsOf(project)).get(id);
  let conn = t.conn;
  if (isBoundary(el) && conn.startsWith("p")) {
    if (was !== undefined) return null;
    const f = (["f1", "f2"] as TermConn[]).find((c) => has.includes(c) && !others[c]);
    if (!f) return null;
    conn = f;
  }
  return others[conn] ? null : { ...t, conn };
}

/** Every element in Draft, by id. */
export function elementsOf(project: Project): Map<string, Element> {
  return new Map(project.pages.flatMap((pg) => (pg.ga ? [] : pg.elements.map((e) => [e.id, e] as const))));
}

/**
 * The connections from a target on, in the table's order (16:20): the rest of its level, then each level of its block
 * after it, the lower first (R56), then the blocks after it along the strip, each level's connections field side first.
 */
export function targetsFrom(rs: Pick<RailStrip, "pieces">, t: NumberTarget): NumberTarget[] {
  const bs = stripBlocks(rs);
  const i = bs.findIndex((b) => b.id === t.block);
  if (i < 0) return [];
  const out: NumberTarget[] = [];
  bs.slice(i).forEach((b, k) => {
    const order = levelsLowerFirst(b.levels.length);
    const from = k === 0 ? order.indexOf(t.level) : 0;
    for (const n of order.slice(Math.max(0, from))) {
      const conns = levelConns(b.levels[n]!);
      const c0 = k === 0 && n === t.level ? Math.max(0, conns.indexOf(t.conn)) : 0;
      for (const c of conns.slice(c0)) out.push({ block: b.id, level: n, conn: c });
    }
  });
  return out;
}

/**
 * A run of numbers dropped on a connection (16:20): each, in the order picked, on the first connection from there on that
 * takes it, the next looked for after it. What couldn't be placed is said; nothing else moves.
 */
export function runPlaces(project: Project, rs: Pick<RailStrip, "pieces" | "strip">, t: NumberTarget, ids: readonly string[]): { placed: { id: string; at: NumberTarget }[]; left: string[] } {
  const pot = potentials(project);
  const els = elementsOf(project);
  // Worked on a copy, so each placing sees the ones before it.
  const copy = JSON.parse(JSON.stringify({ pieces: rs.pieces })) as Pick<RailStrip, "pieces">;
  const all = targetsFrom(copy, t);
  const placed: { id: string; at: NumberTarget }[] = [];
  const left: string[] = [];
  let from = 0;
  for (const id of ids) {
    let done = false;
    for (let k = from; k < all.length; k++) {
      const at = numberGoes(project, copy, all[k]!, id, els, pot);
      if (!at) continue;
      putOn(copy, id, at);
      placed.push({ id, at });
      from = all.findIndex((x) => x.block === at.block && x.level === at.level && x.conn === at.conn) + 1;
      done = true;
      break;
    }
    if (!done) left.push(id);
  }
  return { placed, left };
}

/** A number put on a connection, off wherever it was on the strip. */
export function putOn(rs: Pick<RailStrip, "pieces">, id: string, at: NumberTarget): void {
  takeOff(rs, id);
  const b = stripBlocks(rs).find((x) => x.id === at.block)!;
  const l = b.levels[at.level]!;
  l.on = { ...(l.on ?? {}), [at.conn]: id };
}

/** A number taken off the strip, wherever it is: its connection left empty, its block where it is (R31). */
export function takeOff(rs: Pick<RailStrip, "pieces">, id: string): void {
  for (const b of stripBlocks(rs))
    for (const l of b.levels) {
      if (!l.on) continue;
      for (const c of Object.keys(l.on) as TermConn[]) if (l.on[c] === id) delete l.on[c];
      if (!Object.keys(l.on).length) delete l.on;
    }
}

/**
 * What a cell offers when a number's typed there (16:33): the strip's numbers at its level's potential (all of them on an
 * empty level), unplaced first, then the rest in number order.
 */
export function cellOffers(project: Project, rs: Pick<RailStrip, "pieces" | "strip">, t: NumberTarget): StripNumber[] {
  const els = elementsOf(project);
  const pot = potentials(project);
  return stripNumbers(project, rs.strip)
    .filter((n) => !!numberGoes(project, rs, t, n.id, els, pot))
    .sort((a, b) => Number(!!a.at) - Number(!!b.at) || nat(a.tag, b.tag));
}

/** What a drop says by the cursor (16:20): *1-59 onto block 7 · panel 1*, a run's *and 3 more*. */
export function dropSaid(rs: Pick<RailStrip, "pieces">, tags: readonly string[], at: NumberTarget): string {
  const bs = stripBlocks(rs);
  const i = bs.findIndex((b) => b.id === at.block);
  const b = bs[i] as TermBlock | undefined;
  const where = b ? `block ${seatName(i + 1, b.levels.length, at.level, at.conn)}` : "";
  const what = tags.length > 1 ? `${tags[0]} and ${tags.length - 1} more` : (tags[0] ?? "");
  return `${what} onto ${where}`;
}

/** A level's name in a stacked block, for what's said of it: *Lower*, *Upper*. */
export const levelSaid = (levels: number, n: number): string => (levels > 1 ? levelName(levels, n) : "");

/** A block *Generate from numbers…* proposes (v0.9 E407): its number, its function and setup, and what it'd be called. */
export interface GeneratedBlock {
  id: string;
  tag: string;
  potential?: Potential;
  fn: TermFn;
  size: number;
  name: string;
  /** Where the number sits now, where it's placed already: it moves onto its new block. */
  from?: string;
}

/**
 * *Generate from numbers…* (v0.9 E407, ruled 11:24, 13:33, 14:16 and 15:36 to 15:54): from the numbers given (the list's
 * pick), or the strip's unplaced ones, **a block each with its number on, in number order**, common blocks only (15:36:
 * anything generated is never exotic, so it's buildable): its terminal's function on one level, at the strip's connection
 * and size (a fused one at 4 mm², V22), standard beige, no colour, no spare (C5), no linked body (V18). A function with no
 * common block at that connection and size isn't proposed. Previewed and ticked line by line before it goes in.
 */
export function generatedBlocks(project: Project, strip: string, ids?: readonly string[]): GeneratedBlock[] {
  const st = stripSettingsOf(project, strip);
  const els = elementsOf(project);
  const ns = stripNumbers(project, strip);
  const want = ids?.length ? ns.filter((n) => ids.includes(n.id)) : ns.filter((n) => !n.at);
  const out: GeneratedBlock[] = [];
  for (const n of want) {
    const el = els.get(n.id);
    if (!el) continue;
    const fn = terminalFn(el);
    const size = fn === "fuse" ? 4 : termSize(st.size);
    if (!stackOf([fn], st.connection, size)) continue;
    out.push({ id: n.id, tag: n.tag, ...(n.potential ? { potential: n.potential } : {}), fn, size, name: blockName({ levels: [{ fn }] }, st.connection, size), ...(n.at ? { from: n.at.said } : {}) });
  }
  return out;
}
