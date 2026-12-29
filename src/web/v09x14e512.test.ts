import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { gridFootKeys } from "./keys";

// v0.9 E512: every grid to one standard (as drafted): E501 to E511 made in the one grid, `DataGrid`, so every grid on it
// has them, Schedules' read only. Found on 0.9.153: the grids' feet each listed their own keys, and the Table alone had
// some of what the user asked for.
const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
export const GRIDS = ["TableView", "DevicesView", "PlantGrid", "NetworkGrid", "SchedGrid"] as const;

describe("v0.9 E512: every grid to one standard", () => {
  test("every grid is the one grid", () => {
    for (const g of GRIDS) expect(src(`${g}.svelte`)).toContain("<DataGrid");
  });
  test("every grid's foot from one list of keys", () => {
    for (const g of GRIDS) expect(src(`${g}.svelte`)).toMatch(/const footKeys = gridFootKeys\((\{ (readonly|duplicate): true \})?\);/);
    // Delete along it since v0.9 E674.
    expect(gridFootKeys().map((k) => k.id)).toEqual(["grid-edit", "grid-copy", "grid-clear", "grid-undo", "grid-find", "grid-menu"]);
    expect(gridFootKeys({ duplicate: true }).map((k) => k.id)).toEqual(["grid-edit", "grid-copy", "grid-clear", "grid-undo", "grid-find", "grid-duplicate", "grid-menu"]);
    expect(gridFootKeys({ readonly: true }).map((k) => k.id)).toEqual(["grid-copy-heads", "grid-find-only", "grid-menu"]);
  });
});

// E512 (2 of 2): what every grid has, made once in the grid (E501 to E511, E528), and the lists that aren't grids.
const grid = src("DataGrid.svelte");
const EDITS = ["TableView", "DevicesView", "PlantGrid", "NetworkGrid"] as const;
describe("v0.9 E512: every grid's keys and marks the same", () => {
  test("the one grid holds them all: undo, copied cells marked, row numbers lit, sort and filter, find, the menu", () => {
    for (const w of ["onKey(e: KeyboardEvent)", "copiedCells", "rowLit", "cycleSort", "openFilter", "openFind", "<ContextMenu", "seriesSets"]) expect(grid).toContain(w);
  });
  test("every grid that edits passes its undo and redo, and sets several cells at once", () => {
    for (const g of EDITS) {
      const s = src(`${g}.svelte`);
      expect(s).toMatch(/undo=\{\(\) => editor\.undo\(\)\}\s+redo=\{\(\) => editor\.redo\(\)\}/);
      expect(s).toMatch(/\{onsetmany\}|onsetmany=\{setMany\}/);
    }
  });
  test("Schedules' is read only: it copies, sorts, filters and finds, and edits nothing", () => {
    const s = src("SchedGrid.svelte");
    expect(s).toContain("<DataGrid readonly ");
    expect(s).not.toContain("onsetmany");
    expect(s).not.toContain("onpaste");
  });
  test("of the lists that aren't grids, the Devices window's sorts from its heads (E506); the Terminals window's rows and Check's list keep their own order", () => {
    expect(src("DesignList.svelte")).toContain("onheadsort");
    expect(src("TerminalsBody.svelte")).not.toContain("onheadsort");
  });
});
