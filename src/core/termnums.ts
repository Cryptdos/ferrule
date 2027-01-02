/**
 * Numbers put on blocks (v0.9 E401, V32, ruled 23 Dec 2026, 15:40 with 16:20 to 17:08; one a block since v0.9 E904, ruled 1
 * Jan 2027, 07:33): the drawing says what numbers a strip has (its terminals in Draft), and the designer puts each on a
 * block, dragged from the numbers list or typed in a cell. **One number a level, whatever wires it takes:** a number put on
 * a block that has one takes its place, the one before it unplaced (v0.9 E917). A run of numbers fills on over the free
 * blocks after the first, in the order picked. **Nothing checks the arrangement** (R55 withdrawn): no number order, no
 * warnings; the list shows what's still unplaced. A block's levels are taken the lower first (R56).
 */
import type { Element, Project, RailStrip, TermBlock, TermFn } from "./model";
import { levelName, levelOrder, levelPlace, numberSeats, stripBlocks, stripSettingsOf, stripTerminals, terminalFn } from "./strips";
import { blockName, stackOf, termSize } from "./termrules";
import { displayTag } from "./tags";
import { potentials, type Potential } from "./termtable";
import { panelSaid, terminalsDo } from "./schedules";

const nat = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });

/** A place a number can go: a block's level. */
export interface NumberTarget {
  block: string;
  level: number;
}

/** Where a number sits, as the list says it: *5*, a stacked block's level by its place (*8.1*). */
export interface NumberPlace extends NumberTarget {
  said: string;
}

/** One of a strip's numbers, as the numbers list shows it (v0.9 E401). */
export interface StripNumber {
  /** Its terminal, by element id. */
  id: string;
  /** Its number, as drawn. */
  tag: string;
  potential?: Potential;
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

/** A number's seat, by its block's number, and a stacked block's level (*8.1*). */
export const seatName = (project: Project, no: number, levels: number, level: number): string => (levels > 1 ? `${no}.${levelPlace(project, levels, level)}` : String(no));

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
      const [field, panel] = [d.field.join(", "), panelSaid(d)];
      // Its potential's name alone says nothing its chip doesn't.
      const does = [field || d.panel.join(", ")].find((x) => x && x !== p?.name);
      const all = [panel ? `panel: ${panel}` : "", field ? `field: ${field}` : "", d.where ? `drawn ${d.where}` : ""].filter(Boolean).join(" · ");
      return {
        id: el.id,
        tag: displayTag(el, project),
        ...(p ? { potential: p } : {}),
        ...(here ? { at: { block: s.block.id, level: s.level, said: seatName(project, s.no, s.block.levels.length, s.level) } } : {}),
        ...(does ? { does } : {}),
        ...(all ? { doesAll: all } : {}),
      };
    })
    .sort((a, b) => nat(a.tag, b.tag));
}

/** Every element in Draft, by id. */
export function elementsOf(project: Project): Map<string, Element> {
  return new Map(project.pages.flatMap((pg) => (pg.ga ? [] : pg.elements.map((e) => [e.id, e] as const))));
}

const levelAt = (rs: Pick<RailStrip, "pieces">, t: NumberTarget) => stripBlocks(rs).find((x) => x.id === t.block)?.levels[t.level];

/**
 * The places from a target on, in the table's order (16:20): the rest of its block's levels, the lower first (R56; the
 * upper where the panel's data says so, v0.9 E947), then
 * the blocks after it along the strip, each the same.
 */
export function targetsFrom(project: Pick<Project, "panelData">, rs: Pick<RailStrip, "pieces">, t: NumberTarget): NumberTarget[] {
  const bs = stripBlocks(rs);
  const i = bs.findIndex((b) => b.id === t.block);
  if (i < 0 || !levelAt(rs, t)) return [];
  return bs.slice(i).flatMap((b, k) => {
    const order = levelOrder(project, b.levels.length);
    return order.slice(k === 0 ? Math.max(0, order.indexOf(t.level)) : 0).map((level) => ({ block: b.id, level }));
  });
}

/**
 * A run of numbers dropped on a block (16:20): the first where it's dropped, in the place of one that's there (v0.9 E917);
 * the rest, in the order picked, on the free blocks after it, those the run itself leaves free among them. What couldn't be
 * placed is said; nothing else moves, and no number but the one dropped on is put off its block.
 */
export function runPlaces(project: Pick<Project, "panelData">, rs: Pick<RailStrip, "pieces">, t: NumberTarget, ids: readonly string[]): { placed: { id: string; at: NumberTarget }[]; left: string[] } {
  const run = new Set(ids);
  const places = targetsFrom(project, rs, t).filter((at, i) => { const has = levelAt(rs, at)!.on; return i === 0 || !has || run.has(has); });
  return { placed: ids.slice(0, places.length).map((id, i) => ({ id, at: places[i]! })), left: ids.slice(places.length) };
}

/** A number put on a block's level, off wherever it was on the strip; one that was there is left unplaced (v0.9 E917). */
export function putOn(rs: Pick<RailStrip, "pieces">, id: string, at: NumberTarget): void {
  takeOff(rs, id);
  levelAt(rs, at)!.on = id;
}

/** A number taken off the strip, wherever it is: its block left free, where it is (R31). */
export function takeOff(rs: Pick<RailStrip, "pieces">, id: string): void {
  for (const b of stripBlocks(rs)) for (const l of b.levels) if (l.on === id) delete l.on;
}

/** What a cell offers when a number's typed there (16:33): the strip's numbers, unplaced first, then the rest in order, the one it has left out. */
export function cellOffers(project: Project, rs: Pick<RailStrip, "pieces" | "strip">, t: NumberTarget): StripNumber[] {
  const has = levelAt(rs, t)?.on;
  return stripNumbers(project, rs.strip)
    .filter((n) => n.id !== has)
    .sort((a, b) => Number(!!a.at) - Number(!!b.at) || nat(a.tag, b.tag));
}

/** What a drop says by the cursor (16:20): *1-59 onto block 7*, a run's *and 3 more*, one that's there *in place of 1-57*. */
export function dropSaid(project: Project, rs: Pick<RailStrip, "pieces">, tags: readonly string[], at: NumberTarget, tagOf: (id: string) => string = () => ""): string {
  const bs = stripBlocks(rs);
  const i = bs.findIndex((b) => b.id === at.block);
  const b = bs[i] as TermBlock | undefined;
  const has = b?.levels[at.level]?.on;
  const was = has ? tagOf(has) : "";
  const what = tags.length > 1 ? `${tags[0]} and ${tags.length - 1} more` : (tags[0] ?? "");
  return `${what} onto ${b ? `block ${seatName(project, i + 1, b.levels.length, at.level)}` : ""}${was && was !== tags[0] ? `, in place of ${was}` : ""}`;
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
