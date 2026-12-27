import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E521: Parts' ↗ centres on the part (as drafted). Made to fail by driving it: from Design, KS-01's R3-27 by Parts' ↗
// opened sheet 3 fitted, the part off the middle; the centring ran on the canvas's guessed size as it mounted and was
// lost to its first measure's fit. From Draft (the Table's ↗) the canvas was measured already.
const canvas = readFileSync(new URL("./components/Canvas.svelte", import.meta.url), "utf8");

describe("v0.9 E521: a go-to waits for the sheet's measure", () => {
  test("the canvas knows when it's measured; a go-to asked before then waits for it", () => {
    expect(canvas).toContain("let sized = $state(false);");
    expect(canvas).toContain("if (first) {\n        sized = true;\n        if (!restoreView()) fit();");
    expect(canvas).toContain("const ready = sized;\n    untrack(() => {\n      const id = editor.highlight;\n      if (!ready || !id || !svg || !isActive) return;");
  });
});
