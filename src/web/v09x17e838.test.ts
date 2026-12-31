import { describe, expect, test } from "bun:test";
import { PLANT_COLS } from "../core/plantgrid";

// E838: six things a little out, found going over the app (31 Dec 2026): the ring round the grid the keys go to showed at
// its right and its foot alone; the 3D window's keys stayed on the bottom bar once *Esc* had shut it; Simulation's key, and
// *Put in* in *Duplicate*, began at their box's very edge; *Duplicate* said a copy's description is the original's as
// typed, where one that says the original's tag says the copy's own (E759); Equipment's *Mark* sat mid column with its
// words running on over the next, dressed as the grid's own cell of dots, which had the same name; and *Check*'s count, past
// 99, lay over its name.

const src = (f: string) => Bun.file(new URL(`./components/${f}`, import.meta.url)).text();
const rule = (css: string, sel: string) => css.slice(css.indexOf(`\n  ${sel} {`), css.indexOf("\n  }", css.indexOf(`\n  ${sel} {`)));
const num = (css: string, prop: string) => Number(css.match(new RegExp(`${prop}: (\\d+)`))?.[1]);

describe("edges, rings and a column", () => {
  test("the grid's ring is over everything in it, and takes no clicks", async () => {
    const css = await src("DataGrid.svelte");
    expect(num(rule(css, ".ring"), "z-index")).toBeGreaterThan(num(rule(css, "thead th.corner"), "z-index"));
    expect(rule(css, ".ring")).toContain("pointer-events: none;");
    expect(css).toContain(".ring:has(+ .scroll:focus-visible) {");
    expect(css).not.toMatch(/\.scroll:focus-visible \{\s*box-shadow/);
  });
  test("the 3D window's keys go from the bottom bar with it", async () => {
    const s = await src("Panel3dWindow.svelte");
    const gone = s.slice(s.indexOf("return () => {"), s.indexOf("};", s.indexOf("return () => {")));
    expect(gone).toContain("editor.over3d = false;");
  });
  test("a key and a range's *Put in* stand in from their box's edge as what's round them does", async () => {
    expect(rule(await src("SimPanel.svelte"), ".key")).toContain("margin: 8px 10px 0;");
    expect(rule(await src("DuplicateDialog.svelte"), ".putin")).toContain("padding: 8px 10px 0;");
  });
  test("no column of plant is dressed as one of the grid's own cells: a cell's class is its column's key", async () => {
    const css = (await src("DataGrid.svelte")).split("<style>")[1]!.replace(/\/\*[\s\S]*?\*\//g, "");
    for (const c of PLANT_COLS) expect({ key: c.key, dressed: new RegExp(`(?:^|[\\s,(])td\\.${c.key}\\b|\\.${c.key}\\s+\\.`, "m").test(css) }).toEqual({ key: c.key, dressed: false });
  });
  test("Check's count grows away from its name", async () => {
    const css = rule(await src("LabelButton.svelte"), ".badge");
    expect(css).toContain("left: calc(100% - 10px);");
    expect(css).not.toMatch(/\bright:/);
  });
  test("Duplicate says what a copy's description is", async () => {
    expect(await src("DuplicateDialog.svelte")).toContain("else it's the original's, with the copy's own tag where it says the original's.");
  });
});
