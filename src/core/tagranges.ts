/**
 * Duplicate by ranges (v0.9 E314): a tag's parts, between its hyphens (*FCU · 04 · N · 02 · TT*), and ranges built from
 * them. A range is the tag with parts changed (*N* to *S*) and at most one part counting (*02* from *01* to *15*, or by
 * 2); a different count is another range. Numbers keep their width (*02*, *03*) and letters step as letters (*A*, *B*,
 * … *Z*, *AA*). Every copy a range makes is a row that can be edited, split into lettered copies (*03* into *03A* and
 * *03B*), given the next letter below it (*03A* gives *03B*) or dropped. Tags are capitals and hyphens (v0.9 E301).
 */
import { tagForm } from "./tagform";

export interface TagRange {
  /** Parts changed, by their place in the tag. */
  changes: Record<number, string>;
  /** The one part that counts, if any: from and to as typed, keeping the width of `from`. */
  count: { at: number; from: string; to: string; by: number } | null;
}

/** A copy a range makes: its tag's parts, dropped (*not on site*) or not. */
export interface RangeRow {
  parts: string[];
  dropped?: boolean;
}

export const tagParts = (tag: string): string[] => tagForm(tag).split("-").filter((p) => p !== "");
export const joinParts = (parts: string[]): string => parts.join("-");

const isNumber = (s: string) => /^\d+$/.test(s);
const isLetters = (s: string) => /^[A-Z]+$/.test(s);

/** Letters as a number, A 1 … Z 26, AA 27, and back. */
const lettersToN = (s: string) => [...s].reduce((n, c) => n * 26 + (c.charCodeAt(0) - 64), 0);
function nToLetters(n: number): string {
  let s = "";
  for (let k = n; k > 0; k = Math.floor((k - 1) / 26)) s = String.fromCharCode(65 + ((k - 1) % 26)) + s;
  return s;
}

/** The values a counting part takes, from `from` to `to` by `by`: numbers keeping `from`'s width, or letters. */
export function countValues(from: string, to: string, by = 1): string[] {
  const step = Math.max(1, Math.floor(Math.abs(by)) || 1);
  const f = tagForm(from);
  const t = tagForm(to);
  if (isNumber(f) && isNumber(t)) {
    const a = Number(f);
    const b = Number(t);
    const out: string[] = [];
    for (let k = a; a <= b ? k <= b : k >= b; k += a <= b ? step : -step) {
      out.push(String(k).padStart(f.length, "0"));
      if (out.length >= 500) break;
    }
    return out;
  }
  if (isLetters(f) && isLetters(t)) {
    const a = lettersToN(f);
    const b = lettersToN(t);
    const out: string[] = [];
    for (let k = a; a <= b ? k <= b : k >= b; k += a <= b ? step : -step) {
      out.push(nToLetters(k));
      if (out.length >= 500) break;
    }
    return out;
  }
  return f ? [f] : [];
}

/** The copies a range makes of a tag's parts. */
export function rangeRows(base: string[], r: TagRange): RangeRow[] {
  const changed = base.map((p, i) => (r.changes[i] !== undefined ? tagForm(r.changes[i]!) || p : p));
  if (!r.count || r.count.at < 0 || r.count.at >= base.length) return [{ parts: changed }];
  return countValues(r.count.from, r.count.to, r.count.by).map((v) => {
    const parts = [...changed];
    parts[r.count!.at] = v;
    return { parts };
  });
}

/**
 * A range to start from (v0.9 E314): the tag's last number counting on from the next, one copy. A tag with no
 * number has no count, and makes one copy of itself (skipped, as it's taken, until a part is changed).
 */
export function firstRange(base: string[]): TagRange {
  for (let i = base.length - 1; i >= 0; i--) {
    const m = /^(\d+)$/.exec(base[i]!);
    if (m) {
      const next = String(Number(m[1]) + 1).padStart(m[1]!.length, "0");
      return { changes: {}, count: { at: i, from: next, to: next, by: 1 } };
    }
  }
  return { changes: {}, count: null };
}

/** A counting part split, or stepped on (v0.9 E314): *03* gives *03A* and *03B*; *03A* gives *03B* after it. */
export function lettered(part: string): { split: [string, string] } | { next: string } {
  const m = /^(.*?\d)([A-Z]+)$/.exec(part);
  if (m) return { next: `${m[1]}${nToLetters(lettersToN(m[2]!) + 1)}` };
  return { split: [`${part}A`, `${part}B`] };
}

/**
 * Another plant picked with the first (a group): its copy's tag, the row's changes put in their places (v0.9 E314).
 * Where it has the first's part in that place, it takes the row's (*AHU-01-SF*'s copy *AHU-02-SF* gives *AHU-01-EF*'s
 * *AHU-02-EF*); where it has another number there, it's counted on by as much (*P1-13* with *P1-12* as *P1-14* gives
 * *P1-15*), a letter after it kept. Where it can't follow (no part there, a word where a number was), "": left empty.
 */
export function alongside(base: string[], row: string[], other: string): string {
  const parts = tagParts(other);
  if (!parts.length || row.length !== base.length) return "";
  for (let i = 0; i < base.length; i++) {
    if (row[i] === base[i]) continue;
    if (i >= parts.length) return "";
    if (parts[i] === base[i]) {
      parts[i] = row[i]!;
      continue;
    }
    const m = /^(\d+)([A-Z]*)$/.exec(row[i]!);
    if (!m || !isNumber(base[i]!) || !isNumber(parts[i]!)) return "";
    const n = Number(parts[i]) + Number(m[1]) - Number(base[i]);
    if (n < 0) return "";
    parts[i] = String(n).padStart(parts[i]!.length, "0") + m[2];
  }
  return joinParts(parts);
}
