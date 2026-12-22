/** v0.9 E259: gland plates in 3D, for show; E263: a rain canopy. (E261's earth bonds, tested here once, came out with v0.9 E264.) */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { glandOutline, glandPlates, glandSide } from "./forshow";
import { newProject } from "./model";
import { addGaItem, ensurePanel, setCanopy, setGlandPlates, setPanelSize } from "./ops";
import { bondPicture } from "./packend";
import { SHEET, panel3d } from "./panel3d";
import { billOfMaterials } from "./schedules";
import { bounds } from "./solids";
import { parseProject } from "./validate";
import { fitLook } from "../web/scene3d";

const panel = (w = 600, h = 800, d = 250) => {
  const p = newProject("t");
  ensurePanel(p);
  setPanelSize(p, { w, h, d });
  const face = (view: string) => p.pages.find((x) => x.ga?.view === view)!;
  const gland = (view: string, x = 100) => addGaItem(p, face(view).id, { kind: "device", x, y: 60, w: 40, h: 40, refs: [], cutout: "25.5" });
  return { p, face, gland };
};

describe("v0.9 E259: gland plates, in 3D and nowhere else", () => {
  test("one up to 600 wide, another for each 600 after it, side by side and alike, in from the sides and towards the back", () => {
    expect([200, 600, 601, 800, 1200, 1201, 1800].map((w) => glandPlates(w, 250).length)).toEqual([1, 1, 2, 2, 2, 3, 3]);
    for (const [w, d] of [[600, 250], [1000, 300], [1800, 400], [600, 155]] as const) {
      const gs = glandPlates(w, d);
      expect(new Set(gs.map((g) => `${g.w} ${g.d} ${g.z}`)).size).toBe(1);
      gs.forEach((g, i) => {
        expect([g.x >= 20, g.x + g.w <= w - 20, g.z > 0, g.z + g.d < d - 40]).toEqual([true, true, true, true]);
        if (i) expect(g.x).toBeGreaterThan(gs[i - 1]!.x + gs[i - 1]!.w);
        // Towards the back: what's left in front is never less than what's behind.
        expect(d - g.z - g.d).toBeGreaterThan(g.z);
      });
    }
    // Rounded corners: nothing of it is at the corner itself.
    const [g] = glandPlates(600, 250);
    const o = glandOutline(g!);
    expect(Math.min(...o.map(([x]) => x))).toBeCloseTo(g!.x, 6);
    expect(o.some(([x, z]) => Math.hypot(x - g!.x, z - g!.z) < 4)).toBe(false);
    expect(glandPlates(60, 60)).toEqual([]);
  });

  test("on the top; on the bottom where that's where the glands are and none's on the top; or as set", () => {
    const { p, gland } = panel();
    expect([glandSide(p), bondPicture(p).glands]).toEqual(["top", "top"]);
    gland("bottom");
    expect([glandSide(p), bondPicture(p).glands]).toEqual(["bottom", "bottom"]);
    gland("top");
    expect(glandSide(p)).toBe("top");
    setGlandPlates(p, "bottom");
    expect(glandSide(p)).toBe("bottom");
    expect(parseProject(JSON.parse(JSON.stringify(p))).panel!.glandPlates).toBe("bottom");
    setGlandPlates(p, undefined);
    expect("glandPlates" in p.panel!).toBe(false);
  });

  test("outside the enclosure's sheet, their screws standing on them", () => {
    const { p } = panel();
    const top = panel3d(p)!.glands;
    expect(top.side).toBe("top");
    expect(bounds(top.screws).y[1]).toBe(-SHEET - 2);
    setGlandPlates(p, "bottom");
    expect(bounds(panel3d(p)!.glands.screws).y[0]).toBe(800 + SHEET + 2);
  });

  test("KS-01's are on its bottom, its three glands through them; nothing of them is a part or on the bill", () => {
    const { project: p } = buildKs01(null);
    const m = panel3d(p)!;
    expect([m.glands.side, m.glands.plates.length]).toEqual(["bottom", 2]);
    const through = m.holes.filter((h) => h.on === "bottom" && h.d);
    expect(through.length).toBe(3);
    for (const h of through) expect(m.glands.plates.some((g) => h.at[0] > g.x && h.at[0] < g.x + g.w && h.at[1] > g.z && h.at[1] < g.z + g.d)).toBe(true);
    expect(billOfMaterials(p).some((r) => /gland plate/i.test(r.item))).toBe(false);
  });
});

describe("v0.9 E263: a rain canopy", () => {
  test("ticked, a hood over the top, past the front and both sides, falling to the front, its lip short of the door's top", () => {
    const { p } = panel(800, 1200, 400);
    expect(panel3d(p)!.canopy).toBeUndefined();
    setCanopy(p, true);
    const m = panel3d(p)!;
    const b = bounds(m.canopy!);
    expect([b.x[0] < -SHEET - 20, b.x[1] > 800 + SHEET + 20, b.z[1] > 400 + 2 + 40]).toEqual([true, true, true]);
    // Nothing of it in front of the door comes down to where the door swings, and it's all over the panel's top.
    expect(b.y[1]).toBe(-SHEET);
    const lip = m.canopy!.filter((s) => s.t === "box" && s.z[1] > 402);
    expect(lip.length).toBe(1);
    expect(bounds(lip).y[1]).toBeLessThan(-SHEET);
    // Its sheet's higher at the back than at the front.
    const sheet = m.canopy!.find((s) => s.t === "prism" && s.axis === "x" && s.h[1] - s.h[0] > 800)!;
    if (sheet.t !== "prism") throw new Error("not a sheet");
    expect(sheet.pts[1]![0]).toBeLessThan(sheet.pts[0]![0]);
    // For show: the panel's own sizes don't change.
    expect([m.w, m.h, m.d]).toEqual([800, 1200, 400]);
    expect(parseProject(JSON.parse(JSON.stringify(p))).panel!.canopy).toBe(true);
    setCanopy(p, false);
    expect("canopy" in p.panel!).toBe(false);
  });

  test("its gland plates go to the bottom, unless they've been set by hand", () => {
    const { p, gland } = panel();
    gland("top");
    setCanopy(p, true);
    expect(glandSide(p)).toBe("bottom");
    setGlandPlates(p, "top");
    expect(glandSide(p)).toBe("top");
  });

  test("the view of the whole panel has the whole of it in", () => {
    const { p } = panel();
    const far = (q: typeof p) => Math.hypot(...fitLook(panel3d(q)!, [0, 0, 1], 1.5).from);
    const was = far(p);
    setCanopy(p, true);
    expect(far(p)).toBeGreaterThan(was);
  });
});
