/** v0.9.x10 PR 4: E400's window aligned with `v2-loose-b3.png` (asked in chat, 13:21; ruled 13:10, 13:21 and 14:04). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const win = readFileSync(new URL("./components/TerminalsWindow.svelte", import.meta.url), "utf8");
const rail = readFileSync(new URL("./components/TermRail.svelte", import.meta.url), "utf8");

describe("the Terminals window as v2-loose-b3.png lays it out", () => {
  test("the page the full height; the rail's pane and its fold under the numbers list and the table (13:10, 13:21)", () => {
    expect(win).toContain('<div class="lower">');
    expect(win.indexOf('<div class="lower">')).toBeLessThan(win.indexOf('<section class="railpane">'));
    expect(win).toMatch(/\.body > \.page \{\s*grid-column: -2 \/ -1;\s*grid-row: 1 \/ span 2;/);
    expect(win).toMatch(/\.lower \{\s*grid-column: 1 \/ -2;\s*grid-row: 2;/);
  });
  test("E400: a run of numbers dropped on the foot row, a block each; the + menu's default by its setup", () => {
    expect(win).toContain("blocksForNumbers(p, at().page, at().rail, strip, ids)");
    expect(win).toContain("drop a run of numbers here: a block each, copies of the last");
    expect(win).toContain("Insert the strip's default · {d ? defaultSaid(d) : \"\"}");
  });
  test("E400: a gap's length typed on its dimension on the rail, as in its row", () => {
    expect(rail).toContain('class="gapdim"');
    expect(rail).toContain("ongap?.(id, e.clientX, e.clientY)");
    expect(win).toContain("setStripGap(p, at().page, at().rail, strip, g.key, len)");
  });
});
