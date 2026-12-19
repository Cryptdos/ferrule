/** v0.9.x6 PR 3: a layout view fits when the enclosure's size has changed (E231). */
import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { detailSpace, fitScale, panelPlates } from "./ga";
import { newProject, type Page, type Project } from "./model";
import { addLayoutSheet, ensurePanel, placeView, resizePlate, setPanelSize, splitPlate, updateGaItem, setGaSettings } from "./ops";

const face = (p: Project, view: string): Page => p.pages.find((x) => x.surface && x.ga?.view === view)!;
function setUp() {
  const p: Project = newProject("t");
  ensurePanel(p);
  return p;
}
const inside = (it: { x: number; y: number; w: number; h: number }) => {
  const s = detailSpace();
  return it.x + it.w <= s.x + s.w + 1e-6 && it.y + it.h <= s.y + s.h + 1e-6;
};

describe("v0.9 E231: a surface's scale as its size changes", () => {
  test("a panel begun at 600 × 800 and made 800 × 1000 × 300: every surface at the scale that fits it, and placed, inside the border", () => {
    const p = setUp();
    expect([face(p, "backplate").ga!.scale, face(p, "top").ga!.scale]).toEqual([fitScale(600, 800), fitScale(600, 250)]);
    setPanelSize(p, { w: 800, h: 1000, d: 300 });
    for (const s of p.pages.filter((x) => x.surface)) expect([s.title, s.ga!.scale]).toEqual([s.title, fitScale(s.ga!.enclosure.w, s.ga!.enclosure.h)]);
    for (const v of ["backplate", "door-front", "side-left", "top"]) {
      const sheet = addLayoutSheet(p, v);
      expect([v, inside(placeView(p, sheet.id, face(p, v).id))]).toEqual([v, true]);
    }
  });
  test("a view placed first goes with it: at its surface's own scale, its frame the surface's size, still inside", () => {
    const p = setUp();
    const sheet = addLayoutSheet(p, "Layout");
    const it = placeView(p, sheet.id, face(p, "backplate").id);
    const top = placeView(p, addLayoutSheet(p, "Top").id, face(p, "top").id);
    const was = [it.w, it.h];
    setPanelSize(p, { w: 800, h: 1000, d: 300 });
    const own = face(p, "backplate").ga!.scale;
    expect([it.zoom, it.w, it.h].map((v) => Math.round(v! * 1000) / 1000)).toEqual([1 / own, 800 / own, 1000 / own].map((v) => Math.round(v * 1000) / 1000));
    expect([was[0] !== it.w, inside(it), inside(top)]).toEqual([true, true, true]);
    // Where it was placed, its title and size still inside the border.
    expect([it.x, it.y, top.x, top.y]).toEqual([0, 0, 0, 0]);
  });
  test("one typed at 1:10 stays; a view given a scale from the list keeps it, its frame the new size", () => {
    const p = setUp();
    const plate = face(p, "backplate");
    setGaSettings(p, plate.id, { scale: 10 });
    const sheet = addLayoutSheet(p, "Layout");
    const door = placeView(p, sheet.id, face(p, "door-front").id);
    updateGaItem(p, sheet.id, door.id, { zoom: 0.1 });
    setPanelSize(p, { w: 800, h: 1000 });
    expect([plate.ga!.scale, door.zoom, door.w, door.h]).toEqual([10, 0.1, 80, 100]);
  });
  test("backplates split from one keep one scale, the whole front's; one's view is sized with it", () => {
    const p = setUp();
    splitPlate(p, panelPlates(p)[0]!.id, "down", 300);
    const scales = () => panelPlates(p).map((x) => x.ga!.scale);
    expect(scales()).toEqual([fitScale(600, 800), fitScale(600, 800)]);
    const it = placeView(p, addLayoutSheet(p, "Layout").id, panelPlates(p)[0]!.id);
    setPanelSize(p, { w: 1200, h: 1000 });
    expect(scales()).toEqual([fitScale(1200, 1000), fitScale(1200, 1000)]);
    resizePlate(p, panelPlates(p)[0]!.id, { w: 500 });
    expect([scales(), Math.round(it.w * it.zoom! ** -1)]).toEqual([[fitScale(1200, 1000), fitScale(1200, 1000)], 500]);
  });
  test("a view near the sheet's edge that would run past it is moved in", () => {
    const p = setUp();
    const s = detailSpace();
    const sheet = addLayoutSheet(p, "Layout");
    const it = placeView(p, sheet.id, face(p, "side-left").id);
    updateGaItem(p, sheet.id, it.id, { zoom: 0.1 });
    updateGaItem(p, sheet.id, it.id, { x: s.x + s.w - it.w, y: 0 });
    setPanelSize(p, { d: 400 });
    expect([it.w, Math.round((it.x + it.w) * 10) / 10]).toEqual([40, Math.round((s.x + s.w) * 10) / 10]);
  });
  test("the examples: CP-01, DB-01, CP-02 and BMS-01 at the scales they fit; KS-01's at 1:7.5, as its script types them", () => {
    for (const b of [buildCp01, buildCp02, buildDb01, buildBms01]) {
      const p = b(null).project;
      for (const s of p.pages.filter((x) => x.surface)) expect([s.title, s.ga!.scale]).toEqual([s.title, s.ga!.at ? fitScale(p.panel!.w, p.panel!.h) : fitScale(s.ga!.enclosure.w, s.ga!.enclosure.h)]);
    }
    expect(face(buildKs01(null).project, "door-front").ga!.scale).toBe(7.5);
  });
});
