import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { detailOf, frameCaption, frameView, isView, viewRect, viewScales } from "./ga";
import { newProject } from "./model";
import { addGaItem, addGaPage, addLayoutSheet, deletePage, placeView, updateGaItem } from "./ops";
import { parseProject } from "./validate";

const src = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");
const setUp = () => {
  const p = newProject("t");
  const back = addGaPage(p, "Backplate", { scale: 9.2, enclosure: { w: 1000, h: 1200 }, view: "backplate" });
  const door = addGaPage(p, "Door", { scale: 9.2, enclosure: { w: 1000, h: 1200 }, view: "door-front" });
  const sheet = addLayoutSheet(p, "General arrangement", p.pages[0]!.id);
  return { p, back, door, sheet };
};

describe("v0.9 E1 (step 1b): a view of a whole surface on a layout sheet", () => {
  test("a view starts at its surface's own scale, the whole surface, and lands where a layout sheet drew it", () => {
    const { p, back, sheet } = setUp();
    const v = placeView(p, sheet.id, back.id);
    expect(isView(v)).toBe(true);
    expect(v.zoom).toBeCloseTo(1 / 9.2);
    // The whole enclosure, as the backplate's page draws it (positions from the plate's corner, 25 mm in).
    expect(viewRect(p, back)).toEqual({ x: -25, y: -25, w: 1000, h: 1200 });
    expect(v.w).toBeCloseTo(1000 / 9.2);
    expect(v.h).toBeCloseTo(1200 / 9.2);
    // At (0, 0) the surface's corner is where its own page has it: no shift.
    const fv = frameView(p, v)!;
    expect(fv.dx).toBeCloseTo(0);
    expect(fv.dy).toBeCloseTo(0);
    expect(detailOf(p, v)!.page.id).toBe(back.id);
  });

  test("several to a sheet; its scale a layout scale or its surface's own; anything else refused", () => {
    const { p, back, door, sheet } = setUp();
    const a = placeView(p, sheet.id, back.id);
    const b = placeView(p, sheet.id, door.id, [150, 0]);
    expect(sheet.gaItems!.filter(isView).length).toBe(2);
    expect(viewScales(back)).toEqual([1, 2, 2.5, 5, 9.2, 10, 15, 20]);
    updateGaItem(p, sheet.id, a.id, { zoom: 1 / 20 });
    expect(a.w).toBeCloseTo(50);
    expect(() => updateGaItem(p, sheet.id, b.id, { zoom: 1 / 7 })).toThrow("A view's scale");
    expect(frameCaption(p, a)).toBe("BACKPLATE, 1:20");
  });

  test("its tick: dimensions and notes shown, or not; kept in the file", () => {
    const { p, back, sheet } = setUp();
    const v = placeView(p, sheet.id, back.id);
    expect(v.plain).toBeUndefined();
    updateGaItem(p, sheet.id, v.id, { plain: true });
    expect(v.plain).toBe(true);
    const again = parseProject(JSON.parse(JSON.stringify(p)));
    const w = again.pages.find((pg) => pg.id === sheet.id)!.gaItems!.find((it) => it.id === v.id)!;
    expect([w.surface, w.plain]).toEqual([back.id, true]);
  });

  test("a view goes only on a layout sheet, and only of a surface; a surface deleted takes its views", () => {
    const { p, back, door, sheet } = setUp();
    expect(() => placeView(p, back.id, door.id)).toThrow("layout sheet");
    expect(() => addGaItem(p, sheet.id, { kind: "frame", surface: sheet.id, x: 0, y: 0, w: 1, h: 1 })).toThrow("surfaces");
    placeView(p, sheet.id, back.id);
    deletePage(p, back.id);
    expect(sheet.gaItems!.some(isView)).toBe(false);
  });

  test("SOURCE: drawn as its surface's page with no frame; its Properties; Place view", () => {
    const layer = src("components/GaLayer.svelte");
    expect(layer).toContain('whole={{ plain: !!it.plain }}');
    expect(layer).toContain("{#each fv.page.elements as el (el.id)}<ElementView {el} {project} />{/each}");
    expect(src("components/GaProps.svelte")).toContain("Show dimensions and notes");
    // Placed from *Place views and details…* since v0.9 E535 (the browser's *Place view* before).
    expect(src("components/PlaceViewsDialog.svelte")).toContain(">{held ? \"Picked up: click on the sheet\" : \"Place on this sheet\"}</button>");
  });
});
