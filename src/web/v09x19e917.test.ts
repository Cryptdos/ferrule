/**
 * v0.9 E917 (ruled 1 Jan 2027, 09:47 and 09:52): the Terminals window's table, a terminal's number once and what's on each
 * side of it; and the grid's cells that hold several things, which wrap while their column's too narrow for them.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { terminalRows, terminalsDo } from "../core/schedules";
import { placedStrips } from "../core/strips";
import { tableRows } from "../core/termtable";
import { kindCell, listed, sideCells } from "./termcells";

const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const grid = src("./components/DataGrid.svelte");
const table = src("./components/TermTable.svelte");
const win = src("./components/TerminalsWindow.svelte");
const red = (c: string | undefined) => (c ? `#${c}` : "grey");

describe("v0.9 E917: a terminal's two sides in the table", () => {
  const cp01 = buildCp01(null).project;
  const does = terminalsDo(cp01);
  const id = (strip: string, tag: string) => terminalRows(cp01).find((r) => r.row.strip === strip && r.row.terminal === tag)!.id;
  test("CP-01's X2: two things on a side are two in the cell, one line's words with a comma between; a supply a chip in its colour", () => {
    const s22 = sideCells(does(id("X2", "13-22")), red);
    expect(s22.field).toEqual({ text: "AHU-01-DMP-01:2 · Power, AHU-01-DMP-01:S1 · Open", several: ["AHU-01-DMP-01:2 · Power", "AHU-01-DMP-01:S1 · Open"] });
    expect(s22.panel).toMatchObject({ text: "24DC 3", chip: { text: "24DC 3", fill: "#Og" } });
    expect(sideCells(does(id("X2", "13-25")), red).panel).toEqual({ text: "R36-7/1:14, R10-22/1:14", several: ["R36-7/1:14", "R10-22/1:14"] });
    expect(sideCells(undefined, red)).toEqual({ field: { text: "", several: [] }, panel: { text: "", several: [] } });
  });
  test("the same words as the Terminals schedule, on every terminal of every example", () => {
    for (const p of [cp01, buildCp02(null).project, buildDb01(null).project, buildBms01(null).project, buildKs01(null).project]) {
      const d = terminalsDo(p);
      for (const { id, row } of terminalRows(p)) {
        const { field, panel } = sideCells(d(id), red);
        expect([field.text, panel.text]).toEqual([row.external, row.internal]);
      }
    }
  }, 200000);
  test("a block of three or four connections says so under its kind, and is still one row and one number", () => {
    const ks = buildKs01(null).project;
    const ps = placedStrips(ks).find((q) => q.rs.strip === "X25")!;
    const rows = tableRows(ks, ps).filter((r) => r.kind === "block");
    expect(rows.map((r) => [kindCell(r).text, !!r.number])).toEqual([["Feed-through, 3 connections", true], ["Feed-through, 3 connections", true]]);
    // Typed over, it starts from its kind alone; copied onto another block, that's what it sets.
    expect(kindCell(rows[0]!).editValue).toBe("Feed-through");
    expect(table).toContain('const value = (c === "fn" ? v.split(",")[0]! : v).trim();');
    expect(kindCell({ what: "Feed-through" })).toEqual({ text: "Feed-through", several: ["Feed-through"], editValue: "Feed-through" });
  });
  test("its columns in order, the two sides read only; the numbers list only while some are to place, its pick let go with it", () => {
    expect([...table.matchAll(/^\s+\{ key: "\w+", label: "([^"]+)"/gm)].map((m) => m[1])).toEqual(["Kind", "Terminal", "Field side", "Panel side", "Jumpers", "Levels", "Connection", "Size, mm²", "Colour", "Cover", "Marker", "Note for the builder"]);
    for (const k of ["fn", "field", "panel"]) expect(table).toMatch(new RegExp(`key: "${k}", [^\\n]*several: true`));
    expect(table).toContain('c === "field" || c === "panel" || c === "jumpers") return false;');
    expect(win).toContain("{#if strip && unplacedN}");
    expect(win).toContain("if (!unplacedN && numsPicked.length) numsPicked = [];");
    // A strip gone to is fitted to what's in it.
    expect(win).toContain("{#key `${rail!.id} ${strip}`}");
  });
});

describe("v0.9 E917: a cell of several things, in any grid whose column says it holds them", () => {
  test("it wraps between them and never inside one; one thing, or a column that doesn't say so, is cut short as ever", () => {
    expect(grid).toContain("const several = (c: GCol, x: GCell | undefined) => !!c.several && (x?.several?.length ?? 0) > 1;");
    expect(grid).toContain("{:else if several(c, cell)}<span class=\"t ls\">");
    expect(grid).toMatch(/\.ls \{\s*display: block;\s*white-space: normal;/);
    expect(grid).toMatch(/\.ls > span \{\s*display: inline-block;\s*max-width: 100%;\s*overflow: hidden;\s*text-overflow: ellipsis;\s*white-space: nowrap;/);
  });
  test("its column starts as wide as the widest one of them, and a swatch before a cell's words is counted", () => {
    expect(grid).toContain('several(c, its) ? Math.max(...its!.several!.map((y) => (typeof y === "string" ? wide(`${y},`, its!.strong) : wide(y.text) + 16)))');
    expect(grid).toContain("(x?.swatch ? 18 : 0)");
  });
  test("copied, sorted, filtered and found as its words on one line", () => {
    expect(listed(["a", { text: "24V 3", fill: "red", ink: "white" }])).toMatchObject({ text: "a, 24V 3" });
    expect(listed(["a", "b"]).chip).toBeUndefined();
    expect(grid).toContain('const cellText = (r: GRow, k: string) => r.cells[k]?.text ?? "";');
  });
});
