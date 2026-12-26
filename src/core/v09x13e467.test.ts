import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E467 (ruled 25 Dec 2026, 17:00, on mock-up 12): a drag from a cell picks every cell it passes over, drawn as a
// highlighted area, and text is never dragged; a value set in one picked cell goes to all of them. Found on 0.9.145: a
// cell being edited (its words picked in its editor by a double click) dragged its words as a ghost and drew no area.
const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const grid = web("DataGrid.svelte");
const tv = web("TableView.svelte");

describe("v0.9 E467: dragging from a cell picks cells", () => {
  test("nothing in the grid is dragged as words, and no words are selected on the way", () => {
    expect(grid).toContain("onkeydown={onKey} ondragstart={(e) => e.preventDefault()}>");
    expect(grid).toMatch(/table \{\n    table-layout: fixed;\n    border-collapse: collapse;\n    font-size: 12px;\n    \/\* [^*]*\*\/\n    user-select: none;/);
  });
  test("a press in the cell being edited is its words'; a drag out of it leaves the edit, kept, and picks from there", () => {
    expect(grid).toContain("if (edit.i === i && edit.c === c) {\n        dragging = true;\n        return;\n      }\n      commit(edit.value);");
    expect(grid).toContain("const from = { i: edit.i, c: edit.c };\n      commit(edit.value);\n      more = [];\n      anchor = from;\n      at = { i, c };");
  });
  test("a value set with several of its column picked goes to them all, one change; they stay picked", () => {
    expect(grid).toContain("oncommitmany?: (rows: GRow[], col: string, value: string) => void;");
    expect(grid).toContain("if (e.many && l.kind === \"row\") {\n      oncommitmany?.(e.many, c, value);\n      return focusGrid();\n    }");
    // Its drop-down says it's for them all, as mock-up 12's Device, for the 4 cells picked.
    expect(grid).toContain("const head = edit.many ? `${cols[edit.c]!.label}, for the ${edit.many.length} cells picked` : got.head;");
    // Only the rows that take it, in its column.
    expect(grid).toContain("col >= r.c0 && col <= r.c1) && editable(x.r, c!)).map((x) => x.r)");
  });
  test("the Table sets a value on every row picked at once, one undo", () => {
    expect(tv).toContain("oncommit={commit} oncommitmany={commitMany}");
    // Every column the Table has, since v0.9 E477, one undo.
    expect(tv).toContain("const commitMany = (rs: GRow[], col: string, value: string) => setOn(rs.map((r) => r.id), col, value);");
    expect(tv).toContain("editor.apply((p) => setColumn(p, thingsIn(p, ids), col, v));");
  });
});
