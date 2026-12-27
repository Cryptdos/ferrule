import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E462: the Terminals window's rails grouped by where they are (ruled 16:54, on mock-up 05). Found on 0.9.145: one
// list, *Rail 1 · Backplate C2 · 81 mm free*, rails of every surface mixed, many Rail 1s, a blank line among them.
const win = readFileSync(new URL("./components/TerminalsWindow.svelte", import.meta.url), "utf8");

describe("v0.9 E462: the rails grouped by where they are", () => {
  test("under each surface's name, each rail by its number and the room left on it, in the sheet's order", () => {
    expect(win).toContain("name: surfaceName(project, pg) || pg.title,");
    // The room worked out once since v0.9 E544, for the list's words and the bar's (*Backplate C1, Rail 1 • 20 mm free*).
    expect(win).toContain("const room = Math.round(v.free.reduce((a, f) => a + f.to - f.from, 0));");
    expect(win).toContain("label: `Rail ${railNumber(pg, r)} · ${room} mm free`");
    expect(win).toContain(".sort((a, b) => a.n - b.n),");
    // Both lists, the head's and the empty window's, grouped.
    expect(win.match(/\{#each railGroups as g \(g\.name\)\}<optgroup label=\{g\.name\}>/g)).toHaveLength(2);
    expect(win).not.toContain("railTitle(project, pg, r)");
  });
});
