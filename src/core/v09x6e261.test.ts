/** v0.9 E261: the panel's earth bonds in the 3D view. */
import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { SWING, endOn, leadPath, type Swung } from "./forshow";
import { panelFront } from "./ga";
import { newProject, type Project } from "./model";
import { ensurePanel, setGlandPlates, setPanelFrame, setPanelSize, splitDoor } from "./ops";
import { panel3d, type Panel3d } from "./panel3d";
import { billOfMaterials } from "./schedules";

const panel = (w = 600, h = 800, d = 250): Project => {
  const p = newProject("t");
  ensurePanel(p);
  setPanelSize(p, { w, h, d });
  return p;
};
const doorOf = (m: Panel3d, i: number, deg: number): Swung => {
  const l = m.leaves[i]!;
  return { x: l.hinge === "left" ? l.x : l.x + l.w, z: m.d + m.door!.t, hinge: l.hinge, deg };
};
const length = (pts: [number, number, number][]) => pts.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - pts[i - 1]![0], p[1] - pts[i - 1]![1], p[2] - pts[i - 1]![2]) : 0), 0);

describe("v0.9 E261: each door, each backplate and each gland plate to the enclosure", () => {
  test("one each, with nothing to set, each end on its face", () => {
    for (const [p, n] of [[panel(), 3], [panel(1000, 1200, 300), 4], [buildCp01(null).project, 5], [buildKs01(null).project, 5]] as const) {
      const m = panel3d(p)!;
      expect(m.bonds.length).toBe(m.leaves.length + m.plates.length + m.glands.plates.length);
      expect(m.bonds.length).toBe(n);
      for (const b of m.bonds) for (const e of [b.a, b.b]) {
        expect([Math.hypot(...e.n), Math.hypot(...e.t), e.n[0] * e.t[0] + e.n[1] * e.t[1] + e.n[2] * e.t[2]]).toEqual([1, 1, 0]);
        expect([e.p[0] >= 0 && e.p[0] <= m.w, e.p[1] >= 0 && e.p[1] <= m.h, e.p[2] >= 0 && e.p[2] <= m.d]).toEqual([true, true, true]);
      }
    }
  });

  test("a door's follows it: at its hinges, low down, its far end always on the door, as long shut as open, and round the rim, not through it", () => {
    for (const framed of [false, true]) {
      const p = panel(1000, 1200, 300);
      splitDoor(p, panelFront(p)!.id, 0, 0, "down");
      if (framed) setPanelFrame(p, true);
      const m = panel3d(p)!;
      const on = m.bonds.filter((b) => b.leaf !== undefined);
      expect(on.map((b) => [b.leaf, m.leaves[b.leaf!]!.hinge])).toEqual(m.leaves.map((l, i) => [i, l.hinge]));
      for (const b of on) {
        const l = m.leaves[b.leaf!]!;
        expect(b.a.p[1]).toBeGreaterThan(l.y + l.h * 0.6);
        for (const deg of [0, 25, 50, 75, SWING]) {
          const d = doorOf(m, b.leaf!, deg);
          const pts = leadPath(b, d);
          expect(length(pts)).toBeCloseTo(b.len, 1);
          // Its far end: as far from the hinge as it's always been, and where the door is.
          const e = endOn(b.b, d).p;
          expect(Math.hypot(e[0] - d.x, e[2] - d.z)).toBeCloseTo(Math.hypot(b.b.p[0] - d.x, b.b.p[2] - d.z), 6);
          expect(Math.hypot(pts.at(-1)![0] - e[0], pts.at(-1)![1] - e[1], pts.at(-1)![2] - e[2])).toBeLessThan(14);
          // The rim the door shuts on is 14 mm in from the enclosure's side.
          for (const q of pts) if (q[2] > m.d - 3 && q[2] < m.d) expect(Math.min(q[0], m.w - q[0])).toBeGreaterThan(14);
          // Nothing of it's below the enclosure's floor.
          expect(Math.max(...pts.map((q) => q[1]))).toBeLessThan(m.h);
        }
      }
    }
  });

  test("a backplate's is where nothing's laid out: by a side of it, or along its foot where trunking's up both", () => {
    const p = buildCp01(null).project;
    const m = panel3d(p)!;
    const b = m.bonds.find((q) => q.leaf === undefined && q.a.n[2] === 1)!;
    const pr = m.plates[0]!;
    const page = p.pages.find((x) => x.ga?.view === "backplate")!;
    const at = [b.a.p[0] - pr.x, b.a.p[1] - pr.y] as const;
    expect((page.gaItems ?? []).filter((it) => it.kind !== "dim" && it.kind !== "detail" && at[0] > it.x - 8 && at[0] < it.x + it.w + 8 && at[1] > it.y - 8 && at[1] < it.y + it.h + 8)).toEqual([]);
    expect(pr.h - at[1]).toBeLessThan(40);
    // With nothing on it, by its side.
    const bare = panel3d(panel())!.bonds.find((q) => q.leaf === undefined && q.a.n[2] === 1)!;
    expect(Math.abs(bare.b.n[0])).toBe(1);
  });

  test("a gland plate's goes with it, to the top or the bottom, and stands clear of the sheet", () => {
    const p = panel(1000);
    for (const side of ["top", "bottom"] as const) {
      setGlandPlates(p, side);
      const on = panel3d(p)!.bonds.filter((b) => b.a.n[1] !== 0 && b.b.n[1] !== 0);
      expect(on.length).toBe(2);
      for (const b of on) for (const q of leadPath(b)) expect(side === "top" ? q[1] : 800 - q[1]).toBeGreaterThan(3);
    }
  });

  test("there to be seen: none of it is on the bill", () => {
    const p = buildKs01(null).project;
    expect(billOfMaterials(p).some((r) => /\b(bond|lug)\b/i.test(r.item))).toBe(false);
  });
});
