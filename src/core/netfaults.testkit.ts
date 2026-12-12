/** The network diagram's no-crossing check (v0.8 E325), shared by its tests. */
import type { Prim } from "./symbols";

type Seg = { a: [number, number]; b: [number, number]; prim: number; net?: string };
type Rect = { x0: number; y0: number; x1: number; y1: number; prim: number };

/** The connecting lines (drawn thin) as segments, and the boxes (closed outlines) as rectangles, a set's back box left out. */
function parts(prims: Prim[]): { segs: Seg[]; boxes: Rect[] } {
  const segs: Seg[] = [];
  const boxes: Rect[] = [];
  prims.forEach((p, i) => {
    if (p.t !== "line") return;
    const closed = p.pts.length === 5 && p.pts[0]![0] === p.pts[4]![0] && p.pts[0]![1] === p.pts[4]![1] && p.w === undefined;
    if (closed) {
      // A set's back box: the box after it is its paper-white front.
      const next = prims[i + 1];
      if (next?.t === "poly" && next.bg) return;
      const xs = p.pts.map((q) => q[0]);
      const ys = p.pts.map((q) => q[1]);
      boxes.push({ x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys), prim: i });
      return;
    }
    for (let k = 1; k < p.pts.length; k++) segs.push({ a: p.pts[k - 1] as [number, number], b: p.pts[k] as [number, number], prim: i, net: p.net });
  });
  return { segs, boxes };
}

const E = 0.01;
/** Two segments that cross, each strictly inside the other (a T, or a corner, isn't a crossing); or lie along each other. */
function crossOrShare(s: Seg, t: Seg): boolean {
  const h = (q: Seg) => Math.abs(q.a[1] - q.b[1]) < E;
  const v = (q: Seg) => Math.abs(q.a[0] - q.b[0]) < E;
  const inside = (x: number, p: number, q: number) => x > Math.min(p, q) + E && x < Math.max(p, q) - E;
  if (h(s) && v(t)) return inside(t.a[0], s.a[0], s.b[0]) && inside(s.a[1], t.a[1], t.b[1]);
  if (v(s) && h(t)) return crossOrShare(t, s);
  if (h(s) && h(t) && Math.abs(s.a[1] - t.a[1]) < E) return Math.min(Math.max(s.a[0], s.b[0]), Math.max(t.a[0], t.b[0])) - Math.max(Math.min(s.a[0], s.b[0]), Math.min(t.a[0], t.b[0])) > E;
  if (v(s) && v(t) && Math.abs(s.a[0] - t.a[0]) < E) return Math.min(Math.max(s.a[1], s.b[1]), Math.max(t.a[1], t.b[1])) - Math.max(Math.min(s.a[1], s.b[1]), Math.min(t.a[1], t.b[1])) > E;
  return false;
}
/** A segment through a box's inside. */
function through(s: Seg, r: Rect): boolean {
  const [x0, x1] = [Math.min(s.a[0], s.b[0]), Math.max(s.a[0], s.b[0])];
  const [y0, y1] = [Math.min(s.a[1], s.b[1]), Math.max(s.a[1], s.b[1])];
  return x1 > r.x0 + E && x0 < r.x1 - E && y1 > r.y0 + E && y0 < r.y1 - E;
}
/** Every fault: lines crossing or sharing, of one network or two, and a line through a box. */
export function faults(prims: Prim[]): string[] {
  const { segs, boxes } = parts(prims);
  const out: string[] = [];
  for (let i = 0; i < segs.length; i++)
    for (let j = i + 1; j < segs.length; j++) {
      const [s, t] = [segs[i]!, segs[j]!];
      if (s.prim === t.prim) continue;
      if (crossOrShare(s, t)) out.push(`lines ${JSON.stringify([s.a, s.b])} and ${JSON.stringify([t.a, t.b])}`);
    }
  for (const s of segs) for (const r of boxes) if (through(s, r)) out.push(`line ${JSON.stringify([s.a, s.b])} through box ${JSON.stringify(r)}`);
  return out;
}

