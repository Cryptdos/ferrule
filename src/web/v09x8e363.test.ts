/** v0.9.x8 PR 2: the equipment list starts compact (E363). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

describe("v0.9 E363", () => {
  test("no *Compact* to keep since v0.9 E428: a row laid out by the list's width (it was on to start, E363)", () => {
    const s = readFileSync("src/web/components/PlantList.svelte", "utf8");
    expect(s).not.toContain("compact");
    // With the grid's own (v0.9 E419): *List* to start, grouped by system, every column.
    expect(s).toContain('return { sort: "tag", desc: false, grid: false, group: true, cols: ALL_COLS };');
  });
});
