import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { cellValue, tableCell, tableThings } from "./tablegrid";

// v0.9 E503: cells that don't apply to a row read as dead (as drafted). Found on 0.9.153: a relay's Function, Time and
// Maker's function code cells were empty and faint like any empty cell, though they can't be set.
const ks = buildKs01(null).project;
const g = readFileSync(new URL("../web/components/DataGrid.svelte", import.meta.url), "utf8");
const tv = readFileSync(new URL("../web/components/TableView.svelte", import.meta.url), "utf8");

describe("v0.9 E503: a cell that doesn't apply is hatched, unpicked and skipped", () => {
  const things = tableThings(ks);
  const relay = things.find((t) => t.kind === "el" && t.el.symbol === "coil" && (t.el.params.type ?? "relay") === "relay")!;
  const timer = things.find((t) => t.kind === "el" && t.el.symbol === "coil" && t.el.params.type === "timer")!;
  test("a relay's Function, Time and code are dead; a timer's aren't", () => {
    for (const col of ["p:mode", "p:time", "p:code"]) {
      const c = tableCell(ks, relay, col);
      expect(c.dead).toBe(true);
      expect(c.title).toContain("Doesn't apply");
      expect(tableCell(ks, timer, col).dead).toBeUndefined();
    }
  });
  test("a paste skips it: a dead cell takes nothing", () => {
    expect(cellValue(tableCell(ks, relay, "p:mode"), "On delay")).toBeNull();
  });
  test("the grid hatches it, never picks it with a click, and draws it unpicked in a range", () => {
    expect(g).toContain("if (deadAt(i, c)) return;");
    expect(g).toContain("class:inrange={inRange(l.i, ci) && !cell.dead}");
    expect(g).toContain("background-image: repeating-linear-gradient(135deg, transparent 0 5px, var(--line) 5px 6px);");
    expect(tv).toContain("...(c.dead ? { dead: true } : {}),");
  });
});
