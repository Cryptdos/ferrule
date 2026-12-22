/**
 * Tags are capitals and hyphens (v0.9 E301): a typed letter is a capital, a typed space a hyphen, at once, and two or more
 * spaces or hyphens together one hyphen; a space at either end is dropped. A pasted, imported or opened tag is made the
 * same way. Only the tag: descriptions, labels and names keep the case they're typed in. So every tag splits cleanly
 * into its parts, which E295's family reads.
 */
import type { Project } from "./model";

/** As it's typed (v0.9 E301): capitals, a space a hyphen, a run of them one; a space before it's begun dropped. */
export function tagTyping(s: string): string {
  return s.replace(/^\s+/, "").toUpperCase().replace(/[\s-]{2,}|\s/g, "-");
}

/** A tag as it's kept (v0.9 E301): as typed, with no hyphen or space left at either end. */
export function tagForm(s: string): string {
  return tagTyping(s).replace(/^-+|-+$/g, "");
}

/** What making a file's tags capitals did (v0.9 E301): how many changed, and the pairs left as they were. */
export interface CapitalTags {
  changed: number;
  /** Each a pair, or more, that capitals would make the same: *fcu-01 and FCU-01*, left as they are. */
  left: string[][];
}

/** A tag held somewhere: where it is, read and written, in the pool of tags it mustn't clash with. */
interface Held {
  pool: string;
  get: () => string;
  set: (v: string) => void;
}

function heldTags(project: Project): Held[] {
  const out: Held[] = [];
  for (const it of project.plant) {
    out.push({ pool: "plant", get: () => it.tag ?? "", set: (v) => (it.tag = v) });
    if (it.prefix) out.push({ pool: `prefix:${it.id}`, get: () => it.prefix ?? "", set: (v) => (it.prefix = v) });
  }
  for (const pg of project.pages) {
    // A terminal's number is a place in its strip, and two strips can share one: each strip's own pool.
    for (const el of pg.elements) out.push({ pool: el.symbol === "terminal" ? `strip:${el.params.strip ?? "X1"}` : "part", get: () => el.tag ?? "", set: (v) => (el.tag = v) });
    for (const it of pg.gaItems ?? []) if (it.tag) out.push({ pool: "panel", get: () => it.tag ?? "", set: (v) => (it.tag = v) });
  }
  for (const net of project.networks ?? [])
    for (const set of net.sets ?? []) {
      out.push({ pool: `set:${net.id}:${set.id}:from`, get: () => set.tagFrom, set: (v) => (set.tagFrom = v) });
      for (const row of set.names ?? []) out.push({ pool: `net:${net.id}`, get: () => row.tag, set: (v) => (row.tag = v) });
    }
  return out;
}

/**
 * A file's tags made capitals and hyphens when it's opened (v0.9 E301): one written by hand or over MCP whose tags
 * aren't. Where that would make two the same (*fcu-01* and *FCU-01*), the pair is left as it was and listed. Changes
 * the project; says what it did.
 */
export function capitalTags(project: Project): CapitalTags {
  const held = heldTags(project);
  const after = held.map((h) => {
    const now = h.get();
    return now ? tagForm(now) : now;
  });
  // A pool's tags as they'd be: any two the same, of which one is changed, stay as they were.
  const byKey = new Map<string, number[]>();
  held.forEach((h, i) => {
    if (!after[i]) return;
    const k = `${h.pool}\u0000${after[i]}`;
    byKey.set(k, [...(byKey.get(k) ?? []), i]);
  });
  const keep = new Set<number>();
  const left: string[][] = [];
  for (const ix of byKey.values()) {
    if (ix.length < 2 || ix.every((i) => after[i] === held[i]!.get())) continue;
    for (const i of ix) keep.add(i);
    left.push(ix.map((i) => held[i]!.get()));
  }
  let changed = 0;
  held.forEach((h, i) => {
    if (keep.has(i) || after[i] === h.get()) return;
    h.set(after[i]!);
    changed++;
  });
  return { changed, left };
}

/** What's said when a file's tags were made capitals (v0.9 E301): *14 tags changed to capitals*, and any pairs left. */
export function capitalTagsSaid(r: CapitalTags): string {
  const n = `${r.changed} tag${r.changed === 1 ? "" : "s"} changed to capitals`;
  if (!r.left.length) return n;
  const pairs = r.left.map((g) => g.join(" and ")).join("; ");
  return `${r.changed ? `${n}. ` : ""}Left as they are, as capitals would make them the same: ${pairs}. Put ${r.left.length === 1 ? "them" : "each pair"} right`;
}
