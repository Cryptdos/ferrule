/**
 * The 3D view's scene (v0.9 E18; its own file since E87): the panel as `panel3d` reads it, drawn with three.js, which is
 * loaded only when the view opens. The renderer, the camera and its controls last as long as the view does; the panel in
 * it is drawn again as the layout changes, so where it's looked from stays (v0.9 E87).
 */
import type * as T3 from "three";
import type { OrbitControls as Orbit } from "three/examples/jsm/controls/OrbitControls.js";
import type { Block3d, BlockKind, Panel3d } from "../core/panel3d";

const COLOURS: Record<BlockKind, number> = { device: 0x9db4cc, rail: 0xc9ccd1, trunking: 0x8a8f96, earthbar: 0xc8814a, assembly: 0xd9dbd6, label: 0xf2f2ee, handle: 0x2b2d31, shaft: 0x55585e };
/** The door's swing open, degrees. */
const OPEN = 100;
/** The enclosure's sheet, mm. */
const SHEET = 2;

/** Where it's looked from, and at: kept while the view's moved into a tile and out of it. */
export interface Look {
  from: [number, number, number];
  at: [number, number, number];
}

/** The view to start, and *Reset view*'s: a three-quarter of the whole panel, by its greatest size. */
export function startLook(m: Pick<Panel3d, "w" | "h" | "d">): Look {
  const big = Math.max(m.w, m.h, m.d);
  return { from: [big * 0.9, big * 0.5, big * 2.2], at: [0, 0, 0] };
}

/**
 * How a wall or the door is drawn at the slider's `v` (v0.9 E126): at full it's solid, and hides what's behind it, a
 * part drawn translucent with no depth set among them; under that it's seen through, and hides nothing.
 */
export const wallLook = (v: number): { opacity: number; transparent: boolean; depthWrite: boolean } => ({ opacity: v, transparent: v < 1, depthWrite: v >= 1 });

/** The last view closed, and when: one opened straight after it (moved into a tile, or out) looks from where it did. */
let last: { look: Look; at: number } | null = null;
const live = new Set<PanelScene>();
const HANDOVER_MS = 1500;

export class PanelScene {
  private renderer: T3.WebGLRenderer;
  private scene: T3.Scene;
  private camera: T3.PerspectiveCamera;
  private controls: Orbit;
  private root: T3.Group | null = null;
  private pivot: T3.Group | null = null;
  private wallMats: T3.Material[] = [];
  private names = new Map<T3.Object3D, string>();
  private model: Panel3d | null = null;
  private frame = 0;
  private ro: ResizeObserver;
  private walls = 1;
  private open = false;
  /** Where it's looked from, taken from the view it was before, if it was only moved. */
  private from: Look | null;
  onhover: (name: string) => void = () => {};

  static async load(host: HTMLElement): Promise<PanelScene> {
    const THREE = await import("three");
    const { OrbitControls } = await import("three/examples/jsm/controls/OrbitControls.js");
    return new PanelScene(host, THREE, OrbitControls);
  }

  private constructor(private host: HTMLElement, private THREE: typeof T3, Controls: typeof Orbit) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(window.devicePixelRatio);
    host.appendChild(this.renderer.domElement);
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const sun = new THREE.DirectionalLight(0xffffff, 0.9);
    sun.position.set(0.6, 1, 1.2);
    this.scene.add(sun);
    this.camera = new THREE.PerspectiveCamera(35, 1, 1, 20000);
    this.controls = new Controls(this.camera, this.renderer.domElement);
    const before = [...live].at(-1);
    this.from = before ? before.look() : last && performance.now() - last.at < HANDOVER_MS ? last.look : null;
    live.add(this);
    this.renderer.domElement.addEventListener("pointermove", this.move);
    this.ro = new ResizeObserver(() => this.size());
    this.ro.observe(host);
    this.size();
    const loop = () => {
      this.frame = requestAnimationFrame(loop);
      this.controls.update();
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
    if (this.model) this.lookFrom(startLook(this.model));
  }

  private box(x: [number, number], y: [number, number], z: [number, number], colour: number, opts: { opacity?: number; dashed?: boolean; edges?: number } = {}): { mesh: T3.Mesh; mat: T3.Material } {
    const { THREE } = this;
    const g = new THREE.BoxGeometry(Math.max(0.5, x[1] - x[0]), Math.max(0.5, y[1] - y[0]), Math.max(0.5, z[1] - z[0]));
    const mat = new THREE.MeshLambertMaterial({ color: colour, side: THREE.DoubleSide, ...(opts.opacity !== undefined ? wallLook(opts.opacity) : {}) });
    const mesh = new THREE.Mesh(g, mat);
    mesh.position.set((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), opts.dashed ? new THREE.LineDashedMaterial({ color: opts.edges ?? 0x333333, dashSize: 4, gapSize: 3 }) : new THREE.LineBasicMaterial({ color: opts.edges ?? 0x333333 }));
    if (opts.dashed) e.computeLineDistances();
    mesh.add(e);
    return { mesh, mat };
  }

  /** The panel as it now is, in place of what was drawn: the camera stays where it is (v0.9 E87). */
  set(m: Panel3d): void {
    const { THREE } = this;
    this.clear();
    const first = !this.model;
    this.model = m;
    // The enclosure's mm, centred: x across, y up (its y runs down), z out of the back.
    const root = new THREE.Group();
    root.position.set(-m.w / 2, m.h / 2, -m.d / 2);
    root.scale.set(1, -1, 1);
    this.scene.add(root);
    this.root = root;
    // The walls: back, the four sides, see-through by the slider; the backplate on the back.
    const wall = (at: [[number, number], [number, number], [number, number]], to: T3.Object3D, dashed = false) => {
      const w = this.box(...at, 0xb8bec6, { opacity: this.walls, dashed, edges: 0x6b7280 });
      this.wallMats.push(w.mat);
      to.add(w.mesh);
    };
    for (const at of [
      [[0, m.w], [0, m.h], [-SHEET, 0]],
      [[-SHEET, 0], [0, m.h], [0, m.d]],
      [[m.w, m.w + SHEET], [0, m.h], [0, m.d]],
      [[0, m.w], [-SHEET, 0], [0, m.d]],
      [[0, m.w], [m.h, m.h + SHEET], [0, m.d]],
    ] as [[number, number], [number, number], [number, number]][])
      wall(at, root, !m.depthSet);
    for (const pr of m.plates) root.add(this.box([pr.x, pr.x + pr.w], [pr.y, pr.y + pr.h], [0, 2], 0xe4e6e9).mesh);
    // Its internal walls (v0.9 E150), as see-through as the rest.
    for (const q of m.walls) wall([q.upright ? [q.at - SHEET / 2, q.at + SHEET / 2] : [q.from, q.to], q.upright ? [q.from, q.to] : [q.at - SHEET / 2, q.at + SHEET / 2], [0, m.d]], root);
    const part = (b: Block3d): T3.Mesh => {
      const { mesh } = this.box(b.x, b.y, b.z, COLOURS[b.kind], { dashed: b.guessed, ...(b.guessed ? { opacity: 0.55 } : {}) });
      this.names.set(mesh, b.guessed ? `${b.name} (no depth set: drawn at a stand-in)` : b.name);
      return mesh;
    };
    for (const b of m.blocks.filter((x) => !x.door)) root.add(part(b));
    // The door, hung from its hinge: its panel and what's on it, swung open about the hinge or shut.
    const pivot = new THREE.Group();
    root.add(pivot);
    this.pivot = pivot;
    if (m.door) {
      const dr = m.door;
      const hx = dr.hinge === "left" ? dr.x : dr.x + dr.w;
      pivot.position.set(hx, 0, m.d);
      const inner = new THREE.Group();
      inner.position.set(-hx, 0, -m.d);
      pivot.add(inner);
      wall([[dr.x, dr.x + dr.w], [dr.y, dr.y + dr.h], [m.d, m.d + dr.t]], inner);
      for (const b of m.blocks.filter((x) => x.door)) inner.add(part(b));
    }
    this.swing(this.open);
    this.camera.far = Math.max(m.w, m.h, m.d) * 20;
    this.camera.updateProjectionMatrix();
    if (first) this.lookFrom(this.from ?? startLook(m));
  }

  setWalls(v: number): void {
    this.walls = v;
    for (const m of this.wallMats) {
      Object.assign(m, wallLook(v));
      m.needsUpdate = true;
    }
  }

  swing(open: boolean): void {
    this.open = open;
    const a = ((open ? OPEN : 0) * Math.PI) / 180;
    if (this.pivot) this.pivot.rotation.y = this.model?.door?.hinge === "left" ? -a : a;
  }

  private move = (e: PointerEvent): void => {
    const { THREE } = this;
    const r = this.renderer.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.camera);
    const hit = ray.intersectObjects([...this.names.keys()], false)[0];
    this.onhover(hit ? (this.names.get(hit.object) ?? "") : "");
  };

  /** What's drawn of the panel, off the scene, its memory with it. */
  private clear(): void {
    this.root?.traverse((o) => {
      const x = o as T3.Mesh;
      x.geometry?.dispose();
      for (const m of Array.isArray(x.material) ? x.material : x.material ? [x.material] : []) m.dispose();
    });
    if (this.root) this.scene.remove(this.root);
    this.root = null;
    this.pivot = null;
    this.wallMats = [];
    this.names.clear();
  }

  dispose(): void {
    last = { look: this.look(), at: performance.now() };
    live.delete(this);
    cancelAnimationFrame(this.frame);
    this.ro.disconnect();
    this.renderer.domElement.removeEventListener("pointermove", this.move);
    this.clear();
    this.controls.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
