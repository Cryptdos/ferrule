import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E475 (ruled 25 Dec 2026, 16:56, on mock-up 08): a list's column headings stay while its groups are folded, wherever
// the list is wide enough for its columns. Found on 0.9.145: drawn only while a group was open (`{#if shown.length}`).
const list = readFileSync(new URL("./components/DesignList.svelte", import.meta.url), "utf8");

describe("v0.9 E475: a list's headings stay while its groups are folded", () => {
  test("drawn whenever the list has groups, open or folded; not only while a row is shown", () => {
    expect(list).toContain("{#if groups.length}\n      <!-- Its columns named");
    expect(list).not.toContain("{#if shown.length}");
  });
  test("its box over the rows is there too, greyed while nothing's shown to tick", () => {
    expect(list).toContain("const allOn = shown.length > 0 && shown.every(ticked)");
    expect(list).toContain("disabled={!shown.length}");
    expect(list).toContain('title={shown.length ? tickAllTitle : "Open a group to tick its rows"}');
  });
  test("still only where the list is wide enough for a row to be one line", () => {
    expect(list).toContain("@container (min-width: 560px)");
    expect(list).toMatch(/\.colhead \{\n    display: none;\n  \}/);
  });
});
