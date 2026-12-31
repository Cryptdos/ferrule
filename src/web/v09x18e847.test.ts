/** v0.9 E847 to E849, ruled 31 Dec 2026, 15:05: words put right. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const read = (f: string) => readFileSync(`src/web/components/${f}.svelte`, "utf8");

describe("v0.9 E847 to E849: what a window says", () => {
  test("*Place parts* is on a surface of the panel, and says so", () => {
    const said = read("PlacePartsDialog").replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|\/\/.*/g, "");
    expect(said).not.toMatch(/this sheet|on the sheet|another sheet/i);
    expect(said).toContain("Nothing more from the schematic goes on this surface.");
  });
  test("a tag's hint", () => {
    expect(read("RowSetUp")).toContain('"Letters go to capitals, and a space to a hyphen"');
    expect(read("GaProps")).toContain("Letters go to capitals, and a space to a hyphen");
  });
  test("a property list's foot, with nothing picked in it", () => {
    expect(read("PropGrid")).toContain("Pick a line: what it's for shows here.");
    expect(read("PropGrid")).not.toContain("Pick a row");
  });
});
