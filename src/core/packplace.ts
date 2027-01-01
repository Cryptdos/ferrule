/**
 * A page that draws a piece (v0.9 E932, ruled 1 Jan 2027, 20:33 to 20:48): **the step's title and its lists at the left, as
 * wide as they are, and the piece at the right, the page's whole height**, so the largest panel the pack's held to, 2200
 * high, is drawn whole at 1:12 or larger on every page of it ("a non-readable or messy layout is worse that a large layout
 * needing an additional page"). Where a list would take its piece below that it gives way: *Where you are* and the key go
 * under it, or it carries on to another page.
 *
 * Every page that marks a piece out, drills it, or fits something to it is placed here, in page millimetres, so what goes
 * where can be tested without a page. A rail's page and a terminal strip's have their picture along the foot and aren't.
 */
import type { PackPage, PackRun } from "./buildpack";
import { DATUM_SIDE, EDGE, edgeFigures, LETTER_T, listColumns, pageKey, PACK_BOTTOM, PACK_MIN_K, PACK_ROW, PACK_TOP, PACK_WHERE, WIDE, wrapWords, type EdgeFigure } from "./packpages";
import { textWidth } from "./textwidth";

/** The piece's part of its page: how far down it starts and ends, how far across it goes, and the gap after the line beside its lists. */
export const PIECE_PAGE = { top: 8, foot: 203, right: 289, gap: 3 } as const;
/**
 * Where its lists end, across, by what's in them: a table (what's screwed down), what's drilled, one column of a list with
 * *Where you are* beside it, two columns, and a wide list with *Where you are* under it or beside it.
 */
export const PACK_SPLIT = { table: 111, drill: 136, one: 134, two: 179, under: 142, beside: 176 } as const;
/** How far down a list may go with *Where you are* and the key under it. */
export const OVER_WHERE = PACK_BOTTOM - PACK_WHERE.h - PACK_WHERE.head - 2;

export type PieceKind = "wide" | "fit" | "drill" | "marks" | "table";
/** What a page with a piece on it is; none for one that isn't of a piece, or has its picture along the foot. */
export function pieceKind(pg: PackPage): PieceKind | undefined {
  if (!pg.area || pg.rail || pg.strip) return undefined;
  return pg.drawn || pg.fitRuns ? "wide" : pg.fit ? "fit" : pg.drill ? "drill" : pg.marks ? "marks" : "table";
}

/** How far down the page a wide list goes (v0.9 E242), under its tables' headings. */
export function wideFoot(pg: PackPage): number {
  const R = PACK_ROW;
  const over = pg.first ? 1 : 0;
  const table = (rows: number, more = 0) => (rows || more ? R.head + rows * R.row + more + R.gap : 0);
  const lines = pg.lines?.length ? table(pg.lines.length + over) : 0;
  const outlines = pg.outlines?.length ? table(pg.outlines.length + (lines ? 0 : over)) : 0;
  const marks = pg.list?.length ? table(0, pg.list.reduce((n, r) => n + R.row + (r.lines.length - 1) * R.line, 0)) : 0;
  const rows = pg.rows.length ? table(pg.rows.length, wrapWords(pg.foot ?? "", WIDE.w, 2.2).length * 3) : 0;
  return PACK_TOP + lines + outlines + marks + rows - R.gap;
}
/** Whether a wide list has *Where you are* and its key under it, which leaves its piece more of the page: wherever they go there. */
export const whereUnder = (pg: PackPage): boolean => wideFoot(pg) <= OVER_WHERE;

/** Where along the page its lists end and its piece starts; none for a page that isn't of a piece. */
export function pageSplit(pg: PackPage): number | undefined {
  switch (pieceKind(pg)) {
    case "wide":
      return whereUnder(pg) ? PACK_SPLIT.under : PACK_SPLIT.beside;
    case "fit":
      return pg.fit!.lines.some((l) => l.col === 1) ? PACK_SPLIT.two : PACK_SPLIT.one;
    case "marks": {
      const key = pageKey(pg);
      return listColumns(pg.list ?? [], key.marks.length + key.forms.length).cols[1].length ? PACK_SPLIT.two : PACK_SPLIT.one;
    }
    case "drill":
    case "table":
      return PACK_SPLIT[pieceKind(pg) as "drill" | "table"];
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// The figures round it, and whose each is (v0.9 E907)

/** A figure's part's number in its ring: how large the ring and the number are, and how far from one to the next. */
export const WHOSE = { r: 1.55, t: 2.2, step: 3.3 } as const;
/** A figure as it's written, with its check from the opposite edge or without. */
export const runText = (r: PackRun, checks = true): string => `${r.text}${checks && r.check ? ` (${r.check})` : ""}`;
/** Half what's by a figure takes across (a ring, or a label plate's tag or a cut-out's letter), and how far it is from one to the next, out from the edge and along it. */
export function whoseOf(runs: readonly PackRun[]): Record<"h" | "v", { half: number; out: number; along: number }> {
  const half = Math.max(WHOSE.r, ...runs.flatMap((r) => r.nos ?? []).map((n) => (typeof n === "string" ? textWidth(n, LETTER_T) / 2 : 0)));
  const across = 2 * half + WHOSE.step - 2 * WHOSE.r;
  return { h: { half: WHOSE.r, out: WHOSE.step, along: across }, v: { half, out: across, along: WHOSE.step } };
}
/** How far out from the edge the first ring's middle is, past the longest of its figures; or (`all`) how far out the last one's edge is. */
export function figureFar(runs: readonly PackRun[], dir: "h" | "v", all = false, checks = true): number {
  const mine = runs.filter((r) => r.dir === dir);
  const o = whoseOf(runs)[dir];
  return EDGE.text + Math.max(0, ...mine.map((r) => textWidth(runText(r, checks), EDGE.t))) + o.half + 0.9 + (all ? o.half + 0.4 + (Math.max(1, ...mine.map((r) => r.nos?.length ?? 1)) - 1) * o.out : 0);
}

/** What's round a piece on its page, mm: its datum's word and corner, its figures, and what stands clear beside it. */
function roundOf(pg: PackPage, checks: boolean): { left: number; top: number; right: number } {
  const kind = pieceKind(pg)!;
  const right = pg.datum === "right";
  const runs = pg.runs ?? [];
  // A marking-out page's figures have no one part each, so none by them, and their checks are in the list.
  const long = (dir: "h" | "v") => (!runs.length ? 0 : kind === "marks" ? EDGE.text + 0.6 + Math.max(0, ...runs.filter((r) => r.dir === dir).map((r) => textWidth(r.text, EDGE.t))) : figureFar(runs, dir, true, checks));
  // A part's number standing clear of it at its right, or round it where the page has no figures.
  const numbers = kind === "table" ? (runs.length ? 7 : 12) : kind === "wide" ? 5 : 1;
  return {
    left: Math.max(pg.datum && !right ? DATUM_SIDE : 0, long("v"), runs.length ? 0 : numbers),
    top: Math.max(pg.datum ? 6 : 0, long("h"), kind === "table" && !runs.length ? 8 : 0),
    right: Math.max(pg.datum && right ? DATUM_SIDE : 0, numbers),
  };
}

/** A piece on its page: where its corner is, its scale (page mm a mm), the part of it that's drawn, and the figures along its edges, with their checks or without. */
export interface PieceFrame {
  x: number;
  y: number;
  k: number;
  view: { x: number; y: number; w: number; h: number };
  checks: boolean;
  across: EdgeFigure[];
  down: EdgeFigure[];
}
export function pieceFrame(pg: PackPage, split = pageSplit(pg)!): PieceFrame {
  const view = pg.view ?? { x: 0, y: 0, w: pg.area!.w, h: pg.area!.h };
  const runs = pg.runs ?? [];
  const at = (checks: boolean) => {
    const round = roundOf(pg, checks);
    const [l, r, t] = [split + PIECE_PAGE.gap + round.left, PIECE_PAGE.right - round.right, PIECE_PAGE.top + round.top];
    const k = Math.min((r - l) / view.w, (PIECE_PAGE.foot - t) / view.h);
    return { x: (l + r - view.w * k) / 2, y: t, k, checks };
  };
  // The figures leave out their checks before they take the piece below its least scale.
  const full = at(true);
  const f = full.k >= PACK_MIN_K || pieceKind(pg) === "marks" || !runs.length ? full : at(false);
  const step = pieceKind(pg) === "marks" ? undefined : whoseOf(runs);
  return {
    ...f,
    view,
    across: edgeFigures(runs, f.k, "h", view.x, { ...(step ? { step: step.h.along } : {}), lo: 1.6, hi: view.w * f.k + 1 }),
    down: edgeFigures(runs, f.k, "v", view.y, { ...(step ? { step: step.v.along } : {}), lo: 0.8, hi: view.h * f.k + 1 }),
  };
}
/** The key of a page that draws a piece: what's on it, and the figures' checks only where it has them. */
export function pieceKey(pg: PackPage): ReturnType<typeof pageKey> {
  const key = pageKey(pg);
  return pieceKind(pg) === "marks" || pieceFrame(pg).checks ? key : { ...key, forms: key.forms.filter((f) => f.short !== "(127)") };
}
/** Whether a page's piece is drawn large enough to read. */
export const readable = (pg: PackPage): boolean => pieceFrame(pg).k >= PACK_MIN_K - 1e-9;

// ---------------------------------------------------------------------------
// The head of every page (v0.9 E932)

/**
 * The head of every page of the pack, a piece's, a rail's and a terminal strip's alike (ruled 1 Jan 2027, 20:50): its title
 * and under it the page, then *Initial when done*, at the one place whatever's on the page (its top right corner before,
 * v0.9 E578), and along its foot, under them, the set's details on one small line (22:22, in the head as v0.8 E385 had
 * them: "tucked out of the way rather than being muddled with the drawing details"). `room` is how wide the title may be,
 * `box` where the initials go, and `details` that line, mm.
 */
export const PACK_HEAD = { x: 10, room: 65, h: 24.8, box: { x: 79, y: 10, w: 28, h: 7.4 }, details: 23 } as const;
/** A page's title: on one line as large as 5 mm, or on two where it's long, broken where they're nearest the one length. */
export function packTitle(title: string): { lines: string[]; size: number } {
  const wide = (t: string) => Math.max(0.1, textWidth(t, 1));
  const one = PACK_HEAD.room / wide(title);
  if (one >= 4.2) return { lines: [title], size: Math.min(5, one) };
  const words = title.split(" ");
  const ways = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]);
  const longer = (ls: string[]) => Math.max(...ls.map(wide));
  // Where a reader would break it, if that's near as even: before *on*, *in* or *inside*, or after a comma or a colon.
  const ill = (ls: string[]) => longer(ls) * (/^(on|in|inside) /.test(ls[1]!) || /[,:]$/.test(ls[0]!) ? 0.75 : 1);
  const lines = ways.sort((a, b) => ill(a) - ill(b))[0] ?? [title];
  return { lines, size: Math.max(3.2, Math.min(4.4, PACK_HEAD.room / longer(lines))) };
}
/**
 * The set's details on one line along a page's head, `room` mm wide: the project, its panel and its client by name, then
 * its revision, its serial number and when it was exported. Smaller where they're long, 2.2 mm down to 1.8; past that the
 * longest name's cut short, and never what says which panel's and which issue's it is.
 */
export function packDetails(details: readonly { label: string; value: string }[], room: number): { text: string; size: number } {
  const last = (l: string) => Number(l === "Date exported");
  const parts = [...details]
    .sort((a, b) => last(a.label) - last(b.label))
    .map(({ label, value }) => (label === "Date exported" ? { text: `Exported ${value}`, name: false } : label === "Revision" || label === "Serial no." ? { text: `${label} ${value}`, name: false } : { text: value, name: label !== "Panel" }));
  const line = () => parts.map((p) => p.text).join(" · ");
  for (let long = parts; textWidth(line(), 1.8) > room && (long = parts.filter((p) => p.name && p.text.length > 9)).length; ) {
    const q = long.reduce((a, b) => (b.text.length > a.text.length ? b : a));
    q.text = `${q.text.replace(/…$/, "").slice(0, -1).trimEnd()}…`;
  }
  const text = line();
  return { text, size: Math.max(1.5, Math.min(2.2, room / Math.max(1, textWidth(text, 1)))) };
}
