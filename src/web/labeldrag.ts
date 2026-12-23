/**
 * Dragging a label (v0.8 E42, E46): a part's label block, a rail's or block's
 * end names and a coil's contact table share one rule.
 */
import type { Vec } from "../core/geometry";

/** Where a dragged label goes: anywhere, kept to the hundredth, with nothing held; in half-unit steps with `Ctrl` (or `Meta`) held, to line it up. */
export function labelDrag(snap: boolean, at: Vec, start: Vec): Vec {
  const step = (v: number) => (snap ? Math.round(v * 2) / 2 : Math.round(v * 100) / 100);
  return [step(at[0] - start[0]), step(at[1] - start[1])];
}

/**
 * What letting go of a coil's contact table does (v0.8 E46; v0.9 E362, turning v0.8 E156 round). It's dragged only
 * once its coil is picked, as a label block is; a click (no drag) on a row goes to that row's contact; a click off its
 * rows, or a drag with the coil not picked, picks nothing.
 */
export function tableRelease(g: { movable: boolean; moved: boolean; delta: Vec; row: number }): "move" | "go" | "none" {
  if (g.movable && (g.delta[0] || g.delta[1])) return "move";
  if (g.moved) return "none";
  return g.row >= 0 ? "go" : "none";
}

/**
 * A fraction along a route, kept free or, snapped (Ctrl, v0.8 E217), moved to the nearest half unit along it: a wire's
 * text slides as every label does.
 */
export function snapAlong(points: Vec[], f: number, snap: boolean): number {
  if (!snap) return f;
  const total = points.slice(1).reduce((a, q, i) => a + Math.abs(q[0] - points[i]![0]) + Math.abs(q[1] - points[i]![1]), 0);
  if (!total) return f;
  return Math.max(0, Math.min(1, (Math.round(f * total * 2) / 2) / total));
}
