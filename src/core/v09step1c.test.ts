import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { GA_SCALES, isView } from "./ga";
import { layoutsToExport } from "./layoutsexport";
import type { Project } from "./model";
import { deletePage } from "./ops";
import { sheetsOf, surfacesOf } from "./panel";
import { platesToMake } from "./platemake";
import { billOfMaterials, cutList } from "./schedules";

const src = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");
const copy = (p: Project): Project => JSON.parse(JSON.stringify(p));
/** Every layout sheet holding a view deleted: the surfaces left, shown nowhere. */
const noViews = (p: Project): Project => {
  const q = copy(p);
  for (const pg of sheetsOf(q).filter((x) => x.gaItems?.some(isView))) deletePage(q, pg.id);
  return q;
};

describe("v0.9 E1 (step 1c): the readers, the export and the examples", () => {
  const ks = buildKs01(null).project;
  const cp = buildCp02(null).project;

  test("the examples: each surface with something on it has its view on a layout sheet", () => {
    for (const p of [ks, cp, buildCp01(null).project]) {
      // The door and the backplate, and what else has anything on it: KS-01's right side (v0.9 E4) beside the door's, on
      // sheet 12, its bottom (v0.9 E150), its left side (v0.9 E88) and its wall's right face (v0.9 E479) on sheet 22; its board's backplate (v0.9 E153) on sheet 38; its top (v0.9 E222) on sheet 24. An empty surface (v0.9 E85) is on no sheet.
      for (const s of surfacesOf(p)) {
        const views = p.pages.flatMap((pg) => (pg.gaItems ?? []).filter((it) => it.surface === s.id));
        expect(views.length).toBe(s.gaItems?.length ? 1 : 0);
        if (views.length && !/^(Left side|Right side|Top|Bottom|Wall|Backplate C1)/.test(s.title)) expect([views[0]!.x, views[0]!.y]).toEqual([0, 0]);
      }
    }
    expect(sheetsOf(ks)[11]!.gaItems!.find(isView)!.surface).toBe(surfacesOf(ks)[0]!.id);
  }, 120_000);

  test("the plates, the build pack, the cut list and the bill of materials read the surfaces, placed or not", () => {
    for (const p of [ks, cp]) {
      const q = noViews(p);
      expect(sheetsOf(q).length).toBeLessThan(sheetsOf(p).length);
      // A surface's place among the pages shifts as sheets go; what's made doesn't.
      const plates = (x: Project) => platesToMake(x).map(({ sheet: _s, ...rest }) => rest);
      expect(plates(q)).toEqual(plates(p));
      expect(buildPack(q).map((pg) => pg.title)).toEqual(buildPack(p).map((pg) => pg.title));
      expect(cutList(q)).toEqual(cutList(p));
      expect(billOfMaterials(q)).toEqual(billOfMaterials(p));
      // Named by the surface it's laid out on, never a hidden number.
      // Its spare fuses are on none (v0.9 E943).
      expect(billOfMaterials(p).every((r) => surfacesOf(p).some((s) => s.title === r.sheet) || (r.item.endsWith(", spare") && r.sheet === ""))).toBe(true);
    }
  }, 120_000);

  // Moved on by v0.9 E13: generated as an orthographic set, a page holding what fits at a stated scale.
  test("Export layouts: every surface with something on it on a page at a layout scale that fits, its tick", () => {
    const room = { w: 262, h: 140 };
    const pages = layoutsToExport(ks, true, room).filter((p) => p.gaItems!.length);
    expect(pages.flatMap((p) => p.gaItems!.map((v) => v.surface)).sort()).toEqual(surfacesOf(ks).filter((s) => s.gaItems?.length || s.ga!.view === "backplate").map((s) => s.id).sort());
    for (const pg of pages) {
      const n = 1 / pg.gaItems![0]!.zoom!;
      expect(GA_SCALES).toContain(n);
      for (const v of pg.gaItems!) {
        expect(v.zoom).toBe(1 / n);
        expect(v.plain).toBeUndefined();
      }
    }
    expect(layoutsToExport(ks, false, room).every((pg) => pg.gaItems!.every((v) => v.plain === true))).toBe(true);
    // Never kept: the project's pages are as they were.
    expect(ks.pages.some((pg) => pg.id.endsWith("#layout"))).toBe(false);
  });

  test("SOURCE: Export layouts… on Layout's bar, asked its tick; the print page and the PDF route", () => {
    const view = src("components/EditorView.svelte");
    // An item of Panel's *Export* menu since v0.9 E427.
    expect(view).toContain('{ key: "layouts", label: "Layouts…", hint:');
    expect(view).toContain("With their dimensions and notes");
    expect(src("components/PrintView.svelte")).toContain("layoutsToExport(project, layouts === \"notes\"");
    const app = readFileSync(new URL("../server/app.ts", import.meta.url), "utf8");
    expect(app).toContain('"There are no surfaces under Panel to export"');
    expect(app).toContain("window.__FERRULE_LAYOUTS__=");
  });
});
