import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E464 (ruled 25 Dec 2026, 16:59, on mock-up 11): a supply's lines on its row of the Supplies window in a grid, each
// line's colour, name and number in columns that line up from row to row, wrapping a whole line at a time. Found on
// 0.9.145: they ran on under its name, each as long as its words, wrapping where they fell.
const dlg = readFileSync(new URL("./components/SuppliesDialog.svelte", import.meta.url), "utf8");

describe("v0.9 E464: a supply's lines in a grid", () => {
  test("a cell each line, its swatch, its name and its number, no dot between them", () => {
    expect(dlg).toContain('<span class="lines">{#each linesOf(s.id) as d (d.id)}<span class="line"');
    expect(dlg).not.toContain('<span class="sep">·</span>');
  });
  test("columns of one width that line up from row to row, as many as fit, a whole line wrapping at a time", () => {
    expect(dlg).toMatch(/\.lines \{\n    grid-column: 1 \/ -1;\n    display: grid;\n    grid-template-columns: repeat\(auto-fill, minmax\(84px, 1fr\)\);/);
    expect(dlg).toMatch(/\.lines \.line \{[^}]*white-space: nowrap;/);
  });
});
