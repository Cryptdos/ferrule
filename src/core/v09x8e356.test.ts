/** v0.9.x8 PR 1: the 3D view doesn't flicker as the pointer crosses parts (E356). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

describe("v0.9 E356", () => {
  test("nothing under the view changes with what's hovered: the view keeps its height, the balloon floats over it", () => {
    const w = readFileSync("src/web/components/Panel3dWindow.svelte", "utf8");
    const after = w.slice(w.indexOf('<div class="view"'));
    const close = after.indexOf("</Modal>");
    // Under the view only the failure note, never anything read from the hover.
    const below = after.slice(after.indexOf("</div>\n"), close);
    expect(below).not.toMatch(/hover/);
    expect(w).toMatch(/\.balloon \{\s*position: absolute;/);
    expect(w).toMatch(/\.balloon \{[^}]*pointer-events: none;/);
    expect(w).toMatch(/\.view \{\s*position: relative;/);
  });
});
