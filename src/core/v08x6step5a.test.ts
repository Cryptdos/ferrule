/** v0.8.x6 step 5, first PR (E121): a break is one zigzag on a straight edge, the same size on every break. */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import type { Element } from "./model";
import { localGeometry, viewLayout } from "./symbols";
import { elementTexts } from "./tags";

await AvoidLib.load();
const ks = buildKs01(AvoidLib.getInstance());
const p = ks.project;

/** Each break on a view: its line's points, read off its geometry. */
function breaks(el: Element) {
  return localGeometry(el, elementTexts(el, p)).prims.flatMap((x) => (x.t === "line" && x.pts.length === 6 ? [x.pts] : []));
}

describe("E121: one zigzag on a straight edge", () => {
  const views = p.pages.flatMap((pg) => pg.elements.filter((e) => e.symbol === "plant-view"));
  const broken = views.filter((v) => breaks(v).length);
  test("KS-01 has breaks of both kinds: a module's run and power by others", () => {
    expect(broken.some((v) => v.params.pmod)).toBe(true);
    expect(broken.some((v) => !v.params.pmod)).toBe(true);
  });
  test("every break: straight to the middle, one zigzag a unit across and a unit along, straight on", () => {
    for (const v of broken) {
      const lay = viewLayout(v);
      for (const pts of breaks(v)) {
        const [a, b, c, d, e, f] = pts as [number, number][];
        const vertical = a![0] === f![0];
        const [along, across] = vertical ? [1, 0] : [0, 1];
        // The ends are the box's corners; the zigzag sits at the middle of the edge.
        const mid = vertical ? (lay.top + lay.bottom) / 2 : (lay.left + lay.right) / 2;
        expect((b![along]! + e![along]!) / 2).toBeCloseTo(mid, 6);
        expect(e![along]! - b![along]!).toBeCloseTo(1, 6);
        expect(Math.abs(c![across]! - d![across]!)).toBeCloseTo(1, 6);
        // Straight either side of it.
        expect(a![across]).toBe(b![across]);
        expect(e![across]).toBe(f![across]);
      }
    }
  });
  test("its size doesn't follow the edge's length", () => {
    const sizes = broken.flatMap((v) => breaks(v).map((pts) => Math.hypot(pts[4]![0] - pts[1]![0], pts[4]![1] - pts[1]![1])));
    for (const s of sizes) expect(s).toBeCloseTo(1, 6);
  });
});
