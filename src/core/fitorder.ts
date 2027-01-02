/**
 * The order rail and trunking go on in (v0.9 E242), and what each butts up to. The pieces' numbers are this order, in the
 * cut list, on the marking-out page and on the step (`cutPieces`), so they can't differ. No model of its own: boxes and
 * which way each runs.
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
type RunEnd = "left" | "right" | "top" | "foot";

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
 * Pieces in the order they go on (v0.9 E936, ruled 2 Jan 2027, 05:56: "starting from say the top down"): top to bottom, then
 * left to right; and one that the next would close in, with a piece on already at its other end, goes on before it, so
 * nothing's squeezed in between two that are fixed. (The longest first, each after all it butts up to, before: a frame's
 * top, its foot, and then its sides in between.)
 */
export function fitOrder(runs: readonly Run[]): Run[] {
  const order = [...runs].sort((a, b) => a.y - b.y || a.x - b.x);
  const ends = new Map(runs.map((r) => [r.id, buttsUp(r, runs)]));
  const on = new Set<string>();
  const out: Run[] = [];
  const put = (r: Run, waiting: readonly string[]) => {
    for (const q of order) {
      if (q === r || on.has(q.id) || waiting.includes(q.id)) continue;
      const its = ends.get(q.id)!;
      const here = its.filter((e) => e.id === r.id).map((e) => e.end);
      if (here.length && its.some((e) => on.has(e.id) && !here.includes(e.end))) put(q, [...waiting, r.id]);
    }
    on.add(r.id);
    out.push(r);
  };
  for (const r of order) if (!on.has(r.id)) put(r, []);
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
