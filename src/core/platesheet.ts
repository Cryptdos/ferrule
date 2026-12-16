/**
 * *Export label plates…* (v0.8 E4): the pages an engraver gets, laid out, pure, in page millimetres. A4 landscape; a
 * head and foot on every page as the set's (project, panel, drawing ref., issue, serial number); the schedule first,
 * a row a plate, never merged; then each plate's drawing, several to a page, at the largest scale that fits and never
 * over 1:1, stated beside its tag, its outline, cut-outs and fixing holes dimensioned from its top left corner.
 */
import type { PlateToMake } from "./platemake";
import { cutoutsText, engravingText, heightsText } from "./platemake";
import { textWidth } from "./textwidth";

export const PLATES_PAGE = { w: 297, h: 210 };
const M = 10;
/** Where the content starts under the head, and ends over the foot. */
export const PLATES_TOP = 30;
/** Down to the border's margin (v0.8 E385): the set's details are in the head, with no title block at the foot. */
export const PLATES_BOTTOM = PLATES_PAGE.h - 10;
/** The scales a plate is drawn at, the largest that fits (§5 point 10): 1:1, 1:2, 1:5, 1:10. */
export const PLATE_SCALES = [1, 2, 5, 10] as const;

export const SCHEDULE_TEXT = 2.5;
const ROW_PAD = 1.4;
export const SCHEDULE_COLUMNS = [
  { key: "tag", label: "Tag", w: 20 },
  { key: "size", label: "Size, mm", w: 22 },
  { key: "colours", label: "Colours", w: 32 },
  { key: "engraving", label: "Engraving", w: 84 },
  { key: "heights", label: "Text height, mm", w: 30 },
  { key: "cutouts", label: "Cut-outs", w: 30 },
  { key: "fixing", label: "Fixing", w: 22 },
  { key: "where", label: "Where", w: 26 },
] as const;

export interface ScheduleRow {
  cells: string[][];
  h: number;
}
export interface PlateCell {
  plate: PlateToMake;
  /** 1 for 1:1, 2 for 1:2… */
  scale: number;
  /** The plate's top left corner on the page, mm. */
  x: number;
  y: number;
  /** How wide its drawing and the words round it are, mm: its tag and scale above, its notes under. */
  w: number;
}
export interface PlatesPage {
  schedule?: { y: number; rows: ScheduleRow[]; head: boolean };
  cells: PlateCell[];
}

/** A text onto lines no wider than `w` at `size`, broken at spaces (a word too long stays on its own line). */
export function wrap(text: string, w: number, size = SCHEDULE_TEXT): string[] {
  const out: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = out[out.length - 1];
    if (last !== undefined && textWidth(`${last} ${word}`, size) <= w) out[out.length - 1] = `${last} ${word}`;
    else out.push(word);
  }
  return out.length ? out : [""];
}

/** A plate's row in the schedule. */
export function scheduleRow(p: PlateToMake): ScheduleRow {
  const values = [p.tag, `${p.w} × ${p.h}`, p.colour.name, engravingText(p), heightsText(p), cutoutsText(p), p.fixing, p.where];
  const cells = values.map((v, i) => wrap(v, SCHEDULE_COLUMNS[i]!.w - 2 * ROW_PAD));
  const lines = Math.max(...cells.map((c) => c.length));
  return { cells, h: lines * SCHEDULE_TEXT * 1.3 + 2 * ROW_PAD };
}
export const SCHEDULE_HEAD_H = SCHEDULE_TEXT * 1.3 + 2 * ROW_PAD;

/** Room round a plate's drawing: its tag and scale and the ordinates above it, the ordinates left of it, its note under it. */
export const CELL = { left: 14, top: 14, right: 8, bottom: 12 };
export const NOTE_TEXT = 2.4;

/** The largest scale a plate fits at in the content area, never over 1:1. */
export function plateScale(p: Pick<PlateToMake, "w" | "h">): number {
  const maxW = PLATES_PAGE.w - 2 * M - CELL.left - CELL.right;
  const maxH = PLATES_BOTTOM - PLATES_TOP - CELL.top - CELL.bottom;
  return PLATE_SCALES.find((s) => p.w / s <= maxW && p.h / s <= maxH) ?? PLATE_SCALES[PLATE_SCALES.length - 1];
}

/** The pages: the schedule from the first, carried on where it's long; then the drawings, packed in rows. */
export function layoutPlates(plates: PlateToMake[]): PlatesPage[] {
  const pages: PlatesPage[] = [];
  let page: PlatesPage = { cells: [] };
  pages.push(page);
  let y = PLATES_TOP;
  // The schedule, its head on each page it's on.
  let rows: ScheduleRow[] = [];
  let top = y;
  for (const p of plates) {
    const row = scheduleRow(p);
    if (top + SCHEDULE_HEAD_H + rows.reduce((a, r) => a + r.h, 0) + row.h > PLATES_BOTTOM && rows.length) {
      page.schedule = { y: top, rows, head: true };
      page = { cells: [] };
      pages.push(page);
      rows = [];
      top = PLATES_TOP;
    }
    rows.push(row);
  }
  if (rows.length) page.schedule = { y: top, rows, head: true };
  // The drawings from a fresh page after the table (v0.9 E30): never started under it.
  if (page.schedule) {
    page = { cells: [] };
    pages.push(page);
  }
  y = PLATES_TOP;
  // The drawings, left to right, a row at a time.
  let x = M;
  let rowH = 0;
  for (const p of plates) {
    const s = plateScale(p);
    const inner = contentWidth(p, s);
    const cw = CELL.left + inner + CELL.right;
    const ch = CELL.top + p.h / s + CELL.bottom;
    if (x + cw > PLATES_PAGE.w - M && x > M) {
      x = M;
      y += rowH;
      rowH = 0;
    }
    if (y + ch > PLATES_BOTTOM) {
      page = { cells: [] };
      pages.push(page);
      x = M;
      y = PLATES_TOP;
      rowH = 0;
    }
    page.cells.push({ plate: p, scale: s, x: x + CELL.left, y: y + CELL.top, w: inner });
    x += cw;
    rowH = Math.max(rowH, ch);
  }
  return pages;
}

/** Its size line under its drawing (*240 × 60 mm · Yellow, black text · door front*). */
export const plateSizeNote = (p: PlateToMake): string => `${p.w} × ${p.h} mm · ${p.colour.name} · ${p.where}`;

/** The width its drawing takes with the words round it: never a note running into the next plate's. */
export function contentWidth(p: PlateToMake, s: number): number {
  return Math.max(p.w / s, textWidth(plateSizeNote(p), NOTE_TEXT), textWidth(plateNote(p), NOTE_TEXT), textWidth(p.tag, 3.5) + textWidth(scaleNote(s), NOTE_TEXT) + 4);
}

/** A scale as it's written beside a tag: *1:1*, *drawn 1:2*. */
export const scaleNote = (s: number): string => (s === 1 ? "1:1" : `drawn 1:${s}`);

/**
 * Its blocks of words (v0.8 E309), each by its middle, mm from the plate's top left: its own lines as one block, and
 * the captions in runs of lines one under another at the same middle. An engraver sets text by its centre.
 */
export function wordBlocks(p: PlateToMake): { x: number; y: number }[] {
  const mid = (t: PlateToMake["lines"][number]) => (t.anchor === "middle" ? t.at[0] : t.anchor === "start" ? t.at[0] + textWidth(t.text, t.mm) / 2 : t.at[0] - textWidth(t.text, t.mm) / 2);
  const runs: PlateToMake["lines"][] = [];
  if (p.lines.length) runs.push(p.lines);
  for (const c of p.captions) {
    const last = runs.length > (p.lines.length ? 1 : 0) ? runs[runs.length - 1]! : null;
    const prev = last?.[last.length - 1];
    if (last && prev && !c.angle && !prev.angle && Math.abs(mid(prev) - mid(c)) < 0.2 && Math.abs(c.at[1] - prev.at[1] - c.mm * 1.3) < 0.3) last.push(c);
    else runs.push([c]);
  }
  return runs.map((ls) => ({ x: (Math.min(...ls.map(mid)) + Math.max(...ls.map(mid))) / 2, y: (ls[0]!.at[1] + ls[ls.length - 1]!.at[1]) / 2 }));
}

/** Its words centred on it both ways (v0.8 E309): one block, at its middle. They carry no ticks; its note says *text centred*. */
export function textCentred(p: PlateToMake): boolean {
  const b = wordBlocks(p);
  return b.length === 1 && Math.abs(b[0]!.x - p.w / 2) < 0.15 && Math.abs(b[0]!.y - p.h / 2) < 0.15;
}

/** A plate's ordinates along its top and down its left, mm from its top left corner: its ends, its cut-outs' and holes' centres, and its words' middles (v0.8 E309). */
export function ordinates(p: PlateToMake): { xs: number[]; ys: number[] } {
  const r = (v: number) => Math.round(v * 10) / 10;
  const xs = new Set<number>([0, r(p.w)]);
  const ys = new Set<number>([0, r(p.h)]);
  if (!textCentred(p))
    for (const b of wordBlocks(p)) {
      xs.add(r(b.x));
      ys.add(r(b.y));
    }
  for (const c of p.cutouts) {
    xs.add(r(c.at[0]));
    ys.add(r(c.at[1]));
  }
  for (const h of p.holes.at) {
    xs.add(r(h[0]));
    ys.add(r(h[1]));
  }
  return { xs: [...xs].sort((a, b) => a - b), ys: [...ys].sort((a, b) => a - b) };
}

/** Where ordinates' figures go on the page: at their marks, pushed apart where two would touch (`gap` mm between). */
export function spread(at: number[], gap = 2.3): number[] {
  const out = [...at];
  for (let i = 1; i < out.length; i++) if (out[i]! - out[i - 1]! < gap) out[i] = out[i - 1]! + gap;
  // Pulled back where the last ran past its own mark, so the run stays centred on what it marks.
  const over = out.length ? out[out.length - 1]! - at[at.length - 1]! : 0;
  if (over > 0) for (let i = 0; i < out.length; i++) if (out[i]! !== at[i]) out[i] = out[i]! - over / 2;
  return out;
}

/** Its note under its drawing: its text heights, its symbol, its fixing (*text 10 and 7 mm · symbol, at the left · 2 fixing holes Ø4*). */
export function plateNote(p: PlateToMake): string {
  const heights = [...new Set(p.lines.map((l) => l.mm))];
  const parts: string[] = [];
  if (heights.length) parts.push(`text ${heights.join(" and ")} mm${textCentred(p) ? ", text centred" : ""}`);
  if (p.captions.length) parts.push(`captions ${[...new Set(p.captions.map((c) => c.mm))].join(" and ")} mm`);
  if (p.symbol) parts.push(`${p.symbol.name.toLowerCase()} ${Math.round(p.symbol.size)} high, at the left`);
  if (p.holes.at.length) parts.push(`${p.holes.at.length} fixing holes Ø${p.holes.d}, ${2 * p.holes.d} in`);
  else parts.push(p.fixing.toLowerCase());
  // Its text too big for it (v0.8 E373), listed with the plate.
  if (p.tooBig) parts.push(p.tooBig.toUpperCase());
  return parts.join(" · ");
}

/** The figure size on the export's drawings, mm on the page. */
export const DIM_TEXT = 1.9;
/** The centre mark's arm, mm on the page. */
export const CENTRE_ARM = 2;

/**
 * Where a cut-out's size is written (v0.8 E308), mm on the page from the drawing's top left: up and to the right of
 * the centre mark, clear of both its arms; inside the hole where it fits, else outside it on a short leader from its
 * edge at 45°. `at` is the cut-out's centre and `k` the drawing's scale (page mm a plate mm).
 */
/** A box on the drawing: left, top, width, height. */
export type DrawnBox = [number, number, number, number];

/**
 * Where a plate's engraving lies on its drawing at `k` (v0.9 E31): each line's and caption's box, a turned one by the
 * box round it turned, so a cut-out's size can be put clear of it.
 */
export function engravingBoxes(p: Pick<PlateToMake, "lines" | "captions">, k: number): DrawnBox[] {
  return [...p.lines, ...p.captions]
    .filter((t) => t.text.trim())
    .map((t) => {
      const w = textWidth(t.text, t.mm * k);
      const h = t.mm * k;
      const x0 = t.anchor === "start" ? 0 : t.anchor === "end" ? -w : -w / 2;
      const corners: [number, number][] = [[x0, -h / 2], [x0 + w, -h / 2], [x0, h / 2], [x0 + w, h / 2]];
      const a = ((t.angle ?? 0) * Math.PI) / 180;
      const pts = corners.map(([x, y]) => [t.at[0] * k + x * Math.cos(a) - y * Math.sin(a), t.at[1] * k + x * Math.sin(a) + y * Math.cos(a)] as const);
      const xs = pts.map((q) => q[0]);
      const ys = pts.map((q) => q[1]);
      return [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)] as DrawnBox;
    });
}

const overlaps = (a: DrawnBox, b: DrawnBox, pad = 0.3): boolean =>
  a[0] < b[0] + b[2] + pad && b[0] < a[0] + a[2] + pad && a[1] < b[1] + b[3] + pad && b[1] < a[1] + a[3] + pad;

/**
 * Where a cut-out's size goes (v0.8 E308, v0.9 E31): inside the hole, up and right of its centre mark, where it fits
 * and is clear of the engraving; else on a short leader from the hole's edge to one of its four corners, the first clear
 * of the engraving (up right, up left, down right, down left), then twice as far out; else up and right as before.
 * `avoid` is the engraving (`engravingBoxes`); with none it's placed as E308 placed it.
 */
export function cutoutLabel(
  c: { at: [number, number]; d?: number; w?: number; h?: number },
  k: number,
  text: string,
  avoid: DrawnBox[] = [],
): { x: number; y: number; leader?: [number, number, number, number] } {
  const cx = c.at[0] * k;
  const cy = c.at[1] * k;
  const tw = textWidth(text, DIM_TEXT);
  const clear = CENTRE_ARM + 0.5;
  // The text's box as drawn from its baseline start (x, y): DIM_TEXT tall, above the baseline.
  const box = (x: number, y: number): DrawnBox => [x, y - DIM_TEXT, tw, DIM_TEXT];
  const free = (b: DrawnBox) => !avoid.some((a) => overlaps(a, b));
  // The room up and right of the mark, inside the hole: a circle's at 45°, a rectangle's to its corner.
  const halfW = c.d ? (c.d * k) / 2 : ((c.w ?? 0) * k) / 2;
  const halfH = c.d ? (c.d * k) / 2 : ((c.h ?? 0) * k) / 2;
  const reach = c.d ? halfW * Math.SQRT1_2 : Math.min(halfW, halfH);
  const fitsIn = c.d ? Math.hypot(clear + tw, clear + DIM_TEXT) <= halfW - 0.3 : clear + tw <= halfW - 0.3 && clear + DIM_TEXT <= halfH - 0.3;
  if (fitsIn && free(box(cx + clear, cy - clear))) return { x: cx + clear, y: cy - clear };
  const tries: { x: number; y: number; leader: [number, number, number, number] }[] = [];
  for (const far of [2.2, 4.4])
    for (const [sx, sy] of [[1, -1], [-1, -1], [1, 1], [-1, 1]] as const) {
      const ex = cx + sx * reach;
      const ey = cy + sy * reach;
      const ox = ex + sx * far;
      const oy = ey + sy * far;
      // Its text away from the hole on that side: to the right of the leader's end going right, to its left going left.
      const x = sx > 0 ? ox + 0.4 : ox - 0.4 - tw;
      const y = sy < 0 ? oy - 0.3 : oy + DIM_TEXT + 0.3;
      tries.push({ x, y, leader: [ex, ey, ox, oy] });
    }
  return tries.find((t) => free(box(t.x, t.y))) ?? tries[0]!;
}
