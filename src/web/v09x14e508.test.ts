import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { KEYS } from "./keys";

// v0.9 E508: the grid's corner picks everything; Pick all goes (as drafted). Found on 0.9.153: Pick all was a button on the
// Table's bar, where a spreadsheet has a corner that picks every row and column.
const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E508: the corner picks everything shown", () => {
  test("its corner, over the row numbers, and Ctrl+A in the grid pick every row and column shown", () => {
    const g = src("DataGrid.svelte");
    // Clicked again with everything picked, nothing, since v0.9 E588.
    expect(g).toContain('<th class="n corner" onclick={() => ((allPicked() ? pickNone() : pickAll()), box?.focus({ preventScroll: true }))}');
    expect(g).toContain('if (ctrl && e.key.toLowerCase() === "a") {');
    expect(KEYS.find((k) => k.id === "grid-all")!.key).toBe("Ctrl+A");
  });
  test("Pick all leaves the Table's bar", () => {
    expect(src("TableView.svelte")).not.toContain(">Pick all</button>");
  });
});
