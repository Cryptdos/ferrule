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

/**
 * Tags in short with nothing lost (E771, ruled 30 Dec 2026, 16:26: "show the extent of all ranges, so no information is
 * lost"): one line for each lot alike but for its last number, every run of it and every gap said, in the order they're
 * given: *VAV-N-001 to 015*, *VAV-E-001, 003 to 005, 007*. Every other one is said so: *VAV-S-001 to 019, odd*.
 */
export function tagRuns(tags: readonly string[]): string[] {
  const lots = new Map<string, { head: string; tail: string; nums: string[] }>();
  for (const tag of tags) {
    const m = /^(.*?)(\d+)(\D*)$/.exec(tag);
    const key = m ? `${m[1]}\u0000${m[3]}` : `=${tag}`;
    const lot = lots.get(key) ?? { head: m ? m[1]! : tag, tail: m ? m[3]! : "", nums: [] };
    if (m) lot.nums.push(m[2]!);
    lots.set(key, lot);
  }
  return [...lots.values()].map(({ head, tail, nums }) => {
    if (!nums.length) return head;
    const after = (n: string, by: number) => String(Number(n) + by).padStart(n.length, "0");
    if (nums.length >= 4 && nums.every((n, i) => !i || n === after(nums[i - 1]!, 2))) return `${head}${nums[0]}${tail} to ${nums[nums.length - 1]}${tail}, ${Number(nums[0]) % 2 ? "odd" : "even"}`;
    const runs: string[][] = [];
    for (const n of nums) {
      const run = runs[runs.length - 1];
      if (run && n === after(run[run.length - 1]!, 1)) run.push(n);
      else runs.push([n]);
    }
    const said = runs.flatMap((r) => (r.length > 2 ? [`${r[0]}${tail} to ${r[r.length - 1]}${tail}`] : r.map((n) => `${n}${tail}`)));
    return `${head}${said.join(", ")}`;
  });
}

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

/**
 * A set's ranges as the Duplicate window opens on them (v0.9 E671): its *Tags* as typed by ranges, a range for each
 * segment between semicolons and each value of its lists, the last of its brackets that counts counting; where a
 * segment's parts don't line up with its first tag's, or it has none, it counts on from its first for as many as it has.
 */
export function setRanges(base: string[], set: { pattern?: string; count: number }): TagRange[] {
  const typed = set.pattern ? rangesOfPattern(base, set.pattern) : undefined;
  return typed?.length ? typed : [countFor(base, set.count)];
}

/** Its first tag's last number counted on for `n`, itself among them (v0.9 E671, as on the network board). */
function countFor(base: string[], n: number): TagRange {
  for (let i = base.length - 1; i >= 0; i--) {
    const m = /^(\d+)$/.exec(base[i]!);
    if (m) return { changes: {}, count: { at: i, from: m[1]!, to: String(Number(m[1]) + Math.max(1, n) - 1).padStart(m[1]!.length, "0"), by: 1 } };
  }
  return { changes: {}, count: null };
}

/** Ranges typed (*VAV-[N|S]-[001..020]*) as the window's, over a tag's parts; none where they can't be. */
export function rangesOfPattern(base: string[], pattern: string): TagRange[] | undefined {
  const out: TagRange[] = [];
  for (const seg of pattern.split(/[;\n]/).map((x) => x.trim()).filter(Boolean)) {
    // Its parts between the hyphens outside brackets.
    const parts: string[] = [];
    let cur = "";
    let depth = 0;
    for (const ch of seg) {
      if (ch === "[") depth++;
      else if (ch === "]") depth = Math.max(0, depth - 1);
      if (ch === "-" && !depth) {
        parts.push(cur);
        cur = "";
      } else cur += ch;
    }
    parts.push(cur);
    if (parts.length !== base.length) return undefined;
    const changes: Record<number, string> = {};
    const lists: { at: number; values: string[] }[] = [];
    let count: TagRange["count"] = null;
    for (const [i, part] of parts.entries()) {
      const b = /^\[([^\]]*)\]$/.exec(part.trim());
      if (!b) {
        // A part with a bracket inside it can't be one of the window's parts.
        if (/[[\]]/.test(part)) return undefined;
        const v = tagForm(part);
        if (v !== base[i]) changes[i] = v;
        continue;
      }
      const inner = b[1]!.trim();
      const m = /^([^.]+)\.\.([^/]+)(?:\/(\d+))?$/.exec(inner);
      if (m) {
        // An earlier count becomes a list of its values: the last counts.
        if (count) lists.push({ at: count.at, values: countValues(count.from, count.to, count.by) });
        count = { at: i, from: tagForm(m[1]!.trim()), to: tagForm(m[2]!.trim()), by: Number(m[3] ?? 1) };
      } else {
        const values = inner.split(/[|,]/).map((x) => tagForm(x.trim())).filter(Boolean);
        if (!values.length) return undefined;
        lists.push({ at: i, values });
      }
    }
    let combos: Record<number, string>[] = [{}];
    for (const l of lists) {
      combos = combos.flatMap((c) => l.values.map((v) => ({ ...c, [l.at]: v })));
      if (combos.length > 200) return undefined;
    }
    for (const c of combos) {
      const ch: Record<number, string> = { ...changes };
      for (const [k, v] of Object.entries(c)) if (v !== base[Number(k)]) ch[Number(k)] = v;
      out.push({ changes: ch, count: count ? { ...count } : null });
    }
  }
  return out;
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
