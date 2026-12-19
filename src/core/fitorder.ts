/**
 * The order rail and trunking go on in (v0.9 E242): one piece of trunking butts up to another and takes its place from
 * that one's edge, so it goes on after it. The pieces' numbers are this order, in the cut list, on the marking-out page
 * and on the step (`cutPieces`), so they can't differ. No model of its own: boxes and which way each runs.
 */
export interface Run {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Its own way, however short it is. */
  up: boolean;
}
export type RunEnd = "left" | "right" | "top" | "foot";

/** How near an end is to another's side or end to butt up to it, mm. */
const TOUCH = 1;
const lap = (a0: number, a1: number, b0: number, b1: number) => Math.min(a1, b1) - Math.max(a0, b0) > TOUCH;

/** What a piece butts up to: each of its ends within 1 mm of another's side or end, with which. */
export function buttsUp(a: Run, others: readonly Run[]): { end: RunEnd; id: string }[] {
  const out: { end: RunEnd; id: string }[] = [];
  for (const b of others) {
    if (b.id === a.id) continue;
    if (a.up) {
      if (!lap(a.x, a.x + a.w, b.x, b.x + b.w)) continue;
      if (Math.abs(a.y - (b.y + b.h)) <= TOUCH) out.push({ end: "top", id: b.id });
      else if (Math.abs(a.y + a.h - b.y) <= TOUCH) out.push({ end: "foot", id: b.id });
    } else {
      if (!lap(a.y, a.y + a.h, b.y, b.y + b.h)) continue;
      if (Math.abs(a.x - (b.x + b.w)) <= TOUCH) out.push({ end: "left", id: b.id });
      else if (Math.abs(a.x + a.w - b.x) <= TOUCH) out.push({ end: "right", id: b.id });
    }
  }
  return out;
}

/**
 * Pieces in the order they go on: each after any it butts up to; of those free to go on, the longest, then top to bottom
 * and left to right. Where each of a ring waits on the next (two end to end, four round a square), the longest of it goes
 * first.
 */
export function fitOrder(runs: readonly Run[]): Run[] {
  const on = new Map(runs.map((r) => [r.id, new Set(buttsUp(r, runs).map((q) => q.id))]));
  const left = new Map(runs.map((r) => [r.id, r]));
  const length = (r: Run) => (r.up ? r.h : r.w);
  const best = (rs: Run[]) => rs.sort((a, b) => length(b) - length(a) || a.y - b.y || a.x - b.x)[0]!;
  const waits = (id: string) => [...on.get(id)!].filter((q) => left.has(q));
  /** Everything it waits on, however far along. */
  const all = (id: string) => {
    const seen = new Set<string>();
    const queue = waits(id);
    while (queue.length) {
      const q = queue.pop()!;
      if (seen.has(q)) continue;
      seen.add(q);
      queue.push(...waits(q));
    }
    return seen;
  };
  const out: Run[] = [];
  while (left.size) {
    let free = [...left.values()].filter((r) => !waits(r.id).length);
    // Only rings left to start: one that waits on nothing but itself.
    if (!free.length) {
      const far = new Map([...left.keys()].map((id) => [id, all(id)]));
      free = [...left.values()].filter((r) => [...far.get(r.id)!].every((q) => far.get(q)!.has(r.id)));
    }
    const next = best(free);
    left.delete(next.id);
    out.push(next);
  }
  return out;
}

/** What a piece butts up to among those on already, in words: *1, at its top*; *3 and 4*. Empty where it butts up to none. */
export function buttsWords(a: Run, on: readonly Run[], no: (id: string) => number | undefined): string {
  const hits = buttsUp(a, on).map((q) => ({ end: q.end, no: no(q.id)! }));
  if (!hits.length) return "";
  const nos = [...new Set(hits.map((h) => h.no))].sort((x, y) => x - y).map(String);
  const said = nos.length < 2 ? nos[0]! : `${nos.slice(0, -1).join(", ")} and ${nos.at(-1)}`;
  const ends = [...new Set(hits.map((h) => h.end))];
  return ends.length === 1 ? `${said}, at its ${ends[0]}` : said;
}
