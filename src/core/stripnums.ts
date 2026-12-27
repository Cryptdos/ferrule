/**
 * A terminal strip's numbers on one line (v0.9 E361, over v0.9 E103 and E117): every number along the strip's middle, a
 * block's levels together on it, the lower first (ruled 24 Dec 2026, 09:45: the lower level takes the lower number), with
 * a line between, a level's jumper against its own number; nothing at a block's ends, so an end only ever means a side.
 * A level's fuse or knife isn't the line's since v0.9 E558: the block's face draws it where it is. Numbers too long to read across a block
 * (sheet-and-column ones, *25-51*) turn to read along it, a block's levels end to end, the lower first nearest the field
 * side, a short line between; if any of a strip's numbers has to turn, they all do. Callers give a block's levels in
 * that order (`lowerFirst`).
 *
 * Laid out in whatever unit it's given (a layout's screen units, the pack's millimetres): `along` is a block's width along
 * its strip, `deep` its length across it, and every place is an offset across the strip from its middle line, negative
 * towards the field side (up on a level rail).
 */

interface LineWord {
  text: string;
  /** Its middle, across the strip from the line's middle. */
  at: number;
}
interface BlockLine {
  words: LineWord[];
  /** Its levels' jumpers (v0.9 E375): each a bar across the block, its middle across the strip, and its thickness. */
  jumps: { level: number; at: number; h: number }[];
  /** The lines between levels: their place across the strip, and half their length along it (a turned block's) or across it. */
  seps: number[];
  sepHalf: number;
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

/** One block's place on the line: its words, the lines between them, and its levels' jumpers. */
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
  // A level's jumper against its number (v0.9 E375): the first level's (a single terminal's) just above the group, the
  // others' just below.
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
  // Kept inside the block, where it's said how long it is.
  if (b.deep) {
    const room = (len: number) => Math.max(0, b.deep! / 2 - len / 2 - b.along * 0.1);
    for (const j of jumps) j.at = Math.max(-room(j.h), Math.min(room(j.h), j.at));
  }
  return { words, jumps, seps, sepHalf: turned ? b.along * 0.3 : b.along * 0.35 };
}

/** A note for the builder under a strip's picture (v0.9 E554): the blocks it's from, its leaders and its words' row. */
export interface NoteCall {
  /** The pictured pieces it's from, the first and the last: neighbours with the same note share it, said once. */
  first: number;
  last: number;
  /** Where each of its leaders leaves its block, along the strip. */
  from: number[];
  /** Its words, where they start along the strip and which way they run from there (left of its leaders where they'd run off the picture). */
  text: string;
  x: number;
  anchor: "start" | "end";
  /** Its row under the strip, from 0 nearest it; and its words' length. */
  row: number;
  len: number;
}

/**
 * The notes for the builder under a strip's picture (v0.9 E554, as drafted: under the strip, on a leader from its block, as
 * the callouts under it are drawn, v0.9 E492). Each note runs along under the strip, out from the foot of its leader, so
 * a sentence reads as one; neighbouring blocks with the same note share it, each with its leader down to a line joining
 * them (X21's four blocks of a ring, one note). A note goes on the row nearest the strip where neither its words nor its
 * line touch another's, and no leader crosses another's words; it runs left of its leaders where it would run off the
 * picture, and is cut short, with *…*, where it's longer than the picture's width. `pics` and `xs` are the picture's
 * pieces and where each starts, `k` its scale, `[left, right]` the picture's room along the strip; `avoid(i)` is where a
 * block's numbers under the strip stand (v0.9 E492), which its leader keeps off.
 */
export function noteCallouts(
  pics: readonly { w: number; note?: string }[],
  xs: readonly (number | undefined)[],
  k: number,
  room: { left: number; right: number },
  size: number,
  measure: (s: string, size: number) => number,
  avoid: (i: number) => readonly number[] = () => [],
): { items: NoteCall[]; rows: number } {
  const gap = size * 0.4;
  const clear = size / 2 + 0.3;
  const groups: { first: number; last: number; text: string }[] = [];
  pics.forEach((q, i) => {
    const text = q.note?.trim() ?? "";
    if (!text || xs[i] === undefined) return;
    const prev = groups.at(-1);
    if (prev && prev.last === i - 1 && prev.text === text) prev.last = i;
    else groups.push({ first: i, last: i, text });
  });
  const leader = (i: number): number => {
    const x0 = xs[i]!;
    const w = pics[i]!.w * k;
    const taken = avoid(i);
    return [0.5, 0.2, 0.8].map((f) => x0 + w * f).find((x) => taken.every((a) => Math.abs(a - x) >= clear)) ?? x0 + w / 2;
  };
  const width = Math.max(0, room.right - room.left);
  const cut = (text: string): string => {
    if (measure(text, size) <= width) return text;
    let t = text;
    while (t.length > 1 && measure(`${t}…`, size) > width) t = t.slice(0, -1);
    return `${t.trimEnd()}…`;
  };
  type Placed = NoteCall & { lo: number; hi: number };
  const placed: Placed[] = [];
  const inside = (xs0: readonly number[], lo: number, hi: number) => xs0.some((x) => x >= lo - gap && x <= hi + gap);
  // Right to left: a note's words run right, so one placed after, further left, can always go on a row its leaders reach
  // without crossing them.
  for (const g of [...groups].reverse()) {
    const from = Array.from({ length: g.last - g.first + 1 }, (_, n) => leader(g.first + n));
    const text = cut(g.text);
    const len = measure(text, size);
    const lo0 = Math.min(...from);
    const hi0 = Math.max(...from);
    const right = hi0 + gap + len <= room.right || lo0 - gap - len < room.left;
    const x = right ? Math.min(hi0 + gap, room.right - len) : lo0 - gap;
    const lo = right ? Math.min(lo0, x) : x - len;
    const hi = right ? x + len : hi0;
    const fits = (r: number) =>
      placed.every((p) => {
        if (p.row === r) return hi + gap < p.lo || lo > p.hi + gap;
        if (p.row > r) return !inside(p.from, lo, hi);
        return !inside(from, p.lo, p.hi);
      });
    let row = 0;
    while (!fits(row) && row <= placed.length) row++;
    placed.push({ first: g.first, last: g.last, from, text, x, anchor: right ? "start" : "end", row, len, lo, hi });
  }
  const items = placed.reverse().map(({ lo: _lo, hi: _hi, ...c }) => c);
  return { items, rows: items.length ? Math.max(...items.map((c) => c.row)) + 1 : 0 };
}
