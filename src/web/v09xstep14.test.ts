import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PLANT_MARKS } from "../core/model";
import { markPrims } from "../core/symbols";

const setup = readFileSync(join(import.meta.dir, "components/PlantSetUp.svelte"), "utf8");
const tile = readFileSync(join(import.meta.dir, "components/MarkTile.svelte"), "utf8");

describe("v0.9 E50: a plant's device list sorted, with a search", () => {
  test("sorted by name; a search over name, maker and part number, its own device always in it", () => {
    // Its device on its page's Device card since v0.9 E531 (Parts' own: the devices that fit, best first, narrowed by
    // chips), the step and its search gone.
    expect(setup).not.toContain("devFind");
    expect(readFileSync(join(import.meta.dir, "components/PlantPage.svelte"), "utf8")).toContain("<PartDevice {editor} keys={[`plant:${plant.id}`]} onuser={pickPlant} />");
  });
});

describe("v0.9 E56: Mark shows what each mark is", () => {
  test("tiles in tidy rows, each its mark drawn by the sheet's own prims, its name under it", () => {
    expect(setup).toContain('<div class="marks" role="radiogroup" aria-label="Mark">');
    expect(setup).not.toMatch(/<button class="chip" class:on=\{plant\.mark === m\.value\}/);
    expect(tile).toContain("markPrims(mark, 0, 0");
    for (const m of PLANT_MARKS) expect(markPrims(m.value, 0, 0, m.value === "other" ? "AB" : "").length).toBeGreaterThan(0);
  });
});
