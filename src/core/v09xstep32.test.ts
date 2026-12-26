import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { GA_SCALES } from "./ga";
import { layoutGroups, layoutsToExport } from "./layoutsexport";
import { surfacesOf } from "./panel";

const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const room = { w: 262, h: 143 };

// v0.9 E13: layouts exported as generated views.
describe("v0.9 E13: layouts exported as generated views", () => {
  const { project: ks } = buildKs01(null);
  test("an orthographic set: the front elevation (door between its sides), the backplate, the door's inside; then the top (v0.9 E222) and the bottom (v0.9 E150), what's empty left out (v0.9 E85)", () => {
    const g = layoutGroups(ks).map((x) => x.map((p) => p.title));
    // The wall's right face since v0.9 E479 (X14 and X20 on it), with its left face.
    expect(g).toEqual([["Left side", "Door", "Right side"], ["Backplate C1"], ["Backplate C2"], ["Door: inside"], ["Top", "Bottom"], ["Wall C1|C2: left face", "Wall C1|C2: right face"]]);
  });
  test("every surface with something on it in it once; a group's views on one page at one layout scale, in a row, tops level", () => {
    const pages = layoutsToExport(ks, true, room).filter((p) => p.gaItems!.length);
    expect(pages.flatMap((p) => p.gaItems!.map((v) => v.surface)).sort()).toEqual(surfacesOf(ks).filter((s) => s.gaItems?.length || s.ga!.view === "backplate").map((s) => s.id).sort());
    for (const p of pages) {
      const zooms = new Set(p.gaItems!.map((v) => v.zoom));
      expect(zooms.size).toBe(1);
      expect(GA_SCALES).toContain(1 / [...zooms][0]!);
      p.gaItems!.forEach((v, i) => {
        expect(v.y).toBe(0);
        if (i) expect(v.x).toBeGreaterThan(p.gaItems![i - 1]!.x + p.gaItems![i - 1]!.w);
      });
    }
    // KS-01 at 1:10 (its panel is 900 × 1040 since v0.9 E85).
    // The wall's two faces a page of their own since v0.9 E479, as the top and the bottom and the two together don't fit one.
    expect(pages.map((p) => p.title)).toEqual(["Left side · Door · Right side", "Backplate C1 · Backplate C2 · Door: inside", "Top · Bottom", "Wall C1|C2: left face · Wall C1|C2: right face"]);
    expect(pages.every((p) => p.gaItems![0]!.zoom === 1 / 10)).toBe(true);
  });
  test("split where sharing a page would cost a scale: no page smaller than its groups alone", { timeout: 60000 }, () => {
    for (const { project } of [buildCp02(null), buildDb01(null)]) {
      const pages = layoutsToExport(project, true, room).filter((p) => p.gaItems!.length);
      for (const p of pages) for (const v of p.gaItems!) expect(v.x + v.w).toBeLessThanOrEqual(room.w);
    }
  });
  test("the panel data and build notes on a page of their own, where a set has a value; none with neither", { timeout: 60000 }, () => {
    const last = layoutsToExport(ks, true, room).at(-1)!;
    expect(last.title).toBe("Panel data and build notes");
    expect(last.elements.map((e) => e.params.which)).toEqual(["build"]);
    const { project: db } = buildDb01(null);
    expect(layoutsToExport(db, true, room).at(-1)!.elements.map((e) => e.params.which)).toEqual(["panel"]);
    const bare = structuredClone(db);
    delete bare.panelData;
    expect(layoutsToExport(bare, true, room).some((p) => p.title === "Panel data and build notes")).toBe(false);
  });
  test("the print view reads it; Export layouts… says what it makes", () => {
    expect(src("web/components/PrintView.svelte")).toContain('import { layoutsToExport } from "../../core/layoutsexport";');
    expect(src("web/components/EditorView.svelte")).toContain("as an orthographic set");
  });
});
