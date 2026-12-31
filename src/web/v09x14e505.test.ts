import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E505: row numbers and column heads light up for what's picked (as drafted). Found on 0.9.153: no row numbers, and
// no way to tell from a column's head which cells were picked.
const g = readFileSync(new URL("./components/DataGrid.svelte", import.meta.url), "utf8");

describe("v0.9 E505: row numbers and lit heads", () => {
  test("every row numbered as it's shown, down the grid", () => {
    expect(g).toContain('for (const r of g.rows) out.push({ kind: "row", g, r, i: i++, num: num++ });');
    expect(g).toMatch(/<td class="n"[^\n]*\{l\.r\.label \?\? l\.num\}/);
  });
  test("a row's number and a column's head lit where what's picked is in them", () => {
    expect(g).toContain('<td class="n" class:lit={rowLit(l.i)}');
    expect(g).toMatch(/<th[^\n]* class:lit=\{colLit\(ci\)\}/);
    expect(g).toContain("const rowLit = (i: number) => ranges.some((r) => i >= r.i0 && i <= r.i1);");
  });
  test("a row's number picks its row, a head its column, Shift stretching and Ctrl adding", () => {
    // Dragged down the numbers, several rows (v0.9 E714); a head dragged moves its column, pressed it picks it (E715).
    expect(g).toContain("onpointerdown={(e) => startRows(l.i, e)} onpointerenter={() => lineDrag && lineTo(l.i)}");
    expect(g).toMatch(/pickColumn\(\w+, e\)/);
    const line = g.slice(g.indexOf("function pickLine("), g.indexOf("function pickColumn("));
    expect(line).toContain('const ext = held(e, "grid-range");');
    expect(line).toContain("at = { i, c: cols.length - 1 };");
  });
});
