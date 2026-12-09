/** v0.8.x9 step 5: following a link end is quick (E213): a sheet's texts are drawn with the element index. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildCp01 } from "../bench/cp01";
import { withElementIndex } from "./elementindex";
import { elementTexts } from "./tags";
import { contactTable, isMaster } from "./xref";
import { sheetWireTexts } from "./wireroom";

describe("E213: a sheet's texts drawn with the element index", () => {
  test("the sheet works out each part's texts and contact table, and its wire texts, inside withElementIndex", () => {
    const sheet = readFileSync(join(import.meta.dir, "..", "web", "components", "Sheet.svelte"), "utf8");
    expect(sheet).toMatch(/withElementIndex\(project, \(\) =>\s+routes \|\| sliding \? sheetWireTexts\(/);
    expect(sheet).toContain("withElementIndex(project, () => new Map(page.elements.map((el) => [el.id, { texts: elementTexts(el, project), rows:");
    const view = readFileSync(join(import.meta.dir, "..", "web", "components", "ElementView.svelte"), "utf8");
    expect(view).toContain("texts ?? elementTexts(el, project)");
    expect(view).toContain("given ?? contactTable(project, el)");
  });
  test("what's drawn is the same with the index as without: nothing changes on paper", () => {
    const p = buildCp01(null).project;
    for (const page of p.pages.filter((pg) => !pg.ga).slice(0, 12)) {
      const plain = page.elements.map((el) => [elementTexts(el, p), isMaster(el) ? contactTable(p, el) : null]);
      const indexed = withElementIndex(p, () => page.elements.map((el) => [elementTexts(el, p), isMaster(el) ? contactTable(p, el) : null]));
      expect(indexed).toEqual(plain);
      expect(withElementIndex(p, () => [...sheetWireTexts(p, page)])).toEqual([...sheetWireTexts(p, page)]);
    }
  });
});
