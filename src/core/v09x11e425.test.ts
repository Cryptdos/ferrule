import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

/** v0.9 E425: Draft's Table as the grid, with a list down its side by kind or by sheet. */
const web = (n: string) => readFileSync(new URL(`../web/components/${n}.svelte`, import.meta.url), "utf8");
const tv = web("TableView");
const grid = web("DataGrid");

describe("v0.9 E425: Draft's Table as the grid", () => {
  test("E419's grid, every element a row, its columns as its table's", () => {
    // Its columns by the kind picked since v0.9 E477 (tablegrid.ts), what every kind shares for All; no Sheet and Col
    // since v0.9 E466.
    expect(tv).toContain("<DataGrid bind:this={grid} {groups} {cols}");
    const tg = readFileSync(new URL("./tablegrid.ts", import.meta.url), "utf8");
    for (const c of ['label: "Type"', 'label: "Label"']) expect(tg).toContain(c);
    // Tag fixed a flag on the tag since v0.9 E507, not a column.
    expect(tg).not.toContain('label: "Tag fixed"');
    expect(tv).toContain('label: kind === WIRES ? "Wire number" : "Tag"');
    for (const c of ['label: "Sheet"', 'label: "Col"']) expect(tv + tg).not.toContain(c);
    // A tag is Renumber's, never typed (v0.9 E288): a cell is set only where the core gives it an editor, a tag never.
    expect(tv).toContain("const editable = (row: GRow, col: string) => !!cellAt(row.id, col)?.edit;");
    expect(tg).toContain("for (const t of els) updateElementAnywhere(project, t.el.id, { label: value });");
    expect(tg).toContain("setTagLocks(project, els.filter((t) => fixable(project, t.el)).map((t) => t.el.id), on);");
  });
  test("a list down its side by kind or by sheet: one picked shows its rows alone; All, a heading each", () => {
    expect(tv).toContain(">By kind</button>");
    expect(tv).toContain(">By sheet</button>");
    expect(tv).toContain('const keyOf = (r: Line) => (by === "kind" ? r.kind : r.page.id);');
    expect(tv).toContain("if (only) return [{ key: only, rows: shown.map(gridRow) }];");
    expect(tv).toContain('head: { label: by === "kind" ? s.name : `Sheet ${s.name}`');
  });
  test("its filters, and its find and replace, kept: acting on the rows picked in the grid, as its ticks did", () => {
    // Its plant drop-down went with v0.9 E465: the search finds a plant by its tag.
    expect(tv).not.toContain('aria-label="Plant"');
    expect(tv).toContain('placeholder="Search tag, type or label"');
    expect(tv).toContain("const onpick = (p: GPick) => (pick = p);");
    expect(tv).toContain("const ids = $derived([...new Set(pick.rows.map((x) => x.row.id))].filter((id) => shown.some((r) => r.id === id)));");
    // Find and replace is the grid's since v0.9 E509, E510: labels alone are changed.
    expect(tv).toContain('const replaceable = (row: GRow, col: string) => col === "label" && !!cellAt(row.id, col)?.edit;');
    // Show went with v0.9 E477: a ↗ on each row goes to it.
    for (const b of [">Fix tags</button>", ">Unfix</button>"]) expect(tv).toContain(b);
    expect(tv).toContain("onclick={() => grid?.openFind()}");
    // Pick all went with v0.9 E508: the grid's corner, and Ctrl+A in it.
    expect(tv).not.toContain(">Pick all</button>");
    // The grid says what's picked, and picks every cell on its owner's word.
    expect(grid).toContain("onpick?: (pick: GPick) => void;");
    expect(grid).toContain("export function pickAll()");
  });
});
