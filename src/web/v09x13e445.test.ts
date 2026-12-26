import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E445: the Terminals window's sections fill it as it grows. Found on 0.9.145: the window's height was fixed, so a
// window dragged taller left a blank band under its sections. Tried in the app: grown 200 mm past its opened height,
// its table and page grew with it (they stayed at 880 px before).
const win = readFileSync(new URL("./components/TerminalsWindow.svelte", import.meta.url), "utf8");
const modal = readFileSync(new URL("./components/Modal.svelte", import.meta.url), "utf8");

describe("v0.9 E445: the Terminals window's sections fill it", () => {
  test("sized by its edges or in a tile, its sections take the height it's given", () => {
    expect(win).toContain(":global(.window.sized) > :global(.body) > .tw {\n    height: auto;\n    flex: 1 1 0;\n  }");
    expect(win).toContain(":global(.docked) > .tw {\n    height: 100%;\n  }");
    // A sized window's body is a column its contents fill (v0.9 E71).
    expect(modal).toContain(".window.sized .body {\n    flex: 1 1 auto;\n    display: flex;\n    flex-direction: column;\n  }");
    // The table's row takes what's spare; the rail's pane keeps its own height.
    expect(win).toContain("grid-template-rows: minmax(110px, 1fr) auto;");
  });
});
