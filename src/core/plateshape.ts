/**
 * A backplate's shape (v0.9 E258): its corners are rounded, as they're made, the same on every plate and with nothing to
 * set. It's drawn so on a layout, on a sheet, in the build pack and in 3D, all from here. Nothing's measured to a corner:
 * a plate's size, what's laid out on it, Check and the pack's figures are from its edges, where they'd meet.
 */
export const PLATE_CORNER = 15;
/** A plate's corners' radius, mm: never more than half of it. */
export const plateCorner = (w: number, h: number): number => Math.min(PLATE_CORNER, w / 2, h / 2);

const n3 = (v: number) => Math.round(v * 1000) / 1000;
/**
 * A rectangle's outline as a path, the corners in `on` rounded (top left, top right, bottom right, bottom left): all four
 * of a plate; those of it that are in view where only a part's drawn.
 */
export function roundedPath(x: number, y: number, w: number, h: number, r: number, on: [boolean, boolean, boolean, boolean] = [true, true, true, true]): string {
  const [tl, tr, br, bl] = on.map((v) => (v ? r : 0)) as [number, number, number, number];
  const arc = (q: number, tx: number, ty: number) => (q ? `A${n3(q)} ${n3(q)} 0 0 1 ${n3(tx)} ${n3(ty)}` : "");
  return `M${n3(x + tl)} ${n3(y)}L${n3(x + w - tr)} ${n3(y)}${arc(tr, x + w, y + tr)}L${n3(x + w)} ${n3(y + h - br)}${arc(br, x + w - br, y + h)}L${n3(x + bl)} ${n3(y + h)}${arc(bl, x, y + h - bl)}L${n3(x)} ${n3(y + tl)}${arc(tl, x + tl, y)}Z`;
}
/** Which of a plate's corners are in a window on it (the build pack's, a page a part of a big one). */
export const cornersIn = (w: number, h: number, v: { x: number; y: number; w: number; h: number }): [boolean, boolean, boolean, boolean] => {
  const [l, t, r, b] = [v.x < 0.5, v.y < 0.5, v.x + v.w > w - 0.5, v.y + v.h > h - 0.5];
  return [l && t, r && t, r && b, l && b];
};
/** A plate's outline as points, clockwise from its top left as it's seen, for the 3D view. */
export function platePoints(x: number, y: number, w: number, h: number, steps = 6): [number, number][] {
  const r = plateCorner(w, h);
  const turn = (cx: number, cy: number, from: number): [number, number][] =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const a = ((from + (90 * i) / steps) * Math.PI) / 180;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    });
  return [...turn(x + r, y + r, 180), ...turn(x + w - r, y + r, 270), ...turn(x + w - r, y + h - r, 0), ...turn(x + r, y + h - r, 90)];
}
