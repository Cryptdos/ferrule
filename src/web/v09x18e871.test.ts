/** v0.9 E871: the revisions' columns share their window's width: *Status* in full, a long description what gives. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("the revisions fit their window (v0.9 E871)", () => {
  test("the description gives, the rest whole; a column that gives has what the others leave", () => {
    expect(src("ProjectDialog.svelte")).toContain('{ key: "description", label: "Description", w: 260, least: 140, gives: true }');
    expect(src("DataGrid.svelte")).toContain("if (!c.gives || widths[c.key] !== undefined || !boxW) return ownWidth(c);");
  });
});
