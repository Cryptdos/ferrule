import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E384: a picked part's Set up opened its fly-out over the Picked page (no fly-out since v0.9 E473)", () => {
  test("Parts has no fly-out: the part picked, or several, shows its device at the view's right", () => {
    const page = src("PartPage.svelte");
    expect(page).not.toContain("<Flyout");
    expect(page).not.toContain("setUpFor");
    expect(page).toContain("{#key row.key}<PartDevice {editor} keys={[row.key]} />{/key}");
  });
});
