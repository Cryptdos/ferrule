/**
 * A backplate's shape (v0.9 E260): its corners are cut off, as they're commonly made, the same on every plate and with
 * nothing to set. It's drawn so on a layout, on a sheet, in the build pack and in 3D, all from here. Nothing's measured
 * to a cut: a plate's size, what's laid out on it and the pack's figures are from its edges, where they'd meet.
 */
export const PLATE_CUT = { x: 18, y: 24 } as const;
export interface Cut {
  x: number;
  y: number;
}
/** How much of a plate's corners is cut off, along and down, mm: never more than a third of a side. */
export const plateCut = (w: number, h: number): Cut => ({ x: Math.min(PLATE_CUT.x, w / 3), y: Math.min(PLATE_CUT.y, h / 3) });

const n3 = (v: number) => Math.round(v * 1000) / 1000;
/**
 * A rectangle's outline as a path, the corners in `on` cut off (top left, top right, bottom right, bottom left): all four
 * of a plate; those of it that are in view where only a part's drawn. With no `cut` it's the rectangle.
 */
export function platePath(x: number, y: number, w: number, h: number, cut?: Cut, on: [boolean, boolean, boolean, boolean] = [true, true, true, true], k = 1): string {
  const [cx, cy] = [(cut?.x ?? 0) * k, (cut?.y ?? 0) * k];
  const corner = (i: number, px: number, py: number, pts: [number, number][]) => (cut && on[i] ? pts : [[px, py] as [number, number]]);
  const pts = [
    ...corner(0, x, y, [[x, y + cy], [x + cx, y]]),
    ...corner(1, x + w, y, [[x + w - cx, y], [x + w, y + cy]]),
    ...corner(2, x + w, y + h, [[x + w, y + h - cy], [x + w - cx, y + h]]),
    ...corner(3, x, y + h, [[x + cx, y + h], [x, y + h - cy]]),
  ];
  return `${pts.map(([px, py], i) => `${i ? "L" : "M"}${n3(px)} ${n3(py)}`).join("")}Z`;
}
/** Which of a plate's corners are in a window on it (the build pack's, a page a part of a big one). */
export const cornersIn = (w: number, h: number, v: { x: number; y: number; w: number; h: number }): [boolean, boolean, boolean, boolean] => {
  const [l, t, r, b] = [v.x < 0.5, v.y < 0.5, v.x + v.w > w - 0.5, v.y + v.h > h - 0.5];
  return [l && t, r && t, r && b, l && b];
};
/** A plate's outline as points, clockwise from its top left as it's seen, for the 3D view. */
export function platePoints(x: number, y: number, w: number, h: number): [number, number][] {
  const { x: cx, y: cy } = plateCut(w, h);
  return [[x, y + cy], [x + cx, y], [x + w - cx, y], [x + w, y + cy], [x + w, y + h - cy], [x + w - cx, y + h], [x + cx, y + h], [x, y + h - cy]];
}
/** Does something on a plate run over a corner that's cut off, by more than half a millimetre: there's no steel under it. */
export function overCut(plate: { w: number; h: number }, b: { x: number; y: number; w: number; h: number }): boolean {
  const { x: cx, y: cy } = plateCut(plate.w, plate.h);
  // How far its nearest corner is in from each of the plate's two edges there.
  const reach = [[b.x, b.y], [plate.w - b.x - b.w, b.y], [plate.w - b.x - b.w, plate.h - b.y - b.h], [b.x, plate.h - b.y - b.h]] as const;
  return reach.some(([dx, dy]) => dx / cx + dy / cy < 1 - 0.5 / Math.min(cx, cy));
}
