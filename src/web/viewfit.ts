/**
 * A sheet's view as its tile changes size (v0.9 E202): fitted again where the whole of it was in view, else left at its
 * zoom about the same middle. Pure, in the sheet's mm: a view is its top left and how much of the sheet its width takes.
 */
export interface View {
  x: number;
  y: number;
  w: number;
}
export interface Box {
  w: number;
  h: number;
}
export interface Span {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Whether the whole of something is in view in a box this size, px; a millimetre over is in. */
export function wholeIn(view: View, box: Box, what: Span): boolean {
  const h = (view.w / Math.max(1, box.w)) * box.h;
  return view.x <= what.x0 + 1 && view.y <= what.y0 + 1 && view.x + view.w >= what.x1 - 1 && view.y + h >= what.y1 - 1;
}

/** The same zoom about the same middle, in a box of another size. */
export function sameMiddle(view: View, was: Box, now: Box): View {
  const mmPerPx = view.w / Math.max(1, was.w);
  const [cx, cy] = [view.x + view.w / 2, view.y + (mmPerPx * was.h) / 2];
  const w = mmPerPx * now.w;
  return { x: cx - w / 2, y: cy - (mmPerPx * now.h) / 2, w };
}
