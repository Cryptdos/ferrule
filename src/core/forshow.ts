/**
 * What a panel has in 3D for show (v0.9 E259, E261, E263), as its mounting frame and its locks are: its gland plates,
 * its rain canopy and its earth bonds. There to be seen: nothing of it is a part, so it isn't on a layout or a sheet, in
 * the bill or in Check, and the panel's own sizes don't change with it. All in the enclosure's mm: x across from its
 * left, y down from its top, z out of its back. Generic: no maker's look (R45).
 */
import { depthOf, doorCutout } from "./ga";
import type { GaItem, GlandSide, Project } from "./model";
import { TONE } from "./models3d";
import { round, type Solid } from "./solids";

/** A cut-out with nothing in it (v0.9 E192): no part, and where it's square, no device with a depth, which would be what's fitted there. */
export function bareCutout(project: Project, it: GaItem) {
  const c = it.kind === "device" && !it.refs?.length && !it.module ? doorCutout(project, it) : null;
  return c && ("d" in c || !depthOf(project, it)) ? c : null;
}
/** Is a cable gland laid out on the top, or the bottom: a round cut-out with nothing in it? */
const glandOn = (project: Project, side: GlandSide): boolean =>
  project.pages.some((p) => p.ga?.view === side && (p.gaItems ?? []).some((it) => "d" in (bareCutout(project, it) ?? {})));

/** Which its gland plates are on (v0.9 E259): as set; else the top, or the bottom where that's where its glands are and none's on the top. */
export function glandSide(project: Project): GlandSide {
  return project.panel?.glandPlates ?? (glandOn(project, "bottom") && !glandOn(project, "top") ? "bottom" : "top");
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
