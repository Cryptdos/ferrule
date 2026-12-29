import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E679 (ruled 23:58, as on the board): a grid's tick box ticked or unticked by a click on it. Found: a click stored
// the other value and the browser put the box back as it was, so the next click stored it back unseen. Driven in a
// browser at the build, clicked twice then Spaced twice, the box and what's stored read each time: before it, the box
// unticked after a click that stored a tick; now it shows what's stored every time. (This repo's tests don't mount
// components.)
const g = readFileSync(new URL("./components/DataGrid.svelte", import.meta.url), "utf8");

describe("v0.9 E679: a tick box clicked", () => {
  test("the click is the span's, flipping what's stored; the box only shows it", () => {
    expect(g).toContain('<span class="tkat" class:off={!canEdit(l, c.key)} onclick={(e) => canEdit(l, c.key) && tickClick(e, l.i, ci)}');
    expect(g).toContain('<input type="checkbox" class="tk" checked={cell.tick} disabled={!canEdit(l, c.key)} tabindex="-1"');
    expect(g).not.toContain("onclick={(e) => tickClick(e, l.i, ci)} ondblclick={(e) => e.stopPropagation()} />");
  });
  test("the box takes no pointer, so the browser never ticks it itself", () => {
    expect(g).toContain(".tk {\n    margin: 0;\n    pointer-events: none;\n  }");
  });
  test("Space, Enter, F2 and a double-click work as E537 has them", () => {
    expect(g).toContain('if (e.key === " ") flipTick();');
    expect(g).toContain("if (tickAt()) return void flipTick();");
  });
});
