/**
 * A strip's picture in the build pack (v0.9 E413, E486, E554), laid out once here for the page that draws it and
 * the core that pages its fitting list over it (v0.9 E571, E578): **its blocks at a third of full size** (v0.9 E571,
 * ruled 27 Dec 2026, 08:43), the same for every strip, at the next standard scale down only where a long strip won't fit
 * the band's width (*Scale 1:3* said in its corner); **each block's number written at 3 mm** up its leader, the numbers
 * its band is read by; its band as tall as its callouts, its blocks and what's under them take, never shrinking the
 * blocks. **Each number's line goes down to its block's marker** (v0.9 E909), on the side its markers are on. All in page
 * millimetres.
 */
import type { StripPic } from "./buildpack";
import { spread } from "./packpages";
import { noteCallouts, type NoteCall } from "./stripnums";
import { textWidth } from "./textwidth";

/** The scales a picture is drawn at (1:N), the first that fits its band's width (v0.9 E571). */
export const PIC_SCALES = [3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50] as const;
/** A callout's words' size (3 mm since v0.9 E571; 2 mm before), the room either side, a leader's least, a row's gap. */
export const PIC_CALL = { t: 3, gap: 0.9, lead: 2.5, row: 1.5 } as const;
/** A note for the builder under the strip (v0.9 E554): its words' size, a row's pitch, its leader's least. */
export const PIC_NOTE = { t: 2, row: 2.9, lead: 0.9 } as const;
/**
 * The band's parts, mm: room at its left for the strip's tag (v0.9 E413); its padding over everything; the gap under the
 * strip before what's under it; the scale's words in its bottom right corner (v0.9 E571) and their row.
 */
export const PIC_BAND = { tag: 20, pad: 1.5, under: 3, scale: 2.2, scaleRow: 3.6 } as const;
/**
 * The rail behind the strip (v0.9 E572, ruled 27 Dec 2026, 08:43): 35 mm across, to the picture's scale; a short stretch
 * of it past the strip's right end; at its left a stretch long enough for where the strip starts to be written over it
 * (`t` its words' size, `row` their pitch), broken off where the rest of the rail isn't drawn, an arrow from the break to
 * the strip's first piece. mm.
 */
export const PIC_RAIL = { across: 35, right: 8, least: 12, t: 2.4, row: 3, gap: 1 } as const;

/**
 * A strip's place on its rail (v0.9 E572), mm along it from its start (its left end, or its top where it's upright):
 * where its picture starts (`start`, its first piece's place), where its first piece that isn't a gap is (`from`, what
 * the builder measures to), and the rail's length.
 */
export interface StripRail {
  start: number;
  from: number;
  len: number;
  upright: boolean;
}

/** Where the strip starts on its rail, as its picture says it (v0.9 E572): *227 mm from* / *the rail's left end*. */
export function railWords(rail: { from: number; upright: boolean }): string[] {
  const end = rail.upright ? "the rail's top" : "the rail's left end";
  const mm = Math.round(rail.from * 10) / 10;
  return mm > 0 ? [`${mm} mm from`, end] : ["At", end];
}

/** Callouts on one side of a strip, over it or under it, fanned out onto rows (v0.9 E486, E909). */
export interface PicCalls {
  /**
   * Each number's block (`i`), where its line leaves the block (`from`) and where its words are (`x`), its row out from the
   * strip, its words and how long they are; where its line goes to on the block and where it leaves it (`LineOn`); its
   * note for the builder, carried on from it. One with no words is a block's with a note and no number.
   */
  items: ({ i: number; x: number; from: number; row: number; text: string; len: number; note?: string } & Omit<LineOn, "side">)[];
  /** Each row's start, mm out from the strip's edge; where the lines have come to their own numbers' places (`lead`), straight out as far as `clear`, past a partition plate's end. */
  rowAt: number[];
  lead: number;
  clear: number;
  /** The room they take, mm. */
  h: number;
}

/** A number's line on its block (v0.9 E909), mm from the strip's middle on its side: to just inside its marker (`to`), from the block's edge. */
interface LineOn {
  side: "field" | "panel";
  to?: number;
  edge: number;
}
/**
 * Where a piece's number's line goes (v0.9 E909, ruled 1 Jan 2027, 07:31: "Those terminal tags will need to go to where the
 * marker is located"): to its marker as it's drawn, on its strip's markers' side or, where a block's is only ever on the
 * other, on that; of a block's levels' the nearest the middle, so the line goes through each in the order its numbers
 * are written. A piece with no number: none, its line from its edge on `side`.
 */
function lineOn(q: StripPic, side: "field" | "panel"): LineOn {
  const marks = q.mark ? q.shapes.flatMap((s) => (s.t === "rect" && (s.role === "marker" || s.role === "group") ? [{ y: s.y, h: s.h, mid: s.y + s.h / 2 }] : [])) : [];
  const on = (w: number) => marks.filter((m) => m.mid * w > -0.05).sort((m, n) => Math.abs(m.mid) - Math.abs(n.mid))[0];
  const first = (q.mark ?? side) === "panel" ? 1 : -1;
  const way = marks.length && !on(first) ? -first : first;
  const m = on(way);
  const edge = Math.max(
    0,
    ...q.shapes.flatMap((s) => (s.t === "rect" ? [s.y, s.y + s.h] : s.t === "circle" ? [s.cy - s.r, s.cy + s.r] : s.t === "line" ? [s.y1, s.y2] : s.t === "poly" ? s.pts.map((p) => p[1]) : [])).map((y) => y * way),
  );
  return { side: way > 0 ? "panel" : "field", edge, ...(m ? { to: Math.max(0, (way > 0 ? m.y + m.h : -m.y) - 0.6) } : {}) };
}

/** How far a number may stand from its block along the strip, on one row, two, three or four, before the next is tried, mm. */
const NEAR = { 1: 7, 2: 6, 3: 6, 4: Infinity } as const;
const ROWS = [1, 2, 3, 4] as const;

/**
 * Its callouts on one side of the strip (v0.9 E486; either side since v0.9 E909): each block's number, and a bracket's the
 * strip's name where it carries its group marker (v0.9 E580), on the side its marker is (`turned` on its rail, the other
 * way up), written along the end of its line. **Fanned out in their order along the strip, so no line crosses another's or
 * another's number** (v0.9 E909): on one row where that keeps each by its own block, else on two or more, each row's lines
 * between the numbers of the rows before it. Under the strip, a block with a note and no number takes its place among them.
 */
export function picCallouts(pic: readonly StripPic[], turned: boolean, xs: readonly (number | undefined)[], k: number, under = false, room: { lo?: number; hi?: number; clear?: number } = {}): PicCalls {
  const here = under !== turned ? "panel" : "field";
  const raw = pic.flatMap((q, i) => {
    if (xs[i] === undefined || (!q.callout && !(under && q.note))) return [];
    const { side, ...on } = lineOn(q, here);
    return side === here ? [{ i, from: xs[i]! + (q.w * k) / 2, text: q.callout ?? "", ...(q.note ? { note: q.note } : {}), ...on }] : [];
  });
  const pitch = PIC_CALL.t + PIC_CALL.gap;
  const at = (rows: number) => spread(raw.map((c) => c.from), pitch / rows, room.lo, room.hi);
  const n = ROWS.find((r) => at(r).every((x, m) => Math.abs(x - raw[m]!.from) <= NEAR[r]))!;
  const last: number[] = [];
  const items = at(n).map((x, m) => {
    let row = 0;
    while (last[row] !== undefined && x - last[row]! < pitch - 1e-6) row++;
    last[row] = x;
    return { ...raw[m]!, x, row, len: raw[m]!.text ? textWidth(raw[m]!.text, PIC_CALL.t) : 0 };
  });
  // Its lines slant only as far as the first row, longer where they've further to go, so they're read apart.
  const clear = room.clear ?? 0;
  const lead = clear + Math.max(PIC_CALL.lead, ...items.map((c) => Math.abs(c.x - c.from) * 0.6));
  const rows = items.length ? Math.max(...items.map((c) => c.row)) + 1 : 0;
  const rowAt: number[] = [];
  let out = lead;
  for (let r = 0; r < rows; r++) {
    rowAt.push(out);
    const long = Math.max(0, ...items.filter((c) => c.row === r).map((c) => c.len));
    out += long ? long + PIC_CALL.row : 0;
  }
  return { items, rowAt, lead, clear, h: rows ? out : 0 };
}

/** The notes for the builder on one side of a strip (v0.9 E554), each carried on from its number (v0.9 E909), by their pieces. */
export interface PicNotes {
  items: NoteCall[];
  rows: number;
  h: number;
}
const picNotes = (pic: readonly StripPic[], calls: PicCalls, room: { left: number; right: number }): PicNotes => {
  const of = new Map(calls.items.map((c) => [c.i, c]));
  const laid = noteCallouts(pic.map((_, i) => ({ w: 0, ...(of.get(i)?.note ? { note: of.get(i)!.note! } : {}) })), pic.map((_, i) => of.get(i)?.x), 1, room, PIC_NOTE.t, textWidth);
  return { ...laid, h: laid.rows ? PIC_NOTE.lead + laid.rows * PIC_NOTE.row : 0 };
};

/** A strip's picture laid out in its band: where each piece starts, its scale, and what's over and under it. */
export interface PicLayout {
  /** Its scale's N, 1:N (v0.9 E571), and the scale itself. */
  n: number;
  k: number;
  /** Where each pictured piece starts along the band, and the strip's length on the page. */
  xs: number[];
  w: number;
  /** Its tallest piece (but a partition, which stands proud), in its own mm. */
  tall: number;
  /** Its numbers over it and under it, each on its markers' side (v0.9 E909), and its notes on from them. */
  co: PicCalls;
  cu: PicCalls;
  no: PicNotes;
  nu: PicNotes;
  /** From the band's top to the strip's top, and from the strip's foot to the band's foot; the band's height. */
  over: number;
  under: number;
  h: number;
  /**
   * The rail behind it (v0.9 E572), where it has one: from `x0` to `x1` along the band; broken off at its left where it
   * goes on past what's drawn (`breakLeft`), and at its right (`breakRight`); where the strip starts written over its left
   * stretch (`words`, its last line nearest the rail), and the arrow from the break to the strip's first piece (`to`).
   */
  rail?: { x0: number; x1: number; breakLeft: boolean; breakRight: boolean; words: string[]; to: number; across: number };
}

/**
 * Its picture laid out in a band `w` wide from `x` (v0.9 E571): its scale the first of `PIC_SCALES` at which it fits the
 * band's width past its tag, the strip centred in the room; its band as tall as its callouts over it, its blocks, its
 * numbers and notes under it and the scale's row take.
 */
export function picLayout(st: { pic: readonly StripPic[]; turned?: boolean; rail?: StripRail }, band: { x: number; w: number }): PicLayout {
  const total = st.pic.reduce((a, q) => a + q.w, 0) || 1;
  const room = band.w - PIC_BAND.tag;
  // The rail's stretches either side (v0.9 E572): its left one long enough for where the strip starts to be written.
  const words = st.rail ? railWords(st.rail) : [];
  const left = st.rail ? Math.max(PIC_RAIL.least, Math.max(...words.map((t) => textWidth(t, PIC_RAIL.t))) + 2 * PIC_RAIL.gap + 2) : 0;
  const right = st.rail ? PIC_RAIL.right : 0;
  const n = PIC_SCALES.find((s) => total / s + left + right <= room) ?? PIC_SCALES.at(-1)!;
  const k = 1 / n;
  const w = total * k;
  let x = band.x + PIC_BAND.tag + (room - w - left - right) / 2 + left;
  const xs = st.pic.map((q) => {
    const at = x;
    x += q.w * k;
    return at;
  });
  const tall = Math.max(1, ...st.pic.filter((q) => !q.partition).map((q) => q.h));
  // A partition stands proud of the blocks either side: its overhang is in the room over and under the strip.
  const proud = Math.max(0, ...st.pic.filter((q) => q.partition).map((q) => q.h - tall)) * k * 0.5;
  // Its numbers keep to the strip and the rail past its end, clear of where it starts, written over the rail at its left.
  const along = { clear: proud, lo: xs[0]! + PIC_CALL.t / 2, hi: Math.min(band.x + band.w - PIC_CALL.t / 2, xs[0]! + w + PIC_RAIL.right) };
  const co = picCallouts(st.pic, !!st.turned, xs, k, false, along);
  const cu = picCallouts(st.pic, !!st.turned, xs, k, true, along);
  const notes = { left: band.x + PIC_BAND.tag, right: band.x + band.w };
  const no = picNotes(st.pic, co, notes);
  const nu = picNotes(st.pic, cu, notes);
  // Where the strip starts, written over the rail's left stretch, may stand above a short strip's top.
  const across = PIC_RAIL.across * k;
  const written = st.rail ? Math.max(0, across / 2 + PIC_RAIL.gap + words.length * PIC_RAIL.row - (tall * k) / 2) : 0;
  const over = PIC_BAND.pad + Math.max(co.h + no.h, proud, written);
  const under = Math.max(proud, cu.h + nu.h) + PIC_BAND.scaleRow;
  const first = st.pic.findIndex((q) => q.kind !== "gap");
  const rail = st.rail
    ? {
        x0: xs[0]! - left,
        x1: xs[0]! + w + right,
        breakLeft: st.rail.start > 0.05,
        breakRight: st.rail.start + total < st.rail.len - 0.05,
        words,
        to: xs[Math.max(0, first)]!,
        across,
      }
    : undefined;
  return { n, k, xs, w, tall, co, cu, no, nu, over, under, h: over + tall * k + under, ...(rail ? { rail } : {}) };
}
