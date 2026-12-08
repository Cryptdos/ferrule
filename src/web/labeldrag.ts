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
 * What letting go of a coil's contact table does (v0.8 E46, E156). It's dragged only once its coil is
 * selected; a click (no drag) anywhere on it selects it, its coil, so it can be dragged, and goes nowhere.
 * A row's contact is gone to by a double click, as a link end's or a cross-reference's target is (E156).
 * A drag with the coil not selected does nothing.
 */
export function tableRelease(g: { movable: boolean; moved: boolean; delta: Vec; row: number }): "move" | "select" | "none" {
  if (g.movable && (g.delta[0] || g.delta[1])) return "move";
  if (g.moved) return "none";
  return "select";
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
