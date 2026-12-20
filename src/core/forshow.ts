/**
 * What a panel has in 3D for show (v0.9 E259, E261, E263), as its mounting frame and its locks are: its gland plates,
 * its rain canopy and its earth bonds. There to be seen: nothing of it is a part, so it isn't on a layout or a sheet, in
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

// ---------------------------------------------------------------------------
// The earth bonds (v0.9 E261)

type Vec3 = [number, number, number];
/** An end of a lead: its stud's place on a face, which way that face looks, and which way along it the lead leaves its lug. */
export interface LeadEnd {
  p: Vec3;
  n: Vec3;
  t: Vec3;
}
/** A green and yellow lead with a lug and a stud at each end: `b` on a door (`leaf`), where it is with the door shut. */
export interface Lead3d {
  a: LeadEnd;
  b: LeadEnd;
  /** Which way its slack hangs or lies, and how long it is, mm. */
  way: Vec3;
  len: number;
  leaf?: number;
}
/** A door as it swings: its hinge across and out, which side that is, and how far it's open, degrees. */
export interface Swung {
  x: number;
  z: number;
  hinge: "left" | "right";
  deg: number;
}
/** A lead's own radius, mm. */
export const LEAD_R = 3;
const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a: Vec3): Vec3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const DOWN: Vec3 = [0, 1, 0];

/** An end on a door, where it is with the door open so far: turned about its hinge, out of the panel. */
export function endOn(e: LeadEnd, d: Swung): LeadEnd {
  const a = ((d.hinge === "left" ? 1 : -1) * d.deg * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const turn = ([x, y, z]: Vec3): Vec3 => [x * c - z * s, y, x * s + z * c];
  const r = turn([e.p[0] - d.x, e.p[1], e.p[2] - d.z]);
  return { p: [r[0] + d.x, r[1], r[2] + d.z], n: turn(e.n), t: turn(e.t) };
}

/** A smooth line through some points, `k` steps between each two. */
function through(pts: Vec3[], k = 9): Vec3[] {
  const at = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))]!;
  const out: Vec3[] = [];
  for (let i = 0; i + 1 < pts.length; i++)
    for (let j = 0; j < k; j++) {
      const u = j / k;
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      out.push([0, 1, 2].map((q) => 0.5 * (2 * b[q]! + (c[q]! - a[q]!) * u + (2 * a[q]! - 5 * b[q]! + 4 * c[q]! - d[q]!) * u * u + (3 * b[q]! - a[q]! - 3 * c[q]! + d[q]!) * u * u * u)) as Vec3);
    }
  return [...out, pts.at(-1)!];
}
const long = (pts: Vec3[]): number => pts.reduce((n, p, i) => (i ? n + Math.hypot(...add(p, pts[i - 1]!, -1)) : 0), 0);
/** A lead from one end to the other with `slack` mm of hang in the middle, standing off what it's on. */
function hung(a: LeadEnd, b: LeadEnd, way: Vec3, slack: number): Vec3[] {
  const leave = (e: LeadEnd): [Vec3, Vec3] => [add(add(e.p, e.t, 12), e.n, 3.5), add(add(e.p, e.t, 24), e.n, 8)];
  const [a0, a1] = leave(a);
  const [b0, b1] = leave(b);
  const mid = add(add([(a1[0] + b1[0]) / 2, (a1[1] + b1[1]) / 2, (a1[2] + b1[2]) / 2], way, slack), unit(add(a.n, b.n)), 22);
  return through([a0, a1, mid, b1, b0]);
}
/** The line a lead takes, its length always its own: what isn't needed to reach hangs. `door`, as the door its far end's on stands. */
export function leadPath(l: Lead3d, door?: Swung): Vec3[] {
  const b = door ? endOn(l.b, door) : l.b;
  let [lo, hi] = [0, l.len];
  if (long(hung(l.a, b, l.way, 0)) >= l.len) return hung(l.a, b, l.way, 0);
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (long(hung(l.a, b, l.way, mid)) > l.len) hi = mid;
    else lo = mid;
  }
  return hung(l.a, b, l.way, lo);
}
/** A lug and its stud, at its stud, its palm along x to where the lead leaves and its face at 0. */
export function lugModel(): Solid[] {
  return [
    round(0, 0, 7.5, 0, 1.6, TONE.zinc, { m: "metal" }),
    box(0, -4.5, 0, 10, 4.5, 1.6, TONE.zinc, { m: "metal" }),
    round(0, 3.5, 4.2, 8, 17, TONE.zinc, { m: "metal", axis: "x" }),
    round(0, 0, 5.8, 1.6, 6.2, TONE.steel, { m: "steel", sides: 6 }),
    round(0, 0, 3, 6.2, 9.5, TONE.steel, { m: "steel" }),
  ];
}

/** What the panel's bonds are worked out from: the enclosure, its doors, its backplates with what's on them, its walls, and its gland plates. */
export interface Bonded {
  w: number;
  h: number;
  d: number;
  /** A door's thickness, which it's hinged at the outside of. */
  t: number;
  off: number;
  frame: boolean;
  leaves: { x: number; y: number; w: number; h: number; hinge: "left" | "right" }[];
  /** Each backplate, and what's on it, in the enclosure's mm. */
  plates: { x: number; y: number; w: number; h: number; on: { x: number; y: number; w: number; h: number }[] }[];
  walls: { upright: boolean; at: number }[];
  glands: { side: GlandSide; plates: GlandPlate[]; taken: [number, number][] };
}
/** How far open a door's lead has to let it swing, degrees, and the slack it has left there, mm. */
export const SWING = 100;
const SLACK = 12;

/**
 * The panel's earth bonds (v0.9 E261), what the pack's *Put together* bonds to what (E254), seen: each door to the
 * enclosure beside its hinges, low down; each backplate to the enclosure; and each gland plate. For show.
 */
export function bonds3d(q: Bonded): Lead3d[] {
  const out: Lead3d[] = [];
  /** An upright face beside a place across, looking right (1) or left (-1): the enclosure's side, the frame's post, or an internal wall. */
  const beside = (x: number, way: 1 | -1, reach: number): number | undefined => {
    if (way > 0 ? x <= reach : x >= q.w - reach) return way > 0 ? 0 : q.w;
    const wall = q.walls.find((k) => k.upright && Math.abs(k.at - x) <= reach);
    return wall ? wall.at + way : undefined;
  };
  for (const [i, l] of q.leaves.entries()) {
    const way = l.hinge === "left" ? 1 : -1;
    const hx = l.hinge === "left" ? l.x : l.x + l.w;
    const y = l.y + l.h - Math.min(150, l.h * 0.4);
    const side = beside(hx, way, 1.5);
    const post = q.frame && side !== undefined && (side === 0 || side === q.w);
    const z = q.d - (post ? 34 : Math.min(62, q.d * 0.35));
    const a: LeadEnd =
      side !== undefined
        ? { p: [side + (post ? way * 46 : 0), y, z], n: [way, 0, 0], t: DOWN }
        : // Hinged between two doors, with no wall there: to the enclosure's foot, or its top, whichever the door's nearer.
          { p: [hx + way * 30, l.y + l.h > q.h / 2 ? q.h : 0, z], n: [0, l.y + l.h > q.h / 2 ? -1 : 1, 0], t: [way, 0, 0] };
    const b: LeadEnd = { p: [hx + way * 57, y, q.d - (q.frame ? 22 : 0)], n: [0, 0, -1], t: DOWN };
    const open = endOn(b, { x: hx, z: q.d + q.t, hinge: l.hinge, deg: SWING });
    out.push({ a, b, way: DOWN, len: Math.max(long(hung(a, open, DOWN, SLACK)), long(hung(a, b, DOWN, SLACK))), leaf: i });
  }
  for (const p of q.plates) {
    // By a side of it that's by the enclosure's (or by a wall): the lowest place with nothing laid out on it.
    const free = (x: number, y: number, w: number, h: number) => !p.on.some((k) => k.x < x + w && k.x + k.w > x && k.y < y + h && k.y + k.h > y);
    const sides = ([1, -1] as const).flatMap((way) => {
      const face = beside(way > 0 ? p.x : p.x + p.w, way, 60);
      if (face === undefined) return [];
      const x = way > 0 ? p.x : p.x + p.w - 50;
      const ys: number[] = [];
      for (let y = p.y + p.h - 140; y >= p.y + 30; y -= 20) ys.push(y);
      return ys.map((y) => ({ way, face, x, y }));
    });
    const bySide = (k: (typeof sides)[number]): Lead3d => {
      const a: LeadEnd = { p: [k.way > 0 ? k.x + 28 : k.x + 22, k.y + 12, q.off], n: [0, 0, 1], t: DOWN };
      const b: LeadEnd = { p: [k.face, k.y + 6, q.off + 62], n: [k.way, 0, 0], t: DOWN };
      return { a, b, way: DOWN, len: long(hung(a, b, DOWN, 34)) };
    };
    const room = sides.sort((a, b) => b.y - a.y || b.way - a.way).find((k) => free(k.x, k.y, 50, 110));
    if (room) {
      out.push(bySide(room));
      continue;
    }
    // Trunking up both its sides, as most have: along its foot, or its top, where that's by the enclosure's.
    const ends = [false, true].flatMap((up) => {
      if (up ? p.y > 60 : q.h - p.y - p.h > 60) return [];
      const y = up ? p.y : p.y + p.h - 34;
      const xs: number[] = [];
      for (let x = p.x + 30; x <= p.x + p.w - 130; x += 20) xs.push(x);
      return xs.filter((x) => free(x, y, 90, 34)).map((x) => ({ up, x }));
    });
    const end = ends[0];
    if (end) {
      const t: Vec3 = [1, 0, 0];
      const a: LeadEnd = { p: [end.x, end.up ? p.y + 17 : p.y + p.h - 17, q.off], n: [0, 0, 1], t };
      const b: LeadEnd = { p: [end.x, end.up ? 0 : q.h, q.off + 48], n: [0, end.up ? 1 : -1, 0], t };
      out.push({ a, b, way: t, len: long(hung(a, b, t, 22)) });
    } else if (sides[0]) out.push(bySide(sides[0]));
  }
  const { side, plates, taken } = q.glands;
  const [y, n]: [number, Vec3] = side === "top" ? [0, [0, 1, 0]] : [q.h, [0, -1, 0]];
  for (const g of plates) {
    // On its inside near its front edge, clear of the glands through it, and on to the enclosure in front of it.
    const xs = [g.x + 34, g.x + g.w - 84, g.x + g.w / 2 - 25];
    const x = xs.find((v) => !taken.some(([gx, gz]) => gx > v - 40 && gx < v + 90 && gz > g.z + g.d - 60)) ?? xs[0]!;
    const t: Vec3 = [1, 0, 0];
    const way = unit(add(t, n, 0.5));
    const a: LeadEnd = { p: [x, y, g.z + g.d - 20], n, t };
    const b: LeadEnd = { p: [x, y, Math.min(g.z + g.d + 28, q.d - 14)], n, t };
    out.push({ a, b, way, len: long(hung(a, b, way, 26)) });
  }
  return out;
}
