// v0.9 E413 (1 of 4): the Terminals window's rail draws each piece from the one geometry in the core.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const web = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E413: the window draws the one geometry", () => {
  test("the window's rail draws each piece's shapes from the core, with its markers' numbers", () => {
    const rail = web("TermRail.svelte");
    expect(rail).toContain("stripPieceShapes(project, s, p, { numbers: nums, tall })");
    expect(rail).not.toContain("bracketShapes(");
  });
});
