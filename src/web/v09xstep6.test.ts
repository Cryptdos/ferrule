import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (f: string) => readFileSync(join(import.meta.dir, "components", f), "utf8");

// Both seen failing in the app first (step 6): KS-01's U1-51 with no prefix, *Other…* picked, no box; U1-8's Power
// point's fly-out reading "…230 V.Set on its device".
describe("v0.9 E55: Renumber's prefix Other… shows its box", () => {
  test("the box shows once Other… is picked, not only for a prefix that isn't a class's", () => {
    const s = read("PlantSetUp.svelte");
    expect(s).toContain("{#if ownPrefix}");
    expect(s).not.toContain("{#if plant.prefix && !classed}");
    expect(s).toContain('otherPrefix = v === "other"');
  });
});

describe("v0.9 E58: a point's fly-out keeps the space between its sentences", () => {
  test("the space after the full stop is kept inside {#if pdev}", () => {
    const s = read("PointSetUp.svelte");
    expect(s).toContain('.{#if pdev}{" "}Set on its device.');
    expect(s).not.toContain(".{#if pdev} Set on its device.");
  });
});
