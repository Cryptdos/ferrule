import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E589 (ruled 28 Dec 2026, 06:42): find and replace in the cells picked alone. Found: *Only the rows picked* took
// every cell of the rows picked, and was offered only where the grid replaces (failed first in a browser: three cells of
// one column picked, Ctrl+F, *Only the rows picked* unticked; now *Only the cells picked*, ticked).
const g = readFileSync(new URL("./components/DataGrid.svelte", import.meta.url), "utf8");

describe("v0.9 E589: only the cells picked", () => {
  test("Only the cells picked, in place of Only the rows picked, in every grid", () => {
    expect(g).toContain("/> Only the cells picked</label>");
    expect(g).not.toContain("/> Only the rows picked</label>");
  });
  test("ticked by itself where more than one cell is picked as it opens", () => {
    expect(g).toContain("keepToPicked(pickedCells().size > 1);");
  });
  test("Find next and Replace all keep to the cells picked, held by row and column", () => {
    expect(g).toContain("cols.forEach((c, ci) => (!onlyPicked || scope.has(scopeKey(l.r, c.key))) && findsIn(cellText(l.r, c.key), findQ, matchCase) && out.push({ i, c: ci }));");
    expect(g).toContain("cols.filter((c) => (!onlyPicked || scope.has(scopeKey(r, c.key))) && canReplace(r, c.key)");
    expect(g).toContain("const scopeKey = (r: GRow, k: string) => `${r.id}\\u0000${k}`;");
  });
});
