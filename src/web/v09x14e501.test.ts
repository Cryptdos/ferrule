import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { held, KEYS } from "./keys";

// v0.9 E501: Ctrl+Z and Ctrl+Y in every window's grid (as drafted). Found on 0.9.153: a paste over several cells in the
// Table couldn't be undone from it, though its foot said Ctrl+Z undo: the grid let every Ctrl key but D go, and a key in
// a window never reaches the editor.
const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const ev = (m: { shift?: boolean; ctrl?: boolean } = {}) => ({ shiftKey: !!m.shift, ctrlKey: !!m.ctrl, altKey: false });

describe("v0.9 E501: undo and redo from a window's grid", () => {
  test("the grid undoes on Ctrl+Z and redoes on Ctrl+Y or Ctrl+Shift+Z, made once in it", () => {
    const g = src("DataGrid.svelte");
    expect(g).toContain('if (ctrl && e.key.toLowerCase() === "z" && undo) {');
    expect(g).toContain('if (held(e, "grid-redo") && redo) redo();');
    expect(g).toContain('if (ctrl && e.key.toLowerCase() === "y" && redo) {');
    // A box being typed in keeps its own: the grid's keys are read only while no cell is being edited.
    expect(g).toContain("if (e.target !== box || edit) return;");
    expect(KEYS.some((k) => k.id === "grid-redo")).toBe(true);
    expect(held(ev({ ctrl: true, shift: true }), "grid-redo")).toBe(true);
  });
  test("every grid that edits passes the editor's undo and redo; a schedule's where it's edited (v0.9 E806)", () => {
    for (const g of ["TableView", "DevicesView", "PlantGrid", "NetSheet", "TermTable", "IfaceGrid", "SuppliesDialog", "ExpectationsDialog"]) expect([g, src(`${g}.svelte`).includes("undo={() => editor.undo()}")]).toEqual([g, true]);
    // A library device's terminals aren't the project's to undo (v0.9 E719).
    expect(src("TermsGrid.svelte")).toContain("undo={undoes ? () => editor.undo() : undefined}");
    expect(src("SchedGrid.svelte")).toContain("{...edit ? { onsetmany: set, onpaste, undo: edit.undo, redo: edit.redo } : {}}");
  });
});
