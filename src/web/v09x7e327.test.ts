/** v0.9 E327: a system's page and the controller's page as every other page. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("E327: a system's and the controller's settings where every other thing's are", () => {
  // Its page went with the list (v0.9 E705).
  test("a system is renamed, for all its plant, and put in order in *Systems* (v0.9 E723)", () => {
    const w = src("SystemsWindow.svelte");
    expect(w).toContain("editor.apply((p) => renameSystem(p, s.was, s.to, true));");
  });
  test("the controller's settings are its panel's lines (v0.9 E730: its page's head before); no Prefix", () => {
    const view = src("ModuleSetUp.svelte");
    expect(view).toContain('else if (id === "description") updateController(p, c, { description: value });');
    expect(view).not.toContain("Prefix");
  });
  test("a system has an icon of its own", () => {
    expect(readFileSync(new URL("./icons.ts", import.meta.url), "utf8")).toContain("  system: '<rect");
  });
});
