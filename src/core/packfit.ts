/**
 * The build pack's fitting lists (v0.9 E907, ruled 1 Jan 2027, 07:58): a line a part, in the order it goes on, and never
 * under headings by kind, which put things out of order ("none of that reads well … what am I gonna pick up? I'm gonna
 * pick up this relay, why for this purpose, and then it's this tag"). Each line reads as it's done: what to pick up
 * (`pickSaid`), what it's for under it (`whySaid`), then its tag, and where along it goes.
 *
 * Set out here, in the page's millimetres, so what goes on a page can be tested without one: a list beside a picture
 * (`fitColumns`: what's on a rail), and a table with sizes and fixings in it (`fitTable`: what's screwed down, on a pan
 * assembly, on a frame or standing on something).
 */
import type { PackRow } from "./buildpack";
import { LIST_ROW, listRoom, PACK_BOTTOM, PACK_LINE, PACK_LIST, PACK_TOP, wrapWords } from "./packpages";

/** A line of a list beside a picture. */
export interface FitRow {
  id: string;
  /** Its number along a rail. */
  mark: string;
  /** What to pick up: *Relay, 24 V AC, 2 pole*. */
  what: string;
  /** A lamp's colour, by its code: shown by its name as well as said in it. */
  colour?: string;
  /** What it's for: *Fire alarm activated*; empty where nothing says. */
  words: string;
  tag: string;
  /** How far along its rail: *216 mm*, or *touching the last*. */
  along?: string;
  /** Where it goes on a piece, mm from its datum (v0.9 E905): a label plate's nearest corner, anything else's middle. */
  at?: { across: string; down: string };
}
/** A line laid out: where down the page, how tall, what it is, and under that its tag and what it's for, as they wrap. */
export interface FitLine {
  y: number;
  tall: number;
  row: FitRow;
  what: string[];
  words: string[];
}
/** A line in its place: which page of the list's, which column of it. */
export interface FitPlaced {
  page: number;
  col: number;
  line: FitLine;
}
/** A row of one line, of two, and each line more, mm; what it's for is a little smaller than what it is. */
export const FIT_ROW = { one: LIST_ROW.one, two: 5.9, line: 2.7, small: 2.1 } as const;
const FAR = / mm$/;
/** A figure is never parted from its unit at a line's end: *24 V AC*, *32 A*, *130 mm*, *4 pole*. */
const GLUE = "\u0001";
const wrap = (text: string, w: number, size?: number): string[] =>
  wrapWords(text.replace(/(\d) (?=(?:V|A|mA|VA|kVA|W|kW|mm²?|m|poles?|ways?|contacts?|position)\b)/g, `$1${GLUE}`).replace(/V (?=[AD]C\b)/g, `V${GLUE}`), w, size).map((l) => l.replaceAll(GLUE, " "));
/**
 * Under what it is, its tag, then what it's for (ruled 1 Jan 2027, 19:51: "tag column reduced into the what col.
 * consistently across all pages"): drawn in bold up to the tag's end.
 */
const under = (tag: string, words: string): string => [tag, words.trim()].filter(Boolean).join(" · ");
/** How many lines a row takes: *touching the last* is on its second. */
export const fitLines = (l: Pick<FitLine, "row" | "what" | "words">): number => Math.max(l.what.length + l.words.length, l.row.along && !FAR.test(l.row.along) ? 2 : 1);

/**
 * The list, in the order it's given, over as many pages of these columns (each from where to where down a page) as it
 * takes; `width`, how wide what it is and what's under it may run.
 */
export function fitColumns(rows: FitRow[], cols: { top: number; foot: number }[], width: (r: FitRow) => { what: number; words: number }): FitPlaced[] {
  const out: FitPlaced[] = [];
  let page = 0;
  let col = 0;
  let y = cols[0]!.top;
  for (const row of rows) {
    const room = width(row);
    const what = wrap(row.what, room.what);
    const more = under(row.tag, row.words);
    const words = more ? wrap(more, room.words, FIT_ROW.small) : [];
    const n = fitLines({ row, what, words });
    const tall = n === 1 ? FIT_ROW.one : FIT_ROW.two + (n - 2) * FIT_ROW.line;
    if (y + tall > cols[col]!.foot + 1e-6 && y > cols[col]!.top) {
      if (col + 1 < cols.length) col++;
      else [page, col] = [page + 1, 0];
      y = cols[col]!.top;
    }
    out.push({ page, col, line: { y, tall, row, what, words } });
    y += tall;
  }
  return out;
}
/**
 * What's on a rail (v0.9 E241, E907), in two columns over the rail's picture along the foot, mm: a column's width and the
 * gap between the two, where a line's number and its words are in one, how wide its figure and *touching the last* are at
 * its right, and where a column starts and ends.
 */
export const RAIL_LIST = { w: 79, gap: 5, mark: 11, what: 16, figure: 13, touching: 17, top: 37.5, foot: 110.5 } as const;
/** Its lines, the picture `down` mm further down the page than it stands. */
export function railList(rows: FitRow[], down = 0): FitPlaced[] {
  const L = RAIL_LIST;
  const col = { top: L.top, foot: L.foot + down };
  return fitColumns(rows, [col, col], (r) => {
    const far = FAR.test(r.along ?? "");
    return { what: L.w - L.what - (far ? L.figure : 0), words: L.w - L.what - (far ? 0 : L.touching) };
  });
}
/** A label's words on one line, its blank lines left out. */
export const oneLine = (words: string): string => words.split(/\n/).map((w) => w.trim()).filter(Boolean).join(" / ");
/**
 * What's fitted to a piece (v0.9 E905), down the page's first column and on under *Where you are* in its second: where a
 * line's letter, its words and its two figures (their right-hand ends) are in one, and where the columns start and end,
 * mm; `figure`, what a figure takes with a gap before it, and `lens`, a lamp's colour.
 */
export const PIECE_LIST = { w: PACK_LIST.w, mark: 6, what: 13.5, across: 67.4, down: PACK_LIST.w, figure: 5.6, top: PACK_TOP + 5.8, second: listRoom(0).secondTop + 1.2, foot: PACK_BOTTOM - 1, lens: 3.6 } as const;
/**
 * Its lines, in `two` columns or the first alone: its label plates, then what goes through it. Where that's more than a page anyway, its plates are on theirs
 * and what goes through starts the next, if it takes no more pages so.
 */
export function pieceList(plates: FitRow[], through: FitRow[], two = true): FitPlaced[] {
  const L = PIECE_LIST;
  const cols = [{ top: L.top, foot: L.foot }, ...(two ? [{ top: L.second, foot: L.foot }] : [])];
  const lay = (rows: FitRow[]) =>
    fitColumns(rows, cols, (r) => {
      const w = (r.at ? L.across - L.figure : L.w) - L.what - (r.colour ? L.lens : 0);
      return { what: w, words: w };
    });
  const all = lay([...plates, ...through]);
  if (!plates.length || !through.length || fitPages(all) < 2) return all;
  const [a, b] = [lay(plates), lay(through)];
  return fitPages(a) + fitPages(b) > fitPages(all) ? all : [...a, ...b.map((q) => ({ ...q, page: q.page + fitPages(a) }))];
}
/** How many pages it takes. */
export const fitPages = (placed: readonly { page: number }[]): number => Math.max(0, ...placed.map((q) => q.page)) + 1;

// ---------------------------------------------------------------------------
// What's drilled and cut (v0.9 E906)

/**
 * What's made with the one bit, or cut to the one size: each by the letter it was marked out with, a cut-out with what it's
 * for and where its edges are from the datum (ruled 1 Jan 2027, 20:52: "no dimensions for cut out?").
 */
export interface DrillEach {
  letter: string;
  says?: string;
  across?: string;
  down?: string;
}
export interface DrillGroup {
  what: string;
  each: DrillEach[];
}
/** One laid out: which page of the list's, where down it its heading is, its boxes a row at a time, and the rule under it. */
export interface DrillPlaced {
  page: number;
  what: string;
  y: number;
  rows: { y: number; each: (DrillEach & { x: number })[] }[];
  foot: number;
}
/**
 * The list's place, mm: how wide, how many holes across (a cut-out has a row to itself, its two figures in columns at `at`),
 * a row's height, its heading's, and the room down the page over *Where you are*.
 */
export const DRILL_LIST = { x: PACK_LIST.x, w: PACK_LIST.w + 42, across: 12, at: [80, 102], row: 5.6, head: 8, gap: 2, top: PACK_TOP + 3, foot: PACK_BOTTOM - 42 } as const;
/** A piece's drilling laid out, a size at a time, on as many pages as it takes: one, but for a piece with a couple of hundred holes. */
export function drillList(groups: readonly DrillGroup[]): DrillPlaced[] {
  const L = DRILL_LIST;
  const out: DrillPlaced[] = [];
  let page = 0;
  let y: number = L.top;
  for (const g of groups) {
    const across = g.each.some((e) => e.says !== undefined) ? 1 : L.across;
    const rows = Array.from({ length: Math.ceil(g.each.length / across) }, (_, i) => g.each.slice(i * across, (i + 1) * across).map((e, j) => ({ ...e, x: L.x + (j * L.w) / across })));
    for (let from = 0; from < rows.length; ) {
      const fits = Math.floor((L.foot - y - L.head - L.gap) / L.row + 1e-6);
      if (fits < 1 && y > L.top) {
        [page, y] = [page + 1, L.top];
        continue;
      }
      const these = rows.slice(from, from + Math.max(1, fits));
      const foot = y + L.head + these.length * L.row;
      out.push({ page, what: from ? `${g.what} (continued)` : g.what, y: y + L.head - 2.6, rows: these.map((each, i) => ({ y: y + L.head + (i + 0.5) * L.row, each })), foot });
      from += these.length;
      y = foot + L.gap;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// The table: what's screwed down, on a pan assembly, on a frame, standing

/** Its place on the page, mm: its box to tick before its number; the room down it, *Where you are* and the key under it. */
export const FIT_TABLE = { x: 10, done: 9, head: 7, room: 122, small: 2.1 } as const;
export interface FitCol {
  title: string;
  w: number;
  x: number;
}
const WHAT = "What, and what it's for";
/**
 * Its columns: no tag's, as that's under what it is. Where each part's corners are from the datum is **on its own line**
 * (`placed`), across then down, with no size, as the two give it (ruled 1 Jan 2027, 19:19 to 19:49: "how does this effect
 * very wide panels like 1.8m wide? … do we need to drop, or condense those cols"; "I would usually work across then
 * down"): the list is narrower for it, and the plate beside it larger.
 */
const COLS = {
  placed: [["No.", 8], [WHAT, 49], ["Across, mm", 17], ["Down, mm", 14]],
  sized: [["No.", 8], [WHAT, 62], ["Size, mm", 20]],
} as const;
/** What holds the most of them: said once over the list, and by the line of any other. */
export function heldBy(rows: readonly Pick<PackRow, "fixed">[]): string {
  const n = new Map<string, number>();
  for (const r of rows) if (r.fixed) n.set(r.fixed, (n.get(r.fixed) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}
/** A table laid out: each row's cells and, under what it is, its tag, what it's for and where it goes. */
export interface FitTable {
  w: number;
  /** What holds the most of them. */
  held: string;
  cols: FitCol[];
  cells: string[][][];
  notes: string[][];
  talls: number[];
}
export function fitTable(rows: readonly PackRow[]): FitTable {
  const placed = rows.some((r) => r.down);
  const held = heldBy(rows);
  let x: number = FIT_TABLE.done;
  const cols = COLS[placed ? "placed" : "sized"].map(([title, w]): FitCol => ({ title, w, x: (x += w) - w }));
  // Each cell on as many lines as it takes: nothing's cut short. What it's for, under what it is.
  const cells = rows.map((r) => [String(r.no), r.what, ...(placed ? [r.across ?? "", r.down ?? ""] : [r.size])].map((s, j) => wrap(s, cols[j]!.w - 1)));
  const notes = rows.map((r) => {
    const more = under(r.tag ?? "", [r.note, r.fixed === held ? "" : r.fixed].filter(Boolean).join(" · "));
    return more ? wrap(more, cols[1]!.w - 1.5, FIT_TABLE.small) : [];
  });
  const talls = rows.map((_, i) => Math.max(6, Math.max(...cells[i]!.map((c, j) => c.length + (j === 1 ? notes[i]!.length : 0))) * PACK_LINE + 1.8));
  return { w: x, held, cols, cells, notes, talls };
}
/** How many of these rows one page holds, from the first. */
export function fitTableRows(rows: readonly PackRow[]): number {
  for (let n = rows.length; n > 1; n--) if (fitTable(rows.slice(0, n)).talls.reduce((a, t) => a + t, 0) <= FIT_TABLE.room) return n;
  return 1;
}
