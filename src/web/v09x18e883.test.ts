/** v0.9 E883: the 3D view opens quicker: shapes worked out once and shared, and what was made kept for its next opening. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { buildCp01 } from "../bench/cp01";
import { settleProject } from "../core/elementindex";
import { clone } from "../core/model";
import { panel3d } from "../core/panel3d";
import type { Solid } from "../core/solids";
import { addSolid, gather, shapesKept, type Gather, type Triangulate, type V } from "./gather3d";

const cut: Triangulate = (o, hs) => THREE.ShapeUtils.triangulateShape(o.map((p) => new THREE.Vector2(...p)), hs.map((h) => h.map((p) => new THREE.Vector2(...p))));
type Plain = Extract<Solid, { t: "box" | "turned" | "prism" }>;
const made = (s: Plain, col: V = [1, 0, 0]): Gather => {
  const g = gather();
  addSolid(cut, g, s, col);
  return g;
};
const screw = (x: number, y: number): Plain => ({ t: "turned", at: [x, y], prof: [[0, 3], [2.2, 3], [2.2, 4], [0, 4]], c: "#c4c8cc" });
const clip = (x: number, z: number): Plain => ({ t: "prism", pts: [[x, 0], [x + 5, 0], [x + 5, 3], [x + 2, 6], [x, 6]], h: [z, z + 2], c: "#2b62b8" });

describe("the 3D view's shapes (v0.9 E883)", () => {
  test("one like another is worked out once, and put where it goes", () => {
    made(screw(0, 0));
    made(clip(0, 0));
    const kept = shapesKept();
    for (const [a, b, by] of [[screw(0, 0), screw(12.5, 40), [12.5, 40, 0]], [clip(0, 0), clip(31.4, 7), [31.4, 0, 7]]] as [Plain, Plain, V][]) {
      const [p, q] = [made(a), made(b)];
      expect(q.nor.all()).toEqual(p.nor.all());
      for (const k of ["pos", "edge"] as const) {
        const [u, v] = [p[k].all(), q[k].all()];
        expect(v.length).toBe(u.length);
        expect(u.length).toBeGreaterThan(0);
        for (let i = 0; i < u.length; i++) expect(v[i]!).toBeCloseTo(u[i]! + by[i % 3]!, 4);
      }
    }
    expect(shapesKept()).toBe(kept);
  });
  test("figures that differ only in how they were added up are the one shape", () => {
    made(clip(0, 0));
    const kept = shapesKept();
    made(clip(0.1 + 0.2, 0.7 * 3));
    expect(shapesKept()).toBe(kept);
  });
  test("each triangle faces out, in its part's own colour", () => {
    for (const s of [screw(5, 5), clip(5, 5), { t: "box", x: [0, 4], y: [0, 2], z: [1, 3], c: "#ffffff" } satisfies Plain]) {
      const g = made(s, [0.25, 0.5, 0.75]);
      const [p, n, c] = [g.pos.all(), g.nor.all(), g.col.all()];
      expect([p.length % 9, n.length, c.length]).toEqual([0, p.length, p.length]);
      for (let i = 0; i < p.length; i += 9) {
        const [a, b, d] = [0, 3, 6].map((k) => new THREE.Vector3(p[i + k], p[i + k + 1], p[i + k + 2])) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
        const face = b.clone().sub(a).cross(d.clone().sub(a));
        const says = new THREE.Vector3(n[i]! + n[i + 3]! + n[i + 6]!, n[i + 1]! + n[i + 4]! + n[i + 7]!, n[i + 2]! + n[i + 5]! + n[i + 8]!);
        expect(face.dot(says)).toBeGreaterThan(0);
      }
      expect([...c.slice(0, 3)]).toEqual([0.25, 0.5, 0.75]);
    }
  });
});

describe("what's kept while the project's open (v0.9 E883)", () => {
  const scene = readFileSync(new URL("./scene3d.ts", import.meta.url), "utf8");
  const win = readFileSync(new URL("./components/Panel3dWindow.svelte", import.meta.url), "utf8");
  const view = readFileSync(new URL("./components/EditorView.svelte", import.meta.url), "utf8");
  test("the panel's model, for a project that isn't changing under it; another's, or one changed, afresh", () => {
    const { project } = buildCp01(null);
    settleProject(project);
    expect(panel3d(project)).toBe(panel3d(project));
    const next = clone(project);
    settleProject(next);
    expect(panel3d(next)).not.toBe(panel3d(project));
  });
  test("the window's scene, one of them, let go of as the project shuts", () => {
    expect(win).toContain("mine?.rest();");
    expect(win).not.toContain("dispose()");
    expect(scene).toContain("if (this.aside || resting || live.size > 1) return this.dispose();");
    expect(view).toContain("onDestroy(() => queueMicrotask(forget3d));");
  });
  test("a part's faint while a rail's framed without what it shares with others going faint with it", () => {
    const faint = scene.slice(scene.indexOf("  private faint(): void {"), scene.indexOf("  private faintOf("));
    expect(faint).toContain("x.material = dim ? this.faintOf(own) : own;");
  });
  test("what parts share is never one part's to throw away, and goes once none has it", () => {
    const drop = scene.slice(scene.indexOf("  private drop("), scene.indexOf("  private sweep("));
    expect(drop).toContain("if (!x.userData.shared) x.geometry?.dispose();");
    expect(drop).toContain("if (!m || m.userData.shared) return;");
    const shut = scene.slice(scene.indexOf("  dispose(): void {"));
    expect(shut).toContain("this.sweep();");
  });
});
