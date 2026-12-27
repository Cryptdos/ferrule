import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { fillDown } from "./grid";
import { fillDown as tableFill } from "./tablegrid";

// v0.9 E504: *Fill down* goes, a paste does it (ruled 21:55): its series stays, as *Fill series* on the grid's right-click
// menu (E528), offered where several cells are picked under a first one ending in a figure, as a spreadsheet's is.
const src = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");

describe("v0.9 E504: Fill down off the Table's bar; Fill series on the grid's menu", () => {
  test("the Table's bar has no Fill down", () => {
    const tv = src("TableView.svelte");
    expect(tv).not.toContain(">Fill down</button>");
    expect(tv).not.toContain("fillAll");
  });
  test("Fill series is the grid's, where several are picked under a first one typed in and ending in a figure", () => {
    const g = src("DataGrid.svelte");
    expect(g).toContain('if (series.length) out.push({ label: "Fill series"');
    // Never into a value of several (v0.9 E568): it's set in its Values window.
    expect(g).toContain("if (!/\\d$/.test(text) || !editable(first, col) || first.cells[col]?.dead || first.cells[col]?.fields || choices?.(first, col)?.list) return [];");
    expect(g).toContain("const vals = fillDown(text, p.rows.length, true);");
    // One undo: every cell set in one go.
    expect(g).toContain("run: () => (clearCopied(), onsetmany(series),");
  });
  test("FAN 1 down twelve cells gives FAN 2 to FAN 12: the one series rule", () => {
    expect(fillDown("FAN 1", 12, true)).toEqual(Array.from({ length: 12 }, (_, i) => `FAN ${i + 1}`));
    expect(fillDown("FAN 09", 3, true)).toEqual(["FAN 09", "FAN 10", "FAN 11"]);
    expect(tableFill).toBe(fillDown);
  });
});
