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
 * What letting go of a coil's contact table does (v0.8 E46, E63). It's dragged only once its coil is
 * selected; a click (no drag) on a row goes to that contact, selected or not. A click elsewhere on the
 * table does nothing, as a click on a label doesn't select its part (E63), and nor does a drag with
 * the coil not selected.
 */
export function tableRelease(g: { movable: boolean; moved: boolean; delta: Vec; row: number }): "move" | "row" | "none" {
  if (g.movable && (g.delta[0] || g.delta[1])) return "move";
  if (g.moved) return "none";
  return g.row >= 0 ? "row" : "none";
}
