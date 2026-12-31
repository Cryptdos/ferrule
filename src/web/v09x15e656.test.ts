import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E656 (ruled 23:58, as on the board): a grid's drop-down kept in sight, inside its grid till v0.9 E715 and over the
// window since, as a grid of a few rows has no room for it. Found: under its cell, the grid's
// box cut off what ran past it (failed first in a browser: the Table's *Test feed* list 180 px past the grid's right
// edge and a last row's list 53 px past its foot; now each inside it).
const g = readFileSync(new URL("./components/DataGrid.svelte", import.meta.url), "utf8");

describe("v0.9 E656: a drop-down in sight", () => {
  test("measured from its cell as it opens, and again as the grid scrolls", () => {
    expect(g).toContain('<div class="drop" role="listbox" tabindex="-1" data-keep-edit use:fitDrop');
    expect(g).toContain('node.style.position = "fixed";');
    expect(g).toContain('window.addEventListener("scroll", moved, true);');
  });
  test("past the window's right edge, leftward", () => {
    expect(g).toContain("node.style.left = `${Math.max(4, Math.min(r.left, window.innerWidth - n.width - 6)) - n.left}px`;");
  });
  test("past its foot, upward, where there's room above", () => {
    expect(g).toContain("const up = r.bottom + n.height > window.innerHeight - 6 && r.top > n.height;");
  });
});
