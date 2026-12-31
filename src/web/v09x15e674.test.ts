import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { gridFootKeys } from "./keys";

// v0.9 E674 (ruled 23:58, as on the board): Delete empties the cells picked, in every grid, as Clear does. Found: Delete
// did nothing in a grid (failed first in a browser: a lamp's label picked, Delete, still there; now empty, one undo).
const g = readFileSync(new URL("./components/DataGrid.svelte", import.meta.url), "utf8");

describe("v0.9 E674: Delete clears", () => {
  test("the cells picked that can be emptied, as Clear empties them, one undo; a cell empty already left", () => {
    expect(g).toContain('if ((e.key === "Delete" || e.key === "Backspace") && !readonly && onsetmany && at) {');
    expect(g).toContain("return to === null || cellText(x.row, x.col) === to ? [] : [{ ...x, value: to }];");
  });
  test("its key beside Clear on the right-click", () => {
    expect(g).toContain('out.push({ label: "Clear", key: "Delete", run: () => (clearCopied(), onsetmany(clears))');
  });
  test("along an editable grid's foot, never a read-only one's", () => {
    expect(gridFootKeys().map((k) => `${k.key} ${k.does}`)).toContain("Delete clears");
    expect(gridFootKeys({ readonly: true }).some((k) => k.key === "Delete")).toBe(false);
  });
});
