/** v0.9.x8 PR 1: *By Renumber* goes from a plant's Tag step (E355). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

describe("v0.9 E355", () => {
  test("a plant's Tag step offers its families and *Other…*, never *By Renumber*; a prefix from before shows as its tag", () => {
    const s = readFileSync("src/web/components/PlantSetUp.svelte", "utf8");
    expect(s).not.toContain(">By Renumber<");
    expect(s).not.toContain('tagWay === "renumber"');
    expect(s).toContain('let tagWay = $state<"family" | "typed">("family");');
    expect(s).toContain('<label>Tag <input value={plant.tag || plant.prefix || ""}');
    expect(s).toContain("answer: plant.tag || plant.prefix || undefined,");
    // A tag typed is the tag: nothing empties it into a prefix for Renumber.
    expect(s).not.toContain('prefix: e.currentTarget.value, tag: ""');
  });
});
