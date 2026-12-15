import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { GA_SCALES, isView, layoutsToExport, viewRect } from "./ga";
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

  test("the examples: each layout sheet where the set had a layout holds its surface's view at the surface's scale, at its corner", () => {
    for (const p of [ks, cp, buildCp01(null).project]) {
      // KS-01's right side (v0.9 E4) is a surface with no layout before it: its view is beside the door's, on sheet 12.
      for (const s of surfacesOf(p).filter((x) => x.title !== "Right side")) {
        const views = p.pages.flatMap((pg) => (pg.gaItems ?? []).filter((it) => it.surface === s.id));
        expect(views.length).toBe(1);
        expect(views[0]!.zoom).toBeCloseTo(1 / s.ga!.scale);
        expect([views[0]!.x, views[0]!.y]).toEqual([0, 0]);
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
      expect(billOfMaterials(p).every((r) => surfacesOf(p).some((s) => s.title === r.sheet))).toBe(true);
    }
  }, 120_000);

  test("Export layouts: a page a surface, in the panel's order, at the largest layout scale that fits, its tick", () => {
    const room = { w: 262, h: 140 };
    const pages = layoutsToExport(ks, true, room);
    expect(pages.map((p) => p.title)).toEqual(surfacesOf(ks).map((s) => s.title));
    for (const [i, pg] of pages.entries()) {
      const v = pg.gaItems![0]!;
      const n = 1 / v.zoom!;
      expect(GA_SCALES).toContain(n);
      const r = viewRect(ks, surfacesOf(ks)[i]!);
      expect(r.w / n).toBeLessThanOrEqual(room.w);
      // The next larger scale wouldn't fit.
      const bigger = GA_SCALES[GA_SCALES.indexOf(n) - 1];
      if (bigger) expect(r.w / bigger > room.w - 12 || r.h / bigger > room.h - 16).toBe(true);
      expect(v.plain).toBeUndefined();
    }
    expect(layoutsToExport(ks, false, room).every((pg) => pg.gaItems![0]!.plain === true)).toBe(true);
    // Never kept: the project's pages are as they were.
    expect(ks.pages.some((pg) => pg.id.endsWith("#layout"))).toBe(false);
  });

  test("SOURCE: Export layouts… on Layout's bar, asked its tick; the print page and the PDF route", () => {
    const view = src("components/EditorView.svelte");
    expect(view).toContain('label="Export layouts…"');
    expect(view).toContain("With their dimensions and notes");
    expect(src("components/PrintView.svelte")).toContain("layoutsToExport(project, layouts === \"notes\"");
    const app = readFileSync(new URL("../server/app.ts", import.meta.url), "utf8");
    expect(app).toContain('"There are no surfaces under Panel to export"');
    expect(app).toContain("window.__FERRULE_LAYOUTS__=");
  });
});
