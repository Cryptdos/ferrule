/**
 * A strip's picture in the build pack (v0.9 E413, E486, E492, E554), laid out once here for the page that draws it and
 * the core that pages its fitting list over it (v0.9 E571, E578): **its blocks at a third of full size** (v0.9 E571,
 * ruled 27 Dec 2026, 08:43), the same for every strip, at the next standard scale down only where a long strip won't fit
 * the band's width (*Scale 1:3* said in its corner); **each block's number written at 3 mm** up its leader, the numbers
 * its band is read by; its band as tall as its callouts, its blocks and what's under them take, never shrinking the
 * blocks. All in page millimetres.
 */
import type { StripPic } from "./buildpack";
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

/** Callouts over a strip (`under` false) or under it, staggered onto rows (v0.9 E486, E492). */
export interface PicCalls {
  items: { i: number; x: number; from: number; row: number; text: string; len: number }[];
  /** Each row's offset from the strip's top (over) or foot (under). */
  rowAt: number[];
  /** The room they take, mm. */
  h: number;
}

/**
 * Its callouts over the strip (v0.9 E486): each block's number, and a bracket's the strip's name where it carries its
 * group marker (v0.9 E580), written up a dashed leader from its top; staggered onto the next row up where its
 * neighbour's would touch. **Under it** (v0.9 E492): a block of three or four connections has each connection's number at
 * its own end, its field side's above and its panel side's below (a strip turned on its rail the other way about, v0.9
 * E479): their leaders from across the block, fanned out so their words stand side by side (`from` where a leader leaves
 * the block, `x` where its words are).
 */
export function picCallouts(pic: readonly StripPic[], turned: boolean, xs: readonly (number | undefined)[], k: number, under = false): PicCalls {
  const items: PicCalls["items"] = [];
  const last: number[] = [];
  const pitch = PIC_CALL.t + PIC_CALL.gap;
  pic.forEach((q, i) => {
    if (xs[i] === undefined) return;
    const ends = q.ends ? ((turned ? !under : under) ? q.ends.panel : q.ends.field) : [];
    const texts = q.ends ? ends : !under && q.callout ? [q.callout] : [];
    const mid = xs[i]! + (q.w * k) / 2;
    texts.forEach((text, n) => {
      const from = xs[i]! + (q.w * k * (n + 1)) / (texts.length + 1);
      const x = mid + (n - (texts.length - 1) / 2) * pitch;
      let row = 0;
      while (last[row] !== undefined && x - last[row]! < pitch - 1e-6) row++;
      last[row] = x;
      items.push({ i, x, from, row, text, len: textWidth(text, PIC_CALL.t) });
    });
  });
  const rows = items.length ? Math.max(...items.map((c) => c.row)) + 1 : 0;
  const rowAt: number[] = [];
  let at = PIC_CALL.lead;
  for (let r = 0; r < rows; r++) {
    rowAt.push(at);
    at += Math.max(0, ...items.filter((c) => c.row === r).map((c) => c.len)) + PIC_CALL.row;
  }
  return { items, rowAt, h: rows ? at : 0 };
}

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
  co: PicCalls;
  cu: PicCalls;
  nu: { items: NoteCall[]; rows: number; h: number };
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
  const co = picCallouts(st.pic, !!st.turned, xs, k);
  const cu = picCallouts(st.pic, !!st.turned, xs, k, true);
  const laid = noteCallouts(st.pic, xs, k, { left: band.x + PIC_BAND.tag, right: band.x + band.w }, PIC_NOTE.t, textWidth, (i) => cu.items.filter((c) => c.i === i).map((c) => c.x));
  const nu = { ...laid, h: laid.rows ? PIC_NOTE.lead + laid.rows * PIC_NOTE.row : 0 };
  // A partition stands proud of the blocks either side: its overhang is in the room over and under the strip.
  const proud = Math.max(0, ...st.pic.filter((q) => q.partition).map((q) => q.h - tall)) * k * 0.5;
  // Where the strip starts, written over the rail's left stretch, may stand above a short strip's top.
  const across = PIC_RAIL.across * k;
  const written = st.rail ? Math.max(0, across / 2 + PIC_RAIL.gap + words.length * PIC_RAIL.row - (tall * k) / 2) : 0;
  const over = PIC_BAND.pad + Math.max(co.h, proud, written);
  const under = Math.max(proud, cu.h || nu.h ? PIC_BAND.under + cu.h + nu.h : 0) + PIC_BAND.scaleRow;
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
  return { n, k, xs, w, tall, co, cu, nu, over, under, h: over + tall * k + under, ...(rail ? { rail } : {}) };
}
