import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { clone } from "./model";
import { setTagLocks } from "./ops";
import { kindCols, SHARED_COLS, tagCell, tableThings } from "./tablegrid";

// v0.9 E507: Tag fixed a flag on the tag, not a column (as drafted). Found on 0.9.153: a *Tag fixed* column took the grid's
// room for a yes or no.
const ks = buildKs01(null).project;
const grid = readFileSync(new URL("../web/components/DataGrid.svelte", import.meta.url), "utf8");
const parts = readFileSync(new URL("../web/components/DevicesView.svelte", import.meta.url), "utf8");
const tv = readFileSync(new URL("../web/components/TableView.svelte", import.meta.url), "utf8");

describe("v0.9 E507: a fixed tag's flag on its Tag cell", () => {
  test("the Tag fixed column is gone, from a kind's columns and from All's", () => {
    const coils = tableThings(ks).filter((t) => t.kind === "el" && t.el.symbol === "coil");
    expect(kindCols(ks, "coil", coils).map((c) => c.key)).not.toContain("fixed");
    expect(SHARED_COLS.map((c) => c.key)).not.toContain("fixed");
  });
  test("a fixed tag's cell has the flag, its hover saying Renumber leaves it; one not fixed none", () => {
    const p = clone(ks);
    const coil = tableThings(p).find((t) => t.kind === "el" && t.el.symbol === "coil" && !!t.el.tag)!;
    expect(tagCell(p, coil).fixed).toBeUndefined();
    setTagLocks(p, [coil.kind === "el" ? coil.el.id : ""], true);
    const again = tableThings(p).find((t) => t.kind === "el" && coil.kind === "el" && t.el.id === coil.el.id)!;
    expect(tagCell(p, again)).toMatchObject({ fixed: true, title: "Fixed: Renumber leaves it" });
  });
  test("a wire's Lock number column went with it: its locked number is flagged on its tag (2 of 2)", () => {
    const wires = tableThings(ks).filter((t) => t.kind === "wire");
    expect(kindCols(ks, "~wire", wires).map((c) => c.label)).not.toContain("Lock number");
  });
  test("a fixed wire number has it too", () => {
    const p = clone(ks);
    const w = tableThings(p).find((t) => t.kind === "wire" && !!t.cond.number)!;
    if (w.kind === "wire") w.cond.locked = true;
    expect(tagCell(p, w).fixed).toBe(true);
  });
  test("drawn as the app's marks are, not an emoji; Fix tags and Unfix stay on the bar; Parts the same", () => {
    expect(grid).toContain('{#if cell.fixed}<span class="fixflag" title="Fixed: Renumber leaves it" aria-label="Fixed"><Icon name="flag" size={11} /></span>{/if}');
    expect(tv).toContain(">Fix tags</button>");
    expect(tv).toContain(">Unfix</button>");
    expect(parts).toContain("...(fixedTags.has(r.key) ? { fixed: true } : {})");
  });
});
