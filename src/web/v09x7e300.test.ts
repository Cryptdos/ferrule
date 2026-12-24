/** v0.9 E300: Import gets its own button and its own window, and the template moves there. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject } from "../core/model";
import { addPlant } from "../core/ops";
import { addDesignPoint } from "../core/design";
import { pointsExport, readPointsFile } from "../core/importpoints";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("E300: Import, its own button and its own window", () => {
  test("an Import button beside New system and New plant, opening the window", () => {
    const list = src("PlantList.svelte");
    // On Design's bar since v0.9 E366, not Equipment's heading.
    expect(list).not.toContain(">Import</button>");
    expect(src("EditorView.svelte")).toContain('<LabelButton icon="table" label="Import…"');
    expect(src("EditorView.svelte")).toContain('<ImportDialog {editor} onclose={() => (editor.open.designImport = false)} />');
  });
  test("its first screen: Choose a file…, Get the template, Export what's here, side by side", () => {
    const w = src("ImportDialog.svelte");
    expect(w).toContain('<Modal title="Import"');
    for (const c of ["<strong>Choose a file…</strong>", "<strong>Get the template</strong>", "<strong>Export what's here</strong>"]) expect(w).toContain(c);
    expect(w).toContain("grid-template-columns: repeat(3, minmax(0, 1fr));");
    // What takes it is the review's (v0.9 E422): *Take n rows*, blue, with nothing to take till a row's taken.
    expect(w).toContain('class="primary" disabled={!summary.taking}');
  });
  test("Start from keeps a link that opens the window", () => {
    const sf = src("StartFrom.svelte");
    expect(sf).toContain("editor.open.designImport = true;");
    expect(sf).not.toContain("readPointsFile");
  });
  test("Export what's here: the project's plant in the import's layout, which reads back", () => {
    const p = newProject("t");
    const it = addPlant(p, "SEF-01", "Supply fan");
    addDesignPoint(p, it.id, { name: "Run", form: "contact" });
    const csv = pointsExport(p);
    // Terminals since v0.9 E340.
    expect(csv.split("\n")[0]).toBe("System,Tag,Description,Point,Form,Signal,Type,Terminals");
    expect(csv).toContain("SEF-01,Supply fan,Run,volt-free contact,Volt-free,DI");
    const read = readPointsFile(csv);
    expect(read.problems).toEqual([]);
    expect(read.rows[0]).toMatchObject({ tag: "SEF-01", point: "Run", form: "contact" });
  });
});
