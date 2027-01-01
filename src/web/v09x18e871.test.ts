/** v0.9 E871: the revisions' columns share their window's width: *Status* in full, a long description what gives. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { shareOut } from "../core/grid";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("the revisions fit their window (v0.9 E871)", () => {
  test("the description gives, the rest whole; a column that gives has what the others leave", () => {
    expect(src("ProjectDialog.svelte")).toContain('{ key: "description", label: "Description", w: 260, least: 140, gives: true }');
    expect(shareOut(300, [{ least: 140, want: Infinity }])).toEqual([300]);
    expect(shareOut(90, [{ least: 140, want: Infinity }])).toEqual([140]);
  });
});
