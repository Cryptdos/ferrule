/**
 * The 3D view's scene (v0.9 E18; its own file since E87): the panel as `panel3d` reads it, drawn with three.js, which is
 * loaded only when the view opens. The renderer, the camera and its controls last as long as the view does; the panel in
 * it is drawn again as the layout changes, so where it's looked from stays (v0.9 E87).
 */
import { platePoints } from "../core/plateshape";
import type * as T3 from "three";
import type { OrbitControls as Orbit } from "three/examples/jsm/controls/OrbitControls.js";
import type { Asset, Project } from "../core/model";
import type { SetView, Shot } from "../core/shots";
import { GLAND_PLATE, glandOutline } from "../core/forshow";
import { PAINT, SHEET, backOf, panel3d, type Block3d, type BlockKind, type Frame, type Hole3d, type Panel3d } from "../core/panel3d";
import { bounds, type Mat, type Range, type Solid } from "../core/solids";
import { ovalOutline } from "../core/models3d";
import type { PartState } from "../core/states3d";

/** A part with no model of its own (v0.9 E154): a box, by its kind. */
const COLOURS: Record<BlockKind, string> = { device: "#9db4cc", rail: "#c9ccd1", trunking: "#8a8f96", earthbar: "#c8814a", assembly: "#d9dbd6", label: "#f2f2ee", handle: "#2b2d31", shaft: "#c9cdd1" };
/** The door's swing open, degrees. */
const OPEN = 100;

type V = [number, number, number];
/** Where it's looked from, and at: kept while the view's moved into a tile and out of it. */
export interface Look {
  from: [number, number, number];
  at: [number, number, number];
}

/** The camera's angle of view, up and down, degrees. */
const ANGLE = 35;
/** Which way each view looks from (v0.9 E154): across, up and out. */
export const WAYS = { start: [0.42, 0.24, 1], open: [0.16, 0.2, 1], front: [0, 0, 1] } as const;

/**
 * A view of the whole panel from one way, as near as it all fits in a picture `aspect` wide to high (v0.9 E154): each
 * corner of its box within the picture, a little in from its edges.
 */
export function fitLook(m: Pick<Panel3d, "w" | "h" | "d"> & Partial<Pick<Panel3d, "leaves" | "canopy">>, way: readonly [number, number, number], aspect: number, open = false): Look {
  const pts: V[] = [];
  for (const x of [-m.w / 2, m.w / 2]) for (const y of [-m.h / 2, m.h / 2]) for (const z of [-m.d / 2, m.d / 2 + 40]) pts.push([x, y, z]);
  // Its rain canopy, past it all round (v0.9 E263).
  if (m.canopy) {
    const c = bounds(m.canopy);
    for (const x of c.x) for (const y of c.y) for (const z of c.z) pts.push([x - m.w / 2, m.h / 2 - y, z - m.d / 2]);
  }
  // Its doors as they stand open, each corner swung about its hinge.
  if (open)
    for (const l of m.leaves ?? []) {
      const a = (OPEN * Math.PI) / 180;
      const s = l.hinge === "left" ? 1 : -1;
      const hx = (l.hinge === "left" ? l.x : l.x + l.w) - m.w / 2;
      for (const y of [m.h / 2 - l.y, m.h / 2 - l.y - l.h]) pts.push([hx + s * l.w * Math.cos(a), y, m.d / 2 + l.w * Math.sin(a)]);
    }
  // Looked at in the middle of all of it.
  const mid = ([0, 1, 2] as const).map((i) => (Math.min(...pts.map((p) => p[i])) + Math.max(...pts.map((p) => p[i]))) / 2) as V;
  const at: V = open ? mid : [0, 0, 0];
  const l = Math.hypot(...way);
  const n = way.map((k) => k / l) as V;
  // Its right and its up, from the way it looks.
  const r0 = Math.hypot(n[0], n[2]) || 1;
  const right: V = [n[2] / r0, 0, -n[0] / r0];
  const up: V = [n[1] * right[2] - n[2] * right[1], n[2] * right[0] - n[0] * right[2], n[0] * right[1] - n[1] * right[0]];
  const tv = Math.tan((ANGLE * Math.PI) / 360) * 0.9;
  const th = tv * aspect;
  let far = 0;
  for (const p of pts) {
    const dot = (k: readonly number[]) => k[0]! * (p[0] - at[0]) + k[1]! * (p[1] - at[1]) + k[2]! * (p[2] - at[2]);
    far = Math.max(far, dot(n) + Math.abs(dot(right)) / th, dot(n) + Math.abs(dot(up)) / tv);
  }
  return { from: n.map((k, i) => k * far + at[i]!) as V, at };
}
/** The view to start, and *Reset view*'s: a three-quarter of the whole panel. */
export const startLook = (m: Pick<Panel3d, "w" | "h" | "d"> & Partial<Pick<Panel3d, "canopy">>, aspect = 1.5): Look => fitLook(m, WAYS.start, aspect);

/** A box of the enclosure's mm (x across, y down, z out of its back), as the 3D model's blocks are placed. */
export interface Box3mm {
  x: [number, number];
  y: [number, number];
  z: [number, number];
}

/**
 * A view of one box in the panel (v0.9 E403: a rail framed in the *Terminals* window), from a little to its right and
 * above, as near as it fits a picture `aspect` wide to high.
 */
export function boxLook(m: Pick<Panel3d, "w" | "h" | "d">, b: Box3mm, aspect: number, way: readonly [number, number, number] = [0.2, 0.28, 1]): Look {
  const pts: V[] = [];
  for (const x of b.x) for (const y of b.y) for (const z of b.z) pts.push([x - m.w / 2, m.h / 2 - y, z - m.d / 2]);
  const at = ([0, 1, 2] as const).map((i) => (Math.min(...pts.map((p) => p[i])) + Math.max(...pts.map((p) => p[i]))) / 2) as V;
  const l = Math.hypot(...way);
  const n = way.map((k) => k / l) as V;
  const r0 = Math.hypot(n[0], n[2]) || 1;
  const right: V = [n[2] / r0, 0, -n[0] / r0];
  const up: V = [n[1] * right[2] - n[2] * right[1], n[2] * right[0] - n[0] * right[2], n[0] * right[1] - n[1] * right[0]];
  const tv = Math.tan((ANGLE * Math.PI) / 360) * 0.85;
  const th = tv * aspect;
  let far = 60;
  for (const p of pts) {
    const dot = (k: readonly number[]) => k[0]! * (p[0] - at[0]) + k[1]! * (p[1] - at[1]) + k[2]! * (p[2] - at[2]);
    far = Math.max(far, dot(n) + Math.abs(dot(right)) / th, dot(n) + Math.abs(dot(up)) / tv);
  }
  return { from: n.map((k, i) => k * far + at[i]!) as V, at };
}

/**
 * How a wall or the door is drawn at the slider's `v` (v0.9 E126): at full it's solid, and hides what's behind it, a
 * part drawn translucent with no depth set among them; under that it's seen through, and hides nothing.
 */
export const wallLook = (v: number): { opacity: number; transparent: boolean; depthWrite: boolean } => ({ opacity: v, transparent: v < 1, depthWrite: v >= 1 });

/** The last view closed, and when: one opened straight after it (moved into a tile, or out) looks from where it did. */
let last: { look: Look; view: SetView | null; at: number } | null = null;
const live = new Set<PanelScene>();
const HANDOVER_MS = 1500;

/** Triangles and the edges drawn over them, as they're gathered: positions, normals and colours, three figures a corner. */
interface Gather {
  pos: number[];
  nor: number[];
  col: number[];
  edge: number[];
}
const gather = (): Gather => ({ pos: [], nor: [], col: [], edge: [] });

/** One triangle facing `n`, its corners turned about if they go round the other way. */
function tri(g: Gather, a: V, b: V, c: V, na: V, nb: V, nc: V, col: V): void {
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const facing = (uy * vz - uz * vy) * (na[0] + nb[0] + nc[0]) + (uz * vx - ux * vz) * (na[1] + nb[1] + nc[1]) + (ux * vy - uy * vx) * (na[2] + nb[2] + nc[2]);
  if (facing < 0) {
    g.pos.push(...a, ...c, ...b);
    g.nor.push(...na, ...nc, ...nb);
  } else {
    g.pos.push(...a, ...b, ...c);
    g.nor.push(...na, ...nb, ...nc);
  }
  g.col.push(...col, ...col, ...col);
}
const quad = (g: Gather, a: V, b: V, c: V, d: V, n: V, col: V) => {
  tri(g, a, b, c, n, n, n, col);
  tri(g, a, c, d, n, n, n, col);
};
/** A solid's own axes, (across, across, along), as x, y and z. */
const axes = (axis: "x" | "y" | "z" | undefined, p: number, q: number, along: number): V => (axis === "x" ? [along, p, q] : axis === "y" ? [p, along, q] : [p, q, along]);

function addBox(g: Gather, x: Range, y: Range, z: Range, col: V): void {
  const c = (i: number, j: number, k: number): V => [x[i]!, y[j]!, z[k]!];
  quad(g, c(0, 0, 1), c(1, 0, 1), c(1, 1, 1), c(0, 1, 1), [0, 0, 1], col);
  quad(g, c(0, 0, 0), c(1, 0, 0), c(1, 1, 0), c(0, 1, 0), [0, 0, -1], col);
  quad(g, c(0, 0, 0), c(1, 0, 0), c(1, 0, 1), c(0, 0, 1), [0, -1, 0], col);
  quad(g, c(0, 1, 0), c(1, 1, 0), c(1, 1, 1), c(0, 1, 1), [0, 1, 0], col);
  quad(g, c(0, 0, 0), c(0, 1, 0), c(0, 1, 1), c(0, 0, 1), [-1, 0, 0], col);
  quad(g, c(1, 0, 0), c(1, 1, 0), c(1, 1, 1), c(1, 0, 1), [1, 0, 0], col);
  for (const k of [0, 1]) {
    g.edge.push(...c(0, 0, k), ...c(1, 0, k), ...c(1, 0, k), ...c(1, 1, k), ...c(1, 1, k), ...c(0, 1, k), ...c(0, 1, k), ...c(0, 0, k));
  }
  for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) g.edge.push(...c(i, j, 0), ...c(i, j, 1));
}
function addTurned(g: Gather, s: Extract<Solid, { t: "turned" }>, col: V): void {
  const most = Math.max(...s.prof.map((p) => p[0]));
  const n = s.sides ?? Math.min(64, Math.max(16, Math.round(most * 3)));
  // A few sides are flats (a nut), more are one round.
  const flat = n <= 12;
  let area = 0;
  s.prof.forEach((p, i) => {
    const q = s.prof[(i + 1) % s.prof.length]!;
    area += p[0] * q[1] - q[0] * p[1];
  });
  const way = area < 0 ? -1 : 1;
  const at = (r: number, along: number, a: number): V => axes(s.axis, s.at[0] + r * Math.cos(a), s.at[1] + r * Math.sin(a), along);
  const nor = (nr: number, na: number, a: number): V => axes(s.axis, nr * Math.cos(a), nr * Math.sin(a), na);
  for (let i = 0; i + 1 < s.prof.length; i++) {
    const [r0, z0] = s.prof[i]!;
    const [r1, z1] = s.prof[i + 1]!;
    const len = Math.hypot(r1 - r0, z1 - z0);
    if (len < 1e-6 || (r0 < 1e-6 && r1 < 1e-6)) continue;
    const [nr, na] = [(way * (z1 - z0)) / len, (-way * (r1 - r0)) / len];
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * Math.PI * 2;
      const a1 = ((k + 1) / n) * Math.PI * 2;
      const [m0, m1] = flat ? [(a0 + a1) / 2, (a0 + a1) / 2] : [a0, a1];
      const [p, q, u, v] = [at(r0, z0, a0), at(r0, z0, a1), at(r1, z1, a1), at(r1, z1, a0)];
      if (r0 > 1e-6) tri(g, p, q, u, nor(nr, na, m0), nor(nr, na, m1), nor(nr, na, m1), col);
      if (r1 > 1e-6) tri(g, p, u, v, nor(nr, na, m0), nor(nr, na, m1), nor(nr, na, m0), col);
      if (flat && Math.abs(nr) > 0.5) g.edge.push(...p, ...v);
    }
    // Its rims, where its outline turns a corner.
    const next = s.prof[i + 2];
    if (next && r1 > 1e-6) {
      const l2 = Math.hypot(next[0] - r1, next[1] - z1) || 1;
      if (((r1 - r0) * (next[0] - r1) + (z1 - z0) * (next[1] - z1)) / (len * l2) < 0.5) for (let k = 0; k < n; k++) g.edge.push(...at(r1, z1, (k / n) * Math.PI * 2), ...at(r1, z1, ((k + 1) / n) * Math.PI * 2));
    }
  }
}
function addPrism(THREE: typeof T3, g: Gather, s: Extract<Solid, { t: "prism" }>, col: V): void {
  const pts = s.pts;
  let area = 0;
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length]!;
    area += p[0] * q[1] - q[0] * p[1];
  });
  const way = area < 0 ? -1 : 1;
  const at = (i: number, k: 0 | 1): V => axes(s.axis, pts[i]![0], pts[i]![1], s.h[k]);
  for (const f of THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(...p)), []))
    for (const k of [0, 1] as const) {
      const n = axes(s.axis, 0, 0, k === (s.h[1] >= s.h[0] ? 1 : 0) ? 1 : -1);
      tri(g, at(f[0]!, k), at(f[1]!, k), at(f[2]!, k), n, n, n, col);
    }
  pts.forEach((p, i) => {
    const j = (i + 1) % pts.length;
    const q = pts[j]!;
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    quad(g, at(i, 0), at(j, 0), at(j, 1), at(i, 1), axes(s.axis, (way * (q[1] - p[1])) / l, (-way * (q[0] - p[0])) / l, 0), col);
    g.edge.push(...at(i, 0), ...at(j, 0), ...at(i, 1), ...at(j, 1), ...at(i, 0), ...at(i, 1));
  });
}

/** A sheet with holes cut through it (v0.9 E192): `outline` and each hole in its two ways across, `h` its thickness along `axis`. */
function addSheet(THREE: typeof T3, g: Gather, outline: [number, number][], holes: [number, number][][], h: Range, axis: "x" | "y" | "z", col: V): void {
  const on = (ps: [number, number][]) => ps.map((p) => new THREE.Vector2(...p));
  const all = [outline, ...holes].flat();
  const at = (p: [number, number], k: 0 | 1): V => axes(axis, p[0], p[1], h[k]);
  for (const f of THREE.ShapeUtils.triangulateShape(on(outline), holes.map(on)))
    for (const k of [0, 1] as const) {
      const n = axes(axis, 0, 0, k ? 1 : -1);
      tri(g, at(all[f[0]!]!, k), at(all[f[1]!]!, k), at(all[f[2]!]!, k), n, n, n, col);
    }
  for (const loop of [outline, ...holes])
    loop.forEach((p, i) => {
      const q = loop[(i + 1) % loop.length]!;
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      quad(g, at(p, 0), at(q, 0), at(q, 1), at(p, 1), axes(axis, (q[1] - p[1]) / l, (p[0] - q[0]) / l, 0), col);
      g.edge.push(...at(p, 0), ...at(q, 0), ...at(p, 1), ...at(q, 1));
      if (loop.length <= 4) g.edge.push(...at(p, 0), ...at(p, 1));
    });
}
const corners = (a: Range, b: Range): [number, number][] => [[a[0], b[0]], [a[1], b[0]], [a[1], b[1]], [a[0], b[1]]];
/** A hole's outline (v0.9 E192): round, square, or oval with its ends round (v0.9 E279). */
const holeOutline = (q: Hole3d): [number, number][] =>
  q.d !== undefined
    ? Array.from({ length: 40 }, (_, i): [number, number] => [q.at[0] + (q.d! / 2) * Math.cos((i * Math.PI) / 20), q.at[1] + (q.d! / 2) * Math.sin((i * Math.PI) / 20)])
    : q.oval
      ? ovalOutline(q.at[0] - q.w! / 2, q.at[1] - q.h! / 2, q.w!, q.h!)
      : corners([q.at[0] - q.w! / 2, q.at[0] + q.w! / 2], [q.at[1] - q.h! / 2, q.at[1] + q.h! / 2]);

/** How each material takes the light. */
const MATERIAL: Record<Mat, { roughness: number; metalness: number; envMapIntensity?: number; opacity?: number }> = {
  plastic: { roughness: 0.62, metalness: 0 },
  gloss: { roughness: 0.3, metalness: 0 },
  metal: { roughness: 0.42, metalness: 0.45, envMapIntensity: 2.2 },
  steel: { roughness: 0.3, metalness: 0.6, envMapIntensity: 2.6 },
  paint: { roughness: 0.55, metalness: 0.05 },
  rubber: { roughness: 0.95, metalness: 0 },
  clear: { roughness: 0.12, metalness: 0, opacity: 0.32 },
  lens: { roughness: 0.2, metalness: 0 },
  screen: { roughness: 0.25, metalness: 0 },
};
/** What's written on a part, a few figures a mm. */
const TEXT_PX = 8;

/** What a part's model can show while Simulate runs: its lit solids, what's only there then, and what moves. */
export interface LivePart {
  glow: { key: string; mat: T3.MeshStandardMaterial; off: T3.Color; on: T3.Color; light: boolean }[];
  when: { key: string; on: T3.Object3D }[];
  moves: { key: string; on: T3.Group; x: number; y: number; turn: number; dz: number; dy: number; to: { dx?: number; dz?: number; dy?: number } }[];
  /** A lamp's soft glow round its lens (v0.9 E275), seen while it's lit and the room's dimmed. */
  halos?: { key: string; on: T3.Sprite; lit: boolean }[];
  /** An enclosure light's light (v0.9 E275), shining into the enclosure while its own lights are lit. */
  lights?: { key: string; on: T3.PointLight }[];
}

/** The room's light (v0.9 E275): the hemisphere's, the sun's and the room's reflections at full, and dimmed by `ROOM_DIM`. */
const ROOM = { hemi: 0.65, sun: 1.45, env: 0.45 } as const;
export const ROOM_DIM = 0.1;
/** How bright a lit part glows (v0.9 E275: three times what it was), and an enclosure light's light inside. */
export const GLOW = 2.7;
export const ENCLOSURE_LIGHT = 0.75;

export class PanelScene {
  private renderer: T3.WebGLRenderer;
  private scene: T3.Scene;
  private camera: T3.PerspectiveCamera;
  private controls: Orbit;
  private root: T3.Group | null = null;
  private pivots: { on: T3.Group; hinge: "left" | "right" }[] = [];
  private wallMats: T3.Material[] = [];
  private names = new Map<T3.Object3D, string>();
  /** Each part as drawn, by its id, with what it was drawn from: one that hasn't changed is kept. */
  private parts = new Map<string, { sig: string; on: T3.Object3D; live: LivePart }>();
  private sun: T3.DirectionalLight;
  private hemi: T3.HemisphereLight;
  /** The room's light on (v0.9 E275), or dimmed while Simulate runs so what's lit can be seen. Not kept with the project. */
  private roomOn = true;
  private haloTex: T3.Texture | null = null;
  private env: T3.WebGLRenderTarget | null = null;
  private dirty = true;
  /** What Simulate has each part doing (v0.9 E154), by its id, and what each was last drawn as; null, all at rest. */
  private states: ReadonlyMap<string, PartState> | null = null;
  private shown = new Map<string, string>();
  private model: Panel3d | null = null;
  private frame = 0;
  private ro: ResizeObserver;
  private walls = 1;
  private open = false;
  /** Where it's looked from, taken from the view it was before, if it was only moved. */
  private from: Look | null;
  /** The block under the pointer (v0.9 E372), by its id, and where the pointer is in the view; "" and null off every part. */
  onhover: (id: string, at: { x: number; y: number } | null) => void = () => {};
  /**
   * A click on a part (v0.9 E403), by its id, and where on it in the enclosure's mm (x across, y down, z out of its
   * back); "" and null off every part. A drag that turns the view isn't a click.
   */
  onpick: (id: string, at: [number, number, number] | null) => void = () => {};
  private downAt: { x: number; y: number } | null = null;
  /** The parts kept as they are while it's focused (v0.9 E403), every other one faint; null, none faint. */
  private keep: Set<string> | null = null;
  /** The box round a piece picked (v0.9 E403), and the field side's arrow. */
  private marker: T3.Object3D | null = null;
  private arrow: T3.Object3D | null = null;
  /** Which set view it's in (v0.9 E155), until it's turned, moved or zoomed by hand. */
  private view: SetView | null = "three-quarter";

  /** `aside`: one made to take pictures with, which the view on screen never takes its look from. */
  static async load(host: HTMLElement, aside = false): Promise<PanelScene> {
    // Its plates' words are in the drawings' lettering.
    await document.fonts.load('10px "osifont"').catch(() => {});
    const THREE = await import("three");
    const { OrbitControls } = await import("three/examples/jsm/controls/OrbitControls.js");
    const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
    const s = new PanelScene(host, THREE, OrbitControls, aside);
    // A plain room for metals and gloss to take the light of.
    const pm = new THREE.PMREMGenerator(s.renderer);
    const room = new RoomEnvironment();
    s.env = pm.fromScene(room, 0.04);
    room.dispose();
    s.scene.environment = s.env.texture;
    s.scene.environmentIntensity = s.roomOn ? ROOM.env : ROOM.env * ROOM_DIM;
    pm.dispose();
    return s;
  }

  private constructor(private host: HTMLElement, private THREE: typeof T3, Controls: typeof Orbit, private aside: boolean) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    host.appendChild(this.renderer.domElement);
    this.scene = new THREE.Scene();
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xa9adb4, ROOM.hemi);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, ROOM.sun);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.scene.add(this.sun, this.sun.target);
    this.camera = new THREE.PerspectiveCamera(ANGLE, 1, 1, 20000);
    this.controls = new Controls(this.camera, this.renderer.domElement);
    const before = aside ? undefined : [...live].at(-1);
    const handed = before ? { look: before.look(), view: before.view } : !aside && last && performance.now() - last.at < HANDOVER_MS ? last : null;
    this.from = handed?.look ?? null;
    if (handed) this.view = handed.view;
    if (!aside) live.add(this);
    this.renderer.domElement.addEventListener("pointermove", this.move);
    this.renderer.domElement.addEventListener("pointerdown", this.down);
    this.renderer.domElement.addEventListener("pointerup", this.up);
    this.ro = new ResizeObserver(() => this.size());
    this.ro.observe(host);
    this.size();
    // Drawn when something's changed, not all the time.
    this.controls.addEventListener("change", () => (this.dirty = true));
    this.controls.addEventListener("start", () => (this.view = null));
    const loop = () => {
      this.frame = requestAnimationFrame(loop);
      this.controls.update();
      if (!this.dirty) return;
      this.dirty = false;
      this.renderer.render(this.scene, this.camera);
    };
    loop();
  }

  private size(): void {
    const w = Math.max(120, this.host.clientWidth);
    const h = Math.max(120, this.host.clientHeight);
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    // Drawn again in the same step (v0.9 E354): a new size clears the picture, which showed blank till the next frame.
    this.renderer.render(this.scene, this.camera);
    this.dirty = false;
  }

  /**
   * Into a new box (v0.9 E354): a window folded away and opened again makes its body afresh, so the picture's moved
   * into the new box and its size followed there, never drawn into the old one.
   */
  moveTo(host: HTMLElement): void {
    if (host === this.host) return;
    this.ro?.disconnect();
    this.host = host;
    host.appendChild(this.renderer.domElement);
    this.ro?.observe(host);
    this.size();
  }
  /** Something's moved or changed colour: drawn again, its shadows with it. */
  private redraw(): void {
    this.renderer.shadowMap.needsUpdate = true;
    this.dirty = true;
  }

  look(): Look {
    return { from: this.camera.position.toArray() as Look["from"], at: this.controls.target.toArray() as Look["at"] };
  }
  lookFrom(v: Look): void {
    this.camera.position.set(...v.from);
    this.controls.target.set(...v.at);
    this.controls.update();
  }
  /** *Reset view*: back to the start. */
  reset(): void {
    this.aim("three-quarter");
  }
  /** One of the set views (v0.9 E155), fitted to the window. Its door is the window's to open or shut. */
  aim(view: SetView): void {
    this.view = view;
    if (this.model) this.lookFrom(this.setLook(view, this.camera.aspect));
    this.dirty = true;
  }
  /** Where a set view looks from, for a picture of this shape, its door in it as it stands: *Door open* from the side it doesn't swing over. */
  private setLook(view: SetView, aspect: number, open = view === "open"): Look {
    const m = this.model!;
    const way = view === "front" ? WAYS.front : view === "open" ? WAYS.open : WAYS.start;
    const left = (m.leaves[0]?.hinge ?? "left") === "left";
    return fitLook(m, [view === "open" && !left ? -way[0] : way[0], way[1], way[2]], aspect, open);
  }
  /** How it stands now, for a picture: a set view it's still in, else where it looks from. */
  shot(): Shot {
    return { view: this.view ?? "own", open: this.open, walls: this.walls, ...(this.view ? {} : { look: { ...this.look(), ratio: this.camera.aspect } }), ...(this.roomOn ? {} : { dim: true as const }) };
  }

  /**
   * A picture of the panel alone (v0.9 E155), `w` × `h`, on white or with nothing behind it: from a set view, fitted to
   * its shape, or from where it's looked at; its door and its walls as the shot has them, and its parts as they are now.
   * What's on screen stays as it was.
   */
  shoot(s: Shot, w: number, h: number, white = false): HTMLCanvasElement | null {
    const out = document.createElement("canvas");
    const cx = out.getContext("2d");
    if (!this.model || !cx) return null;
    const was = { look: this.look(), view: this.view, open: this.open, walls: this.walls, ratio: this.renderer.getPixelRatio(), room: this.roomOn };
    this.setWalls(s.walls);
    this.swing(s.open);
    // Its room light as the shot has it (v0.9 E275): on, unless it's an action shot with the room dimmed.
    this.room(!s.dim);
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // From where it's looked at: all that the window shows is in it, whichever is the wider.
    this.camera.zoom = s.view === "own" ? Math.min(1, w / h / (s.look?.ratio ?? w / h)) : 1;
    this.camera.updateProjectionMatrix();
    this.lookFrom(s.view === "own" ? (s.look ?? was.look) : this.setLook(s.view, w / h, s.open));
    this.renderer.render(this.scene, this.camera);
    [out.width, out.height] = [w, h];
    if (white) {
      cx.fillStyle = "#ffffff";
      cx.fillRect(0, 0, w, h);
    }
    cx.drawImage(this.renderer.domElement, 0, 0, w, h);
    this.setWalls(was.walls);
    this.swing(was.open);
    this.room(was.room);
    this.renderer.setPixelRatio(was.ratio);
    this.camera.zoom = 1;
    this.size();
    this.lookFrom(was.look);
    this.view = was.view;
    this.redraw();
    return out;
  }

  private rgb(c: string): V {
    const k = new this.THREE.Color(c);
    return [k.r, k.g, k.b];
  }
  /** A mesh of what's been gathered, its edges drawn thin over it. */
  private mesh(g: Gather, mat: T3.Material, edges = 0.35): T3.Mesh {
    const { THREE } = this;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(g.pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(g.nor, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(g.col, 3));
    const mesh = new THREE.Mesh(geo, mat);
    if (g.edge.length && edges) {
      const eg = new THREE.BufferGeometry();
      eg.setAttribute("position", new THREE.Float32BufferAttribute(g.edge, 3));
      mesh.add(new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: 0x1c2024, transparent: true, opacity: edges })));
    }
    return mesh;
  }
  private material(m: Mat): T3.MeshStandardMaterial {
    const { opacity, ...look } = MATERIAL[m];
    return new this.THREE.MeshStandardMaterial({ vertexColors: true, side: this.THREE.DoubleSide, ...look, ...(opacity !== undefined ? { transparent: true, opacity, depthWrite: false } : {}) });
  }

  /** A model's solids into `to` (v0.9 E154): what never changes merged, a mesh a material; what lights, shows or moves by itself, noted in `live`. */
  private build(solids: readonly Solid[], to: T3.Group, live: LivePart): void {
    const { THREE } = this;
    const still = new Map<Mat, Gather>();
    const words = new Map<string, { z: number; when?: string; back?: true; list: Extract<Solid, { t: "text" | "paths" }>[] }>();
    const put = (s: Exclude<Solid, { t: "text" | "paths" | "group" }>, g: Gather) => {
      const col = s.glow || s.shows ? ([1, 1, 1] as V) : this.rgb(s.c);
      if (s.t === "box") addBox(g, s.x, s.y, s.z, col);
      else if (s.t === "turned") addTurned(g, s, col);
      else addPrism(THREE, g, s, col);
    };
    for (const s of solids) {
      if (s.t === "group") {
        const pivot = new THREE.Group();
        const inner = new THREE.Group();
        pivot.position.set(s.at[0], s.at[1] + (s.dy ?? 0), s.dz ?? 0);
        pivot.rotation.z = ((s.turn ?? 0) * Math.PI) / 180;
        inner.position.set(-s.at[0], -s.at[1], 0);
        pivot.add(inner);
        to.add(pivot);
        live.moves.push({ key: s.key, on: pivot, x: s.at[0], y: s.at[1], turn: s.turn ?? 0, dz: s.dz ?? 0, dy: s.dy ?? 0, to: s.to ?? {} });
        this.build(s.parts, inner, live);
      } else if (s.t === "text" || s.t === "paths") {
        const when = s.t === "text" ? s.when : undefined;
        // Words on a face that looks the other way (v0.9 E274) go on a plane of their own.
        const back = s.t === "text" && s.back === true;
        const key = `${s.z}|${when ?? ""}|${back ? "b" : ""}`;
        const w = words.get(key) ?? { z: s.z, ...(when ? { when } : {}), ...(back ? { back: true as const } : {}), list: [] };
        w.list.push(s);
        words.set(key, w);
      } else if (s.glow || s.shows || s.when) {
        const g = gather();
        put(s, g);
        const mat = this.material(s.m ?? "plastic");
        if (s.glow || s.shows) {
          mat.vertexColors = false;
          const off = new THREE.Color(s.c);
          mat.color.copy(off);
          // Only what really gives light glows (v0.9 E348); what only changes colour doesn't.
          live.glow.push({ key: (s.glow ?? s.shows)!, mat, off, on: new THREE.Color(s.on ?? s.c), light: !!s.glow });
        }
        const mesh = this.mesh(g, mat, s.when ? 0 : 0.35);
        // A lamp's lens: a soft glow round it while it's lit and the room's dimmed (v0.9 E275).
        if (s.glow === "lamp") {
          mesh.geometry.computeBoundingSphere();
          const b = mesh.geometry.boundingSphere!;
          // In front of its lens and its bezel, so neither hides it; wide enough to spill onto the door round it.
          const halo = this.halo(s.on ?? s.c, b.radius * 5);
          halo.position.set(b.center.x, b.center.y, b.center.z + b.radius);
          halo.visible = false;
          to.add(halo);
          (live.halos ??= []).push({ key: s.glow, on: halo, lit: false });
        }
        if (s.when) {
          mesh.visible = false;
          live.when.push({ key: s.when, on: mesh });
        }
        to.add(mesh);
      } else {
        const m = s.m ?? "plastic";
        const g = still.get(m) ?? gather();
        put(s, g);
        still.set(m, g);
      }
    }
    for (const [m, g] of still) to.add(this.mesh(g, this.material(m), m === "clear" ? 0.2 : 0.35));
    for (const w of words.values()) {
      const plane = this.words(w.list, w.z, w.back === true);
      if (!plane) continue;
      if (w.when) {
        plane.visible = false;
        live.when.push({ key: w.when, on: plane });
      }
      to.add(plane);
    }
  }

  /**
   * Words and symbols on one face, drawn to one picture as large as they reach. `back` (v0.9 E274): a face looking toward
   * −z, its picture mirrored so it reads from there, each word's anchor as it's read from there.
   */
  private words(list: Extract<Solid, { t: "text" | "paths" }>[], z: number, back = false): T3.Mesh | null {
    const { THREE } = this;
    const font = (mm: number) => `${mm}px osifont, "Segoe UI", sans-serif`;
    const cv = document.createElement("canvas");
    const cx = cv.getContext("2d");
    if (!cx) return null;
    const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    for (const s of list) {
      let [x, y, w, h] = [s.at[0], s.at[1], 0, 0];
      if (s.t === "paths") [w, h] = [s.size, s.size];
      else {
        cx.font = font(s.mm * 10);
        w = cx.measureText(s.s).width / 10;
        h = s.mm * 1.3;
        // Read from behind, *start* runs toward −x.
        x -= back ? (s.anchor === "start" ? w : s.anchor === "end" ? 0 : w / 2) : s.anchor === "start" ? 0 : s.anchor === "end" ? w : w / 2;
        y -= h / 2;
      }
      b.x0 = Math.min(b.x0, x - 0.5);
      b.y0 = Math.min(b.y0, y - 0.5);
      b.x1 = Math.max(b.x1, x + w + 0.5);
      b.y1 = Math.max(b.y1, y + h + 0.5);
    }
    const [w, h] = [b.x1 - b.x0, b.y1 - b.y0];
    if (!(w > 0 && h > 0)) return null;
    const k = Math.min(TEXT_PX, 2048 / Math.max(w, h));
    cv.width = Math.max(2, Math.ceil(w * k));
    cv.height = Math.max(2, Math.ceil(h * k));
    cx.textBaseline = "alphabetic";
    for (const s of list) {
      // For a face read from behind, the model's x runs right to left across its picture: each word's place is turned
      // round, the word itself not, so it reads from there.
      if (back) cx.setTransform(k, 0, 0, k, 0, -b.y0 * k);
      else cx.setTransform(k, 0, 0, k, -b.x0 * k, -b.y0 * k);
      cx.fillStyle = s.c;
      cx.strokeStyle = s.c;
      if (s.t === "paths") {
        cx.translate(s.at[0], s.at[1]);
        cx.scale(s.size / 100, s.size / 100);
        cx.lineWidth = 5;
        cx.lineJoin = "round";
        for (const d of s.d) {
          const p = new Path2D(d.d);
          if (d.fill) cx.fill(p);
          cx.stroke(p);
        }
      } else {
        cx.font = font(s.mm);
        cx.textAlign = s.anchor === "start" ? "left" : s.anchor === "end" ? "right" : "center";
        // Centred by its capitals' height, as the drawings centre it.
        cx.fillText(s.s, back ? b.x1 - s.at[0] : s.at[0], s.at[1] + s.mm * 0.35);
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute([b.x0, b.y0, z, b.x1, b.y0, z, b.x1, b.y1, z, b.x0, b.y1, z], 3));
    const nz = back ? -1 : 1;
    geo.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, nz, 0, 0, nz, 0, 0, nz, 0, 0, nz], 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(back ? [1, 1, 0, 1, 0, 0, 1, 0] : [0, 1, 1, 1, 1, 0, 0, 0], 2));
    geo.setIndex(back ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]);
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, depthWrite: false }));
    mesh.userData.words = true;
    return mesh;
  }

  /** A part as drawn: its model where it stands, or a box, dashed and see-through where its depth isn't known. */
  private part(b: Block3d): { on: T3.Object3D; live: LivePart } {
    const { THREE } = this;
    const live: LivePart = { glow: [], when: [], moves: [] };
    const on = new THREE.Group();
    if (b.model && b.frame) {
      this.build(b.model, on, live);
      const f: Frame = b.frame;
      on.matrix.makeBasis(new THREE.Vector3(...f.u), new THREE.Vector3(...f.v), new THREE.Vector3(...f.n)).setPosition(...f.o);
      on.matrixAutoUpdate = false;
    } else {
      const g = gather();
      const at = (r: Range): Range => [r[0], Math.max(r[1], r[0] + 0.5)];
      addBox(g, at(b.x), at(b.y), at(b.z), this.rgb(COLOURS[b.kind]));
      const mat = this.material("plastic");
      if (b.guessed) Object.assign(mat, { transparent: true, opacity: 0.55, depthWrite: false });
      const mesh = this.mesh(g, mat, b.guessed ? 0 : 0.5);
      if (b.guessed) {
        const eg = new THREE.BufferGeometry();
        eg.setAttribute("position", new THREE.Float32BufferAttribute(g.edge, 3));
        const e = new THREE.LineSegments(eg, new THREE.LineDashedMaterial({ color: 0x333333, dashSize: 4, gapSize: 3 }));
        e.computeLineDistances();
        mesh.add(e);
      }
      on.add(mesh);
    }
    // An enclosure light (v0.9 E275): a real light just in front of it, shining into the enclosure and casting shadows,
    // lit with its own lights; only bright enough to bring the parts into view.
    if (b.shines && b.model && b.frame) {
      const light = new THREE.PointLight(0xfff3dc, 0, 0, 0);
      // In its own mm: over the middle of its face, a little in front of it.
      const bb = bounds(b.model);
      light.position.set((bb.x[0] + bb.x[1]) / 2, (bb.y[0] + bb.y[1]) / 2, bb.z[1] + 6);
      light.castShadow = true;
      light.shadow.mapSize.set(1024, 1024);
      light.shadow.camera.near = 2;
      light.shadow.camera.far = 6000;
      light.shadow.bias = -0.002;
      // Kept in the scene at no brightness, never hidden (v0.9 E347): three.js builds every material's shader again when
      // the number of lights changes, so a light switched by hiding it stalled the view the first time it came on. Its
      // shadow isn't drawn again while it's off.
      light.shadow.autoUpdate = false;
      on.add(light);
      (live.lights ??= []).push({ key: "power", on: light });
    }
    // What the pointer's over is its block (v0.9 E372): the window names it in a balloon.
    const name = b.id;
    on.traverse((o) => {
      const m = o as T3.Mesh;
      if (!m.isMesh) return;
      m.castShadow = !m.userData.words && !(m.material as T3.Material).transparent;
      m.receiveShadow = true;
      m.userData.name = name;
    });
    return { on, live };
  }

  /** The panel as it now is, in place of what was drawn: the camera stays where it is (v0.9 E87), and a part that hasn't changed is kept. */
  set(m: Panel3d): void {
    const { THREE } = this;
    const before = this.parts;
    this.parts = new Map();
    // What's kept comes off what's cleared first.
    for (const p of before.values()) p.on.removeFromParent();
    this.clear();
    const first = !this.model;
    this.model = m;
    // The enclosure's mm, centred: x across, y up (its y runs down), z out of the back.
    const root = new THREE.Group();
    root.position.set(-m.w / 2, m.h / 2, -m.d / 2);
    root.scale.set(1, -1, 1);
    this.scene.add(root);
    this.root = root;
    const draw = (b: Block3d, to: T3.Object3D) => {
      const sig = JSON.stringify(b);
      const was = before.get(b.id);
      const p = was?.sig === sig ? was : { sig, ...this.part(b) };
      if (p !== was && was) this.drop(was.on);
      // Drawn again, it starts at rest.
      if (p !== was) this.shown.delete(b.id);
      before.delete(b.id);
      this.parts.set(b.id, p);
      to.add(p.on);
      p.on.traverse((o) => void (o.userData.name && this.names.set(o, o.userData.name as string)));
    };
    // The walls: back, the four sides, and the rim the door shuts on, see-through by the slider; the backplate on the back.
    // With its cut-outs that have nothing in them (v0.9 E192), where one's named: a hole through the whole of the sheet.
    const sheet = (g: Gather, [x, y, z]: [Range, Range, Range], on: string | undefined, axis: "x" | "y" | "z", col: V) => {
      const holes = on ? m.holes.filter((q) => q.on === on) : [];
      if (!holes.length) return addBox(g, x, y, z, col);
      const [p, q, h] = axis === "x" ? [y, z, x] : axis === "y" ? [x, z, y] : [x, y, z];
      addSheet(THREE, g, corners(p, q), holes.map(holeOutline), h, axis, col);
    };
    const wall = (boxes: [Range, Range, Range][], to: T3.Object3D, dashed = false, on?: string, axis: "x" | "y" | "z" = "z") => {
      const g = gather();
      for (const b of boxes) sheet(g, b, on, axis, this.rgb(PAINT));
      const mat = this.material("paint");
      Object.assign(mat, wallLook(this.walls));
      const mesh = this.mesh(g, mat, dashed ? 0 : 0.5);
      if (dashed) {
        const eg = new THREE.BufferGeometry();
        eg.setAttribute("position", new THREE.Float32BufferAttribute(g.edge, 3));
        const e = new THREE.LineSegments(eg, new THREE.LineDashedMaterial({ color: 0x6b7280, dashSize: 4, gapSize: 3 }));
        e.computeLineDistances();
        mesh.add(e);
      }
      mesh.castShadow = this.walls >= 1;
      mesh.receiveShadow = true;
      this.wallMats.push(mat);
      to.add(mesh);
      return mesh;
    };
    const T = SHEET;
    const B = backOf(m.off);
    const all: Range = [-T, m.w + T];
    for (const [b, on, axis] of [
      [[all, [-T, m.h + T], [B - T, B]], undefined, "z"],
      [[[-T, 0], [0, m.h], [B, m.d]], "left", "x"],
      [[[m.w, m.w + T], [0, m.h], [B, m.d]], "right", "x"],
      [[all, [-T, 0], [B, m.d]], "top", "y"],
      [[all, [m.h, m.h + T], [B, m.d]], "bottom", "y"],
    ] as [[Range, Range, Range], string | undefined, "x" | "y" | "z"][])
      wall([b], root, !m.depthSet, on, axis);
    const rim = Math.min(14, m.w * 0.04);
    if (m.door) wall([[[0, rim], [0, m.h], [m.d - T, m.d - 0.2]], [[m.w - rim, m.w], [0, m.h], [m.d - T, m.d - 0.2]], [[rim, m.w - rim], [0, rim], [m.d - T, m.d - 0.2]], [[rim, m.w - rim], [m.h - rim, m.h], [m.d - T, m.d - 0.2]]], root, !m.depthSet);
    const still = gather();
    // Each backplate with its corners cut off (v0.9 E260).
    for (const [i, pr] of m.plates.entries()) addSheet(THREE, still, platePoints(pr.x, pr.y, pr.w, pr.h), m.holes.filter((q) => q.on === `plate:${i}`).map(holeOutline), [m.off - T, m.off], "z", this.rgb("#e6e8ea"));
    const plates = this.mesh(still, this.material("metal"), 0.5);
    plates.receiveShadow = true;
    (plates.material as T3.MeshStandardMaterial).metalness = 0.25;
    root.add(plates);
    // Its mounting frame (v0.9 E190), with no name to hover over: it's there to be seen.
    if (m.frame) {
      const on = new THREE.Group();
      this.build(m.frame, on, { glow: [], when: [], moves: [] });
      on.traverse((o) => void ((o as T3.Mesh).isMesh && (o.castShadow = o.receiveShadow = true)));
      root.add(on);
    }
    // Its rain canopy (v0.9 E263), as see-through as the walls.
    if (m.canopy) {
      const on = new THREE.Group();
      this.build(m.canopy, on, { glow: [], when: [], moves: [] });
      for (const o of on.children as T3.Mesh[]) {
        const mat = o.material as T3.Material;
        Object.assign(mat, wallLook(this.walls));
        this.wallMats.push(mat);
        o.castShadow = this.walls >= 1;
        o.receiveShadow = true;
      }
      root.add(on);
    }
    // Its gland plates (v0.9 E259) the same way, outside its top or its bottom: what's cut through that goes through them.
    if (m.glands.plates.length) {
      const { side, plates: gp, screws } = m.glands;
      const h: Range = side === "top" ? [-T - GLAND_PLATE, -T] : [m.h + T, m.h + T + GLAND_PLATE];
      const g = gather();
      for (const q of gp) {
        const inside = ([x, z]: [number, number]) => x > q.x + 4 && x < q.x + q.w - 4 && z > q.z + 4 && z < q.z + q.d - 4;
        addSheet(THREE, g, glandOutline(q), m.holes.filter((o) => o.on === side).map(holeOutline).filter((o) => o.every(inside)), h, "y", this.rgb("#d3d7d9"));
      }
      const mat = this.material("metal");
      mat.metalness = 0.25;
      const on = new THREE.Group();
      on.add(this.mesh(g, mat, 0.5));
      this.build(screws, on, { glow: [], when: [], moves: [] });
      on.traverse((o) => void ((o as T3.Mesh).isMesh && (o.castShadow = o.receiveShadow = true)));
      root.add(on);
    }
    // Its internal walls (v0.9 E150), as see-through as the rest.
    for (const q of m.walls) wall([[q.upright ? [q.at - T / 2, q.at + T / 2] : [q.from, q.to], q.upright ? [q.from, q.to] : [q.at - T / 2, q.at + T / 2], [B, m.d]]], root, false, `wall:${q.id}`, q.upright ? "x" : "y");
    for (const b of m.blocks.filter((x) => !x.door)) draw(b, root);
    // Its doors (v0.9 E90), each hung from its hinge: its sheet and what's on it, swung open about the hinge or shut.
    if (m.door) {
      const { t } = m.door;
      for (const [i, l] of m.leaves.entries()) {
        const hx = l.hinge === "left" ? l.x : l.x + l.w;
        const pivot = new THREE.Group();
        pivot.position.set(hx, 0, m.d + t);
        const inner = new THREE.Group();
        inner.position.set(-hx, 0, -m.d - t);
        pivot.add(inner);
        root.add(pivot);
        this.pivots.push({ on: pivot, hinge: l.hinge });
        const gap = 0.75;
        const [e0, e1] = [l.x < 0.5 ? -T : gap, l.x + l.w > m.w - 0.5 ? -T : gap];
        const [f0, f1] = [l.y < 0.5 ? -T : gap, l.y + l.h > m.h - 0.5 ? -T : gap];
        wall([[[l.x + e0, l.x + l.w - e1], [l.y + f0, l.y + l.h - f1], [m.d, m.d + t]]], inner, false, `door:${i}`);
        const fit = new THREE.Group();
        fit.position.set(l.x, l.y, m.d + t);
        this.build(l.furniture, fit, { glow: [], when: [], moves: [] });
        fit.traverse((o) => void ((o as T3.Mesh).isMesh && (o.castShadow = true)));
        inner.add(fit);
        for (const b of m.blocks.filter((x) => x.door && (x.leaf ?? 0) === i)) draw(b, inner);
      }
      // A handle's shaft stays with its switch, not with the door.
    }
    for (const b of m.blocks.filter((x) => x.door && !this.parts.has(x.id))) draw(b, root);
    for (const p of before.values()) this.drop(p.on);
    this.swing(this.open);
    const big = Math.max(m.w, m.h, m.d);
    // Near enough to look at one lamp, far enough apart that two faces 1 mm from each other are told apart.
    this.camera.near = Math.max(5, big * 0.02);
    this.camera.far = big * 12;
    this.camera.updateProjectionMatrix();
    this.sun.position.set(big * 0.7, big * 1.1, big * 1.6);
    const sc = this.sun.shadow.camera;
    Object.assign(sc, { left: -big, right: big, top: big, bottom: -big, near: big * 0.2, far: big * 4 });
    sc.updateProjectionMatrix();
    this.sun.shadow.normalBias = big / 900;
    this.sun.shadow.bias = -0.0004;
    if (first) this.lookFrom(this.from ?? startLook(m, this.camera.aspect));
    this.warm();
    this.show(this.states);
    // Kept faint as it was, drawn again (v0.9 E403).
    if (this.keep) this.faint();
    this.redraw();
  }

  /**
   * Every shader built once, as the view opens and before it's seen (v0.9 E347): what shows only while Simulate has it
   * lit (a lamp's halo, a part drawn only then) is shown for the one compile and put back, so nothing waits on the
   * driver the first time a light comes on or a breaker goes off.
   */
  private warm(): void {
    if (!this.root) return;
    const hid: T3.Object3D[] = [];
    this.root.traverse((o) => {
      if (!o.visible) {
        hid.push(o);
        o.visible = true;
      }
    });
    this.renderer.compile(this.scene, this.camera);
    for (const o of hid) o.visible = false;
  }

  /**
   * Each part as Simulate has it (v0.9 E154), or at rest (null): what's lit, what's drawn only then, and what's moved, on
   * the parts already drawn. Only one that's changed is touched, and nothing's built again.
   */
  show(states: ReadonlyMap<string, PartState> | null): void {
    this.states = states;
    let lit = false;
    let moved = false;
    for (const [id, p] of this.parts) {
      const st = states?.get(id);
      const key = st ? `${[...st.on].sort().join()}|${st.turn ?? ""}` : "";
      if ((this.shown.get(id) ?? "") === key) continue;
      this.shown.set(id, key);
      const on = (k: string) => !!st?.on.has(k);
      for (const g of p.live.glow) {
        const up = on(g.key);
        g.mat.color.copy(up ? g.on : g.off);
        g.mat.emissive.copy(g.on);
        g.mat.emissiveIntensity = up && g.light ? GLOW : 0;
        lit = true;
      }
      for (const h of p.live.halos ?? []) {
        h.lit = on(h.key);
        h.on.visible = h.lit && !this.roomOn;
      }
      for (const l of p.live.lights ?? []) {
        // Brightness only (v0.9 E347): the light stays in the scene, so no shader is built again.
        l.on.intensity = on(l.key) ? ENCLOSURE_LIGHT : 0;
        l.on.shadow.autoUpdate = on(l.key);
        moved = true;
      }
      for (const w of p.live.when) {
        w.on.visible = on(w.key);
        lit = true;
      }
      for (const v of p.live.moves) {
        const up = on(v.key);
        v.on.position.x = v.x + ((up && v.to.dx) || 0);
        v.on.position.y = v.y + (up && v.to.dy !== undefined ? v.to.dy : v.dy);
        v.on.position.z = up && v.to.dz !== undefined ? v.to.dz : v.dz;
        v.on.rotation.z = ((v.key === "turn" && st?.turn !== undefined ? st.turn : v.turn) * Math.PI) / 180;
        moved = true;
      }
    }
    if (moved) this.redraw();
    else if (lit) this.dirty = true;
  }

  setWalls(v: number): void {
    this.walls = v;
    for (const m of this.wallMats) {
      // Seen through while a rail's framed (v0.9 E403), whatever the slider says.
      Object.assign(m, wallLook(this.keep ? Math.min(v, 0.06) : v));
      m.needsUpdate = true;
    }
    this.root?.traverse((o) => {
      const x = o as T3.Mesh;
      if (x.isMesh && this.wallMats.includes(x.material as T3.Material)) x.castShadow = v >= 1;
    });
    this.redraw();
  }

  /** The room's light on, or dimmed to a tenth (v0.9 E275), so Simulate's lit parts can be seen. */
  room(on: boolean): void {
    if (this.roomOn === on) return;
    this.roomOn = on;
    const k = on ? 1 : ROOM_DIM;
    this.hemi.intensity = ROOM.hemi * k;
    this.sun.intensity = ROOM.sun * k;
    this.scene.environmentIntensity = ROOM.env * k;
    for (const p of this.parts.values()) for (const h of p.live.halos ?? []) h.on.visible = h.lit && !on;
    this.redraw();
  }
  get roomLit(): boolean {
    return this.roomOn;
  }
  /** A soft round glow in a colour, `size` across: drawn over what's round it, lighter where it's brighter. */
  private halo(colour: string, size: number): T3.Sprite {
    const { THREE } = this;
    if (!this.haloTex) {
      const cv = document.createElement("canvas");
      cv.width = cv.height = 64;
      const cx = cv.getContext("2d")!;
      const g = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "rgba(255,255,255,0.9)");
      g.addColorStop(0.35, "rgba(255,255,255,0.35)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      cx.fillStyle = g;
      cx.fillRect(0, 0, 64, 64);
      this.haloTex = new THREE.CanvasTexture(cv);
    }
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.haloTex, color: new THREE.Color(colour), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    sprite.scale.set(size, size, 1);
    return sprite;
  }

  swing(open: boolean): void {
    this.open = open;
    const a = ((open ? OPEN : 0) * Math.PI) / 180;
    for (const p of this.pivots) p.on.rotation.y = p.hinge === "left" ? -a : a;
    this.redraw();
  }

  /**
   * Framed on a box of the enclosure's mm (v0.9 E403), the parts not in `keep` (by their ids) drawn faint and the walls
   * seen through; null, everything as it was, looking from where it is.
   */
  focus(box: Box3mm | null, keep: readonly string[] = []): void {
    this.keep = box ? new Set(keep) : null;
    this.faint();
    this.setWalls(this.walls);
    if (box && this.model) {
      this.view = null;
      this.lookFrom(boxLook(this.model, box, this.camera.aspect));
    }
    this.dirty = true;
  }
  /** Each part faint or as it was, by `keep`. */
  private faint(): void {
    for (const [id, p] of this.parts) {
      const dim = !!this.keep && !this.keep.has(id) && !this.keep.has(id.split("#")[0]!);
      p.on.traverse((o) => {
        const x = o as T3.Mesh;
        for (const m of Array.isArray(x.material) ? x.material : x.material ? [x.material] : []) {
          const was = m.userData.was as { opacity: number; transparent: boolean; depthWrite: boolean } | undefined;
          if (dim) {
            if (!was) m.userData.was = { opacity: m.opacity, transparent: m.transparent, depthWrite: m.depthWrite };
            m.opacity = Math.min((m.userData.was as { opacity: number }).opacity, 0.07);
            m.transparent = true;
            m.depthWrite = false;
          } else if (was) {
            Object.assign(m, was);
            delete m.userData.was;
          }
          m.needsUpdate = true;
        }
      });
    }
    this.redraw();
  }
  /** A box drawn round a piece picked (v0.9 E403), in the enclosure's mm, seen through what's in front; null, none. */
  mark(box: Box3mm | null): void {
    const { THREE } = this;
    if (this.marker) {
      this.drop(this.marker);
      this.marker.removeFromParent();
      this.marker = null;
    }
    if (box && this.root) {
      const [dx, dy, dz] = [box.x[1] - box.x[0], box.y[1] - box.y[0], box.z[1] - box.z[0]].map((v) => Math.max(0.5, v)) as V;
      const g = new THREE.BoxGeometry(dx + 1, dy + 1, dz + 1);
      const fill = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x2b7bff, transparent: true, opacity: 0.28, depthTest: false }));
      const edge = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: 0x1f5fd0, depthTest: false }));
      fill.renderOrder = edge.renderOrder = 999;
      const m = new THREE.Group();
      m.add(fill, edge);
      m.position.set((box.x[0] + box.x[1]) / 2, (box.y[0] + box.y[1]) / 2, (box.z[0] + box.z[1]) / 2);
      this.root.add(m);
      this.marker = m;
    }
    this.dirty = true;
  }
  /** An arrow from a point a way (v0.9 E403: a strip's field side as it's mounted), in the enclosure's mm; null, none. */
  pointer(at: V | null, way: V = [0, -1, 0], len = 40): void {
    const { THREE } = this;
    if (this.arrow) {
      this.drop(this.arrow);
      this.arrow.removeFromParent();
      this.arrow = null;
    }
    if (at && this.root) {
      const a = new THREE.ArrowHelper(new THREE.Vector3(...way).normalize(), new THREE.Vector3(...at), len, 0x2b62b8, len * 0.32, len * 0.22);
      a.renderOrder = 999;
      a.traverse((o) => {
        const m = (o as T3.Mesh).material as T3.Material | undefined;
        if (m) m.depthTest = false;
      });
      this.root.add(a);
      this.arrow = a;
    }
    this.dirty = true;
  }

  private hitAt(e: PointerEvent): T3.Intersection | undefined {
    const { THREE } = this;
    const r = this.renderer.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.camera);
    return ray.intersectObjects([...this.names.keys()], false).find((h) => h.object.visible);
  }
  private down = (e: PointerEvent): void => {
    this.downAt = { x: e.clientX, y: e.clientY };
  };
  private up = (e: PointerEvent): void => {
    const d = this.downAt;
    this.downAt = null;
    if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 4) return;
    const hit = this.hitAt(e);
    this.onpick(hit ? (this.names.get(hit.object) ?? "") : "", hit && this.root ? (this.root.worldToLocal(hit.point.clone()).toArray() as V) : null);
  };

  private move = (e: PointerEvent): void => {
    const { THREE } = this;
    const r = this.renderer.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.camera);
    const hit = ray.intersectObjects([...this.names.keys()], false).find((h) => h.object.visible);
    this.onhover(hit ? (this.names.get(hit.object) ?? "") : "", hit ? { x: e.clientX - r.left, y: e.clientY - r.top } : null);
  };

  /** A thing's memory on the graphics card, given back. */
  private drop(o: T3.Object3D): void {
    o.traverse((c) => {
      const x = c as T3.Mesh;
      x.geometry?.dispose();
      for (const m of Array.isArray(x.material) ? x.material : x.material ? [x.material] : []) {
        (m as T3.MeshStandardMaterial).map?.dispose();
        m.dispose();
      }
    });
  }
  /** What's drawn of the panel, off the scene, its memory with it. */
  private clear(): void {
    if (this.root) {
      this.drop(this.root);
      this.scene.remove(this.root);
    }
    this.root = null;
    this.pivots = [];
    this.wallMats = [];
    this.names.clear();
  }

  dispose(): void {
    if (!this.aside) last = { look: this.look(), view: this.view, at: performance.now() };
    live.delete(this);
    cancelAnimationFrame(this.frame);
    this.ro.disconnect();
    this.renderer.domElement.removeEventListener("pointermove", this.move);
    this.renderer.domElement.removeEventListener("pointerdown", this.down);
    this.renderer.domElement.removeEventListener("pointerup", this.up);
    for (const p of this.parts.values()) this.drop(p.on);
    this.clear();
    this.env?.dispose();
    this.sun.dispose();
    // Its controls let go of the page's keys by the page their picture's on: out of it by now, the window shut, they never
    // did, and the page held on to every panel it had shown (v0.9 E842).
    if (!this.renderer.domElement.isConnected) document.body.appendChild(this.renderer.domElement);
    this.controls.dispose();
    this.renderer.dispose();
    // The graphics memory it had, given back now (v0.9 E842): left to the browser, each opening of the window kept its own,
    // some 150 MB of it, until the page was closed.
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}

/** How large the build pack's two pictures are made (v0.9 E160), for their places on its front page. */
export const PACK_SHOTS = [{ w: 1300, h: 1640, open: false }, { w: 1860, h: 1640, open: true }] as const;
/** What's drawn in a picture, its clear edges cut off but a little: so one on a sheet fills the box drawn for it. */
export function trimmed(c: HTMLCanvasElement): HTMLCanvasElement {
  const cx = c.getContext("2d", { willReadFrequently: true });
  if (!cx) return c;
  const { data } = cx.getImageData(0, 0, c.width, c.height);
  let [x0, y0, x1, y1] = [c.width, c.height, -1, -1];
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++)
      if (data[(y * c.width + x) * 4 + 3]! > 8) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = y;
      }
  if (x1 < 0) return c;
  const e = Math.round(Math.max(x1 - x0, y1 - y0) * 0.01);
  [x0, y0, x1, y1] = [Math.max(0, x0 - e), Math.max(0, y0 - e), Math.min(c.width - 1, x1 + e), Math.min(c.height - 1, y1 + e)];
  const out = document.createElement("canvas");
  [out.width, out.height] = [x1 - x0 + 1, y1 - y0 + 1];
  out.getContext("2d")!.drawImage(c, -x0, -y0);
  return out;
}
/** A picture for a sheet (v0.9 E159): clear behind, trimmed, sharp at its size on A4, kept small (WebP, or PNG where the browser can't). */
export function sheetPicture(s: PanelScene, shot: Shot): Asset | null {
  const ratio = shot.view === "own" ? (shot.look?.ratio ?? 1.5) : 1.2;
  const full = s.shoot(shot, 2400, Math.round(2400 / Math.max(0.5, Math.min(3, ratio))));
  if (!full) return null;
  const c = trimmed(full);
  return { data: c.toDataURL("image/webp", 0.92), w: c.width, h: c.height, name: "Panel in 3D" };
}

/** A scene of its own for the panel as it stands, at rest, for as long as `use` takes: what's on screen is left alone. */
async function aside<T>(project: Project, use: (s: PanelScene, m: Panel3d) => T): Promise<T | null> {
  const m = panel3d(project);
  if (!m) return null;
  let s: PanelScene | null = null;
  try {
    s = await PanelScene.load(document.createElement("div"), true);
    s.set(m);
    return use(s, m);
  } catch {
    return null;
  } finally {
    s?.dispose();
  }
}
/**
 * The finished panel for the build pack's front page (v0.9 E160): its door shut, then open. Taken here, in the window the
 * pack's exported from, as the browser that prints it may draw no 3D. None where there's no panel or no 3D: the pack has no
 * front page then, and is as it was.
 */
export const packPictures = async (project: Project): Promise<string[]> =>
  (await aside(project, (s) => PACK_SHOTS.flatMap((q) => s.shoot({ view: q.open ? "open" : "three-quarter", open: q.open, walls: 1 }, q.w, q.h)?.toDataURL("image/png") ?? []))) ?? [];
/**
 * *Retake* (v0.9 E159): a picture on a sheet taken again the same way, of the panel as it now stands. With Simulate running
 * (`live`, v0.9 E275), its parts as Simulate has them and the room light the picture had; else at rest, nothing lit, so
 * with the room light on.
 */
export const retaken = (project: Project, shot: Shot, live: ((blocks: Panel3d["blocks"]) => ReadonlyMap<string, PartState>) | null = null): Promise<Asset | null> =>
  aside(project, (s, m) => {
    if (live) s.show(live(m.blocks));
    const { dim: _dim, ...lit } = shot;
    return sheetPicture(s, live ? shot : lit);
  });
