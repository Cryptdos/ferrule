/**
 * v0.9 E815: rows pasted from another project are what they were (found 31 Dec 2026, testing the build). Every grid reads a
 * paste the one way (`readPaste`) and lands it the one way (`landing`): lines on the empty row, or past the last, are more
 * rows and never written over what's there; whole rows copied in any window of Ferrule's are rows; a table's headings are
 * never its first row; gaps in a column stay where they were; and it goes down the rows as they're seen, from the first picked.
 */
import { beforeEach, describe, expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { cellLines, parseTsv } from "../core/plantgrid";
import { cellsCopied, holdCells, withoutHeads } from "./heldcopy";
import type { GRow } from "./gridtypes";
import { headed, landing, linesOf, readPaste, type PasteAt, type Reading } from "./pastecells";

const COLS = [{ key: "a", label: "Name" }, { key: "b", label: "Kind" }, { key: "c", label: "Size" }] as const;
type K = (typeof COLS)[number]["key"];
const shown: K[] = ["a", "b", "c"];
const rows = ["r0", "r1", "r2", "r3"].map((id): GRow => ({ id, cells: {} }));
const group = { key: "all", rows };
const read = (text: string, at: Partial<{ col: string; empty: boolean; grows: boolean }> = {}, copied = cellsCopied(text)) => readPaste<K>(text, "g", COLS, shown, { col: "a", empty: false, grows: true, ...at }, copied);
const at = (r: Reading<K>, over: Partial<PasteAt> = {}): PasteAt => ({ group, col: "a", shown: rows, columns: shown, read: r, ...over });
const sets = (x: PasteAt) => landing<K>(x).sets.map((s) => `${s.row.id}.${s.col}=${s.value}`);
const pick = (ids: number[], cols: K[]) => ({ rows: ids.map((i) => ({ row: rows[i]!, group })), cols });

describe("v0.9 E815: a paste is read the one way", () => {
  test("on the empty row every line's a new one: the first isn't lost, and nothing at the top is written over", () => {
    const r = read("A\tx\t1\nB\ty\t2\nC\tz\t3", { empty: true });
    expect(landing(at(r)).sets).toEqual([]);
    expect(linesOf(landing<K>(at(r)).past, landing<K>(at(r)).keys)).toEqual([{ a: "A", b: "x", c: "1" }, { a: "B", b: "y", c: "2" }, { a: "C", b: "z", c: "3" }]);
  });
  test("cells land down and across from the first picked, not the last; past the last row, more rows", () => {
    // The pick's own corner is what the cursor's on: its end, where it was dragged to.
    expect(sets(at(read("1\n2\n3", { col: "c" }), { row: rows[3], col: "c", picked: pick([1, 2, 3], ["c"]) }))).toEqual(["r1.c=1", "r2.c=2", "r3.c=3"]);
    expect(sets(at(read("x\t1", { col: "c" }), { row: rows[0], col: "c", picked: pick([0], ["b", "c"]) }))).toEqual(["r0.b=x", "r0.c=1"]);
    const x = landing<K>(at(read("P\nQ\nR"), { row: rows[2], picked: pick([2], ["a"]) }));
    expect([x.sets.map((s) => s.row.id), x.past]).toEqual([["r2", "r3"], [["R"]]]);
  });
  test("by the rows as they're seen: sorted, a block goes down what's on the screen", () => {
    const seen = [rows[2]!, rows[0]!, rows[3]!, rows[1]!];
    expect(sets(at(read("1\n2", { col: "c" }), { shown: seen, row: rows[0], col: "c", picked: pick([0], ["c"]) }))).toEqual(["r0.c=1", "r3.c=2"]);
  });
  test("a column with gaps in it lands with them; a spreadsheet's last line end isn't one", () => {
    expect(cellLines("1\n\n\n4")).toEqual([["1"], [""], [""], ["4"]]);
    expect([cellLines("1\r\n\r\n4\r\n"), cellLines("1\n", true)]).toEqual([[["1"], [""], ["4"]], [["1"], [""]]]);
    expect(parseTsv("1\n\n4")).toEqual([["1"], ["4"]]);
    expect(sets(at(read("1\n\n\n4", { col: "c" }), { row: rows[0], col: "c", picked: pick([0], ["c"]) }))).toEqual(["r0.c=1", "r1.c=", "r2.c=", "r3.c=4"]);
  });
  test("a table's headings: its columns go by them, in any order; one alone, over the column pasted at", () => {
    const r = read("Size\tName\n1.0\tA\n2.5\tB", { col: "b" });
    expect(r).toEqual({ lines: [["1.0", "A"], ["2.5", "B"]], keys: ["c", "a"], rows: false, placed: true, named: true });
    expect(sets(at(r, { row: rows[1], col: "b", picked: pick([1], ["b"]) }))).toEqual(["r1.c=1.0", "r1.a=A", "r2.c=2.5", "r2.a=B"]);
    expect(headed([["Size"], ["1.0"]], COLS, "c")).toEqual({ keys: ["c"], rest: [["1.0"]] });
    // A point called *Kind*, pasted among the names, is a point's name.
    expect(headed([["Kind"], ["Status"]], COLS, "a")).toBeUndefined();
    expect(headed([["Name", "Kind"]], COLS)).toBeUndefined();
  });
});

describe("v0.9 E815: a copy's known in every window of Ferrule's", () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
  });
  test("whole rows from another project are rows wherever they're pasted, headings and all", () => {
    const text = "Name\tKind\tSize\nA\tx\t1\nB\t\t";
    holdCells(text, { grid: "g", cols: ["a", "b", "c"], whole: true, heads: true });
    const r = read(text, { col: "c" });
    expect(r).toEqual({ lines: [["A", "x", "1"], ["B", "", ""]], keys: ["a", "b", "c"], rows: true, placed: true, named: false });
    expect(landing(at(r, { row: rows[0], picked: pick([0], ["a", "b", "c"]) })).sets).toEqual([]);
    expect(landing(at(r, { row: rows[0] })).past.length).toBe(2);
    expect(withoutHeads(text)).toBe("A\tx\t1\nB\t\t");
  });
  test("a grid that takes no more rows has them as cells; another kind's are cells; changed in a spreadsheet, a spreadsheet's", () => {
    const text = "A\tx\t1";
    holdCells(text, { grid: "g", cols: ["a", "b", "c"], whole: true });
    expect(read(text, { grows: false }).rows).toBe(false);
    holdCells(text, { grid: "other", cols: ["p", "q", "r"], whole: true });
    expect(read(text)).toMatchObject({ rows: false, placed: false, keys: ["a", "b", "c"] });
    expect(cellsCopied(`${text}\r\n`)?.grid).toBe("other");
    expect(cellsCopied("A\tx\t2")).toBeUndefined();
  });
  test("cells copied here with their headings land where they're pasted (12:56); on the empty row, in their own columns", () => {
    const text = "Kind\nx\ny";
    holdCells(text, { grid: "g", cols: ["b"], heads: true });
    expect(sets(at(read(text, { col: "c" }), { row: rows[0], col: "c", picked: pick([0], ["c"]) }))).toEqual(["r0.c=x", "r1.c=y"]);
    expect(read(text, { empty: true })).toMatchObject({ lines: [["x"], ["y"]], keys: ["b"], rows: false, placed: true });
  });
  test("no storage, it's known in its own window alone", () => {
    (globalThis as { localStorage?: unknown }).localStorage = { getItem: () => { throw new Error("no"); }, setItem: () => { throw new Error("no"); } };
    holdCells("Z", { grid: "g", cols: ["a"] });
    expect([cellsCopied("Z")?.grid, cellsCopied("Y")]).toEqual(["g", undefined]);
  });
});

test("v0.9 E815: no window lands a paste its own way: each takes what's read, by the rows as they're seen", () => {
  const dir = new URL("./components/", import.meta.url);
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".svelte"))) {
    const s = readFileSync(new URL(f, dir), "utf8");
    if (!s.includes("PasteAt")) continue;
    expect([f, /clipboardData.*split|parseTsv\(|\.split\(\/\\r\?\\n\/\)/.test(s)]).toEqual([f, false]);
  }
});

test("v0.9 E815: a paste that sets cells and adds rows too is one undo, wherever a grid does both", () => {
  const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
  for (const f of ["SuppliesDialog", "DevicesWindow", "ExpectationsDialog", "ProjectDialog"]) expect([f, src(`./components/${f}.svelte`).includes("together={(fn) => editor.together(fn)}")]).toEqual([f, true]);
  expect(src("./components/DataGrid.svelte")).toMatch(/together\(\(\) => \{\s+if \(mine\.length\) onset!/);
  const e = src("./editor.svelte.ts");
  expect(e).toContain("const merge = opts.merge ?? this.joined;");
  // What comes after it is its own step.
  expect(e).toContain("this.joined = this.lastMerge = null;");
});
