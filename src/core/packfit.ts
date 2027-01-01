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
import { LIST_ROW, PACK_LINE, PACK_T, wrapWords } from "./packpages";
import { textWidth } from "./textwidth";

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
}
/** A line laid out: where down the page, how tall, and its words as they wrap. */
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
/** How many lines a row takes: *touching the last* goes under its tag, so that row has a second. */
export const fitLines = (l: Pick<FitLine, "row" | "what" | "words">): number => Math.max(l.what.length + l.words.length, l.row.along && !FAR.test(l.row.along) ? 2 : 1);

/**
 * The list, in the order it's given, over as many pages of these columns (each from where to where down a page) as it
 * takes; `what` and `words`, how wide a row's may run.
 */
export function fitColumns(rows: FitRow[], cols: { top: number; foot: number }[], width: { what: (r: FitRow) => number; words: (r: FitRow) => number }): FitPlaced[] {
  const out: FitPlaced[] = [];
  let page = 0;
  let col = 0;
  let y = cols[0]!.top;
  for (const row of rows) {
    const what = wrapWords(row.what, width.what(row));
    const words = row.words.trim() ? wrapWords(row.words.trim(), width.words(row), FIT_ROW.small) : [];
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
 * gap between the two, where a line's number, its words and its tag are in one, and where a column starts and ends.
 */
export const RAIL_LIST = { w: 79, gap: 5, mark: 11, what: 16, tag: 57, top: 37.5, foot: 110.5, far: 16 } as const;
/** Its lines, the picture `down` mm further down the page than it stands. */
export function railList(rows: FitRow[], down = 0): FitPlaced[] {
  const L = RAIL_LIST;
  const col = { top: L.top, foot: L.foot + down };
  return fitColumns(rows, [col, col], { what: () => L.tag - L.what - 1, words: (r) => L.w - L.what - (FAR.test(r.along ?? "") ? 0 : L.far) });
}
/** How many pages it takes. */
export const fitPages = (placed: readonly { page: number }[]): number => Math.max(0, ...placed.map((q) => q.page)) + 1;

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
 * Its columns. Where each part's corners are from the datum is **on its own line** (`placed`), with no size, as the two
 * give it, and its tag under what it is, as most of what's screwed down has none (ruled 1 Jan 2027, 19:19 to 19:33: "how
 * does this effect very wide panels like 1.8m wide? … do we need to drop, or condense those cols"; "tag need its own col?
 * or show under description"): the list is narrower for it than one with sizes, and the plate beside it larger.
 */
const COLS = {
  placed: [["No.", 8], [WHAT, 50], ["Down", 16], ["Across", 14]],
  tag: [["No.", 8], [WHAT, 58], ["Tag", 21], ["Size, mm", 22]],
  plain: [["No.", 8], [WHAT, 73], ["Size, mm", 28]],
} as const;
/** What holds the most of them: said once over the list, and by the line of any other. */
export function heldBy(rows: readonly PackRow[]): string {
  const n = new Map<string, number>();
  for (const r of rows) if (r.fixed) n.set(r.fixed, (n.get(r.fixed) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}
/** A table laid out: each row's cells and, under what it is, its tag where that has no column (`tags`), what it's for and where it goes. */
export interface FitTable {
  w: number;
  /** What holds the most of them. */
  held: string;
  cols: FitCol[];
  cells: string[][][];
  notes: string[][];
  tags: string[];
  talls: number[];
}
export function fitTable(rows: readonly PackRow[]): FitTable {
  const kind = rows.some((r) => r.down) ? "placed" : rows.some((r) => r.tag) ? "tag" : "plain";
  const held = heldBy(rows);
  let x: number = FIT_TABLE.done;
  const cols = COLS[kind].map(([title, w]): FitCol => ({ title, w, x: (x += w) - w }));
  // Each cell on as many lines as it takes: nothing's cut short. What it's for, under what it is.
  const cells = rows.map((r) => [String(r.no), r.what, ...(kind === "tag" ? [r.tag ?? ""] : []), ...(kind === "placed" ? [r.down ?? "", r.across ?? ""] : [r.size])].map((s, j) => cell(s, cols[j]!.w - 1)));
  const tags = rows.map((r) => (kind === "placed" ? (r.tag ?? "") : ""));
  const notes = rows.map((r, i) => wrapped([tags[i], r.note, r.fixed === held ? "" : r.fixed].filter(Boolean).join(" · "), cols[1]!.w - 1.5));
  const talls = rows.map((_, i) => Math.max(6, Math.max(...cells[i]!.map((c, j) => c.length + (j === 1 ? notes[i]!.length : 0))) * PACK_LINE + 1.8));
  return { w: x, held, cols, cells, notes, tags, talls };
}
const wrapped = (text: string, w: number): string[] => (text ? wrapWords(text, w, FIT_TABLE.small) : []);
/** A cell's lines: its words as the font measures them, a tag too long for its column broken at a dash. */
function cell(text: string, w: number): string[] {
  return wrapWords(text, w).flatMap((l) => {
    if (textWidth(l, PACK_T) <= w || !l.includes("-")) return [l];
    const out: string[] = [];
    for (const bit of l.split(/(?<=-)/)) {
      const last = out.at(-1);
      if (last !== undefined && textWidth(last + bit, PACK_T) <= w) out[out.length - 1] = last + bit;
      else out.push(bit);
    }
    return out;
  });
}
/** How many of these rows one page holds, from the first. */
export function fitTableRows(rows: readonly PackRow[]): number {
  for (let n = rows.length; n > 1; n--) if (fitTable(rows.slice(0, n)).talls.reduce((a, t) => a + t, 0) <= FIT_TABLE.room) return n;
  return 1;
}
