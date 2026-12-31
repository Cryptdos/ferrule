import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { keptIn } from "../core/grid";

test("v0.9 E877: a grid's columns are kept in sight while there's room past them, and scroll with the rest where there isn't", () => {
  expect(keptIn(1, 372, 900)).toBe(1);
  expect(keptIn(2, 372, 462)).toBe(2);
  expect(keptIn(1, 372, 302)).toBe(0);
  expect(keptIn(1, 372, 400)).toBe(0);
  // Before it's been measured, as asked.
  expect(keptIn(1, 372, 0)).toBe(1);
  expect(keptIn(0, 40, 302)).toBe(0);
  const s = readFileSync(new URL("./components/DataGrid.svelte", import.meta.url), "utf8");
  // What it's asked to keep is still said on its menus, and kept, narrow or not.
  expect(s).toContain('export const frozenTo = () => (keptTo ? cols[keptTo - 1]!.key : "");');
  expect(s).toContain("const isKept = keptTo === c + 1;");
});
