import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./${f}`, import.meta.url), "utf8");

// v0.9 E15: the browser's Panel, then Sheets and Parts. v0.9 E16: Names and Guides as icons.
describe("v0.9 E15: the browser: Panel, then Sheets and Parts", () => {
  const b = src("components/Browser.svelte");
  test("Panel at the browser's top opens the canvas, saying how many surfaces; greyed with none", () => {
    expect(b.indexOf('class="panel"')).toBeLessThan(b.indexOf("Sheets</button>"));
    expect(b).toContain("onclick={() => editor.openPanel()}");
    expect(b).toContain("disabled={!surfaces}");
    const ed = src("editor.svelte.ts");
    expect(ed).toContain("openPanel(): boolean {");
    expect(ed).toContain('if (this.mode === "draft" || this.mode === "design") this.mode = "ga";');
  });
  test("the tree's Panel group goes: it lists the sheets alone", () => {
    const t = src("components/SheetTree.svelte");
    expect(t).not.toContain('{ key: "panel", name: "Panel"');
    expect(t).toContain('const groups = $derived([{ key: "sheets", name: "", rows: sheets.filter((s) => !s.page.surface) }]);');
  });
  test("Sheets' border dragged, 15% to 75% of the browser's height, kept per project", () => {
    expect(b).toContain('class="sizer" role="separator"');
    expect(b).toContain("Math.min(0.75, Math.max(0.15, (m.clientY - top) / most))");
    expect(b).toContain("ferrule.browser.sheets.");
  });
});

describe("v0.9 E16: Names and Guides as buttons on the top bar", () => {
  const ev = src("components/EditorView.svelte");
  test("Names an icon by Symbols; Guides an icon by Select; their labelled buttons gone", () => {
    expect(ev.indexOf('title="Names: ')).toBeGreaterThan(ev.indexOf("{@render charsButton()}"));
    expect(ev).toContain('<Icon name="names" />');
    expect(ev.indexOf('title="Guides: ')).toBeGreaterThan(ev.indexOf('title="Select (S)"'));
    expect(ev).not.toContain('label="Names"');
    expect(ev).not.toContain('label="Guides"');
    expect(src("icons.ts")).toContain("names: '");
  });
});
