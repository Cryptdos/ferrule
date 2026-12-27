import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E506: sort and filter from a column's head (ruled 21:36: both, in every grid, E512), turning round E470's *Devices
// has no Sort by* (P17). Found on 0.9.153: a grid's rows were in its owner's order, fixed.
const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const g = src("DataGrid.svelte");

describe("v0.9 E506: sort and filter from a column's head", () => {
  test("a head's ▲▼ sorts up, then down, then the grid's own order, numbers as numbers", () => {
    expect(g).toContain("sortCol = sortCol?.key !== key ? { key, dir: 1 } : sortCol.dir === 1 ? { key, dir: -1 } : null;");
    expect(g).toContain("us = [...us].sort((a, b) => dir * natural(cellText(a[0]!, key), cellText(b[0]!, key)));");
  });
  test("its ▾ filters to the values ticked, searched; a filtered head marked; the foot says n of m rows", () => {
    expect(g).toContain('<input type="search" placeholder="Search its values" bind:value={filterQ}');
    expect(g).toContain("class:filtered={!!filters[c.key]}");
    expect(g).toContain("{rowsShown} of {rowsAll} rows");
  });
  test("grouped grids keep their groups, sorted within them; a set's rows stay with the row over them", () => {
    expect(g).toContain("const view = $derived(sortCol || filtering ? groups.map((g) => ({ ...g, rows: shaped(g.rows) })) : groups);");
    expect(g).toContain("if (r.indent && units.length) units[units.length - 1]!.push(r);");
    expect(g).toContain("for (const g of view) {");
  });
  test("Devices' list sorts from its heads within its kinds (P17 reworded); it has no Sort by menu", () => {
    const w = src("DevicesWindow.svelte");
    expect(w).toContain("onheadsort={cycleHead}");
    expect(w).toContain("const ls = byHead(shown.filter((l) => of(l) === k));");
    expect(src("DesignList.svelte")).toContain('<button type="button" class="hsort" class:on={!!d}');
    const rules = readFileSync(new URL("../../docs/rules.md", import.meta.url), "utf8");
    expect(rules).toContain("*Reworded by v0.9 E506, 27 Dec 2026 (v0.9.x14): the column heads sort every grid, Devices' list among them.*");
  });
  test("its buttons shown on its head hovered or where in use, so a narrow column keeps its name (2 of 2)", () => {
    // Found in the interface sweep: Schedules' narrow heads read *St…*, *Ter…* with ▲▼ ▾ beside each.
    const grid = readFileSync(new URL("./components/DataGrid.svelte", import.meta.url), "utf8");
    expect(grid).toMatch(/\.hb \{\s+display: none;\s+\}\s+th:hover \.hb,\s+th:focus-within \.hb,\s+\.hb\.on \{\s+display: inline-block;/);
  });
});
