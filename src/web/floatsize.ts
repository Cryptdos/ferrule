/** A panel floating over the sheet, sized by dragging its edges (v0.9 E769) and its foot (E881). */
export interface FloatAt {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface FloatEdge {
  left?: boolean;
  right?: boolean;
  foot?: boolean;
}
export const FLOAT = { least: 260, most: 760, short: 120, /** What's left clear under it. */ under: 10 };

const within = (n: number, least: number, most: number) => Math.round(Math.max(least, Math.min(most, n)));

/** Where a drag of (dx, dy) from `from` leaves it: the side that isn't dragged stays where it is, and it stays on the sheet. */
export function floatSized(from: FloatAt, dx: number, dy: number, edge: FloatEdge, room: { w: number; h: number }): FloatAt {
  const w = edge.left ? within(from.w - dx, FLOAT.least, Math.min(FLOAT.most, from.x + from.w)) : edge.right ? within(from.w + dx, FLOAT.least, Math.min(FLOAT.most, room.w - from.x)) : from.w;
  return { x: edge.left ? from.x + from.w - w : from.x, y: from.y, w, h: edge.foot ? within(from.h + dy, FLOAT.short, Math.max(FLOAT.short, room.h - from.y - FLOAT.under)) : from.h };
}
