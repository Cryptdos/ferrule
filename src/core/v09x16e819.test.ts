/** v0.9 E819 (ruled 30 Dec 2026, 21:18; the build's third PR): the import's matching step on the grid. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");

describe("v0.9 E819: Import's matching step", () => {
  const im = web("ImportDialog.svelte");
  test("its columns, its values and its first rows, a short grid each; a field picked or typed, a word it hasn't refused", () => {
    for (const s of ["groups={colRows}", "groups={valueRows}", "groups={firstCells}"]) expect(im).toContain(s);
    expect(im).toContain('editable={(_row, c) => c === "field"}');
    expect(im).toContain('editable={(row, c) => c === "as" && asked(row)}');
    expect(im).toContain("if (f === undefined) editor.flash(");
  });
  test("a drop-down's list is solid, and lies over the heads of a grid under it", () => {
    const css = web("DataGrid.svelte").split("<style>")[1]!;
    const z = (sel: string) => Number(new RegExp(`\\n  ${sel.replace(/[.*+?^$()|[\]\\]/g, "\\$&")} \\{[^}]*z-index: (\\d+)`).exec(css)?.[1]);
    expect(z("td.cell.at.wrong")).toBeGreaterThan(z("thead th"));
    expect(css).toMatch(/td\.cell\.at\.editing,\n {2}td\.cell\.at\.wrong \{/);
    expect(/\n {2}td\.cell\.faint \{([^}]*)\}/.exec(css)![1]).not.toContain("opacity");
  });
});
