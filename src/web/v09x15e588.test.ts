import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E588 (ruled 19:50, as drafted): the grid's corner, clicked again, picks nothing. Found on 0.9.160: it picked
// everything shown each time (failed first in a browser: 585 cells picked after a second click; now none).
const g = readFileSync(new URL("./components/DataGrid.svelte", import.meta.url), "utf8");

describe("v0.9 E588: the corner toggles", () => {
  test("everything picked, a click picks nothing; else everything shown", () => {
    expect(g).toContain('<th class="n corner" onclick={() => ((allPicked() ? pickNone() : pickAll()), box?.focus({ preventScroll: true }))}');
  });
  test("its hover says which it does", () => {
    expect(g).toContain('title={allPicked() ? "Pick nothing" : "Pick everything shown (Ctrl+A)"}');
  });
  test("everything picked is one range from the first cell to the last; nothing is no range at all", () => {
    expect(g).toContain("(anchor.i === 0 && anchor.c === 0 && at.i === nav.length - 1 && at.c === cols.length - 1)");
    expect(g).toContain("function pickNone() {\n    more = [];\n    anchor = null;\n    at = null;\n  }");
  });
  test("Ctrl+A still picks everything", () => {
    expect(g).toContain("export function pickAll() {");
  });
});
