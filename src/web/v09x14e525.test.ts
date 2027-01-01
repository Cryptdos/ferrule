import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E525: ↗ on each device offered opens it in Devices (as drafted). Found on 0.9.153: the devices offered had no way
// to the Devices window.
const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const card = src("./components/PartDevice.svelte");

describe("v0.9 E525: each device offered has the grid's ↗", () => {
  test("fit or not, each row has its ↗ at its right; a click elsewhere on the row gives it, as before", () => {
    expect(card.match(/\{@render goIn\(c\)\}/g)!.length).toBe(2);
    expect(card).toContain("onclick={() => (c.lib ? editor.goToLibraryDevice(c.id) : editor.goToDevice(c.id))}>↗</button>");
    expect(card).toContain('<button class="fit" role="option"');
  });
  test("a library device opens on the Library tab", () => {
    expect(src("./editor.svelte.ts")).toContain("goToLibraryDevice(id: string): void {\n    this.devicePick = { libDevice: id };\n    this.openWindow(\"devices\");");
    expect(src("./components/DevicesWindow.svelte")).toContain('if (editor.devicePick.libDevice && untrack(() => tab) === "project") tab = "library";');
  });
});
