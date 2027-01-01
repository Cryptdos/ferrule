/** v0.9.x6 PR 4: a backplate's corners are cut off (E260), wherever it's drawn; nothing's measured to a cut, and Check says what's over one. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { checkProject } from "./checks";
import { panelPlates, plateRect, wontGo } from "./ga";
import { newProject } from "./model";
import { addGaItem, ensurePanel, setPanelSize, updateGaItem } from "./ops";
import { PACK_MARKS, pageKey } from "./packpages";
import { cornersIn, overCut, PLATE_CUT, plateCut, platePath, platePoints } from "./plateshape";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const said = (p: Parameters<typeof checkProject>[0]) => checkProject(p).filter((f) => /cut off/.test(f.message)).map((f) => f.message);

describe("v0.9 E260: a backplate's corners", () => {
  test("18 along and 24 down, the same on every plate, less on one too small for it", () => {
    expect([PLATE_CUT, plateCut(500, 900), plateCut(30, 30)]).toEqual([{ x: 18, y: 24 }, { x: 18, y: 24 }, { x: 10, y: 10 }]);
    expect(platePath(0, 0, 100, 80, { x: 18, y: 24 })).toBe("M0 24L18 0L82 0L100 24L100 56L82 80L18 80L0 56Z");
    expect(platePath(5, 5, 100, 80)).toBe("M5 5L105 5L105 85L5 85Z");
    // A part of one on a page of the pack: only the corners in view.
    const on = cornersIn(1000, 800, { x: 0, y: 0, w: 500, h: 800 });
    expect(on).toEqual([true, false, false, true]);
    expect(platePath(0, 0, 50, 80, { x: 18, y: 24 }, on, 0.5)).toBe("M0 12L9 0L50 0L50 80L9 80L0 68Z");
  });
  test("in 3D, its outline touches each edge and goes across each corner", () => {
    const ps = platePoints(10, 20, 400, 600);
    expect(ps).toHaveLength(8);
    expect([Math.min(...ps.map((q) => q[0])), Math.max(...ps.map((q) => q[0])), Math.min(...ps.map((q) => q[1])), Math.max(...ps.map((q) => q[1]))]).toEqual([10, 410, 20, 620]);
  });
  test("drawn from here on a layout and a sheet, in the pack and in 3D", () => {
    for (const f of ["web/components/GaLayer.svelte", "web/components/PackPrint.svelte", "web/scene3d.ts"]) expect(read(f)).toContain("core/plateshape");
    const pages = buildPack(buildCp01(null).project);
    const cut = (t: string) => new Set(pages.filter((x) => x.area && x.of.startsWith(t)).map((x) => JSON.stringify(x.area!.cut)));
    expect([[...cut("Backplate")], [...cut("Door")]]).toEqual([['{"x":18,"y":24}'], [undefined as never]]);
  });
  test("the pack says where its datum is: from its edges, not its cut corner", () => {
    const pages = buildPack(buildCp01(null).project);
    const on = pages.find((x) => x.runs && x.of.startsWith("Backplate"))!;
    expect(pageKey(on).marks).toContain("edges");
    expect(pageKey(on).marks).not.toContain("datum");
    expect(PACK_MARKS.edges[0]).toBe("in mm from its top and left edges, not its cut corner");
    expect(pageKey(pages.find((x) => x.title === "Mark out" && x.of.startsWith("Door"))!).marks).toContain("datum");
  });
  test("over a cut corner: by each of the four; 20 mm in from both edges is clear", () => {
    const plate = { w: 500, h: 900 };
    for (const [x, y] of [[2, 2], [458, 2], [458, 868], [2, 868]] as const) expect(overCut(plate, { x, y, w: 40, h: 30 })).toBe(true);
    for (const [x, y] of [[20, 20], [0, 25], [18, 0], [442, 850]] as const) expect(overCut(plate, { x, y, w: 40, h: 30 })).toBe(false);
  });
  test("Check warns of anything there, a rail too, but not what stands on another part, nor trunking (E341); a device can't be put there by its handle", () => {
    const p = newProject("t");
    ensurePanel(p);
    setPanelSize(p, { w: 600, h: 800, d: 250 });
    const plate = panelPlates(p)[0]!;
    const { w } = plateRect(plate.ga!, p.panel);
    const rail = addGaItem(p, plate.id, { kind: "rail", x: 0, y: 0, w, h: 35 });
    expect(said(p)).toEqual([`${plate.title}: a DIN rail is over a corner of the backplate that's cut off`]);
    updateGaItem(p, plate.id, rail.id, { x: 20, y: 20, w: w - 40 });
    expect(said(p)).toEqual([]);
    expect(wontGo(p, plate, { x: 1, y: 1, w: 30, h: 30 })).toBe("off the plate");
    expect(wontGo(p, plate, { x: 20, y: 20, w: 30, h: 30 })).toBeNull();
  });
  test("KS-01's clamp is said, its trunking over the other corner isn't (E341), and nothing on the other examples is over one", () => {
    expect(said(buildKs01(null).project)).toEqual(["Backplate C2: CL1 is over a corner of the backplate that's cut off"]);
    for (const b of [buildCp01, buildCp02, buildDb01, buildBms01]) expect(said(b(null).project)).toEqual([]);
  }, 120_000);
});
