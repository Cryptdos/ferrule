import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

/** v0.9 E425: Draft's Table as the grid, with a list down its side by kind or by sheet. */
const web = (n: string) => readFileSync(new URL(`../web/components/${n}.svelte`, import.meta.url), "utf8");
const tv = web("TableView");
const grid = web("DataGrid");

describe("v0.9 E425: Draft's Table as the grid", () => {
  test("E419's grid, every element a row, its columns as its table's", () => {
    expect(tv).toContain("<DataGrid bind:this={grid} {groups} cols={COLS}");
    // No Sheet and Col since v0.9 E466: a part's tag holds them.
    for (const c of ['label: "Tag"', 'label: "Type"', 'label: "Label"', 'label: "Tag fixed"']) expect(tv).toContain(c);
    for (const c of ['label: "Sheet"', 'label: "Col"']) expect(tv).not.toContain(c);
    // A tag is Renumber's, never typed (v0.9 E288): grey, and not editable; a label and Tag fixed are.
    expect(tv).toContain('const editable = (row: GRow, col: string) => col === "label" || (col === "fixed"');
    expect(tv).toContain("editor.apply((p) => updateElementAnywhere(p, row.id, { label: value }))");
    expect(tv).toContain("editor.apply((p) => setTagLocks(p, [row.id], on))");
  });
  test("a list down its side by kind or by sheet: one picked shows its rows alone; All, a heading each", () => {
    expect(tv).toContain(">By kind</button>");
    expect(tv).toContain(">By sheet</button>");
    expect(tv).toContain('const keyOf = (r: Line) => (by === "kind" ? r.el.symbol : r.page.id);');
    expect(tv).toContain("if (only) return [{ key: only, rows: shown.map(gridRow) }];");
    expect(tv).toContain('head: { label: by === "kind" ? s.name : `Sheet ${s.name}`');
  });
  test("its filters, and its find and replace, kept: acting on the rows picked in the grid, as its ticks did", () => {
    // Its plant drop-down went with v0.9 E465: the search finds a plant by its tag.
    expect(tv).not.toContain('aria-label="Plant"');
    expect(tv).toContain('placeholder="Search tag, type or label"');
    expect(tv).toContain("const onpick = (p: GPick) => (pickedIds = [...new Set(p.rows.map((x) => x.row.id))]);");
    expect(tv).toContain("replaceInElements(p, list, find, replace, { label: true })");
    for (const b of [">Replace</button>", ">Fix tags</button>", ">Unfix</button>", ">Pick all</button>", ">Show</button>"]) expect(tv).toContain(b);
    // The grid says what's picked, and picks every cell on its owner's word.
    expect(grid).toContain("onpick?: (pick: GPick) => void;");
    expect(grid).toContain("export function pickAll()");
  });
});
