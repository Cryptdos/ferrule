import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");

describe("E363 (12b): the positions table to set, in Properties and Devices", () => {
  test("Properties: the table to set, and a contact apart's own row", () => {
    const props = src("components/Props.svelte");
    // Held in rows of the grid since v0.9 E414: a selector's table, a category of its own; a contact apart's row.
    expect(props).toContain('add({ id: "positions", category: "Positions table", label: "Its poles", value: "", editor: { kind: "held", wide: true }');
    // With the rest of what works a contact since v0.9 E878.
    expect(src("../core/partpage.ts")).toContain('out.push({ id: "madeIn", category, label: "Made in", value: "", editor: { kind: "held", wide: true }');
    expect(props).toContain('{:else if r.id === "positions"}');
    expect(props).toContain("or place a Contact driven by its coil wherever it's wanted");
  });
  test("the device's table, in Devices", () => {
    const dev = src("components/DeviceProps.svelte");
    // Held in its row of the page's grid since v0.9 E415.
    expect(dev).toContain('if (d.field === "made")');
    expect(dev).toContain('{:else if r.id === "drive:made" && dev}');
    expect(dev).toContain("<PositionsGrid");
  });
  test("a contact apart from its selector has no NO / NC list: its positions say it", async () => {
    const { requireSymbol } = await import("./symbols");
    const kind = requireSymbol("contact").params.find((x) => x.key === "contact")!;
    expect(typeof kind.hideOff === "function" && kind.hideOff({ params: { made: "1" } } as never)).toBe(true);
    expect(typeof kind.hideOff === "function" && kind.hideOff({ params: {} } as never)).toBe(false);
  });
  test("the grid: a column a position, a click on a cell", () => {
    const grid = src("components/PositionsGrid.svelte");
    expect(grid).toContain("onclick={() => r.toggle?.(h.pos)}");
  });
});
