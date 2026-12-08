/**
 * Snap guides (v0.8 E91, E177): in Layout and Annotate, where things are placed
 * freely, a dragged selection's edges and centre lines snap to another item's
 * edges and centre lines close by, and a guide is drawn while they match: one
 * each way at most, to the nearest item that matches, between the two and no
 * further, that item outlined and the line it matched ticked. Only items within
 * a reach of the dragged one count. Draft keeps its grid. Pure: it measures;
 * the canvas moves and draws.
 */
import type { Rect } from "./geometry";

/**
 * A guide line while two things match: vertical at x (`axis` "x") or horizontal at y, from one end to the other.
 * `target`: what's snapped to, outlined while the guide is up; the guide ends on it, at `to`, where it's ticked.
 */
export interface Guide {
  axis: "x" | "y";
  at: number;
  from: number;
  to: number;
  target: Rect;
}

const lines = (r: Rect, axis: "x" | "y"): number[] => (axis === "x" ? [r.x, r.x + r.w / 2, r.x + r.w] : [r.y, r.y + r.h / 2, r.y + r.h]);

/** How far apart two rectangles are: 0 where they touch or overlap. */
export function rectGap(a: Rect, b: Rect): number {
  const dx = Math.max(0, b.x - (a.x + a.w), a.x - (b.x + b.w));
  const dy = Math.max(0, b.y - (a.y + a.h), a.y - (b.y + b.h));
  return Math.hypot(dx, dy);
}

/**
 * How far to nudge `moving` so one of its edges or centre lines meets another
 * item's within `reach`, along each axis (the nearest match wins), and at most
 * one guide each way: to the nearest item whose line then matches. `step`: the
 * nudge is rounded to it (a grid), and a line within half a step counts as
 * matching. `near`: only items within this of the dragged one count (E177); by
 * default forty times the reach.
 */
export function snapGuides(moving: Rect, others: Rect[], reach: number, step = 0, near = reach * 40): { dx: number; dy: number; guides: Guide[] } {
  const round = (v: number) => (step ? Math.round(v / step) * step : v);
  const match = step ? step / 2 + 1e-6 : 1e-6;
  const close = others.filter((o) => rectGap(moving, o) <= near);
  const nudge = (axis: "x" | "y"): number => {
    let best: { d: number; gap: number } | null = null;
    for (const o of close)
      for (const a of lines(moving, axis))
        for (const b of lines(o, axis)) {
          const d = b - a;
          if (Math.abs(d) > reach) continue;
          const gap = rectGap(moving, o);
          if (!best || Math.abs(d) < Math.abs(best.d) - 1e-9 || (Math.abs(Math.abs(d) - Math.abs(best.d)) <= 1e-9 && gap < best.gap)) best = { d, gap };
        }
    return best === null ? 0 : round(best.d);
  };
  const dx = nudge("x");
  const dy = nudge("y");
  const moved: Rect = { x: moving.x + dx, y: moving.y + dy, w: moving.w, h: moving.h };
  const guides: Guide[] = [];
  for (const axis of ["x", "y"] as const) {
    // The nearest item one of whose lines now matches one of the dragged one's.
    let best: { o: Rect; b: number; gap: number } | null = null;
    for (const o of close) {
      const gap = rectGap(moved, o);
      if (best && gap >= best.gap) continue;
      for (const a of lines(moved, axis))
        for (const b of lines(o, axis)) if (Math.abs(a - b) <= match && (!best || gap < best.gap)) best = { o, b, gap };
    }
    if (!best) continue;
    // Along the other axis, from the dragged one's middle to the target's, the guide ending on the target.
    const mid = (r: Rect) => (axis === "x" ? r.y + r.h / 2 : r.x + r.w / 2);
    guides.push({ axis, at: best.b, from: mid(moved), to: mid(best.o), target: best.o });
  }
  return { dx, dy, guides };
}
