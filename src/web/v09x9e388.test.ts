import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
/** Every label holding a list: what it says before the list, and all it holds. */
const listLabels = (s: string) => [...s.matchAll(/<label\b[^>]*>([\s\S]*?)<\/label>/g)].map((m) => m[1]!).filter((b) => /<select\b/.test(b));

describe("v0.9 E388: What they share's rows aren't labels", () => {
  test("each row a box, the label only its word, tied to its list", () => {
    const card = src("SharedCard.svelte");
    expect(card).toContain('<div class="row">\n          <label class="k" for="{uid}-{f.key}">{f.label}</label>');
    expect(card).toContain('<select id="{uid}-{f.key}"');
    expect(listLabels(card)).toEqual([]);
    expect(card).toContain("const uid = $props.id();");
  });
  test("Equipment's Picked page draws it; Parts' several are given one device at its right since v0.9 E473", () => {
    expect(src("ManyPlantProps.svelte")).toContain("<SharedCard ");
    expect(src("PartPage.svelte")).toContain("<PartDevice {editor} keys={several.map((r) => r.key)} />");
  });
  test("the same in Settings, the one other place a list's row was its label", () => {
    const set = src("SettingsDialog.svelte");
    expect(listLabels(set)).toEqual([]);
    for (const k of ["theme", "font", "buttons", "paper"]) expect(set).toContain(`<label for="set-${k}">`);
  });
});
