import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { findsIn, replacedIn } from "../core/grid";
import { gridFootKeys, KEYS } from "./keys";

// v0.9 E509 and E510: find and replace over the whole grid, its finds lit as it's typed, on Ctrl+F (as drafted). Found on
// 0.9.153: the Table's find lit nothing as it was typed, and replaced in the picked rows alone (R3-27's FAULT to ALARM).
const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const g = src("DataGrid.svelte");

describe("v0.9 E509: find and replace over the whole grid", () => {
  test("found in any case unless Match case; replaced so, the rest of its words kept", () => {
    expect(findsIn("R9-12", "r9")).toBe(true);
    expect(findsIn("R9-12", "r9", true)).toBe(false);
    expect(replacedIn("FAULT and fault", "fault", "ALARM")).toBe("ALARM and ALARM");
    expect(replacedIn("FAULT and fault", "fault", "ALARM", true)).toBe("FAULT and ALARM");
    expect(replacedIn("a.b a.b", ".", "-")).toBe("a-b a-b");
  });
  test("what's typed lit in every cell it's in as it's typed, each listed under it with how many", () => {
    // Kept to the cells picked where it's ticked since v0.9 E589.
    expect(g).toContain("cols.forEach((c, ci) => (!onlyPicked || scope.has(scopeKey(l.r, c.key))) && findsIn(cellText(l.r, c.key), findQ, matchCase) && out.push({ i, c: ci }));");
    expect(g).toContain("class:found={foundSet.has(`${l.i}:${ci}`)}");
    expect(g).toContain('{found.length} cell{found.length === 1 ? "" : "s"} found');
    expect(g).toContain("{#each found.slice(0, FOUND_MOST) as f (f.i * 1000 + f.c)}");
  });
  test("Replace all over every row shown, or the cells picked alone (v0.9 E589: the rows picked before); one undo, the toast saying how many", () => {
    expect(g).toContain("cols.filter((c) => (!onlyPicked || scope.has(scopeKey(r, c.key))) && canReplace(r, c.key)");
    expect(g).toContain("onsetmany(sets);");
    // And how many it found and can't type in (lit faint before).
    expect(g).toContain('flash?.(`Replaced in ${sets.length} cell${sets.length === 1 ? "" : "s"}${kept ? `. ${kept} can\'t be typed in');
  });
  test("the Table changes labels alone (a tag is Renumber's, R53), a find elsewhere found but not changed", () => {
    const tv = src("TableView.svelte");
    expect(tv).toContain('const replaceable = (row: GRow, col: string) => col === "label" && !!cellAt(row.id, col)?.edit;');
    expect(tv).toContain("{replaceable} onsetmany={setMany}");
    expect(src("PlantGrid.svelte")).toContain("{onsetmany}");
    expect(src("NetSheet.svelte")).toContain("onsetmany={(sets) => void setAll(sets)}");
  });
});

describe("v0.9 E510: find and replace on Ctrl+F", () => {
  test("Ctrl+F in a grid opens its window (v0.9 E587: a bar over its top right before): Find, Replace with, Only the cells picked (v0.9 E589), Match case, Find next, Replace, Replace all; Esc closes it", () => {
    expect(g).toContain('if (ctrl && e.key.toLowerCase() === "f") {');
    for (const w of ['placeholder="Find"', 'placeholder="Replace with"', "> Only the cells picked</label>", "> Match case</label>", ">Find next</button>", ">Replace</button>", ">Replace all</button>"]) expect(g).toContain(w);
    expect(g).toContain('} else if (e.key === "Escape") {');
  });
  test("the Table's boxes went: a Find… button with its key in their place; every grid's foot says Ctrl+F", () => {
    const tv = src("TableView.svelte");
    expect(tv).not.toContain('placeholder="Find in labels"');
    expect(tv).toContain("Find… <kbd>Ctrl+F</kbd>");
    expect(gridFootKeys().map((k) => k.id)).toContain("grid-find");
    expect(gridFootKeys({ readonly: true }).map((k) => k.id)).toContain("grid-find-only");
    expect(KEYS.find((k) => k.id === "grid-find")!.key).toBe("Ctrl+F");
  });
});
