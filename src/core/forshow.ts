/**
 * What a panel has in 3D for show (v0.9 E259, E263), as its mounting frame and its locks are: its gland plates and its
 * rain canopy (its earth bonds, v0.9 E261, came out with v0.9 E264: they got in the way). There to be seen: nothing of it is a part, so it isn't on a layout or a sheet, in
 * the bill or in Check, and the panel's own sizes don't change with it. All in the enclosure's mm: x across from its
 * left, y down from its top, z out of its back. Generic: no maker's look (R45).
 */
import { depthOf, doorCutout } from "./ga";
import type { GaItem, GlandSide, Project } from "./model";
import { TONE } from "./models3d";
import { box, prism, round, type Solid } from "./solids";

/** A cut-out with nothing in it (v0.9 E192): no part, and where it's square, no device with a depth, which would be what's fitted there. */
export function bareCutout(project: Project, it: GaItem) {
  const c = it.kind === "device" && !it.refs?.length && !it.module ? doorCutout(project, it) : null;
  return c && ("d" in c || !depthOf(project, it)) ? c : null;
}
/** Is a cable gland laid out on the top, or the bottom: a round cut-out with nothing in it? */
const glandOn = (project: Project, side: GlandSide): boolean =>
  project.pages.some((p) => p.ga?.view === side && (p.gaItems ?? []).some((it) => "d" in (bareCutout(project, it) ?? {})));

/**
 * Which its gland plates are on (v0.9 E259): as set; else the bottom under a rain canopy (E263), as they'd let the wet in
 * on the top; else the top, or the bottom where that's where its glands are and none's on the top.
 */
export function glandSide(project: Project): GlandSide {
  return project.panel?.glandPlates ?? (project.panel?.canopy || (glandOn(project, "bottom") && !glandOn(project, "top")) ? "bottom" : "top");
}

/** A gland plate as it lies: its top left across and back to front, and its size. */
export interface GlandPlate {
  x: number;
  z: number;
  w: number;
  d: number;
}
/** A panel up to this wide has one gland plate, and another for each as much again, mm. */
const EVERY = 600;
/** In from the enclosure's sides and its back, between two, the most one is front to back, and what's left in front of it, mm. */
const PLATE = { side: 22, back: 15, gap: 24, deep: 136, front: 45, corner: 12, thick: 2 } as const;
/** A gland plate's thickness, mm. */
export const GLAND_PLATE = PLATE.thick;

/** A panel's gland plates (v0.9 E259), side by side and alike, set in from its sides and towards its back; none where there's no room for one. */
export function glandPlates(w: number, d: number): GlandPlate[] {
  const n = Math.max(1, Math.ceil(w / EVERY));
  const each = (w - 2 * PLATE.side - (n - 1) * PLATE.gap) / n;
  const deep = Math.min(PLATE.deep, d - PLATE.back - PLATE.front);
  if (each < 50 || deep < 40) return [];
  return Array.from({ length: n }, (_, i) => ({ x: PLATE.side + i * (each + PLATE.gap), z: PLATE.back, w: each, d: deep }));
}
/** A gland plate's outline, its corners rounded, across and back to front. */
export function glandOutline(g: GlandPlate): [number, number][] {
  const r = PLATE.corner;
  const corner = (cx: number, cz: number, from: number): [number, number][] => Array.from({ length: 7 }, (_, i) => [cx + r * Math.cos(from + (i * Math.PI) / 12), cz + r * Math.sin(from + (i * Math.PI) / 12)]);
  return [...corner(g.x + g.w - r, g.z + g.d - r, 0), ...corner(g.x + r, g.z + g.d - r, Math.PI / 2), ...corner(g.x + r, g.z + r, Math.PI), ...corner(g.x + g.w - r, g.z + r, (3 * Math.PI) / 2)];
}
/** The screws round a gland plate's edge: at its corners, and between them about every 100 mm. `face` is its outside, and `out` which way that looks, up (-1) or down (1). */
export function glandScrews(g: GlandPlate, face: number, out: 1 | -1): Solid[] {
  const IN = 11;
  const along = (a: number, b: number): number[] => {
    const n = Math.max(1, Math.round((b - a) / 100));
    return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  };
  const xs = along(g.x + IN, g.x + g.w - IN);
  const zs = along(g.z + IN, g.z + g.d - IN);
  const at: [number, number][] = [...xs.flatMap((x): [number, number][] => [[x, zs[0]!], [x, zs.at(-1)!]]), ...zs.slice(1, -1).flatMap((z): [number, number][] => [[xs[0]!, z], [xs.at(-1)!, z]])];
  return at.flatMap(([x, z]) => [round(x, z, 5, face, face + out * 2.6, TONE.steel, { m: "steel", axis: "y", sides: 24, e: 0.8 }), round(x, z, 2, face + out * 2.6, face + out * 2.7, TONE.dark, { axis: "y", sides: 6 })]);
}

/** A rain canopy's (v0.9 E263): out past the panel's sides and its front, its lip turned down, the lip's clearance over the door's top, its sheet, mm; and its fall, a mm. */
const HOOD = { side: 30, front: 70, lip: 22, clear: 6, t: 2, fall: 0.14 } as const;
/**
 * A rain canopy over a panel (v0.9 E263): a sloped sheet falling to the front, past it and both sides, with a lip turned
 * down round it, on a web up from each of the panel's sides. Its lip stops short of the door's top, so the door opens
 * under it. `sheet`, the enclosure's own; `face`, its door's; `back`, its back's outside.
 */
export function canopyModel(w: number, sheet: number, face: number, back: number, c: string): Solid[] {
  const [x0, x1, zf] = [-sheet - HOOD.side, w + sheet + HOOD.side, face + HOOD.front];
  const front = -sheet - HOOD.clear - HOOD.lip;
  const top = (z: number) => front - (zf - z) * HOOD.fall;
  const look = { m: "paint" as const };
  const under = face - 12;
  const strip = (a: number, b: number): Solid => prism([[top(zf), zf], [top(back), back], [top(back) + HOOD.lip, back], [top(zf) + HOOD.lip, zf]], [a, b], c, { ...look, axis: "x" });
  const web = (a: number, b: number): Solid => prism([[-sheet, back], [top(back) + HOOD.t, back], [top(under) + HOOD.t, under], [-sheet, under]], [a, b], c, { ...look, axis: "x" });
  return [
    prism([[top(zf), zf], [top(back), back], [top(back) + HOOD.t, back], [top(zf) + HOOD.t, zf]], [x0, x1], c, { ...look, axis: "x" }),
    box(x0, top(zf), zf - HOOD.t, x1, top(zf) + HOOD.lip, zf, c, look),
    strip(x0, x0 + HOOD.t),
    strip(x1 - HOOD.t, x1),
    box(0, top(back), back, w, -sheet, back + HOOD.t, c, look),
    web(-sheet, 0),
    web(w, w + sheet),
  ];
}
