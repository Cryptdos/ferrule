/** v0.9.x5 step 13: cut-outs with nothing in them, in 3D (E192), and the 3D export's row (E197). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { panelPlates, plateRect } from "./ga";
import { newProject, type Page, type Project } from "./model";
import { addGaItem, addProjectDevice, addWall, ensurePanel, setPanelSize, splitPlate } from "./ops";
import { panel3d } from "./panel3d";
import { bounds } from "./solids";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
/** A panel of two compartments with a wall between. */
function panel() {
  const p = newProject("t");
  ensurePanel(p);
  setPanelSize(p, { w: 900, h: 1000, d: 300 });
  splitPlate(p, panelPlates(p)[0]!.id, "down");
  const [a, b] = panelPlates(p);
  addWall(p, [a!.id, b!.id]);
  return p;
}
const of = (p: Project, view: string, face?: string): Page => p.pages.find((x) => x.surface && x.ga?.view === view && (!face || x.ga.wall?.face === face))!;
/** A cut-out with no part in it, 80 across by 60 down or 40 round, in a 100 × 100 face at 50, 100. */
const cut = (p: Project, page: Page, cutout: string) => addGaItem(p, page.id, { kind: "device", x: 50, y: 100, w: 100, h: 100, refs: [], text: "Cable way", cutout });

describe("v0.9 E192: a cut-out with no part in it is a hole in 3D, on any surface", () => {
  test("a square one is an opening right through its sheet, where it's drawn, an edging strip round it", () => {
    const p = panel();
    const r = plateRect(panelPlates(p)[1]!.ga!, p.panel);
    // The middle of each: 100 across its surface and 150 down it, as that surface lies in the enclosure.
    const want: [Page, { at: [number, number]; w: number; h: number; on: RegExp }][] = [
      [of(p, "door-front"), { on: /^door:0$/, at: [100, 150], w: 80, h: 60 }],
      [panelPlates(p)[1]!, { on: /^plate:1$/, at: [450 + r.x + 100, r.y + 150], w: 80, h: 60 }],
      [of(p, "side-left"), { on: /^left$/, at: [150, 100], w: 60, h: 80 }],
      [of(p, "side-right"), { on: /^right$/, at: [150, 200], w: 60, h: 80 }],
      [of(p, "top"), { on: /^top$/, at: [100, 150], w: 80, h: 60 }],
      [of(p, "bottom"), { on: /^bottom$/, at: [100, 150], w: 80, h: 60 }],
      [of(p, "wall", "left"), { on: /^wall:/, at: [150, 100], w: 60, h: 80 }],
      [of(p, "wall", "right"), { on: /^wall:/, at: [150, 200], w: 60, h: 80 }],
    ];
    for (const [page, w] of want) {
      const it = cut(p, page, "80x60");
      const v = panel3d(p)!;
      const h = v.holes.at(-1)!;
      expect(v.holes.length).toBe(1);
      expect(h.on).toMatch(w.on);
      expect([page.title, h.at, h.w, h.h, h.d]).toEqual([page.title, w.at, w.w, w.h, undefined]);
      const b = v.blocks.find((x) => x.id === it.id)!;
      // Its strip is on the opening's edge, proud of the sheet both sides, and never a box in its place.
      const s = bounds(b.model!);
      expect([s.x, s.y]).toEqual([[6, 94], [16, 84]]);
      expect(s.z[0]).toBeLessThan(-2);
      expect(s.z[1]).toBeGreaterThan(0);
      expect(b.guessed).toBeUndefined();
      page.gaItems = page.gaItems!.filter((x) => x.id !== it.id);
    }
  });
  test("a round one by its surface: a gland in an outer side, the top and the bottom; a grommet in an internal wall; a plain hole in a door and a backplate", () => {
    const p = panel();
    const models = (page: Page) => {
      const it = cut(p, page, "40");
      const v = panel3d(p)!;
      const b = v.blocks.find((x) => x.id === it.id);
      const out = [v.holes.length, v.holes[0]!.d, b?.model ? (bounds(b.model).z[0] < -40 ? "gland" : "grommet") : "hole"];
      page.gaItems = page.gaItems!.filter((x) => x.id !== it.id);
      return out;
    };
    for (const view of ["side-left", "side-right", "top", "bottom"]) expect([view, models(of(p, view))]).toEqual([view, [1, 40, "gland"]]);
    expect(models(of(p, "wall", "left"))).toEqual([1, 40, "grommet"]);
    for (const page of [of(p, "door-front"), panelPlates(p)[0]!]) expect(models(page)).toEqual([1, 40, "hole"]);
  });
  test("a part in it is drawn as it was: a device with a depth, or the schematic's", () => {
    const p = panel();
    const d = addProjectDevice(p, { name: "Pocket", maker: "", part: "", kind: "", w: 100, h: 100, d: 40, cutout: "80x60" });
    const it = addGaItem(p, of(p, "door-front").id, { kind: "device", x: 50, y: 100, w: 100, h: 100, refs: [], device: d.id });
    const v = panel3d(p)!;
    expect(v.holes).toEqual([]);
    expect(v.blocks.find((b) => b.id === it.id)!.z[0]).toBe(260);
  });
  test("the scene cuts it: a sheet with a hole in it, through its whole thickness, wherever it's named", () => {
    const s = read("web/scene3d.ts");
    expect(s).toContain("THREE.ShapeUtils.triangulateShape(on(outline), holes.map(on))");
    for (const on of ['"left", "x"', '"right", "x"', '"top", "y"', '"bottom", "y"', "`plate:${i}`", "`wall:${q.id}`", "`door:${i}`"]) expect(s).toContain(on);
  });
});

describe("v0.9 E197: the 3D export's sheet list and its button stay together", () => {
  test("the two wrap as one", () => {
    const w = read("web/components/Panel3dWindow.svelte");
    const i = w.indexOf('<span class="onto">');
    const inside = w.slice(i, w.indexOf("</span>", i));
    expect(inside).toContain('<select class="sheet"');
    expect(inside).toContain("Place on a sheet…</button>");
    expect(w).toMatch(/\.onto \{\s+display: inline-flex;/);
  });
});
