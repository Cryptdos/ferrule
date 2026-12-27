/** v0.9.x14 PR 6: Terminal blocks' hint without its 35 mm² sentence (v0.9 E541, as drafted). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const w = readFileSync(new URL("./components/PanelWindow.svelte", import.meta.url), "utf8");

describe("v0.9 E541: the hint without its 35 mm² sentence", () => {
  test("that sentence goes; the rest of the hint stays", () => {
    expect(w).not.toContain("Above 35 mm² the wire goes to its breaker");
    expect(w).toContain('<p class="hint">Sizes are 2.5 to 35 mm²: a block takes its size ferruled, a bare wire usually a size up. A figure you\'ve typed is bold; empty, it\'s Ferrule\'s again.</p>');
  });
});
