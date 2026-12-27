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
    expect(gridFootKeys().map((k) => k.id)).toEqual(["grid-edit", "grid-copy", "grid-undo", "grid-find"]);
    expect(gridFootKeys({ duplicate: true }).map((k) => k.id)).toEqual(["grid-edit", "grid-copy", "grid-undo", "grid-find", "grid-duplicate"]);
    expect(gridFootKeys({ readonly: true }).map((k) => k.id)).toEqual(["grid-copy-heads", "grid-find-only"]);
  });
});
