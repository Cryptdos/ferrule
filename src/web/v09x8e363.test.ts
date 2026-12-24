/** v0.9.x8 PR 2: the equipment list starts compact (E363). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

describe("v0.9 E363", () => {
  test("*Compact* is on where nothing's kept on the machine; turned off, it's kept off", () => {
    const s = readFileSync("src/web/components/PlantList.svelte", "utf8");
    expect(s).toContain("compact: v.compact !== false");
    // With the grid's own (v0.9 E419): *List* to start, grouped by system, every column.
    expect(s).toContain('return { sort: "tag", desc: false, compact: true, grid: false, group: true, cols: ALL_COLS };');
    // Through the parent list's switch since v0.9 E383.
    expect(s).toContain("oncompact={(on) => ((prefs = { ...prefs, compact: on }), savePrefs())}");
  });
});
