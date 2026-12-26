import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E472 (ruled 25 Dec 2026, 17:02, on mock-up 14): from Equipment's grid to a plant's page. A plant's tag, on its
// first row, carries an ↗, *Open its page*, that switches Equipment to *List* with that plant picked and its page open.
// Found on 0.9.145: no way from a row to the plant's page, to set up its data, expectations and the rest.
const web = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E472: from the grid to a plant's page", () => {
  const grid = web("PlantGrid.svelte");
  const list = web("PlantList.svelte");
  test("a plant's tag on its first row is a link, its hover Open its page", () => {
    expect(grid).toContain('...(r.first && c.key === "tag" ? { strong: true, ...(onopen ? { go: "Open its page" } : {}) } : {}),');
    expect(grid).toContain("ongo={(row) => onopen?.(prow(row).plant)}");
    expect(web("DataGrid.svelte")).toContain('{#if cell.go}<button type="button" class="go" title={cell.go} aria-label={cell.go}');
  });
  test("pressed: Equipment's List, that plant picked, its page open and its group unfolded by the pick (E336)", () => {
    expect(list).toContain("function openPage(id: string) {\n    setPrefs({ grid: false });\n    editor.designPick = { plant: [id] };\n  }");
    expect(list).toContain("onfold={fold} onopen={openPage} />");
    expect(list).toContain("if (g && one && folded(gk)) fold(gk);");
  });
});
