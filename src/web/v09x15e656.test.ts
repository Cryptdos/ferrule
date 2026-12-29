import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E656 (ruled 23:58, as on the board): a grid's drop-down kept inside its grid. Found: under its cell, the grid's
// box cut off what ran past it (failed first in a browser: the Table's *Test feed* list 180 px past the grid's right
// edge and a last row's list 53 px past its foot; now each inside it).
const g = readFileSync(new URL("./components/DataGrid.svelte", import.meta.url), "utf8");

describe("v0.9 E656: a drop-down inside its grid", () => {
  test("measured against the grid's box as it opens", () => {
    expect(g).toContain('<div class="drop" role="listbox" tabindex="-1" data-keep-edit use:fitDrop');
    expect(g).toContain('const grid = node.closest(".scroll") as HTMLElement | null;');
  });
  test("past its right edge, leftward, its right edge on the cell's", () => {
    expect(g).toContain('if (r.right > b.right - 2) {\n      node.style.left = "auto";\n      node.style.right = "0";');
  });
  test("past its foot, upward, where there's room above", () => {
    expect(g).toContain('if (r.bottom > b.bottom - 2 && r.height < r.top - b.top) {\n      node.style.top = "auto";\n      node.style.bottom = "100%";');
  });
});
