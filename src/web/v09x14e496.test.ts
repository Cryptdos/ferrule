import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { helpMost } from "../core/grid";

// v0.9 E496: the help under the grid keeps the picked row in view (as drafted). Found on 0.9.153: an MCB's *Style* picked
// and changed in Devices, its long help grew up over the rows and covered the row being set.
const grid = readFileSync(new URL("./components/PropGrid.svelte", import.meta.url), "utf8");

describe("v0.9 E496: the help a third of the grid at most, the picked row kept in view", () => {
  test("a third of the grid's height, never under 48 px; 110 px until the height is known", () => {
    expect(helpMost(900)).toBe(300);
    expect(helpMost(300)).toBe(100);
    expect(helpMost(90)).toBe(48);
    expect(helpMost(0)).toBe(110);
  });
  test("its words scroll inside it, its most from the grid's height as it's resized", () => {
    expect(grid).toContain('style:max-height="{whyMost}px"');
    // The grid counted as at least `helpFloor` tall since v0.9 E652 (the Network view's Properties, 360); 0 elsewhere. What a
    // row's for is always shown whole, 200 px of it at the least (v0.9 E778).
    expect(grid).toContain("const whyMost = $derived(plain ? (fits ? 200 : 96) : Math.max(200, helpMost(Math.max(gridH, helpFloor))));");
    expect(grid).toContain("    helpFloor = 0,");
    expect(grid).toContain("new ResizeObserver(() => (gridH = gridEl?.clientHeight ?? 0))");
    const why = grid.slice(grid.indexOf("  .why {"), grid.indexOf("}", grid.indexOf("  .why {")));
    expect(why).toContain("overflow: auto;");
  });
  test("as the pane changes, the picked row is scrolled back into view", () => {
    expect(grid).toContain('const el = bodyEl?.querySelector<HTMLElement>(`.row.picked`);');
    expect(grid).toContain('el.scrollIntoView({ block: "nearest" })');
  });
});
