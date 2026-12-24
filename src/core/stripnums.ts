/**
 * A terminal strip's numbers on one line (v0.9 E361, over v0.9 E103 and E117): every number along the strip's middle, a
 * block's levels together on it, the lower first (ruled 24 Dec 2026, 09:45: the lower level takes the lower number), with
 * a line between; a level's fuse carrier or knife against its own number, the first's just above the group and the
 * others' just below; nothing at a block's ends, so an end only ever means a side. Numbers too long to read across a block
 * (sheet-and-column ones, *25-51*) turn to read along it, a block's levels end to end, the lower first nearest the field
 * side, a short line between; if any of a strip's numbers has to turn, they all do. Callers give a block's levels in
 * that order (`lowerFirst`).
 *
 * Laid out in whatever unit it's given (a layout's screen units, the pack's millimetres): `along` is a block's width along
 * its strip, `deep` its length across it, and every place is an offset across the strip from its middle line, negative
 * towards the field side (up on a level rail).
 */

/** What a level is, as it shows on the line: its fuse or its knife (the rest plain). */
type LevelMarkKind = "fuseTerminal" | "disconnectTerminal";

interface LineWord {
  text: string;
  /** Its middle, across the strip from the line's middle. */
  at: number;
}
interface LineMark {
  level: number;
  kind: LevelMarkKind;
  /** Its middle, across the strip from the line's middle, and its length that way; its width along the strip. */
  at: number;
  len: number;
  w: number;
}
interface BlockLine {
  words: LineWord[];
  /** Its levels' jumpers (v0.9 E375): each a bar across the block, its middle across the strip, and its thickness. */
  jumps: { level: number; at: number; h: number }[];
  /** The lines between levels: their place across the strip, and half their length along it (a turned block's) or across it. */
  seps: number[];
  sepHalf: number;
  marks: LineMark[];
}

/** A block's levels in the line's order, the lower first, from a block's own order, upper first (09:45). */
export const lowerFirst = <T>(levels: readonly T[]): T[] => [...levels].reverse();

/** A block's numbers and its levels' kinds, the lower first (`lowerFirst`), and its width along the strip. */
interface LineBlock {
  words: string[];
  kinds: string[];
  along: number;
  /** Which of its levels a jumper joins (v0.9 E375), in the same order. */
  jumped?: boolean[];
  /** Its length across the strip, where its marks must keep inside it: each one is held in from its ends. */
  deep?: number;
}

/** How the strip's numbers read: their size, and whether they turn to read along its blocks. */
export function stripLine(blocks: readonly LineBlock[], deep: number, measure: (s: string, size: number) => number, most: number): { size: number; turned: boolean } {
  const cap = Math.min(most, deep * 0.12);
  const withWords = blocks.filter((b) => b.words.some(Boolean));
  if (!withWords.length) return { size: cap, turned: false };
  // Across: the widest word fits 85 % of its block, and the levels' lines fit the block's length.
  const across = Math.min(...withWords.map((b) => Math.min(...b.words.map((w) => (w ? (b.along * 0.85) / Math.max(0.01, measure(w, 1)) : Infinity)), (deep * 0.6) / (b.words.length * 1.35))));
  // Along: its height fits 70 % of its block's width, and its levels end to end fit the block's length.
  const along = Math.min(...withWords.map((b) => Math.min(b.along * 0.7, (deep * 0.6) / Math.max(0.01, b.words.reduce((a, w) => a + measure(w, 1), 0) + 0.6 * (b.words.length - 1)))));
  // Turned where reading along gives them half as much again (sheet-and-column numbers on a 5 mm block), never to go
  // smaller; then no larger than a tag.
  const turned = along > across * 1.5;
  return { size: Math.min(cap, turned ? along : across), turned };
}

/** One block's place on the line: its words, the lines between them, and its levels' fuses and knives. */
export function blockLine(b: LineBlock, size: number, turned: boolean, measure: (s: string, size: number) => number): BlockLine {
  const n = b.words.length;
  const gap = size * 0.6;
  const pitch = size * 1.35;
  const lens = b.words.map((w) => measure(w, size));
  const span = turned ? lens.reduce((a, l) => a + l, 0) + gap * (n - 1) : n * pitch;
  const words: LineWord[] = [];
  const seps: number[] = [];
  let at = -span / 2;
  for (let k = 0; k < n; k++) {
    const len = turned ? lens[k]! : pitch;
    words.push({ text: b.words[k]!, at: at + len / 2 });
    at += len;
    if (k < n - 1) {
      if (turned) {
        seps.push(at + gap / 2);
        at += gap;
      } else seps.push(at);
    }
  }
  // A level's jumper against its number, as a fuse or knife is (v0.9 E375): the first level's (a single terminal's) just
  // above the group, the others' just below; a fuse or knife moves out past it.
  const clear = size * 0.5;
  const jh = size * 0.45;
  const jumps: BlockLine["jumps"] = [];
  let above = -span / 2 - clear * 0.6;
  let below = span / 2 + clear * 0.6;
  (b.jumped ?? []).forEach((on, k) => {
    if (!on) return;
    if (k === 0) {
      jumps.push({ level: k, at: above - jh / 2, h: jh });
      above -= jh + clear * 0.6;
    } else {
      jumps.push({ level: k, at: below + jh / 2, h: jh });
      below += jh + clear * 0.6;
    }
  });
  // A level's fuse or knife against its number: the first level's just above the group, the others' just below.
  const marks: LineMark[] = [];
  above -= clear * 0.4;
  below += clear * 0.4;
  for (let k = 0; k < b.kinds.length; k++) {
    const kind = b.kinds[k];
    if (kind !== "fuseTerminal" && kind !== "disconnectTerminal") continue;
    // A fuse's carrier a little longer than the block is wide; a knife a blade along the block (as its picture).
    const len = kind === "fuseTerminal" ? b.along * 1.25 : b.along * 1.5;
    const w = kind === "fuseTerminal" ? b.along * 0.75 : b.along * 0.36;
    if (k === 0) marks.push({ level: k, kind, at: above - len / 2, len, w });
    else {
      marks.push({ level: k, kind, at: below + len / 2, len, w });
      below += len + clear;
    }
  }
  // Kept inside the block, where it's said how long it is.
  if (b.deep) {
    const room = (len: number) => Math.max(0, b.deep! / 2 - len / 2 - b.along * 0.1);
    for (const m of marks) m.at = Math.max(-room(m.len), Math.min(room(m.len), m.at));
    for (const j of jumps) j.at = Math.max(-room(j.h), Math.min(room(j.h), j.at));
  }
  return { words, jumps, seps, sepHalf: turned ? b.along * 0.3 : b.along * 0.35, marks };
}
