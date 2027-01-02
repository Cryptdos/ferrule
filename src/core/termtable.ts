/**
 * The *Terminals* window's table and rail as data (v0.9 E400, E403, ruled 23 Dec 2026): every piece of a strip on its
 * rail a row, in rail order, and the whole rail to scale with what else is on it. The table is the one place a strip is
 * edited (16:48); the rail only draws from it, and a click there picks the row. Nothing here checks the arrangement
 * (V32): the window has no validation and no Check (10:55).
 */
import type { Conductor, Distribution, Element, GaItem, Page, Project, RailStrip, StripJumper, TermBlock, TermLevel } from "./model";
import { blockBand, blockBuilderNotes, blockMarked, blockSetup, builtExtent, levelName, levelPlace, levelOrder, numberBand, numberSeats, placedNumbers, placedStrips, stackWords, stripBlocks, stripBom, stripBuilt, stripNames, stripSettingsOf, stripTerminals, type BuiltPiece, type PlacedStrip } from "./strips";
import { FN_WORDS, impossible, madeAs, markerEnds } from "./termrules";
import { displayTag } from "./tags";
import { isBar } from "./symbols";
import { natural } from "./plantsort";
import { railNumber, runsUp, surfaceName } from "./ga";
import { conductorsOnWires } from "./supplies";
import { terminalColourName } from "./devices";
import { jumperLabel } from "./jumpers";
import { blockCode, blockWords } from "./termnames";

/** A level's potential, as its number's wire says it: its line and number (*0V 4*), else the wire's number. The rail's bands colour it. */
export interface Potential {
  name: string;
  /** Its line's core colour code (*Bu*), where it's on a line that has one. */
  colour?: string;
}

/** A row of the table (16:33): a piece on the rail, or a stacked block's level under it (17:29). */
export interface TableRow {
  /** What a pick is keyed by: a block's or a gap's id, a level as `<block>.<n>`, a bracket or plate by its place. */
  key: string;
  kind: "bracket" | "plate" | "block" | "level" | "gap";
  /** A block's number, 1 to n left to right; a level's *8.1*, the lower first (09:45); none for brackets, plates and gaps (16:52). */
  no?: string;
  /** Its *Kind*: *Feed-through*, *Fused / Feed-through*, *Lower · Feed-through*, *End bracket*, *Gap*. */
  what: string;
  /** Put in by a rule (v0.9 E406): it says *by itself*, and goes when what brought it goes. */
  byItself?: true;
  /** What a row put in by a rule is there for, said in its hover: *block 7 dictates it: the profile changes*. */
  note?: string;
  /** The number on a one-level block or a level (v0.9 E904): its terminal and how it's drawn; none, it's free. */
  number?: { id: string; tag: string };
  potential?: Potential;
  /** The block a row is, or is a level of. */
  block?: string;
  /** A level row's level, 0 the upper. */
  level?: number;
  /** Its connections, where it's more than two: said under its *Kind* (v0.9 E917). */
  conns?: 3 | 4;
  /** A gap's length, mm. */
  len?: number;
  /** Why a block is speculative as it stands (ruled 24 Dec 2026, 09:19, 09:25): its row says so. It's allowed. */
  notMade?: string;
  /** Why a block already there (an old file's) is impossible (09:14, 09:30, 09:33): its row says so. It's kept. */
  impossible?: string;
  /** Mains (v0.9 E408, 16:04): a block's or a level's numbers reach a low-voltage supply, so a cover's the designer's to add. */
  mains?: true;
  /** Its flash cover fitted (v0.9 E476). */
  flash?: true;
  /** Its markers off (v0.9 E449): an earth block's to start. */
  noMarker?: true;
  /** A block's short code and its words (v0.9 E490): the code beside its kind, the words in its hover. */
  code?: string;
  words?: string;
  /** Its notes for the builder (v0.9 E484): its terminals' in Draft, each once, or a spare's own (v0.9 E553). */
  forBuilder?: string;
  /** Where it is along the rail and how long, mm, as the rail draws it. */
  at: number;
  w: number;
}

/**
 * Each terminal's wire, by the terminal's element id: of a fused or disconnect terminal's two, the one on a line (its
 * supply side, *24V 3*), so its potential doesn't hang on the order the wires were made in; else the first.
 */
function wiresOf(project: Project, lines = conductorsOnWires(project)): Map<string, Conductor> {
  const out = new Map<string, Conductor>();
  for (const c of project.conductors)
    for (const [e] of c.terminals) {
      const had = out.get(e);
      if (!had || (!lines.get(had.id)?.[0]?.dist && lines.get(c.id)?.[0]?.dist)) out.set(e, c);
    }
  return out;
}

/** A line as its wires are marked (as Simulate says it, v0.9 E396): its name and number, or its name alone where it marks them. */
const lineSaid = (d: Distribution) => (d.markWithName || d.tag === undefined ? d.name : `${d.name} ${d.tag}`);

/**
 * The wires off one drawn rail or block that no supply's picked for, together (E783): one bar is one potential, whatever
 * number each wire off it has. The first is what they're called by.
 */
function barsOf(project: Project): Map<string, Conductor[]> {
  const bars = new Set(project.pages.flatMap((pg) => pg.elements.filter((e) => isBar(e) && !e.params.dist).map((e) => e.id)));
  const up = new Map<string, string>();
  const find = (x: string): string => (up.has(x) ? find(up.get(x)!) : x);
  const on = bars.size ? project.conductors.filter((c) => c.terminals.some(([e]) => bars.has(e))) : [];
  for (const c of on) for (const [e] of c.terminals) if (bars.has(e) && find(c.id) !== find(e)) up.set(find(c.id), find(e));
  const sets = new Map<string, Conductor[]>();
  for (const c of on) sets.set(find(c.id), [...(sets.get(find(c.id)) ?? []), c]);
  const no = (c: Conductor) => c.number.trim();
  for (const list of sets.values()) list.sort((a, b) => Number(!no(a)) - Number(!no(b)) || natural(no(a), no(b)));
  return new Map(on.map((c) => [c.id, sets.get(find(c.id))!]));
}

/** Each terminal's potential, by its element id: what the table's *Potential* shows and the rail's bands colour. */
export function potentials(project: Project): (id: string | undefined) => Potential | undefined {
  const lines = conductorsOnWires(project);
  const wires = wiresOf(project, lines);
  const bars = barsOf(project);
  const line = lineOfWire(project, lines, bars);
  return (id) => {
    const c = id ? wires.get(id) : undefined;
    if (!c) return undefined;
    const d = line(c.id);
    const no = (bars.get(c.id) ?? [c])[0]!.number.trim();
    return d ? linePotential(d) : no ? { name: no } : undefined;
  };
}
/** The supply's line a wire's on, by the wire's id; none where it's on no supply. */
export function lineOfWire(project: Project, lines = conductorsOnWires(project), bars = barsOf(project)): (wire: string | undefined) => Distribution | undefined {
  return (wire) => (wire === undefined ? undefined : (bars.get(wire)?.map((x) => x.id) ?? [wire]).map((x) => lines.get(x)?.[0]?.dist).find(Boolean));
}
/** A line as a potential: as its wires are marked, in its colour. */
export const linePotential = (d: Distribution): Potential => ({ name: lineSaid(d), ...(d.colour ? { colour: d.colour } : {}) });

/** The number on a level as its row has it. */
function numberOn(l: TermLevel, els: Map<string, Element>, project: Project): Pick<TableRow, "number"> {
  if (!l.on) return {};
  const el = els.get(l.on);
  return { number: { id: l.on, tag: el ? displayTag(el, project) : "?" } };
}

/**
 * The blocks a jumper bridges at another potential than its first block's (v0.9 E448, ruled 15:38), by each level's
 * number's wire (`potentials`); a block with no number on the level says none, and isn't one. `ends`
 * counts its two ends too (they keep their teeth: Check says them), else only the blocks between.
 */
export function otherPotentials(project: Project, rs: Pick<RailStrip, "pieces">, j: Pick<StripJumper, "from" | "to" | "level">, ends = false, pot = potentials(project)): string[] {
  const bs = stripBlocks(rs);
  const [a, z] = [bs.findIndex((b) => b.id === j.from), bs.findIndex((b) => b.id === j.to)].sort((x, y) => x - y);
  if (a! < 0) return [];
  const at = (b: TermBlock) => pot(b.levels[j.level]?.on)?.name;
  const first = at(bs[a!]!);
  if (!first) return [];
  return bs
    .slice(ends ? a! : a! + 1, ends ? z! + 1 : z!)
    .filter((b) => {
      const p = at(b);
      return !!p && p !== first;
    })
    .map((b) => b.id);
}

/**
 * A strip's rows (v0.9 E400), in rail order: its end brackets and plates (*by itself*, with what brought each), its
 * blocks numbered 1 to n, a stacked one with a row a level under it, and its gaps by their lengths.
 */
export function tableRows(project: Project, ps: Pick<PlacedStrip, "rs" | "pieces">): TableRow[] {
  const els = new Map(project.pages.flatMap((pg) => (pg.ga ? [] : pg.elements.map((e) => [e.id, e] as const))));
  const pot = potentials(project);
  const group = stripSettingsOf(project, ps.rs.strip).group;
  const out: TableRow[] = [];
  ps.pieces.forEach((p, i) => {
    const base = { at: p.at, w: p.w };
    if (p.kind === "bracket") {
      out.push({ key: `bracket:${i}`, kind: "bracket", what: "End bracket", byItself: true, note: group ? `${ps.rs.strip} on it as the group marker, the strip's setting` : "", ...base });
      return;
    }
    if (p.kind === "plate" && p.partition) {
      // A partition plate (v0.9 E406, V7): where the run changes between mains and extra-low voltage, by itself only.
      const said = (b: "lv" | "elv") => (b === "lv" ? "mains" : "extra-low voltage");
      out.push({ key: `plate:${i}`, kind: "plate", what: "Partition plate", byItself: true, note: `${said(p.partition.left)} to ${said(p.partition.right)}: put in by itself, in place of an end plate (V7)`, ...base });
      return;
    }
    if (p.kind === "plate") {
      const left = [...ps.pieces.slice(0, i)].reverse().find((q) => q.kind === "block");
      const next = ps.pieces[i + 1];
      const why = next?.kind === "block" ? "the profile changes" : "it closes the run";
      out.push({ key: `plate:${i}`, kind: "plate", what: "End plate", byItself: true, note: left?.no ? `block ${left.no} dictates it: ${why}` : why, ...base });
      return;
    }
    if (p.kind === "gap" && p.piece?.kind === "gap") {
      out.push({ key: p.piece.id, kind: "gap", what: "Gap", len: p.piece.len, ...base });
      return;
    }
    const b = p.piece as TermBlock | undefined;
    if (!b || b.kind !== "block") return;
    const setup = blockSetup(project, ps.rs.strip, b);
    const not = madeAs(b, setup.connection, setup.size);
    const imp = impossible(b);
    const notMade = imp ? { impossible: imp } : not ? { notMade: not } : {};
    // Mains by its numbers' supply (16:04), its cover and its note (E408).
    const band = numberBand(project);
    const lvOf = (l: TermLevel) => l.fn !== "earth" && !!l.on && band(l.on) === "lv";
    const finish = { ...(blockBand(b, band) === "lv" ? { mains: true as const } : {}), ...(b.flash ? { flash: true as const } : {}), ...(blockMarked(b) ? {} : { noMarker: true as const }), code: blockCode(b, setup), words: blockWords(b, setup), ...(blockBuilderNotes(project, b).length ? { forBuilder: blockBuilderNotes(project, b).join("; ") } : {}) };
    if (b.levels.length === 1) {
      const l = b.levels[0]!;
      const potential = pot(l.on);
      out.push({ key: b.id, kind: "block", no: String(p.no), what: FN_WORDS[l.fn], ...numberOn(l, els, project), ...(potential ? { potential } : {}), block: b.id, level: 0, ...(l.conns ? { conns: l.conns } : {}), ...notMade, ...finish, ...base });
      return;
    }
    out.push({ key: b.id, kind: "block", no: String(p.no), what: stackWords(b.levels.map((l) => l.fn)), note: `${b.levels.length} levels`, block: b.id, ...notMade, ...finish, ...base });
    // A sub-row a level, the lower first (ruled 24 Dec 2026, 09:45: the lower level takes the lower number), each named
    // by its place, as the stack's name says them upper first.
    for (const n of levelOrder(project, b.levels.length)) {
      const l = b.levels[n]!;
      const potential = pot(l.on);
      out.push({ key: `${b.id}.${n}`, kind: "level", no: `${p.no}.${levelPlace(project, b.levels.length, n)}`, what: `${levelName(b.levels.length, n)} · ${FN_WORDS[l.fn]}`, ...numberOn(l, els, project), ...(potential ? { potential } : {}), ...(lvOf(l) ? { mains: true as const } : {}), block: b.id, level: n, ...(l.conns ? { conns: l.conns } : {}), ...base });
    }
  });
  return out;
}

/** A jumper's lane through a row (v0.9 E402): its line in from above and on below, and a dot or a ring where it's on the row's level. */
export interface LaneCell {
  /** The jumper, by id, and its lane, 0 the first beside the rows. */
  jumper: string;
  lane: number;
  /** Its line comes in from the row above, and goes on to the row below. */
  up: boolean;
  down: boolean;
  /** A dot where it bridges the row's block, a ring where its tooth is out; none past a row on another level. */
  mark?: "dot" | "ring";
  /** Its first block's row or its last's: an end, dragged to stretch or shorten it. */
  end?: "first" | "last";
}

/** A jumper as the table's lanes draw it: its name at its head, its lane, and its rows. */
export interface TableJumper {
  id: string;
  /** *J1 · ch 1*, *J2 · ch 1 · before the fuse* (17:23). */
  label: string;
  lane: number;
  level: number;
  /** Its first and last rows in the table, by index. */
  first: number;
  last: number;
}

/** The *Jumpers* column (v0.9 E402): how many lanes, each jumper's, and each row's cells, by its key. */
export interface TableLanes {
  lanes: number;
  jumpers: TableJumper[];
  rows: Record<string, LaneCell[]>;
}

/**
 * A strip's jumpers as lanes beside its rows (v0.9 E402, ruled 17:23, as a branch graph is drawn): each from the row of
 * its first block's level to its last's, a dot where it bridges, a ring where its tooth is out, a plain line past a row
 * on another level (a stacked block's other levels, its own row). A lane is reused down the strip where spans don't meet:
 * each jumper takes the first lane free at its head. Drawn a row at a time, so it scrolls and follows a dragged row.
 * `spans` stands in for jumpers' ends while one is dragged.
 */
export function tableLanes(project: Project, ps: Pick<PlacedStrip, "rs">, rows: TableRow[], spans: Record<string, { from: string; to: string }> = {}): TableLanes {
  const blocks = ps.rs.pieces.filter((p): p is TermBlock => p.kind === "block");
  const at = new Map(blocks.map((b, i) => [b.id, i]));
  const found: (TableJumper & { cells: Map<number, LaneCell> })[] = [];
  for (const j of ps.rs.jumpers ?? []) {
    const s = spans[j.id] ?? j;
    const [a, z] = [at.get(s.from) ?? -1, at.get(s.to) ?? -1].sort((x, y) => x - y);
    if (a! < 0) continue;
    const span = new Set(blocks.slice(a, z! + 1).map((b) => b.id));
    const out = new Set(j.out ?? []);
    const marks = rows.flatMap((r, i) => (r.level !== undefined && r.block && span.has(r.block) && r.level === j.level ? [i] : []));
    if (marks.length < 2) continue;
    const first = marks[0]!;
    const last = marks[marks.length - 1]!;
    const cells = new Map<number, LaneCell>();
    for (let i = first; i <= last; i++) {
      const on = marks.includes(i);
      const r = rows[i]!;
      const end = r.block === blocks[a!]!.id ? "first" : r.block === blocks[z!]!.id ? "last" : undefined;
      cells.set(i, { jumper: j.id, lane: 0, up: i > first, down: i < last, ...(on ? { mark: out.has(r.block!) ? "ring" : "dot" } : {}), ...(on && end ? { end } : {}) });
    }
    found.push({ id: j.id, label: jumperLabel(project, ps.rs as RailStrip, j), lane: 0, level: j.level, first, last, cells });
  }
  // The first lane free at each one's head: free once the jumper in it has ended above.
  const ends: number[] = [];
  for (const f of [...found].sort((x, y) => x.first - y.first || x.last - y.last)) {
    let lane = ends.findIndex((e) => e < f.first);
    if (lane < 0) lane = ends.push(-1) - 1;
    ends[lane] = f.last;
    f.lane = lane;
  }
  const out: Record<string, LaneCell[]> = {};
  for (const f of found)
    for (const [i, c] of f.cells) (out[rows[i]!.key] ??= []).push({ ...c, lane: f.lane });
  for (const k of Object.keys(out)) out[k]!.sort((x, y) => x.lane - y.lane);
  return { lanes: ends.length, jumpers: found.map(({ cells: _c, ...f }) => f), rows: out };
}

/** Something else on a rail (v0.9 E403): a part, or another strip, along it from the rail's start, mm. */
export interface RailOther {
  id: string;
  label: string;
  from: number;
  to: number;
  /** Another strip's name, where it's a strip. */
  strip?: string;
}

/** The whole rail (v0.9 E403), to scale: its length, its strips, what else is on it, and the stretches left free. */
export interface RailView {
  rail: GaItem;
  page: Page;
  /** *Rail 5 · Backplate C2*. */
  name: string;
  length: number;
  upright: boolean;
  strips: PlacedStrip[];
  others: RailOther[];
  free: { from: number; to: number }[];
  used: number;
}

/** A layout item's tag: its part's, its plant's, or none. */
function itemTag(project: Project, it: GaItem): string {
  const id = it.refs?.[0];
  if (id)
    for (const pg of project.pages) {
      const el = pg.elements.find((e) => e.id === id);
      if (el) return displayTag(el, project);
    }
  const plant = it.module ? project.plant.find((x) => x.id === it.module) : undefined;
  return plant?.tag ?? "";
}

/** A rail's name as the layout and the pack say it (v0.9 E390): *Rail 5 · Backplate C2*. */
export const railTitle = (project: Project, page: Page, rail: GaItem): string => [`Rail ${railNumber(page, rail)}`, page.ga ? surfaceName(project, page) : page.title].filter(Boolean).join(" · ");

/** A rail as the window's lower pane draws it (v0.9 E403): drawn from the table and the layout, nothing edited on it. */
export function railView(project: Project, page: Page, rail: GaItem): RailView {
  const upright = rail.upright === true;
  const length = upright ? rail.h : rail.w;
  const strips = placedStrips(project, page).filter((q) => q.rail.id === rail.id);
  const cx = rail.x + rail.w / 2;
  const cy = rail.y + rail.h / 2;
  const others: RailOther[] = [];
  for (const it of page.gaItems ?? []) {
    if (it.kind !== "device") continue;
    const on = upright ? Math.abs(it.x + it.w / 2 - cx) < 1 && it.y + it.h > rail.y && it.y < rail.y + rail.h : Math.abs(it.y + it.h / 2 - cy) < 1 && it.x + it.w > rail.x && it.x < rail.x + rail.w;
    if (!on) continue;
    const from = upright ? it.y - rail.y : it.x - rail.x;
    others.push({ id: it.id, label: itemTag(project, it), from, to: from + (upright ? it.h : it.w) });
  }
  const spans = [...others.map((o) => [o.from, o.to] as const), ...strips.map((q) => { const e = builtExtent(q.pieces); return [e.from, e.from + e.w] as const; })]
    .map(([a, b]) => [Math.max(0, a), Math.min(length, b)] as const)
    .filter(([a, b]) => b > a)
    .sort((a, b) => a[0] - b[0]);
  const free: { from: number; to: number }[] = [];
  let x = 0;
  let used = 0;
  for (const [a, b] of spans) {
    if (a > x + 0.05) free.push({ from: x, to: a });
    used += Math.max(0, b - Math.max(a, x));
    x = Math.max(x, b);
  }
  if (length > x + 0.05) free.push({ from: x, to: length });
  return { rail, page, name: railTitle(project, page, rail), length, upright, strips, others, free, used: Math.round(used * 10) / 10 };
}

/** A line of *Terminals…*' list (v0.9 E919): a strip, where it is, its blocks, and how many of its terminals are on them. */
export interface StripLine {
  strip: string;
  /** *Backplate C2, Rail 3*, each rail it's on; none where it's on none. */
  where: string[];
  /** Off its rail, its blocks kept with it (v0.9 E461). */
  kept: boolean;
  /** Its first rail, to open on. */
  at?: { page: string; rail: string };
  blocks: number;
  /** Its terminals in Draft, and those of them on a block on a rail. */
  drawn: number;
  placed: number;
}
/**
 * Every strip the project has, in order, for the list *Terminals…* opens on (v0.9 E919, ruled 1 Jan 2027, 09:54: with no
 * rail picked it was blank but for a list of rails, none saying which strips are on it).
 */
export function stripLines(project: Project): StripLine[] {
  const seats = numberSeats(project);
  const placed = placedStrips(project);
  return stripNames(project).map((strip) => {
    const its = placed.filter((x) => x.rs.strip === strip);
    const drawn = stripTerminals(project, strip);
    return {
      strip,
      where: its.map((x) => `${surfaceName(project, x.page) || x.page.title}, Rail ${railNumber(x.page, x.rail)}`),
      kept: !its.length && !!project.strips?.[strip]?.off,
      ...(its[0] ? { at: { page: its[0].page.id, rail: its[0].rail.id } } : {}),
      blocks: its.reduce((n, x) => n + stripBlocks(x.rs).length, 0),
      drawn: drawn.length,
      placed: drawn.filter((t) => seats.has(t.id)).length,
    };
  });
}

/**
 * The rail a strip on none is offered to be laid on (v0.9 E919), `length` mm long: one with strips on it and a stretch free
 * that it fits, else an empty one it fits, else any it fits, a backplate's before a wall's or a door's, in the panel's
 * order; where none has the room, the one with the longest stretch. None where the panel has no rail.
 */
export function railToLayOn(project: Project, length: number): { page: string; rail: string } | null {
  const all = project.pages
    .filter((pg) => pg.ga && pg.surface)
    .flatMap((pg) =>
      (pg.gaItems ?? [])
        .filter((it) => it.kind === "rail")
        .sort((a, b) => railNumber(pg, a) - railNumber(pg, b))
        .map((rail) => {
          const v = railView(project, pg, rail);
          const room = Math.max(0, ...v.free.map((x) => x.to - x.from));
          return { page: pg.id, rail: rail.id, room, rank: room < length ? 3 : v.strips.length ? 0 : room >= v.length - 0.05 ? 1 : 2, plate: pg.ga!.view === "backplate" ? 0 : 1 };
        }),
    )
    .sort((a, b) => a.rank - b.rank || (a.rank === 3 ? b.room - a.room : 0) || a.plate - b.plate);
  return all[0] ? { page: all[0].page, rail: all[0].rail } : null;
}

/**
 * What a strip on its rail is over (v0.9 E410, E411): each part across its rail's line and each other strip on the rail
 * it overlaps, where along the rail (mm from its start) and by how much; and how far it's off its rail's end (or start),
 * 0 where it's on it. Read as Check reads a rail (`railFill`): more than half a millimetre is over, more than a hundredth
 * off. A strip given moved (a slide on the canvas) is read where it's going.
 */
export function stripClear(project: Project, ps: Pick<PlacedStrip, "page" | "rail" | "rs" | "pieces">): { over: { label: string; from: number; to: number; by: number }[]; off: number } {
  const rail = ps.rail;
  const horiz = !runsUp(rail);
  const line = horiz ? rail.y + rail.h / 2 : rail.x + rail.w / 2;
  const r0 = horiz ? rail.x : rail.y;
  const length = horiz ? rail.w : rail.h;
  const ext = builtExtent(ps.pieces);
  const [from, to] = [ext.from, ext.from + ext.w];
  const r1 = (x: number) => Math.round(x * 10) / 10;
  const others: { label: string; from: number; to: number }[] = [];
  for (const d of ps.page.gaItems ?? []) {
    if (d.kind !== "device") continue;
    const [c0, c1] = horiz ? [d.y, d.y + d.h] : [d.x, d.x + d.w];
    const [a0, a1] = horiz ? [d.x - r0, d.x + d.w - r0] : [d.y - r0, d.y + d.h - r0];
    if (c0 < line && c1 > line && a1 > 0 && a0 < length) others.push({ label: itemTag(project, d) || "a part", from: a0, to: a1 });
  }
  for (const q of placedStrips(project, ps.page)) {
    if (q.rail.id !== rail.id || q.rs.strip === ps.rs.strip) continue;
    const e = builtExtent(q.pieces);
    others.push({ label: q.rs.strip, from: e.from, to: e.from + e.w });
  }
  const over: { label: string; from: number; to: number; by: number }[] = [];
  for (const o of others) {
    const by = Math.min(to, o.to) - Math.max(from, o.from);
    if (by > 0.5) over.push({ label: o.label, from: Math.max(from, o.from), to: Math.min(to, o.to), by: r1(by) });
  }
  over.sort((x, y) => x.from - y.from);
  const off = Math.max(0, to - length, -from);
  return { over, off: off > 0.01 ? r1(off) : 0 };
}

/** What a strip is over, in words (*over Q1-5 by 10.3 mm*), or nothing where it's clear. */
export function clearSaid(c: ReturnType<typeof stripClear>): string {
  const parts = c.over.map((o) => `over ${o.label} by ${o.by} mm`);
  if (c.off) parts.push(`off its rail's end by ${c.off} mm`);
  return parts.join("; ");
}

/** A strip in Design's Parts (v0.9 E411): how many of Draft's numbers on it are placed on its blocks, and where it's laid. */
export interface StripPlaced {
  strip: string;
  numbers: number;
  placed: number;
  rails: { page: Page; rail: GaItem; no: number }[];
}

/** Each strip the project has (`stripNames`), with how many of its numbers are placed and the rails it's laid on. */
export function stripsPlaced(project: Project): StripPlaced[] {
  const laid = placedStrips(project);
  return stripNames(project).map((strip) => {
    const mine = laid.filter((q) => q.rs.strip === strip);
    const on = new Set(mine.flatMap((q) => placedNumbers(q)));
    const nums = stripTerminals(project, strip);
    return { strip, numbers: nums.length, placed: nums.filter((e) => on.has(e.id)).length, rails: mine.map((q) => ({ page: q.page, rail: q.rail, no: railNumber(q.page, q.rail) })) };
  });
}

/** A strip's row in Design's Parts, in words (v0.9 E411, ruled 13:27): *15 of 17 placed, rail 5*. */
export function stripPlacedSaid(s: StripPlaced): string {
  const nos = [...new Set(s.rails.map((r) => r.no))];
  const rails = !nos.length ? "on no rail" : nos.length === 1 ? `rail ${nos[0]}` : `rails ${nos.slice(0, -1).join(", ")} and ${nos[nos.length - 1]}`;
  return `${s.placed} of ${s.numbers} placed, ${rails}`;
}

/** A strip on a rail, as placed, by the rail's id and the strip's name. */
export function placedOn(project: Project, railId: string, strip: string): PlacedStrip | undefined {
  return placedStrips(project).find((q) => q.rail.id === railId && q.rs.strip === strip);
}

/** A strip's built pieces again, for one just changed. */
export const builtOf = (project: Project, rs: RailStrip): BuiltPiece[] => stripBuilt(project, rs);

/**
 * *What this rail takes* (v0.9 E409, ruled 13:25, V16: no bill tab in the window, the bill's one place being Schedules):
 * the whole rail's strips counted, read only: blocks by stack and size, brackets, plates, partition plates, markers
 * (every level of every block, numbered or blank), jumpers by ways, fuse plugs (one a fused level) and flash covers
 * (v0.9 E476: by connection and size).
 */
export function railTakes(project: Project, view: Pick<RailView, "strips">): { what: string; n: number }[] {
  const m = new Map<string, { what: string; n: number }>();
  const add = (what: string, n: number) => {
    if (!n) return;
    const l = m.get(what) ?? { what, n: 0 };
    l.n += n;
    m.set(what, l);
  };
  let numbered = 0;
  let blank = 0;
  let plugs = 0;
  for (const ps of view.strips) {
    // The bill's lines (V16: the fold counts what Schedules does), but its markers by pitch (v0.9 E411), which the fold
    // counts as E409 has them: numbered or blank. Group markers it takes. Its fuses, a fused level's each (fuse plugs
    // before v0.9 E574: a block's holder is part of it).
    for (const l of stripBom(project, ps.rs, ps.pieces)) if (!/^Terminal marker,/.test(l.what)) add(l.what + (l.colour ? `, ${terminalColourName(l.colour).toLowerCase()}` : ""), l.n);
    // Each twice where the strip's markers are on both sides (v0.9 E556), as the bill has them.
    const ends = markerEnds(stripSettingsOf(project, ps.rs.strip).markers);
    for (const b of ps.rs.pieces) {
      if (b.kind !== "block") continue;
      // A block with its markers off has none to count, an earth's to start (v0.9 E449), as the bill has it.
      const marked = blockMarked(b);
      for (const l of b.levels) {
        if (marked && l.on) numbered += ends;
        else if (marked) blank += ends;
        if (l.fn === "fuse") plugs++;
      }
    }
  }
  add("Number markers", numbered);
  add("Blank markers", blank);
  add("Fuses", plugs);
  // In the entry's order: blocks, brackets, plates, partitions, markers, jumpers, fuses, covers.
  const rank = (w: string) => ["Terminal block", "End bracket", "End plate", "Partition plate", "Number markers", "Blank markers", "Group marker", "Jumper", "Fuses", "Flash cover"].findIndex((k) => w.startsWith(k));
  return [...m.values()].sort((a, b) => rank(a.what) - rank(b.what));
}