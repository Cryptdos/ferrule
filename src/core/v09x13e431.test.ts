import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { optionLabel } from "./grid";

// v0.9 E431 (ruled 25 Dec 2026, 16:49, on mock-up 01): every value the grid cuts short shows the whole of it on hover.
const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const grid = web("PropGrid.svelte");

describe("v0.9 E431: a value cut short shows the whole of it on hover", () => {
  test("every editor of the grid carries its whole value as its hover: words, a number, a combo, a drop-down, a read value", () => {
    expect(grid).toContain('const whole = (r: GridRow) => (r.mixed ? "(mixed)" : optionLabel(r));');
    // The colour list's box too, since v0.9 E435, a choice whose options say what each is, and a long list's (v0.9 E879).
    expect(grid.match(/title=\{whole\(r\)\}/g)?.length).toBe(8);
    expect(grid).toContain('<button type="button" class="coll" title={r.shown ?? r.value}');
  });
  test("a read row's whole is what it shows; a drop-down's its option's words; a number's with its unit", () => {
    const base = { id: "a", category: "", label: "Where" };
    expect(optionLabel({ ...base, value: "x", shown: "Sheet 1 · column 51 · Field (below boundary)", editor: { kind: "read" } })).toBe("Sheet 1 · column 51 · Field (below boundary)");
    expect(optionLabel({ ...base, value: "top", editor: { kind: "select", options: [{ value: "top", label: "The top" }] } })).toBe("The top");
    expect(optionLabel({ ...base, value: "12", editor: { kind: "number", unit: "units" } })).toBe("12 units");
  });
  test("the editors held in rows too: a part's device, a supply's swatch list and a label's box", () => {
    expect(web("DeviceBox.svelte")).toContain('<span class="txt" title={mixed ? "(mixed)" : (dev?.name ?? "none yet")}>');
    expect(web("SwatchPick.svelte")).toContain('<span class="txt" title={shown.text}>{shown.text}</span>');
    expect(web("FieldInput.svelte")).toContain("title={value || placeholder}");
  });
});
