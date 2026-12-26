import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { columnOf } from "./geometry";
import { displayTag } from "./tags";

// v0.9 E466 (ruled 25 Dec 2026, 17:00, on mock-up 12): no Sheet and Col columns in the Table: a part's tag holds them. A
// thing with no tag says where it is in its Tag cell, faint; By sheet still sorts by sheet.
const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const tv = web("TableView.svelte");
const grid = web("DataGrid.svelte");

describe("v0.9 E466: no Sheet and Col in the Table", () => {
  test("its columns start at the tag; no sheet or column cell", () => {
    expect(tv).not.toContain('key: "sheet"');
    expect(tv).not.toContain('key: "col"');
    expect(tv).toContain('{ key: "tag", label: "Tag", w: 130 },');
  });
  test("a thing with no tag says where it is in its Tag cell, faint: sheet 3 · column 47", () => {
    expect(tv).toContain("const placeOf = (r: Line) => (r.page.surface ? r.page.title : `sheet ${r.page.number} · column ${columnOf(r.el.pos[0])}`);");
    expect(tv).toContain('tag: r.tag ? { text: r.tag, grey: true, title: tagTitle(r) } : { text: placeOf(r), faint: true, title: "It has no tag: where it is" },');
    expect(grid).toContain("class:faint={cell.faint}");
    expect(grid).toContain("td.cell.faint {");
    // KS-01's cable screens have no tag: each says its sheet and column.
    const { project } = buildKs01(null);
    const screens = project.pages.flatMap((pg) => pg.elements.filter((e) => e.symbol === "screen").map((el) => ({ el, pg })));
    expect(screens.length).toBeGreaterThan(0);
    for (const { el, pg } of screens) {
      expect(displayTag(el, project)).toBe("");
      expect(`sheet ${pg.number} · column ${columnOf(el.pos[0])}`).toMatch(/^sheet \d+ · column \d+$/);
    }
  });
  test("By sheet still lists by sheet, each by its number and title", () => {
    expect(tv).toContain('const keyOf = (r: Line) => (by === "kind" ? r.el.symbol : r.page.id);');
  });
});
