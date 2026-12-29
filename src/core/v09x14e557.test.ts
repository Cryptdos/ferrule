import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { copiedValue, pastedValue, type GridRow } from "./grid";

// v0.9 E557: a right-click on a property: Copy and Paste (as drafted). Found on 0.9.153: a right-click on a property did
// nothing, so a terminal's name couldn't be copied in full.
const row = (r: Partial<GridRow> & Pick<GridRow, "editor">): GridRow => ({ id: "x", category: "", label: "X", value: "", ...r });
const src = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");

describe("v0.9 E557: Copy copies a property's value in full, as read", () => {
  test("a read row's words, a choice's label, a figure with its unit; nothing where several differ", () => {
    expect(copiedValue(row({ editor: { kind: "read" }, value: "x", shown: "X1:3 Two-level feed-through 4 mm²" }))).toBe("X1:3 Two-level feed-through 4 mm²");
    expect(copiedValue(row({ editor: { kind: "colour", options: [{ value: "red", label: "Red" }, { value: "green", label: "Green" }] }, value: "green" }))).toBe("Green");
    expect(copiedValue(row({ editor: { kind: "number", unit: "mm" }, value: "150" }))).toBe("150 mm");
    expect(copiedValue(row({ editor: { kind: "text" }, value: "a", mixed: true }))).toBe("");
  });
});

describe("v0.9 E557: Paste puts what's copied where it can be set", () => {
  const colour = row({ editor: { kind: "colour", options: [{ value: "red", label: "Red" }, { value: "green", label: "Green" }, { value: "blue", label: "Blue", off: "Not for a lamp of this kind" }] }, value: "red" });
  test("a lamp's colour pasted onto another's: one of its choices, by its words", () => {
    expect(pastedValue(colour, "Green")).toEqual({ value: "green" });
    expect(pastedValue(colour, "green\n")).toEqual({ value: "green" });
    expect(pastedValue(colour, "Purple")).toEqual({ why: "“Purple” isn't one of its choices" });
    expect(pastedValue(colour, "Blue")).toEqual({ why: "Not for a lamp of this kind" });
  });
  test("words typed; a figure with its unit taken off; a tick's Yes or No; a note's whole text", () => {
    expect(pastedValue(row({ editor: { kind: "text" } }), "FAN 1\tx\ny")).toEqual({ value: "FAN 1" });
    expect(pastedValue(row({ editor: { kind: "number", unit: "mm", min: 0 } }), "150 mm")).toEqual({ value: "150" });
    expect(pastedValue(row({ editor: { kind: "number", unit: "mm", min: 0 } }), "wide")).toEqual({ why: "“wide” isn't a figure" });
    expect(pastedValue(row({ editor: { kind: "combo", options: [], unit: "A" } }), "16 A")).toEqual({ value: "16" });
    expect(pastedValue(row({ editor: { kind: "tick" } }), "Yes")).toEqual({ value: "1" });
    expect(pastedValue(row({ editor: { kind: "notes" } }), "one\ntwo\n")).toEqual({ value: "one\ntwo" });
  });
  test("a read row, a link, a held editor take nothing pasted: no Paste on them", () => {
    for (const editor of [{ kind: "read" }, { kind: "link", to: "x" }, { kind: "held" }] as GridRow["editor"][]) expect(pastedValue(row({ editor }), "x")).toBeNull();
  });
});

describe("v0.9 E557: the menu, the same in every property grid", () => {
  const pg = src("PropGrid.svelte");
  test("a right-click on a row opens it: Copy, Paste where it can be set, Reset where it can go back", () => {
    expect(pg).toContain("oncontextmenu={(e) => onRowMenu(e, r)}");
    // Its name and value since v0.9 E658, its value alone under Copy value.
    expect(pg).toContain('{ label: "Copy", run: () => void copyText(pair)');
    expect(pg).toContain('{ label: "Copy value", run: () => void copyText(text)');
    expect(pg).toContain('if (pastedValue(r, "") !== null) out.push({ label: "Paste"');
    expect(pg).toContain('if (resettable(r)) out.push({ label: "Reset"');
    expect(pg).toContain("<ContextMenu at={menuAt} items={menuItems}");
  });
  test("what doesn't fit is said in the foot, as a refused choice is", () => {
    expect(pg).toContain('if ("why" in got) return void ((picked = r.id), (refused = { id: r.id, why: got.why }));');
  });
  test("E528's menu: one component for both", () => {
    expect(src("DataGrid.svelte")).toContain("<ContextMenu at={menuAt} items={menuList}");
  });
});
