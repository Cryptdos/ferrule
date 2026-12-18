/** v0.9 E145 (a tile's controls on its bar), E146 (a window held to the screen), E147 (Supplies' Name), E149 (the interface's font). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { EDGES, LEAST, sizedBy } from "./sizing";
import { FONTS, fontFamily, OWN_FONT } from "./uifont";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const screen = { w: 1400, h: 800 };

describe("v0.9 E146: a window stops at the screen's edge, and is no smaller than 500 × 300", () => {
  test("dragged far past any side it stops at the screen, the other side where it was", () => {
    const from = { x: 200, y: 100, w: 700, h: 400 };
    expect(sizedBy("se", from, 5000, 5000, screen)).toEqual({ x: 200, y: 100, w: 1200, h: 700 });
    expect(sizedBy("nw", from, -5000, -5000, screen)).toEqual({ x: 0, y: 0, w: 900, h: 500 });
    expect(sizedBy("e", from, 5000, 5000, screen)).toEqual({ x: 200, y: 100, w: 1200, h: 400 });
    expect(sizedBy("n", from, 50, 50, screen)).toEqual({ x: 200, y: 150, w: 700, h: 350 });
  });
  test("one moved partly off the screen comes onto it, whichever side is dragged (it stayed off before)", () => {
    // Moved 600 px past the right edge and 100 px below the foot, then its left edge dragged 100 px left: its right was left at 2000.
    const off = { x: 600, y: 100, w: 1400, h: 800 };
    expect(sizedBy("w", off, -100, 0, screen)).toEqual({ x: 500, y: 100, w: 900, h: 800 });
    for (const edge of EDGES)
      for (const at of [off, { x: -300, y: 0, w: 700, h: 400 }, { x: 1280, y: 760, w: 700, h: 400 }])
        for (const d of [-2000, -10, 0, 10, 2000]) {
          const r = sizedBy(edge, at, d, d, screen);
          if (/[ew]/.test(edge)) expect([r.x >= 0, r.x + r.w <= screen.w, r.w >= LEAST.w]).toEqual([true, true, true]);
          if (/[ns]/.test(edge)) expect([r.y >= 0, r.y + r.h <= screen.h, r.h >= LEAST.h]).toEqual([true, true, true]);
        }
  });
  test("pushed in it stops at 500 × 300", () => {
    expect(sizedBy("se", { x: 10, y: 10, w: 800, h: 600 }, -5000, -5000, screen)).toEqual({ x: 10, y: 10, w: 500, h: 300 });
    expect(sizedBy("nw", { x: 10, y: 10, w: 800, h: 600 }, 5000, 5000, screen)).toEqual({ x: 310, y: 310, w: 500, h: 300 });
  });
});

test("v0.9 E145: a tile's buttons are on its bar where there's room, in its ··· where there isn't; a middle click closes it", () => {
  const t = read("components/Tiles.svelte");
  expect(t).toContain("const room = $derived(barW > 0 && barW >= nameW + ICONS);");
  expect(t).toContain("if (e.button === 1) close();");
  // Both are made from one list, so they can't differ.
  expect(t.match(/\{#each controls as c/g)?.length).toBe(2);
  expect(t).toContain('if (node.kind === "leaf" && !last) editor.closeTile(node.id);');
});

test("v0.9 E147: the Supplies window's Name column has a width of its own", () => {
  const s = read("components/SuppliesDialog.svelte");
  expect(s).toMatch(/col\.c-name,\s*col\.c-tag \{\s*width: 5\.5em;/);
});

test("v0.9 E149: the interface's font is one of a few faces, Ferrule's own to start and for anything else; a drawing's isn't touched", () => {
  expect(fontFamily("")).toBe(OWN_FONT);
  expect(fontFamily("Verdana")).toBe(`"Verdana", ${OWN_FONT}`);
  expect(fontFamily('x"; color: red')).toBe(OWN_FONT);
  expect(FONTS.length).toBe(5);
  const css = read("style.css");
  expect(css).toContain("font-family: var(--ui-font, system-ui");
  expect(css).toContain('--drawing-font: "osifont", Arial, sans-serif;');
});
