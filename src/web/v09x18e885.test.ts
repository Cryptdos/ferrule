/** v0.9 E885: with a row picked, the others of the same thing are tinted: a supply's conductors, a plant's points. */
import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { kinOf, type GRow } from "./gridtypes";

const row = (id: string, of?: string): GRow => ({ id, cells: {}, ...(of ? { of } : {}) });
const web = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

describe("the rows of one thing (v0.9 E885)", () => {
  const rows = [row("a1", "mains"), row("a2", "mains"), row("b", "ac"), row("e"), row("a3", "mains")];
  it("are found from the one picked", () => expect(kinOf(rows, rows[1])).toBe("mains"));
  it("has nothing for the only row of its thing, for one that's of nothing, and with none picked", () => {
    expect(kinOf(rows, rows[2])).toBeUndefined();
    expect(kinOf(rows, rows[3])).toBeUndefined();
    expect(kinOf(rows, undefined)).toBeUndefined();
  });
  it("counts only the rows in sight: filtered to one conductor, it's on its own", () => expect(kinOf([rows[0]!, rows[2]!], rows[0])).toBeUndefined());
  it("is said by the grids whose rows share a thing", () => {
    expect(web("./components/PlantGrid.svelte")).toContain("of: r.plant");
    expect(web("./components/SuppliesDialog.svelte")).toContain("of: r.supply.id");
    expect(web("./components/SchedGrid.svelte")).toContain("const ofOf =");
  });
});
