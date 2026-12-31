/**
 * The 3D view's solids as triangles and the edges drawn over them (v0.9 E154), gathered into arrays the graphics card takes
 * as they are. A round or a flat shape is worked out once, from nought, and put where it goes each time after (v0.9 E883): a
 * strip's screws and clamps are mostly the same few, and a panel's relays and lamps. Nothing here draws.
 */
import type { Range, Solid } from "../core/solids";

export type V = [number, number, number];
/** Numbers in an array that grows as they come. */
export class Floats {
  a = new Float32Array(720);
  n = 0;
  /** Room for `k` more: where they start. */
  room(k: number): number {
    const at = this.n;
    this.n += k;
    if (this.n > this.a.length) {
      const more = new Float32Array(Math.max(this.a.length * 2, this.n));
      more.set(this.a.subarray(0, at));
      this.a = more;
    }
    return at;
  }
  put(...v: number[]): void {
    const at = this.room(v.length);
    for (let i = 0; i < v.length; i++) this.a[at + i] = v[i]!;
  }
  all(): Float32Array {
    return this.a.slice(0, this.n);
  }
}
/** Positions, which way each corner faces and its colour, three figures a corner; `edge`, two corners a line. */
export interface Gather {
  pos: Floats;
  nor: Floats;
  col: Floats;
  edge: Floats;
}
export const gather = (): Gather => ({ pos: new Floats(), nor: new Floats(), col: new Floats(), edge: new Floats() });
/** A shape's triangles, by its corners' places in its outline then its holes (three.js's). */
export type Triangulate = (outline: [number, number][], holes: [number, number][][]) => number[][];

const three = (f: Floats, a: V, b: V, c: V) => {
  const at = f.room(9);
  const o = f.a;
  o[at] = a[0];
  o[at + 1] = a[1];
  o[at + 2] = a[2];
  o[at + 3] = b[0];
  o[at + 4] = b[1];
  o[at + 5] = b[2];
  o[at + 6] = c[0];
  o[at + 7] = c[1];
  o[at + 8] = c[2];
};
const line = (g: Gather, a: V, b: V) => {
  const at = g.edge.room(6);
  const o = g.edge.a;
  o[at] = a[0];
  o[at + 1] = a[1];
  o[at + 2] = a[2];
  o[at + 3] = b[0];
  o[at + 4] = b[1];
  o[at + 5] = b[2];
};
/** One triangle facing `n`, its corners turned about if they go round the other way. */
function tri(g: Gather, a: V, b: V, c: V, na: V, nb: V, nc: V, col: V): void {
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const facing = (uy * vz - uz * vy) * (na[0] + nb[0] + nc[0]) + (uz * vx - ux * vz) * (na[1] + nb[1] + nc[1]) + (ux * vy - uy * vx) * (na[2] + nb[2] + nc[2]);
  if (facing < 0) {
    three(g.pos, a, c, b);
    three(g.nor, na, nc, nb);
  } else {
    three(g.pos, a, b, c);
    three(g.nor, na, nb, nc);
  }
  three(g.col, col, col, col);
}
const quad = (g: Gather, a: V, b: V, c: V, d: V, n: V, col: V) => {
  tri(g, a, b, c, n, n, n, col);
  tri(g, a, c, d, n, n, n, col);
};
/** A solid's own axes, (across, across, along), as x, y and z. */
const axes = (axis: "x" | "y" | "z" | undefined, p: number, q: number, along: number): V => (axis === "x" ? [along, p, q] : axis === "y" ? [p, along, q] : [p, q, along]);

/** A shape worked out from nought, kept for every part that has one like it. */
interface Shape {
  pos: Float32Array;
  nor: Float32Array;
  edge: Float32Array;
}
const shapes = new Map<string, Shape>();
/** Many times what a full panel has; past it they're worked out afresh. */
const MOST_SHAPES = 4000;
const WHITE: V = [1, 1, 1];
function shapeOf(key: string, make: (g: Gather) => void): Shape {
  let s = shapes.get(key);
  if (s) return s;
  const g = gather();
  make(g);
  s = { pos: g.pos.all(), nor: g.nor.all(), edge: g.edge.all() };
  if (shapes.size >= MOST_SHAPES) shapes.clear();
  shapes.set(key, s);
  return s;
}
/** How many are kept (the tests'). */
export const shapesKept = (): number => shapes.size;
const moved = (f: Floats, from: Float32Array, by: V) => {
  const at = f.room(from.length);
  const o = f.a;
  for (let i = 0; i < from.length; i += 3) {
    o[at + i] = from[i]! + by[0];
    o[at + i + 1] = from[i + 1]! + by[1];
    o[at + i + 2] = from[i + 2]! + by[2];
  }
};
function put(g: Gather, s: Shape, by: V, col: V): void {
  moved(g.pos, s.pos, by);
  moved(g.edge, s.edge, by);
  const n = g.nor.room(s.nor.length);
  g.nor.a.set(s.nor, n);
  const c = g.col.room(s.pos.length);
  for (let i = 0; i < s.pos.length; i += 3) {
    g.col.a[c + i] = col[0];
    g.col.a[c + i + 1] = col[1];
    g.col.a[c + i + 2] = col[2];
  }
}

export function addBox(g: Gather, x: Range, y: Range, z: Range, col: V): void {
  const c = (i: number, j: number, k: number): V => [x[i]!, y[j]!, z[k]!];
  quad(g, c(0, 0, 1), c(1, 0, 1), c(1, 1, 1), c(0, 1, 1), [0, 0, 1], col);
  quad(g, c(0, 0, 0), c(1, 0, 0), c(1, 1, 0), c(0, 1, 0), [0, 0, -1], col);
  quad(g, c(0, 0, 0), c(1, 0, 0), c(1, 0, 1), c(0, 0, 1), [0, -1, 0], col);
  quad(g, c(0, 1, 0), c(1, 1, 0), c(1, 1, 1), c(0, 1, 1), [0, 1, 0], col);
  quad(g, c(0, 0, 0), c(0, 1, 0), c(0, 1, 1), c(0, 0, 1), [-1, 0, 0], col);
  quad(g, c(1, 0, 0), c(1, 1, 0), c(1, 1, 1), c(1, 0, 1), [1, 0, 0], col);
  for (const k of [0, 1]) {
    line(g, c(0, 0, k), c(1, 0, k));
    line(g, c(1, 0, k), c(1, 1, k));
    line(g, c(1, 1, k), c(0, 1, k));
    line(g, c(0, 1, k), c(0, 0, k));
  }
  for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) line(g, c(i, j, 0), c(i, j, 1));
}

/** A round thing turned about nought, its outline and how many sides it has given. */
function turnedShape(g: Gather, prof: readonly [number, number][], axis: "x" | "y" | "z" | undefined, sides: number | undefined): void {
  const most = Math.max(...prof.map((p) => p[0]));
  const n = sides ?? Math.min(64, Math.max(16, Math.round(most * 3)));
  // A few sides are flats (a nut), more are one round.
  const flat = n <= 12;
  let area = 0;
  prof.forEach((p, i) => {
    const q = prof[(i + 1) % prof.length]!;
    area += p[0] * q[1] - q[0] * p[1];
  });
  const way = area < 0 ? -1 : 1;
  const at = (r: number, along: number, a: number): V => axes(axis, r * Math.cos(a), r * Math.sin(a), along);
  const nor = (nr: number, na: number, a: number): V => axes(axis, nr * Math.cos(a), nr * Math.sin(a), na);
  for (let i = 0; i + 1 < prof.length; i++) {
    const [r0, z0] = prof[i]!;
    const [r1, z1] = prof[i + 1]!;
    const len = Math.hypot(r1 - r0, z1 - z0);
    if (len < 1e-6 || (r0 < 1e-6 && r1 < 1e-6)) continue;
    const [nr, na] = [(way * (z1 - z0)) / len, (-way * (r1 - r0)) / len];
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * Math.PI * 2;
      const a1 = ((k + 1) / n) * Math.PI * 2;
      const [m0, m1] = flat ? [(a0 + a1) / 2, (a0 + a1) / 2] : [a0, a1];
      const [p, q, u, v] = [at(r0, z0, a0), at(r0, z0, a1), at(r1, z1, a1), at(r1, z1, a0)];
      if (r0 > 1e-6) tri(g, p, q, u, nor(nr, na, m0), nor(nr, na, m1), nor(nr, na, m1), WHITE);
      if (r1 > 1e-6) tri(g, p, u, v, nor(nr, na, m0), nor(nr, na, m1), nor(nr, na, m0), WHITE);
      if (flat && Math.abs(nr) > 0.5) line(g, p, v);
    }
    // Its rims, where its outline turns a corner.
    const next = prof[i + 2];
    if (next && r1 > 1e-6) {
      const l2 = Math.hypot(next[0] - r1, next[1] - z1) || 1;
      if (((r1 - r0) * (next[0] - r1) + (z1 - z0) * (next[1] - z1)) / (len * l2) < 0.5) for (let k = 0; k < n; k++) line(g, at(r1, z1, (k / n) * Math.PI * 2), at(r1, z1, ((k + 1) / n) * Math.PI * 2));
    }
  }
}
export function addTurned(g: Gather, s: Extract<Solid, { t: "turned" }>, col: V): void {
  const shape = shapeOf(`t${s.axis ?? "z"}${s.sides ?? ""}|${s.prof.join(";")}`, (o) => turnedShape(o, s.prof, s.axis, s.sides));
  put(g, shape, axes(s.axis, s.at[0], s.at[1], 0), col);
}

/** A hundred-thousandth of a millimetre: figures the same but for how they were added up are one. */
const near = (n: number) => Math.round(n * 1e5) / 1e5;
export function addPrism(cut: Triangulate, g: Gather, s: Extract<Solid, { t: "prism" }>, col: V): void {
  const [x0, y0] = s.pts[0]!;
  const pts = s.pts.map(([x, y]): [number, number] => [near(x - x0), near(y - y0)]);
  const h: Range = [0, near(s.h[1] - s.h[0])];
  const shape = shapeOf(`p${s.axis ?? "z"}|${h[1]}|${pts.join(";")}`, (o) => {
    let area = 0;
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length]!;
      area += p[0] * q[1] - q[0] * p[1];
    });
    const way = area < 0 ? -1 : 1;
    const at = (i: number, k: 0 | 1): V => axes(s.axis, pts[i]![0], pts[i]![1], h[k]);
    for (const f of cut(pts, []))
      for (const k of [0, 1] as const) {
        const n = axes(s.axis, 0, 0, k === (h[1] >= h[0] ? 1 : 0) ? 1 : -1);
        tri(o, at(f[0]!, k), at(f[1]!, k), at(f[2]!, k), n, n, n, WHITE);
      }
    pts.forEach((p, i) => {
      const j = (i + 1) % pts.length;
      const q = pts[j]!;
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      quad(o, at(i, 0), at(j, 0), at(j, 1), at(i, 1), axes(s.axis, (way * (q[1] - p[1])) / l, (-way * (q[0] - p[0])) / l, 0), WHITE);
      line(o, at(i, 0), at(j, 0));
      line(o, at(i, 1), at(j, 1));
      line(o, at(i, 0), at(i, 1));
    });
  });
  put(g, shape, axes(s.axis, x0, y0, s.h[0]), col);
}

/** A sheet with holes cut through it (v0.9 E192): `outline` and each hole in its two ways across, `h` its thickness along `axis`. */
export function addSheet(cut: Triangulate, g: Gather, outline: [number, number][], holes: [number, number][][], h: Range, axis: "x" | "y" | "z", col: V): void {
  const all = [outline, ...holes].flat();
  const at = (p: [number, number], k: 0 | 1): V => axes(axis, p[0], p[1], h[k]);
  for (const f of cut(outline, holes))
    for (const k of [0, 1] as const) {
      const n = axes(axis, 0, 0, k ? 1 : -1);
      tri(g, at(all[f[0]!]!, k), at(all[f[1]!]!, k), at(all[f[2]!]!, k), n, n, n, col);
    }
  for (const loop of [outline, ...holes])
    loop.forEach((p, i) => {
      const q = loop[(i + 1) % loop.length]!;
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      quad(g, at(p, 0), at(q, 0), at(q, 1), at(p, 1), axes(axis, (q[1] - p[1]) / l, (p[0] - q[0]) / l, 0), col);
      line(g, at(p, 0), at(q, 0));
      line(g, at(p, 1), at(q, 1));
      if (loop.length <= 4) line(g, at(p, 0), at(p, 1));
    });
}
/** One solid into what's gathered. */
export function addSolid(cut: Triangulate, g: Gather, s: Extract<Solid, { t: "box" | "turned" | "prism" }>, col: V): void {
  if (s.t === "box") addBox(g, s.x, s.y, s.z, col);
  else if (s.t === "turned") addTurned(g, s, col);
  else addPrism(cut, g, s, col);
}
