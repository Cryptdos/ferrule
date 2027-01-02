/**
 * A page that draws a piece (v0.9 E932, ruled 1 Jan 2027, 20:33 to 20:48; E935, 2 Jan 2027, 06:08 to 06:20): **its title and
 * its table at the left, *Where you are* and the key at the table's foot, and the piece at the right, the page's whole
 * height**, each in the one place on every page. So the largest panel the pack's held to, 2200 high, is drawn whole at 1:12
 * or larger on every page of it ("anything that doesn't fit within the one to 12 scale or larger is essentially an invalid
 * option"); what a table has no room for is on the next page.
 *
 * Every page that marks a piece out, drills it, or fits something to it is placed here, in page millimetres, so what goes
 * where can be tested without a page. A rail's page and a terminal strip's have their picture along the foot and aren't.
 */
import { placeNumbers, type PackItem, type PackPage } from "./buildpack";
import { DATUM_SIDE, EDGE, edgeFigures, pageKey, PACK_BOTTOM, PACK_MIN_K, PACK_WHERE, runNumbers, sideKey, whereAtFoot, type EdgeFigure } from "./packpages";
import { layTable, TABLE } from "./packtable";
import { textWidth } from "./textwidth";

/** The piece's part of its page: how far down it starts and ends, how far across it goes, and the gap after the line beside its table. */
export const PIECE_PAGE = { top: 8, foot: 203, right: 289, gap: 3 } as const;
/** Where a page's table ends and its piece starts, across (v0.9 E935): the one place on every page that draws one. */
export const PIECE_SPLIT = TABLE.x + TABLE.w + 3;
/** Whether a page draws a piece beside its table: not a page of words, nor one with its picture along the foot. */
export const isPiece = (pg: PackPage): boolean => !!pg.area && !pg.rail && !pg.strip;
export const pageSplit = (pg: PackPage): number | undefined => (isPiece(pg) ? PIECE_SPLIT : undefined);

/** The key at a table's foot, beside *Where you are*: where it is across, and how wide, mm. */
export const KEY_AT = { x: TABLE.x + PACK_WHERE.w + 6, w: TABLE.w - PACK_WHERE.w - 6 } as const;
/** How far down its page a table may go: over *Where you are* and the key, whichever stands the higher. */
export function tableFoot(pg: PackPage): number {
  const key = pageKey(pg);
  // A line between, for where it carries on (v0.9 E945).
  return Math.min(pg.where ? whereAtFoot(pg.where) - 4.4 : PACK_BOTTOM, PACK_BOTTOM - sideKey(key, KEY_AT.w).tall - 4.4);
}

// ---------------------------------------------------------------------------
// The figures round it

/** What's round a piece on its page, mm: its datum's word and corner, its figures, and the numbers that stand clear beside it. */
function roundOf(pg: PackPage): { left: number; top: number; right: number } {
  const right = pg.datum === "right";
  const runs = pg.runs ?? [];
  const long = (dir: "h" | "v") => (runs.length ? EDGE.text + 0.6 + Math.max(0, ...runs.filter((r) => r.dir === dir).map((r) => textWidth(r.text, EDGE.t))) : 0);
  // A part's number standing clear of it at its right, or round it where the page has no figures.
  const numbered = pg.items.some((it) => it.no !== undefined) || !!pg.drawn?.outlines.length;
  const numbers = numbered ? (runs.length ? 7 : 12) : pg.drawn ? 5 : 1;
  return {
    left: Math.max(pg.datum && !right ? DATUM_SIDE : 0, long("v"), runs.length ? 0 : numbers),
    top: Math.max(pg.datum ? 6 : 0, long("h"), numbered && !runs.length ? 8 : 0),
    right: Math.max(pg.datum && right ? DATUM_SIDE : 0, numbers),
  };
}

/** A piece on its page: where its corner is, its scale (page mm a mm), the part of it that's drawn, and the figures along its edges. */
export interface PieceFrame {
  x: number;
  y: number;
  k: number;
  view: { x: number; y: number; w: number; h: number };
  across: EdgeFigure[];
  down: EdgeFigure[];
}
export function pieceFrame(pg: PackPage): PieceFrame {
  const view = pg.view ?? { x: 0, y: 0, w: pg.area!.w, h: pg.area!.h };
  const runs = pg.runs ?? [];
  const round = roundOf(pg);
  const [l, r, y] = [PIECE_SPLIT + PIECE_PAGE.gap + round.left, PIECE_PAGE.right - round.right, PIECE_PAGE.top + round.top];
  const k = Math.min((r - l) / view.w, (PIECE_PAGE.foot - y) / view.h);
  return {
    x: (l + r - view.w * k) / 2,
    y,
    k,
    view,
    across: edgeFigures(runs, k, "h", view.x, { lo: 1.6, hi: view.w * k + 1 }),
    down: edgeFigures(runs, k, "v", view.y, { lo: 0.8, hi: view.h * k + 1 }),
  };
}
/** Whether a page's piece is drawn large enough to read. */
export const readable = (pg: PackPage): boolean => pieceFrame(pg).k >= PACK_MIN_K - 1e-9;
/** Whether the figures round a piece have room along its edges (v0.9 E935), each at its line or a jog from it that's still read as its own. */
export function figuresFit(pg: PackPage): boolean {
  const f = pieceFrame(pg);
  return ([["across", 1.6, f.view.w], ["down", 0.8, f.view.h]] as const).every(([k, lo, long]) => (f[k].length - 1) * EDGE.step <= long * f.k + 1 - lo && f[k].every((a) => Math.abs(a.label - a.at) <= EDGE.reach));
}
/** Whether what's on a page goes on it: its table over what's at its foot, and its figures round its piece. */
export const goes = (pg: PackPage): boolean => layTable(pg).foot <= tableFoot(pg) + 1e-6 && (!pg.runs?.length || figuresFit(pg));

/** A number on its piece (v0.9 E170, E242), page mm from the piece's corner: in its ring, off its thing with an arrow or a line to it where that's too small. */
export interface PieceNumber {
  no: number;
  at: [number, number];
  /** It's another page's: light. */
  light?: true;
  line?: [number, number];
  arrow?: { from: [number, number]; to: [number, number] };
}
/** Every number on a page's piece: its rail's and trunking's along them, then the rest's, clear of those. */
export function pieceNumbers(pg: PackPage, k: number): PieceNumber[] {
  const mm = ([x, y]: readonly [number, number]): [number, number] => [x * k, y * k];
  const run = (it: { kind: string }) => it.kind === "rail" || it.kind === "trunking";
  const lines = [...(pg.drawn?.lines ?? []).map((l) => ({ ...l, light: !pg.lines!.includes(l) })), ...pg.items.filter((it) => it.heavy && it.no !== undefined && run(it)).map((it) => ({ no: it.no!, up: !!it.up, box: it, light: false }))];
  // The figures are round its top and its left, so none of them goes off those.
  const on = runNumbers(lines, k, !!pg.runs?.length);
  const out = lines.map(({ no, light }): PieceNumber => ((q) => ({ no, at: mm(q.at), ...(light ? { light: true as const } : {}), ...(q.to ? { line: mm(q.to) } : {}) }))(on.get(no)!));
  // What's screwed down is marked by its corners, its number on it as it has it when it's fitted.
  const marked = (pg.drawn?.outlines ?? []).map((o): PackItem => ({ id: o.id, kind: "device", ...o.box, heavy: true, no: o.no, ...(o.fixings ? { fixings: o.fixings } : {}) }));
  const items = marked.length ? [...marked, ...(pg.drawn?.lines ?? []).map((l): PackItem => ({ id: l.id, kind: l.kind, ...l.box, heavy: false }))] : pg.items.filter((it) => !run(it) || !it.heavy);
  const places = placeNumbers(items, k, pg.area!, pg.runs?.length ? { left: 0, top: 0, right: 6, bottom: 3 } : undefined, out.map((q) => q.at));
  const mine = new Set((pg.outlines ?? []).map((o) => o.id));
  for (const it of items) {
    const q = places.get(it.id);
    if (q) out.push({ no: it.no!, at: mm(q.at), ...(marked.length && !mine.has(it.id) ? { light: true as const } : {}), ...(q.arrow ? { arrow: { from: mm(q.arrow.from), to: mm(q.arrow.to) } } : {}) });
  }
  return out;
}

/**
 * Whether the page after one carries it on (v0.9 E945): the same step's next page, or the next of a piece's marking out, whose
 * passes are steps of their own.
 */
export function carriesOn(pages: readonly PackPage[], n: number): boolean {
  const [a, b] = [pages[n], pages[n + 1]];
  if (!a || !b) return false;
  const piece = (pg: PackPage) => pg.of.replace(/ \((?:part|pass) .*\)$/, "");
  return b.title.endsWith(" (continued)") || (a.title === "Mark out" && b.title === "Mark out" && piece(a) === piece(b));
}

// ---------------------------------------------------------------------------
// The head of every page (v0.9 E932)

/**
 * The head of every page of the pack, a piece's, a rail's and a terminal strip's alike (ruled 1 Jan 2027, 20:50): its title
 * and under it the page, then *Initial when done*, at the one place whatever's on the page (its top right corner before,
 * v0.9 E578), and along its foot, under them, the set's details, small (22:22, in the head as v0.8 E385 had them: "tucked
 * out of the way rather than being muddled with the drawing details"), on one line or two (v0.9 E942), the head as tall
 * either way. `room` is how wide the title may be, `box` where the initials go, `details` their line, or their two, mm.
 */
export const PACK_HEAD = { x: 10, room: 65, h: 26, box: { x: 79, y: 10, w: 28, h: 7.4 }, details: { one: 23.4, two: [22, 24.7], size: 2.2, least: 1.8 } } as const;
/**
 * A page's title: on one line as large as 5 mm, or on two where it's long, broken where they're nearest the one length.
 * `room` is how wide it can be: as far as *Initial when done*, or the page's whole width where that isn't on it (v0.9 E958).
 */
export function packTitle(title: string, room: number = PACK_HEAD.room): { lines: string[]; size: number } {
  const wide = (t: string) => Math.max(0.1, textWidth(t, 1));
  const one = room / wide(title);
  if (one >= 4.2) return { lines: [title], size: Math.min(5, one) };
  const words = title.split(" ");
  const ways = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]);
  const longer = (ls: string[]) => Math.max(...ls.map(wide));
  // Where a reader would break it, if that's near as even and no smaller than reads: before *on*, *in* or *inside*, or after a comma or a colon.
  const ill = (ls: string[]) => longer(ls) * ((/^(on|in|inside) /.test(ls[1]!) || /[,:]$/.test(ls[0]!)) && room / longer(ls) >= 3.5 ? 0.75 : 1);
  const lines = ways.sort((a, b) => ill(a) - ill(b))[0] ?? [title];
  return { lines, size: Math.max(3.2, Math.min(4.4, room / longer(lines))) };
}
/**
 * The set's details along a page's head, `room` mm wide: the project, its panel and its client by name, then its revision,
 * its serial number and when it was exported. On one line where they fit, or wrapped onto two between one and the next
 * (v0.9 E942, ruled 2 Jan 2027, 05:56: "wrap this project details in the header … rather than expanding the left column");
 * smaller where they're long, 2.2 mm down to 1.8, and past that the longest name's cut short, never what says which panel's
 * and which issue's it is.
 */
export function packDetails(details: readonly { label: string; value: string }[], room: number): { lines: string[]; size: number } {
  const last = (l: string) => Number(l === "Date exported");
  const parts = [...details]
    .sort((a, b) => last(a.label) - last(b.label))
    .map(({ label, value }) => (label === "Date exported" ? { text: `Exported ${value}`, name: false } : label === "Revision" || label === "Serial no." ? { text: `${label} ${value}`, name: false } : { text: value, name: label !== "Panel" }));
  const wide = (ls: readonly string[]) => Math.max(0.1, ...ls.map((l) => textWidth(l, 1)));
  const said = (ps: typeof parts) => ps.map((p) => p.text).join(" · ");
  const { size, least } = PACK_HEAD.details;
  const wrapped = (): string[] => {
    const one = [said(parts)];
    if (wide(one) * size <= room || parts.length < 2) return one;
    return parts.slice(1).map((_, i) => [said(parts.slice(0, i + 1)), said(parts.slice(i + 1))]).reduce((a, b) => (wide(b) < wide(a) ? b : a));
  };
  for (let long = parts; wide(wrapped()) * least > room && (long = parts.filter((p) => p.name && p.text.length > 9)).length; ) {
    const q = long.reduce((a, b) => (b.text.length > a.text.length ? b : a));
    q.text = `${q.text.replace(/…$/, "").slice(0, -1).trimEnd()}…`;
  }
  const lines = wrapped();
  return { lines, size: Math.max(1.5, Math.min(size, room / wide(lines))) };
}
