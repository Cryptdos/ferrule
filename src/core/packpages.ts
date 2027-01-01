/**
 * How the build pack's pages are set out (v0.9 E171 to E173), in page millimetres: each mark's letter and where it's
 * written, the list beside the plate, the figures round its edge, where on the panel the page is, and what its marks and
 * short forms mean. Worked out here, at the page's own scale, so it can be tested without a page.
 */
import { doorPanes, gaSize, isWallView, paneName, panelFront, panelPlates, plateCell, plateNames, plateRect } from "./ga";
import type { PackMark, PackPage, PackRail, PackRailPart, PackRun } from "./buildpack";
import type { Page, Project } from "./model";
import { textWidth } from "./textwidth";

type Point = [number, number];
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

// ---------------------------------------------------------------------------
// A mark's letter (v0.9 E171)

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
/** The nth mark's letter on its piece, from 0: *A* to *Z* with no I or O, as they read as 1 and 0; then *AA*, *AB*, … */
export function markLetter(n: number): string {
  const N = LETTERS.length;
  return n < N ? LETTERS[n]! : LETTERS[(Math.floor(n / N) - 1) % N]! + LETTERS[n % N]!;
}

// ---------------------------------------------------------------------------
// The list beside the plate (v0.9 E171)

/** A line of the list: a mark's letter, across and down (each with its figure from the opposite edge), what it's for. */
export interface ListLine {
  letter?: string;
  across?: string;
  down?: string;
  what: string;
}
/** A mark's lines, kept together; a `note` runs the list's full width (*K to T: 10 at 100 mm centres*), as what's done `first` does. */
export interface ListRow {
  lines: ListLine[];
  note?: true;
  first?: true;
}

/** The text's size and its lines' pitch on the pack, mm. */
export const PACK_T = 2.4;
export const PACK_LINE = PACK_T * 1.35;
/** The list's two columns, mm from the page's left, and its cells' places in one. */
export const PACK_LIST = { x: 10, w: 81, gap: 4, cols: [8, 16, 36, 55] };
/** A row of it with its box to tick (v0.9 E236), 3 mm and room for a pen: one line of words; a line more; a note under the rows. */
export const LIST_ROW = { one: 4.5, box: 3, note: 3.6 } as const;
const TOP = 30;
/** Where a page's content starts, mm down it. */
export const PACK_TOP = TOP;
const BOTTOM = 200;
/** The foot of what's on a page (v0.9 E578: its whole height, the step's *Tick when done* gone from under it). */
export const footOf = (_pg?: unknown): number => BOTTOM;
/** What the list's own heading and its head row take, mm. */
export const LIST_HEAD = 6.6;
/** *Where you are*, at the top of the second column: its heading and its picture, mm. */
export const PACK_WHERE = { w: 34, h: 34, head: 4 };

/** Words on as many lines as a width takes, as the font measures them; one too long for a line by itself keeps it. */
export function wrapWords(text: string, w: number, size = PACK_T): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && textWidth(next, size) > w) {
      out.push(line);
      line = word;
    } else line = next;
  }
  return [...out, line];
}
/** How much of a column a row takes, mm. */
export const listTall = (r: ListRow): number => (r.note ? LIST_ROW.note : LIST_ROW.one) + (r.lines.length - 1) * PACK_LINE;
/** A key's height at a column's foot, mm. */
const keyTall = (key: number) => (key ? (key + 2) * PACK_LINE : 0);
/** How much the list's two columns take, mm, under a key of `key` lines: the second starts under *Where you are*. */
export function listRoom(key: number, foot = BOTTOM): { first: number; second: number; secondTop: number } {
  const secondTop = TOP + PACK_WHERE.head + PACK_WHERE.h + 5;
  return { first: foot - TOP - LIST_HEAD, second: foot - secondTop - LIST_HEAD - keyTall(key), secondTop };
}

/** The list in its columns, a mark's lines never parted; the key under the first where there's room, else the second. */
export function listColumns(rows: ListRow[], key: number, foot = BOTTOM): { cols: [ListRow[], ListRow[]]; keyIn: 0 | 1; fits: boolean } {
  const room = listRoom(key, foot);
  const cols: [ListRow[], ListRow[]] = [[], []];
  let used = 0;
  let i = 0;
  for (; i < rows.length && used + listTall(rows[i]!) <= room.first + 1e-6; i++) {
    cols[0].push(rows[i]!);
    used += listTall(rows[i]!);
  }
  let second = 0;
  for (; i < rows.length; i++) {
    cols[1].push(rows[i]!);
    second += listTall(rows[i]!);
  }
  return { cols, keyIn: !cols[1].length && used + keyTall(key) <= room.first ? 0 : 1, fits: second <= room.second + 1e-6 };
}

// ---------------------------------------------------------------------------
// The plate's place, and the figures round its edge (v0.9 E171)

/** The plate's part of a mark-out page, mm: to the right of the list. */
export const MARK_ROOM = { x: 178, r: 288, y: TOP, b: BOTTOM };
/**
 * The figures round a piece's edge, the same on every page that has them (v0.9 E171; E907, ruled 1 Jan 2027, 20:07 and
 * 20:21): their size, 2.4 mm, as 2 mm was hard to read off a printer at 300 dpi; how far apart two are; and how far out
 * from the edge a figure's tick goes, its jog to where there's room for it, and its first letter, mm.
 */
export const EDGE = { t: 2.4, step: 3.1, tick: 1.5, jog: 3, text: 3.4 } as const;
/** What a piece's datum takes at its side: its word over its corner, mm. */
export const DATUM_SIDE = 7.6;

export interface EdgeFigure {
  run: PackRun;
  /** Where its line meets the edge, and its figure's middle along it, mm from the piece's (or the part's) corner. */
  at: number;
  label: number;
}
/** Places for these, in order, `step` apart at the least, each as near to where it wants to be as the rest let it; from `lo` to `hi`. */
export function spread(at: number[], step: number, lo = -Infinity, hi = Infinity): number[] {
  // Each less the steps before it, so they've only to be in order; any that aren't share their middle.
  const groups: { sum: number; n: number }[] = [];
  at.forEach((a, i) => {
    groups.push({ sum: a - i * step, n: 1 });
    for (let [p, q] = groups.slice(-2); q && p!.sum / p!.n > q.sum / q.n; [p, q] = groups.slice(-2)) groups.splice(-2, 2, { sum: p!.sum + q.sum, n: p!.n + q.n });
  });
  const last = hi - (at.length - 1) * step;
  return groups.flatMap((g) => Array<number>(g.n).fill(Math.max(lo, Math.min(last, g.sum / g.n)))).map((v, i) => v + i * step);
}
/**
 * The figures along an edge, in one row: each at its line, or beside it where its neighbours are close, a jog in its tick.
 * They read up from a top edge. (They were staggered on levels, v0.9 E171, lying along it.)
 */
export function edgeFigures(runs: PackRun[], k: number, dir: "h" | "v", from = 0, opts: { step?: number; lo?: number; hi?: number } = {}): EdgeFigure[] {
  const mine = runs.filter((r) => r.dir === dir).sort((a, b) => a.at - b.at);
  const at = mine.map((r) => (r.at - from) * k);
  const label = spread(at, opts.step ?? EDGE.step, opts.lo, opts.hi);
  return mine.map((run, i) => ({ run, at: at[i]!, label: label[i]! }));
}

/** A mark-out page's plate: where its window's corner is on the page, its scale, and its edges' figures. */
export interface MarkFrame {
  x: number;
  y: number;
  k: number;
  view: Box;
  across: EdgeFigure[];
  down: EdgeFigure[];
}
export function markFrame(pg: Pick<PackPage, "area" | "view" | "runs" | "datum">): MarkFrame {
  const view = pg.view ?? { x: 0, y: 0, w: pg.area!.w, h: pg.area!.h };
  const right = pg.datum === "right";
  // Room outside the edge: the longest figure along each, and the datum's word and corner at its side.
  const long = (dir: "h" | "v") => EDGE.text + 0.6 + Math.max(0, ...(pg.runs ?? []).filter((r) => r.dir === dir).map((r) => textWidth(r.text, EDGE.t)));
  const left = Math.max(right ? 0 : DATUM_SIDE, long("v"));
  const top = Math.max(6, long("h"));
  const r = right ? DATUM_SIDE : 2;
  const w = MARK_ROOM.r - MARK_ROOM.x - left - r;
  const k = Math.min(w / view.w, (footOf(pg) - MARK_ROOM.y - top) / view.h);
  const across = edgeFigures(pg.runs ?? [], k, "h", view.x, { lo: 1.6, hi: view.w * k + 1 });
  const down = edgeFigures(pg.runs ?? [], k, "v", view.y, { lo: 0.8, hi: view.h * k + 1 });
  return { x: MARK_ROOM.x + left + (w - view.w * k) / 2, y: MARK_ROOM.y + top, k, view, across, down };
}

/** What's round a piece with a list beside it (v0.9 E905): its datum, where anything on the page is measured from it, and the figures of `far` mm each way. */
export const roundOf = (pg: Pick<PackPage, "datum" | "runs">, far: { h: number; v: number }): { left: number; top: number; right: number } =>
  pg.datum ? { left: Math.max(pg.datum === "right" ? 0 : DATUM_SIDE, far.v), top: Math.max(6, far.h), right: pg.datum === "right" ? DATUM_SIDE : 0 } : { left: 0, top: 0, right: 0 };
/**
 * A piece's drawing with a list beside it (v0.9 E905): from `x0` across to the page's edge, as large as that takes, with
 * what's round it (its datum, and any figures) in `round`, mm.
 */
export function plainFrame(area: { w: number; h: number }, x0: number, round: { left?: number; top?: number; right?: number } = {}): { x: number; y: number; k: number } {
  const { left = 0, top = 0, right = 0 } = round;
  const y = TOP - 2 + top;
  const r = MARK_ROOM.r - right;
  const k = Math.min((r - x0 - left) / area.w, (BOTTOM - y) / area.h);
  return { x: r - area.w * k, y, k };
}

/**
 * A piece's marks with a hole that looks like the rest and isn't saying its size (v0.9 E906): of two sizes near enough to
 * be mistaken on the drawing, the ones there are fewer of say theirs by their letter, *AV Ø22.5* among the Ø22.3s.
 */
export function oddSizes(marks: readonly PackMark[]): PackMark[] {
  const n = new Map<number, number>();
  for (const m of marks) if (m.kind === "hole" && m.d) n.set(m.d, (n.get(m.d) ?? 0) + 1);
  const odd = (d: number) => [...n].some(([e, many]) => e !== d && Math.abs(e - d) < Math.max(1.5, 0.4 * d) && many > n.get(d)!);
  return marks.map((m) => (m.letter && m.kind === "hole" && m.d && odd(m.d) ? { ...m, letter: `${m.letter} Ø${m.d}` } : m));
}

// ---------------------------------------------------------------------------
// Where each letter's written (v0.9 E171)

export const LETTER_T = 2.4;
/** How much of the page a mark takes as it's drawn, mm from its point. */
export function markBox(m: PackMark, k: number): Box {
  if (m.kind === "rect" || m.kind === "oval") return { x: 0, y: 0, w: m.w! * k, h: m.h! * k };
  if (m.kind === "corner") return m.corner === "tl" ? { x: 0, y: 0, w: 3, h: 3 } : { x: -3, y: -3, w: 3, h: 3 };
  const r = m.kind === "hole" ? Math.max(1.2, (m.d ?? 2) / 2 * k) : m.kind === "shaft" ? 2.4 : m.kind === "unset" ? 2 : 1.4;
  return { x: -r, y: -r, w: 2 * r, h: 2 * r };
}
interface LetterPlace {
  letter: string;
  /** Its middle, mm from the piece's (or the part's) corner on the page. */
  at: Point;
  /** Too far from its mark to be plainly its: a line to it. */
  to?: Point;
}
const over = (a: Box, b: Box, gap: number) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;

/**
 * Each lettered mark's letter beside it (v0.9 E171): under it first, in line with its neighbours', then round it, then
 * further out with a line to it; touching no other mark, letter or edge. A cut-out's goes inside it. Wherever there's
 * room it's plainly its own (v0.9 E906): of two holes close together each has its letter on its outer side.
 */
export function placeLetters(marks: PackMark[], k: number, view: Box, keep: Box[] = []): LetterPlace[] {
  const boxAt = (m: PackMark): Box => {
    const b = markBox(m, k);
    return { x: (m.x - view.x) * k + b.x, y: (m.y - view.y) * k + b.y, w: b.w, h: b.h };
  };
  const named = marks.filter((m) => m.letter);
  // A cut-out is its outline, not what's in it.
  const solid = (m: PackMark): Box[] => {
    const b = boxAt(m);
    if (m.kind !== "rect" && m.kind !== "oval") return [b];
    return [{ ...b, h: 0.2 }, { ...b, y: b.y + b.h, h: 0.2 }, { ...b, w: 0.2 }, { ...b, x: b.x + b.w, w: 0.2 }];
  };
  const theirs = named.flatMap(solid);
  const others = marks.filter((m) => !m.letter).flatMap(solid);
  const out: LetterPlace[] = [];
  const done: Box[] = [];
  const [W, H] = [view.w * k, view.h * k];
  const h = LETTER_T * 0.74;
  for (const m of named) {
    const w = textWidth(m.letter!, LETTER_T) * 1.08;
    const b = boxAt(m);
    const c: Point = [b.x + b.w / 2, b.y + b.h / 2];
    const p: Point = [(m.x - view.x) * k, (m.y - view.y) * k];
    const places: { at: Point; far: boolean }[] = m.kind === "rect" || m.kind === "oval" ? [{ at: c, far: false }] : [];
    for (const g of [0.35, 1.6, 3.2, 4.8, 6.4]) {
      const [dx, dy] = [b.w / 2 + w / 2 + g, b.h / 2 + h / 2 + g];
      const [nx, ny] = [b.w / 2 + w * 0.3 + g, b.h / 2 + h * 0.3 + g];
      for (const [x, y] of [[0, dy], [0, -dy], [nx, ny], [nx, -ny], [-nx, ny], [-nx, -ny], [dx, 0], [-dx, 0], [w * 0.5, dy], [-w * 0.5, dy], [w * 0.5, -dy], [-w * 0.5, -dy]] as Point[]) places.push({ at: [c[0] + x, c[1] + y], far: g > 0.35 });
    }
    const boxOf = (at: Point): Box => ({ x: at[0] - w / 2, y: at[1] - h / 2, w, h });
    const inside = (q: Box) => q.x >= 0.3 && q.y >= 0.3 && q.x + q.w <= W - 0.3 && q.y + q.h <= H - 0.3;
    const free = (q: Box) => !theirs.some((o) => over(q, o, 0.1)) && !done.some((o) => over(q, o, 0.4));
    const boxes = places.map((q) => ({ ...q, box: boxOf(q.at) }));
    // Its own hole nearer the letter than any other by a third; and one of two side by side has it on its outer side.
    const off = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const near = named.filter((o) => o !== m && o.kind !== "rect" && o.kind !== "oval").map((o): Point => [(o.x - view.x) * k, (o.y - view.y) * k]).filter((o) => off(o, p) < 12);
    const beside = near.filter((o) => Math.abs(o[1] - p[1]) < 1.4 && Math.abs(o[0] - p[0]) < w + 2.4);
    const [right, left] = [beside.some((o) => o[0] > p[0]), beside.some((o) => o[0] < p[0])];
    const plain = (at: Point) => near.every((o) => off(at, o) > 1.33 * off(at, p)) && (right === left || (Math.abs(at[1] - c[1]) < 0.01 && (right ? at[0] < c[0] : at[0] > c[0])));
    const got =
      boxes.find((q) => !q.far && plain(q.at) && inside(q.box) && free(q.box) && ![...others, ...keep].some((o) => over(q.box, o, 0.1))) ??
      boxes.find((q) => inside(q.box) && free(q.box) && ![...others, ...keep].some((o) => over(q.box, o, 0.1))) ??
      boxes.find((q) => inside(q.box) && free(q.box)) ??
      boxes.find((q) => free(q.box)) ??
      boxes[0]!;
    done.push(got.box);
    out.push({ letter: m.letter!, at: got.at, ...(got.far ? { to: p } : {}) });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Where on the panel a page is (v0.9 E172)

/** The panel's outline from the front, in its mm, this page's piece marked in it. */
export interface PackWhere {
  w: number;
  h: number;
  /** Its compartments, or its doors where the page is of one: each with its name where there's more than one. */
  cells: (Box & { name: string; on: boolean; /** A door's: the side its hinges are, as the page sees it. */ hinge?: "left" | "right" })[];
  /** The piece's name, written on it or under it (v0.9 E239): *BACKPLATE C1*, *INSIDE THE DOOR*, *LEFT SIDE*. */
  word: string;
  /** What it's drawn as: a plate set in from the enclosure's edge, a door with its handle and hinges, or neither. */
  look: "plate" | "door" | "side";
  /** The part of the piece the page has, where it's split. */
  part?: Box;
  /** A side, the top or the bottom: a strip beside the outline. */
  strip?: "left" | "right" | "top" | "bottom";
  /** An internal wall, and the side of it the page is of. */
  wall?: { upright: boolean; at: number; from: number; to: number; face: "left" | "right" | "above" | "below" };
}
export function whereOf(project: Project, page: Page, cell?: Box, part?: Box): PackWhere {
  const view = page.ga!.view;
  const own = gaSize(project, page);
  const box = project.panel;
  const door = view === "door-front" || view === "door-back";
  const look = door ? ("door" as const) : view === "backplate" ? ("plate" as const) : ("side" as const);
  const called = (name: string) => [PIECE_WORDS[view as keyof typeof PIECE_WORDS] ?? "", name].filter(Boolean).join(" ").toUpperCase();
  // A layout held by itself, with no panel round it: its own outline.
  if (!page.surface || !box) return { w: own.w, h: own.h, cells: [{ x: 0, y: 0, w: own.w, h: own.h, name: "", on: !part }], word: called(""), look, ...(part ? { part } : {}) };
  const size = { w: box.w, h: box.h };
  if (door) {
    const front = panelFront(project);
    // Inside the door everything's the other way round, its hinges too (v0.9 E239).
    const back = view === "door-back";
    const panes = (front ? doorPanes(front) : []).map((p) => (back ? { ...p, x: box.w - p.x - p.w, hinge: p.hinge === "left" ? ("right" as const) : ("left" as const) } : p));
    const is = (p: Box) => !cell || (Math.abs(p.x - cell.x) < 1 && Math.abs(p.y - cell.y) < 1);
    const at = cell ?? { x: 0, y: 0, ...size };
    const only = panes.filter(is).length === 1 ? panes.findIndex(is) : -1;
    // A door's leaves by number, its doors by where they are, as its steps have them.
    const nameAt = (i: number) => (panes.length < 2 ? "" : front!.ga!.doors?.length ? paneName(panes[i]!) : `Leaf ${i + 1}`);
    return {
      ...size,
      cells: panes.map((p, i) => ({ x: p.x, y: p.y, w: p.w, h: p.h, name: nameAt(i), on: is(p) && !part, hinge: p.hinge })),
      word: called(only < 0 ? "" : nameAt(only)),
      look,
      ...(part ? { part: { x: at.x + part.x, y: at.y + part.y, w: part.w, h: part.h } } : {}),
    };
  }
  const names = plateNames(project);
  const cells = panelPlates(project).map((p) => ({ ...plateCell(p), name: names.get(p.id) ?? "", on: p === page && !part }));
  if (!isWallView(view)) {
    // A part is in the plate's mm, the plate in the middle of its compartment.
    const c = plateCell(page);
    const at = plateRect(page.ga!, project.panel);
    return { ...size, cells, word: called(names.get(page.id) ?? ""), look, ...(part ? { part: { x: c.x + at.x + part.x, y: c.y + at.y + part.y, w: part.w, h: part.h } } : {}) };
  }
  const wall = box.walls?.find((w) => w.id === page.ga!.wall?.id);
  if (view === "wall") return { ...size, cells, word: called((page.title || "Internal wall").replace(": ", ", ")), look, ...(wall ? { wall: { upright: wall.upright, at: wall.at, from: wall.from, to: wall.to, face: page.ga!.wall!.face } } : {}) };
  return { ...size, cells, word: called(""), look, strip: ({ "side-left": "left", "side-right": "right", top: "top", bottom: "bottom" } as const)[view as "top"] };
}

/** What each surface is called on its small picture (v0.9 E239). */
const PIECE_WORDS = { backplate: "Backplate", "door-front": "Door", "door-back": "Inside the door", "side-left": "Left side", "side-right": "Right side", top: "Top", bottom: "Bottom", wall: "" };
/** How far in a plate's drawn from the enclosure's edge, mm on the page, whatever its size; and what's cut off its corners. */
export const WHERE_IN = 1.5;
export const WHERE_CUT = 0.8;

/**
 * Its picture on the page (v0.9 E239), from its top left corner in mm: its scale, and the piece's name, on the piece where
 * it's the one thing filled in and the name fits, on two lines or three if need be, and under the picture where it isn't.
 */
export function wherePlace(w: PackWhere): { k: number; w: number; h: number; on?: { x: number; y: number; lines: string[] }; under?: string } {
  const k = Math.min((PACK_WHERE.w - 8) / w.w, (PACK_WHERE.h - 8) / w.h);
  const size = { k, w: w.w * k, h: w.h * k };
  const c = w.cells.length === 1 && w.cells[0]!.on ? w.cells[0]! : undefined;
  if (!c || w.look === "side") return { ...size, under: w.word };
  const room = c.w * k - 2 * (w.look === "plate" ? WHERE_IN + 0.8 : 3);
  const lines = wrapWords(w.word, room);
  if (lines.some((l) => textWidth(l, PACK_T) > room) || lines.length * PACK_LINE > c.h * k - 4) return { ...size, under: w.word };
  return { ...size, on: { x: (c.x + c.w / 2) * k, y: (c.y + c.h / 2) * k - ((lines.length - 1) / 2) * PACK_LINE + PACK_T * 0.36, lines } };
}
/** Which edge of a side, the top, the bottom or an internal wall is at the panel's front, as it's drawn (v0.9 E172); none for the rest. */
export function frontEdge(page: Page): "left" | "right" | "top" | "bottom" | undefined {
  const { view, wall } = page.ga!;
  if (!isWallView(view)) return undefined;
  if (view === "top" || wall?.face === "above") return "bottom";
  if (view === "bottom" || wall?.face === "below") return "top";
  return view === "side-right" || wall?.face === "right" ? "left" : "right";
}

/** What's written on a piece before anything's marked (v0.9 E930), so nobody turns it round after: a square plate reads the same four ways up. */
export const writeFirst = (word: "TOP" | "FRONT"): string => `First, write ${word} along its ${word.toLowerCase()} edge`;
/** *TOP* or *FRONT* on a piece's drawing (v0.9 E172, E930), mm: how long the word is, how deep, and how far in from its edge. */
export const EDGE_WORD = { w: 10, h: 2.6, in: 1 } as const;
/**
 * Where *TOP* goes on a piece `w` page mm wide (v0.9 E930): inside its top edge, at the middle, or as near it as it's clear
 * of what's drawn there (`boxes`, in page mm from the piece's corner).
 */
export function topPlace(w: number, boxes: readonly Box[] = []): Box {
  const at = (mid: number): Box => ({ x: mid - EDGE_WORD.w / 2, y: EDGE_WORD.in, w: EDGE_WORD.w, h: EDGE_WORD.h });
  for (let off = 0; off <= w / 2 - EDGE_WORD.w / 2 - 1; off += 1) for (const s of off ? [-1, 1] : [1]) if (!boxes.some((b) => over(at(w / 2 + s * off), b, 0.3))) return at(w / 2 + s * off);
  return at(w / 2);
}

// ---------------------------------------------------------------------------
// What the marks and the short forms mean (v0.9 E173)

/** Each mark the pack draws, and what it means: (shorter) in the key of a page that has it, and on the page at the front, but for one that's another's there. */
export const PACK_MARKS = {
  hole: ["a hole to drill, at its centre", "a hole to drill, at its centre: its size is in the list"],
  line: ["the line to draw, ticked at each end", "a centre line to draw for a rail or trunking, past both its ends, ticked where it starts and stops: the piece is laid on it"],
  corner: ["a corner of what's screwed down", "a corner of what's screwed down: hold it to its corners, and mark through its own holes"],
  shaft: ["a door isolator's shaft", "a door isolator's shaft, carried across from its handle's hole: the body is centred on it"],
  rect: ["a cut-out, by its corners", "a cut-out, by its corners; the thin line round it is what covers it"],
  oval: ["an oval cut-out, by its end centres", "an oval cut-out, by the centres of its two ends: its width is in the list, and how it's cut is yours"],
  unset: ["a cut-out with no size set", "a cut-out with no size set yet: ask before cutting"],
  row: ["a row at even centres: see the list", "a row at even centres: the list says how many and how far apart"],
  light: ["on another page", "grey: marked, drilled or cut on another page"],
  datum: ["measure from this corner, always, in mm", "DATUM: every figure on the page is from this corner, in mm"],
  place: ["mm from this corner: to a label plate's nearest corner, and to the middle of the rest", ""],
  nearest: ["mm from this corner, to each plate's nearest corner", ""],
  middle: ["mm from this corner, to the middle of each", ""],
  edges: ["in mm from its top and left edges, not its cut corner", "a backplate's DATUM: measured from its top and left edges, in mm, not from its cut corner"],
  top: ["", "TOP: the piece's top edge, as the panel stands: written on the steel before anything's marked"],
  front: ["the edge at the panel's front", "FRONT: the edge of a side, the top, the bottom or a wall that's at the panel's front"],
  now: ["fitted in this step", "fitted in this step, with its number in the step's list"],
  fitted: ["fitted already", "fitted already"],
  trunking: ["trunking", "trunking"],
  rail: ["DIN rail", "DIN rail"],
  next: ["fitted next", "fitted in a step still to come: its room is left"],
  up: ["the part's top", "the part's top, as it's fitted"],
  fixing: ["a fixing, through its own hole", "a pan assembly's fixing, through its own hole"],
  phole: ["a plate's fixing hole", "a label plate's fixing hole"],
  stuck: ["stuck on: no holes", "a label plate stuck on: no holes"],
  where: ["", "Where you are: the panel from the front, this page's piece filled in"],
} as const;
export type PackGlyph = keyof typeof PACK_MARKS;

/** A short form, written as it is, and what it means. */
export interface ShortForm {
  short: string;
  says: string;
}
const CHECK: ShortForm = { short: "(127)", says: "the same mark from the opposite edge: a check" };
const CL: ShortForm = { short: "CL", says: "centre line: halfway across or down" };

/** The page at the pack's front: every mark, and every short form this panel's pack uses. */
export function packLegend(project: Project): { marks: PackGlyph[]; forms: ShortForm[] } {
  const surfaces = project.pages.filter((p) => p.ga);
  const items = surfaces.flatMap((p) => p.gaItems ?? []);
  const named = [...plateNames(project).values()].filter(Boolean);
  const front = panelFront(project);
  const doors = front ? doorPanes(front) : [];
  return {
    marks: (Object.keys(PACK_MARKS) as PackGlyph[]).filter((g) => PACK_MARKS[g][1]),
    forms: [
      { short: "A, B, … AA", says: "a mark's letter, the same on its marking out and its drilling; no I or O, which read as 1 and 0" },
      { short: "(127)", says: "after a figure, the same mark from the opposite edge: a check, so a misread shows before a hole is made" },
      { short: "CL", says: "centre line: halfway across, or halfway down" },
      { short: "Ø22.3", says: "a round hole's diameter, mm" },
      { short: "92 × 92", says: "width by height, mm" },
      ...(items.some((it) => it.kind === "label") ? [{ short: "LP3", says: "label plate 3" }] : []),
      ...(named.length || doors.length > 1 ? [{ short: "C1, C1:R2", says: "a compartment or a door: its column from the left, and its row from the top where its column has more than one" }] : []),
      ...(project.panel?.walls?.length ? [{ short: "C1|C2", says: "the internal wall between C1 and C2" }] : []),
      ...(items.some((it) => it.kind === "assembly") ? [{ short: "PAN1", says: "a pan assembly" }, { short: "1L1, 2TP", says: "its way 1 on line 1; its way 2 across all three lines" }] : []),
      ...(items.some((it) => it.kind === "earthbar") ? [{ short: "M5", says: "an earth bar's screws" }] : []),
      { short: "Rail 3", says: "a piece by its number in *Cut to length*" },
      { short: "Q10-16", says: "a part's tag, as on the drawings" },
    ],
  };
}

/** The key on a page (v0.9 E173): the marks and short forms that are on it, in the order they're listed at the front. */
export function pageKey(pg: PackPage): { marks: PackGlyph[]; forms: ShortForm[] } {
  const has = new Set<PackGlyph>();
  if (pg.drawn) {
    // Marking out rail, trunking and what's screwed down (v0.9 E242), with any holes it has on the same page.
    if (pg.drawn.lines.length) has.add("line");
    if (pg.drawn.outlines.length) has.add("corner");
    for (const m of pg.marks ?? []) has.add(m.kind);
    if (!pg.area?.cut) has.add("datum");
  } else if (pg.rail) {
    // A rail's page (v0.9 E241) says everything in words.
  } else if (pg.fitRuns) {
    for (const it of pg.items) if (it.heavy && (it.kind === "trunking" || it.kind === "rail")) has.add(it.kind);
    if (pg.items.some((it) => it.next !== undefined)) has.add("next");
    if (pg.items.some((it) => !it.heavy && it.next === undefined)) has.add("fitted");
  } else if (pg.fit) {
    // A piece fitted whole (v0.9 E905): what's on it is by its letter in the list.
    const plates = pg.fit.lines.filter((l) => /^LP/.test(l.line.row.mark)).length;
    has.add(!plates ? "middle" : plates < pg.fit.lines.length ? "place" : "nearest");
    for (const it of pg.items) if (!it.heavy || it.holes?.length || it.stuck) has.add(it.next !== undefined ? "next" : !it.heavy ? "fitted" : it.stuck ? "stuck" : "phole");
  } else if (pg.drill) {
    for (const m of pg.marks!) has.add(m.heavy ? m.kind : "light");
    if (pg.runs) has.add(pg.area?.cut ? "edges" : "datum");
  } else if (pg.marks) {
    for (const m of pg.marks) has.add(m.letter ? m.kind : "light");
    if (pg.centres?.length) has.add("row");
    has.add(pg.area?.cut ? "edges" : "datum");
  } else {
    for (const it of pg.items) {
      if (!it.heavy) has.add("fitted");
      if (it.heavy && (it.kind === "device" || it.kind === "assembly")) has.add("up");
      if (it.fixings?.length) has.add("fixing");
      if (it.holes?.length) has.add("phole");
      if (it.stuck) has.add("stuck");
    }
    if (pg.runs) has.add(pg.area?.cut ? "edges" : "datum");
  }
  if (pg.front) has.add("front");
  const forms: ShortForm[] = [];
  if ((pg.marks && !pg.drill) || pg.runs) forms.push(CHECK);
  // Halfway across or down: in a figure round the edge, or in the list where its figures are all in its rows (v0.9 E242).
  if (pg.marks && (pg.runs?.some((r) => r.note?.split(", ").includes("CL")) || pg.list?.some((r) => r.lines.some((l) => / CL$/.test(l.across ?? "") || / CL$/.test(l.down ?? ""))))) forms.push(CL);
  return { marks: (Object.keys(PACK_MARKS) as PackGlyph[]).filter((g) => has.has(g)), forms };
}

/** A key beside *Where you are* or under it (v0.9 E905), mm: where its words start, its heading, a line of them and the gap after each mark's. */
export const SIDE_KEY = { words: 8, head: 5, line: 2.9, gap: 0.9 } as const;
/** It laid out from the top down, `w` wide: each mark or short form with its words at its right, how far down, and what it all takes. */
export function sideKey(key: { marks: PackGlyph[]; forms: ShortForm[] }, w: number): { rows: { g?: PackGlyph; short: string; lines: string[]; y: number }[]; tall: number } {
  let y: number = SIDE_KEY.head;
  const row = (words: string, by: { g?: PackGlyph; short: string }) => {
    const q = { ...by, lines: wrapWords(words, w - SIDE_KEY.words), y };
    y += q.lines.length * SIDE_KEY.line + SIDE_KEY.gap;
    return q;
  };
  const rows = [...key.marks.map((g) => row(PACK_MARKS[g][0], { g, short: "" })), ...key.forms.map((f) => row(f.says, { short: f.short }))];
  return { rows, tall: rows.length ? y : 0 };
}

// ---------------------------------------------------------------------------
// Marking out and fitting rail and trunking (v0.9 E242)

/** A page with a wide list (v0.9 E242): the list at its left, *Where you are* and the legend beside it, the piece at its right, mm. */
export const WIDE = { x: 10, w: 129, side: 146, sideW: 27, left: 180, r: 287, y: 41, b: 194 } as const;
/** The piece on such a page: where its corner is, and its scale; with room at its right for its datum where that's there. */
export const wideFrame = (area: { w: number; h: number }, foot = BOTTOM, datum: "left" | "right" = "left"): { x: number; y: number; k: number } => {
  const r = WIDE.r - (datum === "right" ? DATUM_SIDE - 3 : 0);
  const k = Math.min((r - WIDE.left) / area.w, (foot - (BOTTOM - WIDE.b) - WIDE.y) / area.h);
  return { x: r - area.w * k, y: WIDE.y, k };
};
/** A number's circle on such a page, mm. */
export const RUN_NO_R = 2.5;
/**
 * Where each piece's number goes (v0.9 E242): on it, at its middle, or along it where another's is there already or
 * another piece crosses it. One too short for its number between its ticks has it off its side, with a leader to its
 * middle (`to`). In the steel's mm, at `k` page mm a mm.
 */
export function runNumbers(runs: { no: number; up: boolean; box: Box }[], k: number): Map<number, { at: [number, number]; to?: [number, number] }> {
  const out = new Map<number, { at: [number, number]; to?: [number, number] }>();
  const r = (RUN_NO_R + 0.3) / k;
  const short = (q: { up: boolean; box: Box }) => (q.up ? q.box.h : q.box.w) < 2 * r + 2 / k;
  const hits = (p: [number, number], b: Box) => p[0] + r > b.x && p[0] - r < b.x + b.w && p[1] + r > b.y && p[1] - r < b.y + b.h;
  // Those that go on their pieces first, so the rest keep clear of them.
  for (const q of [...runs.filter((o) => !short(o)), ...runs.filter(short)]) {
    const mid: [number, number] = [q.box.x + q.box.w / 2, q.box.y + q.box.h / 2];
    const at = (t: number): [number, number] => (q.up ? [mid[0], q.box.y + q.box.h * t] : [q.box.x + q.box.w * t, mid[1]]);
    const apart = (p: [number, number]) => [...out.values()].every((o) => Math.hypot(o.at[0] - p[0], o.at[1] - p[1]) >= 2 * r);
    const clear = (p: [number, number]) => apart(p) && runs.every((o) => o === q || !hits(p, o.box));
    const spots = [0.5, 0.42, 0.58, 0.34, 0.66, 0.25, 0.75, 0.15, 0.85].map(at);
    const on = short(q) ? undefined : (spots.find(clear) ?? spots.find(apart));
    if (on) {
      out.set(q.no, { at: on });
      continue;
    }
    // Off its side, the nearest place that's clear: below or right first, along a little where that's taken.
    const out1 = (q.up ? q.box.w : q.box.h) / 2 + r + 0.6 / k;
    const off = [0, 1, 2]
      .flatMap((far) => [1, -1].flatMap((side) => [0, 1, -1, 2, -2, 3, -3].map((i) => ({ along: i * r, away: side * (out1 + far * 2 * r) }))))
      .map((o) => (q.up ? [mid[0] + o.away, mid[1] + o.along] : [mid[0] + o.along, mid[1] + o.away]) as [number, number])
      .sort((a, b) => Math.hypot(a[0] - mid[0], a[1] - mid[1]) - Math.hypot(b[0] - mid[0], b[1] - mid[1]))
      .find(clear);
    out.set(q.no, off ? { at: off, to: mid } : { at: spots[0]! });
  }
  return out;
}

// ---------------------------------------------------------------------------
// What goes on a rail (v0.9 E238, E241)

/** A rail's page: its list from the left, *Where you are* and the plate beside it, the rail along the foot, mm. */
export const RAIL_PAGE = { x: 10, side: 182, plate: { x: 231, y: 36, w: 56, h: 77 }, foot: { x: 10, w: 277, y: 129, h: 39, title: 116 }, fig: 2.6, tag: 1.8, no: 2.6 } as const;
/** A part on the rail along the foot: its box, its number's place and its tag's, read up it (`up`) where it's too narrow across. */
interface RailBox {
  part: PackRailPart;
  box: Box;
  no: { x: number; y: number; size: number; up: boolean };
  tag: { x: number; y: number; w: number; h: number; up: boolean };
  /** The one above it (v0.9 E253), over everything on the rail. */
  second?: { x: number; y: number; w: number; h: number; up: boolean };
  /** Its figure from the rail's end: under its left edge, a row further down where the one before is in its way. */
  fig?: { x: number; y: number; level: number; text: string };
}
/**
 * The rail drawn along a page's foot (v0.9 E238), everything on it at its place: as large as the page's width and the
 * band's height take, never more than half size. Its figures are staggered as a dimension's are, none on another.
 */
export function railDrawn(rail: PackRail, band: { x: number; w: number; y: number; h: number } = RAIL_PAGE.foot): { k: number; rail: Box; parts: RailBox[]; low: number; levels: number } {
  const over = Math.max(17.5, ...rail.parts.map((q) => q.up));
  const under = Math.max(17.5, ...rail.parts.map((q) => q.h - q.up));
  const k = Math.min(0.5, band.w / rail.long, band.h / (over + under));
  const mid = band.y + over * k;
  const low = mid + under * k;
  const ends: number[] = [];
  const parts = rail.parts.map((part): RailBox => {
    const box = { x: band.x + part.at * k, y: mid - part.up * k, w: part.w * k, h: part.h * k };
    const cx = box.x + box.w / 2;
    const long = textWidth(part.tag, RAIL_PAGE.tag) + 1;
    const tagUp = long > box.w - 0.4;
    const tag = { x: cx, y: box.y + 0.8, w: tagUp ? Math.min(2.6, Math.max(box.w - 0.3, 0.6)) : long, h: tagUp ? long : 2.6, up: tagUp };
    const size = Math.min(RAIL_PAGE.no, Math.max(RAIL_PAGE.tag, box.w * 0.72));
    const noUp = textWidth(String(part.no), size) > box.w - 0.4;
    // Clear under its tag, on the rail where there's room.
    const y = Math.max(box.y + box.h / 2, tag.y + tag.h + (noUp ? textWidth(String(part.no), size) / 2 : size / 2) + 0.4);
    let fig: RailBox["fig"];
    if (part.here && part.from !== undefined) {
      const text = String(part.from);
      const half = textWidth(text, RAIL_PAGE.fig) / 2 + 0.4;
      let level = 0;
      while ((ends[level] ?? -Infinity) > box.x - half) level++;
      ends[level] = box.x + half;
      fig = { x: box.x, y: low + 4.2 + level * 3.3, level, text };
    }
    const second = rail.second && !part.strip && part.tag ? { second: { ...tag, y: mid - over * k - 0.9 - tag.h } } : {};
    return { part, box, no: { x: cx, y, size, up: noUp }, tag, ...second, ...(fig ? { fig } : {}) };
  });
  return { k, rail: { x: band.x, y: mid - 17.5 * k, w: rail.long * k, h: 35 * k }, parts, low, levels: Math.max(1, ends.length) };
}
/** How far down a page a rail's picture can go (v0.9 E907), mm: its figures, and its end's note under them, stay over the foot. */
export function railRoom(rail: PackRail): number {
  const r = railDrawn({ ...rail, parts: rail.parts.map((q) => ({ ...q, here: true })) });
  return Math.max(0, BOTTOM - 0.8 - (r.low + 4.2 + r.levels * 3.3));
}
