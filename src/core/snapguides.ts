/**
 * Snap guides (v0.8 E91): in Layout and Annotate, where things are placed
 * freely, a dragged selection's edges and centre lines snap to another item's
 * edges and centre lines close by, and a thin guide is drawn while they match.
 * Draft keeps its grid. Pure: it measures; the canvas moves and draws.
 */
import type { Rect } from "./geometry";

/** A guide line while two things match: vertical at x (`axis` "x") or horizontal at y, from one end to the other. */
export interface Guide {
  axis: "x" | "y";
  at: number;
  from: number;
  to: number;
}

const lines = (r: Rect, axis: "x" | "y"): number[] => (axis === "x" ? [r.x, r.x + r.w / 2, r.x + r.w] : [r.y, r.y + r.h / 2, r.y + r.h]);

/**
 * How far to nudge `moving` so one of its edges or centre lines meets another
 * item's within `reach`, along each axis (the nearest match wins), and the
 * guides for every line that then matches. `step`: the nudge is rounded to it
 * (a grid), and a line within half a step counts as matching.
 */
export function snapGuides(moving: Rect, others: Rect[], reach: number, step = 0): { dx: number; dy: number; guides: Guide[] } {
  const round = (v: number) => (step ? Math.round(v / step) * step : v);
  const near = step ? step / 2 + 1e-6 : 1e-6;
  const nudge = (axis: "x" | "y"): number => {
    let best: number | null = null;
    for (const o of others)
      for (const a of lines(moving, axis))
        for (const b of lines(o, axis)) {
          const d = b - a;
          if (Math.abs(d) <= reach && (best === null || Math.abs(d) < Math.abs(best))) best = d;
        }
    return best === null ? 0 : round(best);
  };
  const dx = nudge("x");
  const dy = nudge("y");
  const moved: Rect = { x: moving.x + dx, y: moving.y + dy, w: moving.w, h: moving.h };
  const guides: Guide[] = [];
  for (const axis of ["x", "y"] as const) {
    const seen = new Set<string>();
    for (const o of others)
      for (const a of lines(moved, axis))
        for (const b of lines(o, axis)) {
          if (Math.abs(a - b) > near) continue;
          // Along the other axis, from the far side of one to the far side of the other.
          const [lo, hi] = axis === "x" ? [Math.min(moved.y, o.y), Math.max(moved.y + moved.h, o.y + o.h)] : [Math.min(moved.x, o.x), Math.max(moved.x + moved.w, o.x + o.w)];
          const key = `${b}:${lo}:${hi}`;
          if (seen.has(key)) continue;
          seen.add(key);
          guides.push({ axis, at: b, from: lo, to: hi });
        }
  }
  return { dx, dy, guides };
}
