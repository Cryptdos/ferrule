import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E383: Parts on Equipment's list and Picked page", () => {
  test("one parent list for both, each keeping its own", () => {
    const parent = src("DesignList.svelte");
    for (const f of ["PlantList.svelte", "DevicesView.svelte"]) expect(src(f)).toContain("<DesignList");
    // The plant list's rows drag (to move plant between systems); Parts' don't.
    expect(src("PlantList.svelte")).toContain("{drag}");
    expect(src("DevicesView.svelte")).not.toContain("{drag}");
    expect(parent).toContain("draggable={!!drag}");
  });
  test("F25: Parts' compact rows laid out as the plant list's, under a head naming its columns", () => {
    expect(src("DevicesView.svelte")).toContain('columns={["Tag", "What it is", "Device", "Check"]}');
    expect(src("PlantList.svelte")).toContain('columns={["Tag", "Description", "Points", ""]}');
    const parent = src("DesignList.svelte");
    // Its third column's width a list's own since v0.9 E415 (Devices' a count's), 128 px to start.
    expect(parent).toContain("grid-template-columns: minmax(120px, 26%) minmax(0, 1fr) var(--third-col, 128px) var(--mark-col, 20px);");
    // Parts names its mark's column *Check*, so it's drawn wide enough to read.
    expect(src("DevicesView.svelte")).toContain("markWidth={40}");
    // A device's name cut short in its column, not run past it.
    expect(src("DevicesView.svelte")).toContain("thirdShrinks");
    expect(parent).toContain(".shrink3 .third {\n    min-width: 0;");
  });
  test("F33: a row never selects its text on a click or a Shift and a click", () => {
    expect(src("DesignList.svelte")).toMatch(/\.row \{[^}]*user-select: none;/);
    expect(src("DesignList.svelte")).toMatch(/\.ghead \{[^}]*user-select: none;/);
    // Its own rows (v0.9 E385: not a fold under one, whose table's text can be picked).
    expect(src("PickedTable.svelte")).toMatch(/table\.picked tbody tr\.row \{\s*user-select: none;/);
  });
  test("F24: what they share on Parts' Picked page, their Device, only what suits them all; Set device gone from the list's head", () => {
    const parts = src("PartsPicked.svelte");
    expect(parts).toContain("<SharedCard count={rows.length} {fields} />");
    expect(parts).toContain("rows.every((r) => deviceSuits(d, r))");
    expect(parts).toContain("setDevices(p, rows.map((r) => r.key), v || null)");
    expect(src("DevicesView.svelte")).not.toContain(">Set device</button>");
    expect(src("PartPage.svelte")).not.toContain("ticksSetUp");
    expect(readFileSync(new URL("./editor.svelte.ts", import.meta.url), "utf8")).not.toContain("ticksSetUp");
  });
  test("one Picked page: its head, what they share and Picked, for plant and parts", () => {
    expect(src("PlantPage.svelte")).toContain('<PickedHead count={many.length} noun="plant"');
    expect(src("PartsPicked.svelte")).toContain('<PickedHead count={rows.length} noun="parts"');
    expect(src("ManyPlantProps.svelte")).toContain("<SharedCard count={many.length} {fields} />");
    for (const f of ["PickedCard.svelte", "PartsPicked.svelte"]) expect(src(f)).toContain("<PickedTable ");
  });
});
