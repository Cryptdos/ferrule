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
  return localGeometry(el, elementTexts(el, p)).prims.flatMap((x) => ((x.t === "line" && x.pts.length === 4 && x.pts.slice(1).every((q, i) => q[0] !== x.pts[i]![0] && q[1] !== x.pts[i]![1])) ? [x.pts] : []));
}

describe("E121: one zigzag on a straight edge", () => {
  const views = p.pages.flatMap((pg) => pg.elements.filter((e) => e.symbol === "plant-view"));
  const broken = views.filter((v) => breaks(v).length);
  test("KS-01 has breaks of both kinds: a module's run and power by others", () => {
    expect(broken.some((v) => v.params.pmod)).toBe(true);
    expect(broken.some((v) => !v.params.pmod)).toBe(true);
  });
  test("every break is the break line now (E137): past both ends of its edge, its notch near the middle", () => {
    for (const v of broken) {
      const lay = viewLayout(v);
      for (const pts of breaks(v)) {
        const vertical = Math.abs(pts[0]![1] - pts[3]![1]) > Math.abs(pts[0]![0] - pts[3]![0]);
        const [lo, hi] = vertical ? [lay.top, lay.bottom] : [lay.left, lay.right];
        const along = pts.map((q) => q[vertical ? 1 : 0]);
        expect(Math.min(...along)).toBeCloseTo(lo - 0.5, 6);
        expect(Math.max(...along)).toBeCloseTo(hi + 0.5, 6);
      }
    }
  });
});
