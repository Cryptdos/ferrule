import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PLANT_MARKS } from "../core/model";
import { markPrims } from "../core/symbols";

const setup = readFileSync(join(import.meta.dir, "components/PlantSetUp.svelte"), "utf8");
const tile = readFileSync(join(import.meta.dir, "components/MarkTile.svelte"), "utf8");

describe("v0.9 E50: a plant's device list sorted, with a search", () => {
  test("sorted by name; a search over name, maker and part number, its own device always in it", () => {
    expect(setup).toContain(".sort((a, b) => a.name.localeCompare(b.name))");
    expect(setup).toContain('placeholder="Find a device…" bind:value={devFind}');
    expect(setup).toContain("offered.filter((d) => d.id === dev?.id || [d.name, d.maker, d.part]");
    expect(setup).toContain("{#each found as d (d.id)}<option");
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
