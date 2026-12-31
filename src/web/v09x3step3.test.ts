import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

describe("v0.9 E76: the hotbar in the interface", () => {
  test("Settings' Part keys list is gone; a tick shows the hotbar, on to start with", () => {
    const sd = src("./components/SettingsDialog.svelte");
    expect(sd).not.toContain("Part keys</h3>");
    // A line of its property list since v0.9 E855.
    expect(sd).toContain("settingsRows({ settings,");
    expect(src("./settingsrows.ts")).toContain('label: "Show the hotbar", value: tick(s.hotbar), editor: { kind: "tick" }');
    expect(src("./settings.svelte.ts")).toContain("bar: {}, hotbar: true");
  });
  test("the lists' parts and tools are dragged; the bar is over the sheet's tiles", () => {
    expect(src("./components/Palette.svelte")).toContain('draggable="true"');
    expect(src("./components/GaPanel.svelte")).toContain('draggable="true"');
    expect(src("./components/Tiles.svelte")).toContain("{#if active}<Hotbar {editor} />{/if}"); // the sheet's own tile since v0.9 E202
  });
  test("a list's part let go on the sheet is placed there, as a click places it", () => {
    const c = src("./components/Canvas.svelte");
    expect(c).toContain("placeHeld(toUnits(e), e)");
    expect(c).toContain("placeHeld(pt, e)");
  });
  test("more see-through while a part is held; never placed through", () => {
    const h = src("./components/Hotbar.svelte");
    expect(h).toContain(".hotbar.holding:not(:hover)");
    expect(h).not.toContain("pointer-events: none;\n  }\n  .sq");
  });
});
