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
export const PLATES_BOTTOM = PLATES_PAGE.h - 12;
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
  y = (page.schedule ? page.schedule.y + SCHEDULE_HEAD_H + page.schedule.rows.reduce((a, r) => a + r.h, 0) : PLATES_TOP) + 8;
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

/** A plate's ordinates along its top and down its left, mm from its top left corner: its ends, its cut-outs' and holes' centres. */
export function ordinates(p: PlateToMake): { xs: number[]; ys: number[] } {
  const r = (v: number) => Math.round(v * 10) / 10;
  const xs = new Set<number>([0, r(p.w)]);
  const ys = new Set<number>([0, r(p.h)]);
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
  if (heights.length) parts.push(`text ${heights.join(" and ")} mm`);
  if (p.captions.length) parts.push(`captions ${[...new Set(p.captions.map((c) => c.mm))].join(" and ")} mm`);
  if (p.symbol) parts.push(`${p.symbol.name.toLowerCase()} ${Math.round(p.symbol.size)} high, at the left`);
  if (p.holes.at.length) parts.push(`${p.holes.at.length} fixing holes Ø${p.holes.d}, ${2 * p.holes.d} in`);
  else parts.push(p.fixing.toLowerCase());
  return parts.join(" · ");
}
