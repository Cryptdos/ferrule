import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (f: string) => readFileSync(join(import.meta.dir, "components", f), "utf8");

// Both seen failing in the app first (step 6): KS-01's U1-51 with no prefix, *Other…* picked, no box; U1-8's Power
// point's fly-out reading "…230 V.Set on its device".
describe("v0.9 E55, then E288: Renumber's prefix is a box of its own letters", () => {
  test("no classes to pick and no Other… to open: the letters are typed, always (v0.9 E288)", () => {
    const s = read("PlantSetUp.svelte");
    expect(s.includes("PLANT_CLASSES")).toBe(false);
    // Its Prefix box went with *By Renumber* (v0.9 E355).
    expect(s.includes('placeholder="e.g. SEF, AHU, DPS"')).toBe(false);
  });
});

describe("v0.9 E58: a point's fly-out keeps the space between its sentences", () => {
  test("the space after the full stop is kept inside {#if pdev}", () => {
    const s = read("PointSetUp.svelte");
    expect(s).toContain('.{#if pdev}{" "}Set on its device.');
    expect(s).not.toContain(".{#if pdev} Set on its device.");
  });
});
