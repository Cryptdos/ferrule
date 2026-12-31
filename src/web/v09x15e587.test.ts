import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E587 (ruled 19:50): find and replace a window of its own, off the grid, centred on the window it's opened from.
// Found on 0.9.160: a bar over the grid's top right hid the cells under it (failed first in a browser: the find bar
// inside the Table's own window; now a window of its own over the Table's middle).
const g = readFileSync(new URL("./components/DataGrid.svelte", import.meta.url), "utf8");

describe("v0.9 E587: find and replace as a window", () => {
  test("a window of its own, its title bar moving it, Esc or its ✕ closing it", () => {
    expect(g).toContain('<Modal title="Find and replace" store="find2" width={440} onclose={closeFind}>');
    expect(g).not.toContain('class="small close"');
  });
  test("centred on the window it's opened from, till it's been moved", () => {
    expect(g).toContain('if (!placeOf("win.find2")) {');
    expect(g).toContain('const host = (box?.closest(".window") as HTMLElement | null) ?? box;');
    expect(g).toContain("floatNextAt(Math.max(8, Math.round(r.left + r.width / 2 - 220)), Math.max(8, Math.round(r.top + r.height / 2 - 100)));");
  });
  test("its finds still lit in the grid as they're typed (E510)", () => {
    expect(g).toContain("const foundSet = $derived(new Set(found.map((f) => `${f.i}:${f.c}`)));");
  });
});
