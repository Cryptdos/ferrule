/** v0.8.x9 step 7b: a layout through a detail's frame works as on its own sheet (E225); a detail at 1:1.5 (E227). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { newProject } from "./model";
import { DETAIL_ZOOMS, fitZoom, frameCaption, zoomText } from "./ga";
import { addGaItem, addGaPage, updateGaItem } from "./ops";

const canvas = readFileSync(new URL("../web/components/Canvas.svelte", import.meta.url), "utf8");

describe("E227: a detail can be 1:1.5", () => {
  test("between 1:1 and 1:2, written 1:1.5", () => {
    expect(DETAIL_ZOOMS.map(zoomText)).toEqual(["2:1", "1:1", "1:1.5", "1:2", "1:5"]);
  });
  test("KS-01's detail C says 1:1.5 in its caption", () => {
    const { project: p, ga } = buildKs01(null);
    expect(frameCaption(p, ga.frameC)).toBe("DETAIL C: MODE SELECTOR, 1:1.5 (DOOR)");
  });
  test("a frame can be set to it, and Fit offers it where 1:1 won't go", () => {
    const { project: p, ga, sheets } = buildKs01(null);
    updateGaItem(p, sheets.details.id, ga.frameB.id, { zoom: 1 / 1.5 });
    expect(frameCaption(p, ga.frameB)).toContain(", 1:1.5 (DOOR)");
    expect(() => updateGaItem(p, sheets.details.id, ga.frameB.id, { zoom: 1 / 3 })).toThrow("1:1.5");
    // A detail 150 mm tall: 1:1 won't fit the sheet's height, 1:1.5 will.
    expect(fitZoom(60, 150)).toBe(1 / 1.5);
  });
  test("it's kept in a saved file", () => {
    const p = newProject("t");
    const door = addGaPage(p, "Door", { scale: 5, enclosure: { w: 400, h: 500 }, view: "door-front" });
    const d = addGaItem(p, door.id, { kind: "detail", x: 10, y: 10, w: 60, h: 40, text: "A" });
    const det = addGaPage(p, "Details", { scale: 1, enclosure: { w: 1, h: 1 }, view: "detail" });
    const f = addGaItem(p, det.id, { kind: "frame", detail: d.id, x: 20, y: 20, w: 1, h: 1, zoom: 1 / 1.5 });
    expect(JSON.parse(JSON.stringify(f)).zoom).toBe(1 / 1.5);
  });
});

describe("E225: through a detail's frame, as on its own sheet", () => {
  test("guides and distances aren't switched off through a frame", () => {
    expect(canvas).not.toContain("!g.through && guidesOn(e)");
    expect(canvas).toContain("layoutSnap(g.ids, g.delta, g.through)");
    expect(canvas).toContain("g.gaps = guidesOn(e)");
  });
  test("an outline only in a frame that shows the item, cut off at its edge, drawn over the layout", () => {
    expect(canvas).toMatch(/function throughOutline\(v: FrameView, it: GaItem\)[\s\S]*?if \(it\.kind !== "dim" && !seenIn\(v, it\)\) return null;/);
    const over = canvas.slice(canvas.indexOf("{#snippet over()}"));
    expect(over).toContain("throughOutline(v, gaPreview?.get(it.id) ?? it)");
    expect(over).toContain("gaRect(gaPreview?.get(it.id) ?? it)");
    const under = canvas.slice(canvas.indexOf("{#snippet under()}"), canvas.indexOf("{#snippet over()}"));
    expect(under).not.toContain("throughRect(v, gaPreview");
  });
  test("what a frame shows is the panel's, worked in Panel alone (v0.9 E119): in a frame, its dimensions are picked", () => {
    expect(canvas).toContain('return (page.gaItems ?? []).filter((i) => i.kind === "dim" && i.frame === v.frame.id);');
    expect(canvas).not.toContain("throughCorner");
  });
});
