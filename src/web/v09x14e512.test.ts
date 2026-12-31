import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { gridFootKeys } from "./keys";

// v0.9 E512: every grid to one standard (as drafted): E501 to E511 made in the one grid, `DataGrid`, so every grid on it
// has them, Schedules' read only. Found on 0.9.153: the grids' feet each listed their own keys, and the Table alone had
// some of what the user asked for.
const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
// Devices, Supplies, Expectations, a terminal strip's, a point's terminals and a device's interfaces since v0.9 E774 and E806 to E817.
export const GRIDS = ["TableView", "DevicesView", "PlantGrid", "NetSheet", "SchedGrid", "DevicesWindow", "SuppliesDialog", "ExpectationsDialog", "TermTable", "TermsGrid", "IfaceGrid", "TemplatesDialog", "ProjectDialog"] as const;

describe("v0.9 E512: every grid to one standard", () => {
  test("every grid is the one grid", () => {
    for (const g of GRIDS) expect(src(`${g}.svelte`)).toContain("<DataGrid");
  });
  test("every grid's foot from one list of keys", () => {
    // The grid's own where its owner says nothing (v0.9 E815).
    expect(src("DataGrid.svelte")).toContain("const footKeys = $derived(footOwn ?? (fitted ? [] : gridFootKeys({");
    // Delete along it since v0.9 E674.
    expect(gridFootKeys().map((k) => k.id)).toEqual(["grid-edit", "grid-copy", "grid-clear", "grid-undo", "grid-find", "grid-menu"]);
    expect(gridFootKeys({ duplicate: true }).map((k) => k.id)).toEqual(["grid-edit", "grid-copy", "grid-clear", "grid-undo", "grid-find", "grid-duplicate", "grid-menu"]);
    expect(gridFootKeys({ readonly: true }).map((k) => k.id)).toEqual(["grid-copy-heads", "grid-find-only", "grid-menu"]);
  });
});

// E512 (2 of 2): what every grid has, made once in the grid (E501 to E511, E528), and the lists that aren't grids.
const grid = src("DataGrid.svelte");
const EDITS = ["TableView", "DevicesView", "PlantGrid", "NetSheet", "SuppliesDialog", "ExpectationsDialog", "TermTable", "TermsGrid", "IfaceGrid"] as const;
describe("v0.9 E512: every grid's keys and marks the same", () => {
  test("the one grid holds them all: undo, copied cells marked, row numbers lit, sort and filter, find, the menu", () => {
    for (const w of ["onKey(e: KeyboardEvent)", "copiedCells", "rowLit", "cycleSort", "openFilter", "openFind", "<ContextMenu", "seriesSets"]) expect(grid).toContain(w);
  });
  test("every grid that edits passes its undo and redo, and sets several cells at once", () => {
    for (const g of EDITS) {
      const s = src(`${g}.svelte`);
      // A library device's terminals aren't the project's to undo (v0.9 E719).
      expect([g, /undo=\{(undoes \? )?\(\) => editor\.undo\(\)( : undefined)?\}\s+redo=\{(undoes \? )?\(\) => editor\.redo\(\)( : undefined)?\}/.test(s)]).toEqual([g, true]);
      expect([g, /\{onsetmany\}|onsetmany=\{|\bonset=\{/.test(s)]).toEqual([g, true]);
    }
  });
  test("Schedules' is read only but where one's edited (the terminals', v0.9 E806): it copies, sorts, filters and finds", () => {
    const s = src("SchedGrid.svelte");
    expect(s).toContain("readonly={!edit}");
    expect(s).toContain("{...edit ? { onsetmany: set, onpaste, undo: edit.undo, redo: edit.redo } : {}}");
  });
  test("a strip's rows keep the rail's order, never sorted (v0.9 E774); Check's list keeps its own", () => {
    expect(src("TermTable.svelte")).toMatch(/\n    ordered\n/);
    expect(src("ChecksDialog.svelte")).not.toContain("<DataGrid");
  });
});
