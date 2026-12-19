/** v0.8.x8 step 3b: a break stands clear of the terminals (E157); no break for a section a plant hasn't (E159). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { localGeometry, viewLayout, type Prim } from "./symbols";
import { elementTexts } from "./tags";
import { otherSection } from "./modules";

const { project: p, parts, plant } = buildKs01(null);
const views = p.pages.flatMap((pg) => pg.elements.filter((e) => e.symbol === "plant-view"));
/** A break line: four points, a slanted leg among them (a bracket or box is square), and open (a pump's mark has a triangle). */
const isBreak = (x: Prim): x is Extract<Prim, { t: "line" }> =>
  x.t === "line" && x.pts.length === 4 && x.pts[0]!.join() !== x.pts[3]!.join() && x.pts.some((q, i) => i > 0 && q[0] !== x.pts[i - 1]![0] && q[1] !== x.pts[i - 1]![1]);

describe("E157: a break mark stands clear of the terminals", () => {
  test("every broken view on KS-01: its notch stays outside the box as laid out, so off every terminal", () => {
    let broken = 0;
    for (const v of views) {
      const lay = viewLayout(v);
      const g = localGeometry(v, elementTexts(v, p));
      const lines = g.prims.filter(isBreak);
      for (const l of lines) {
        broken++;
        // A broken edge's points: none inside the box the terminals are laid out in.
        for (const [x, y] of l.pts) expect(x <= lay.left + 1e-9 || x >= lay.right - 1e-9 || y <= lay.top + 1e-9 || y >= lay.bottom - 1e-9).toBe(true);
      }
    }
    expect(broken).toBeGreaterThan(0);
  });
});

describe("E159: no break for a section a plant item doesn't have", () => {
  test("KS-01's duct heater: power only, its view showing Power, whole: no other section, no break, no words", () => {
    const hv = parts.heater!;
    expect(hv.params.shows).toBe("power");
    expect(otherSection(p, hv)).toBeNull();
    const g = localGeometry(hv, elementTexts(hv, p));
    expect(g.prims.some(isBreak)).toBe(false);
    expect(g.prims.some((x) => x.t === "text" && /NOT DRAWN|CONTROLS/.test(x.text))).toBe(false);
    expect(plant.heater!.powerPoints).toEqual(["Power"]);
  });
  test("the supply fan, with both sections, still breaks each of its views", () => {
    const fan = views.filter((v) => v.params.plant === plant.fan?.id);
    for (const v of fan) expect(otherSection(p, v)).not.toBeNull();
  });
});
