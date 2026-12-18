/**
 * A window sized by dragging an edge or a corner (v0.9 E71, held to the screen by E146): that side follows the pointer
 * and the other stays where it is, the whole window on the screen and no smaller than the least. A window moved partly
 * off the screen comes wholly onto it as it's sized: before E146 its far edge stayed off.
 */
export type Edge = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
export const EDGES: Edge[] = ["n", "s", "e", "w", "ne", "nw", "se", "sw"];
/** The least a window is sized to (v0.9 E146; it was 380 × 160). */
export const LEAST = { w: 500, h: 300 };
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** One way across: where it starts and how long it is, `lo` or `hi` the side dragged. */
function along(at: number, len: number, by: number, side: "lo" | "hi" | null, screen: number, least: number): [number, number] {
  const min = Math.min(least, screen);
  let lo = Math.max(0, Math.min(at, screen - min));
  let hi = Math.max(min, Math.min(at + len, screen));
  if (side === "hi") hi = Math.min(screen, Math.max(lo + min, at + len + by));
  else if (side === "lo") lo = Math.max(0, Math.min(hi - min, at + by));
  // Neither side of this way is dragged: it's left as it is.
  else return [at, len];
  return [Math.round(lo), Math.round(hi - lo)];
}

export function sizedBy(edge: Edge, from: Box, dx: number, dy: number, screen: { w: number; h: number }, least = LEAST): Box {
  const [x, w] = along(from.x, from.w, dx, edge.includes("e") ? "hi" : edge.includes("w") ? "lo" : null, screen.w, least.w);
  const [y, h] = along(from.y, from.h, dy, edge.includes("s") ? "hi" : edge.includes("n") ? "lo" : null, screen.h, least.h);
  return { x, y, w, h };
}
