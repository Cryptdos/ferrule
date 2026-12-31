import { describe, expect, test } from "bun:test";

// E832: small things read wrong, found using the app from an empty project (31 Dec 2026): a grid's keys at its foot, and the
// bottom bar's, cut through a word (*Right-click m*) or left a key with nothing said of it; *No controller yet* once there
// was one; Supplies' first box saying more than it had room for.

const src = (f: string) => Bun.file(new URL(`./components/${f}`, import.meta.url)).text();
const rule = (css: string, sel: string) => css.slice(css.indexOf(`\n  ${sel} {`), css.indexOf("\n  }", css.indexOf(`\n  ${sel} {`)));

describe("what's said along the foot", () => {
  test("a key's hint is there whole or not at all: those with no room go on to a line that isn't shown", async () => {
    for (const [f, sel] of [["DataGrid.svelte", ".foot .keys"], ["EditorView.svelte", ".bb-hints"]] as const) {
      const css = rule(await src(f), sel);
      expect(css).toContain("flex-wrap: wrap;");
      expect(css).toContain("overflow: hidden;");
      expect(css).toMatch(/height: [\d.]+(em|px);/);
    }
  });
  test("a controller with no channels isn't no controller", async () => {
    expect(await src("NeedsLine.svelte")).toContain('{editor.project.controllers?.length ? "No channels yet" : "No controller yet"}: these are the channels the panel needs.');
  });
  test("the first supply's box says what fits in it", async () => {
    expect(await src("SuppliesDialog.svelte")).toContain('cols: { supply: "Its name" }');
  });
});
