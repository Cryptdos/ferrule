import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E657 (ruled 28 Dec 2026, 23:58, as on the board): a drop-down's list readable in Dark, its options in the theme's
// colours. Found: a drop-down on no ground of its own (the property grid's `select.in`, transparent) left the browser to
// draw its open list on its own light ground, under the field's light words. Checked in a browser on KS-01's F9-49 in
// Dark: before, its options' ground transparent (the browser's light list) with light grey words; now the panel's dark
// ground under the same words.
const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");

describe("v0.9 E657: options in the theme's colours", () => {
  test("options and their groups on the panel's ground, in its words, in every theme", () => {
    expect(css).toContain("option,\noptgroup {\n  background-color: var(--panel);\n  color: var(--text);\n}");
  });
  test("from the palette, writing no colour of its own (WN-21)", () => {
    const rule = css.slice(css.indexOf("option,\noptgroup {"), css.indexOf("}", css.indexOf("option,\noptgroup {")));
    expect(rule).not.toMatch(/#[0-9a-f]{3,6}|rgb\(/i);
  });
});
