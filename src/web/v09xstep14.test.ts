import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PLANT_MARKS } from "../core/model";
import { markPrims } from "../core/symbols";

const tile = readFileSync(join(import.meta.dir, "components/MarkTile.svelte"), "utf8");

describe("v0.9 E56: Mark shows what each mark is", () => {
  test("each its mark drawn by the sheet's own prims, beside its name in the cell's list (v0.9 E705)", () => {
    expect(tile).toContain("markPrims(mark, 0, 0");
    for (const m of PLANT_MARKS) expect(markPrims(m.value, 0, 0, m.value === "other" ? "AB" : "").length).toBeGreaterThan(0);
  });
});
