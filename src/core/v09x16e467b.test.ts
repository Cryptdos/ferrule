import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { ontoTaking } from "./grid";
import { newProject } from "./model";
import { addPlant } from "./ops";
import { cellOf, plantRows, setCell } from "./plantgrid";

// E467 with E505: a value typed with several of a column picked goes to them all, a whole column picked by its heading among
// them. Found trying the grids as a spreadsheet's are, for the as-is review (31 Dec 2026): it ended on the empty row, so what
// was typed made another plant at the foot, out of sight, and set nothing it was picked for.

describe("typed on a column picked by its heading", () => {
  /** Lines 0 to n - 1 rows, those in `read` taking nothing; the last one the empty row. */
  const takes = (n: number, read: number[] = []) => (i: number) => i < n && !read.includes(i);

  test("the cursor goes from the empty row it ends on to its first, the pick as it was", () => {
    expect(ontoTaking({ i: 5, c: 2 }, { i: 0, c: 2 }, takes(5))).toEqual({ at: { i: 0, c: 2 }, anchor: { i: 5, c: 2 } });
  });
  test("past a row that's only read, as the Earth is at the top of Supplies", () => {
    expect(ontoTaking({ i: 5, c: 2 }, { i: 0, c: 2 }, takes(5, [0]))).toEqual({ at: { i: 1, c: 2 }, anchor: { i: 5, c: 2 } });
    // Picked from the foot up, the cursor on it: the same.
    expect(ontoTaking({ i: 0, c: 2 }, { i: 4, c: 2 }, takes(5, [0]))).toEqual({ at: { i: 1, c: 2 }, anchor: { i: 4, c: 2 } });
  });
  test("a cursor on a row that takes it stays, and so does one cell picked, the empty row's own too", () => {
    const at = { i: 3, c: 1 };
    const anchor = { i: 1, c: 1 };
    expect(ontoTaking(at, anchor, takes(5))).toEqual({ at, anchor });
    expect(ontoTaking({ i: 5, c: 1 }, null, takes(5))).toEqual({ at: { i: 5, c: 1 }, anchor: null });
    expect(ontoTaking(null, null, takes(5))).toEqual({ at: null, anchor: null });
  });
  test("a column nothing's typed in stays picked, to say why", () => {
    expect(ontoTaking({ i: 5, c: 2 }, { i: 0, c: 2 }, () => false)).toEqual({ at: { i: 5, c: 2 }, anchor: { i: 0, c: 2 } });
  });
  test("the grid does it as it's typed in, ticked, or opened with Enter", () => {
    const src = readFileSync(new URL("../web/components/DataGrid.svelte", import.meta.url), "utf8");
    expect(src).toContain('({ at, anchor } = ontoTaking(at, anchor, (i) => nav[i]?.kind === "row" && canEdit(nav[i], c)));');
    expect(src.match(/^ +toRows\(\);$/gm)).toHaveLength(2);
  });
});

test("E705: a word that isn't one of Power's says what it takes, not a system", () => {
  const p = newProject("words");
  addPlant(p, "EF-01");
  const row = () => plantRows(p)[0]!;
  setCell(p, row(), "power", "Mains");
  expect(cellOf(p, row(), "power")).toMatchObject({ text: "Mains", wrong: { says: "Mains isn't None, From the panel or By others" } });
  setCell(p, row(), "power", "by others");
  expect(cellOf(p, row(), "power").text).toBe("By others");
});
