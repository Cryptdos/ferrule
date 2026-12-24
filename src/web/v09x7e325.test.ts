/** v0.9 E325: several picked by tick boxes, in every list. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("E325: tick boxes, Ctrl and Shift as any Windows list", () => {
  test("the plant list: a box a row and a group; Ctrl ticks one, Shift a range, a plain click picks one", () => {
    const s = src("PlantList.svelte");
    // Its boxes the parent list's since v0.9 E383; a plant's ticked where it's picked.
    expect(s.includes("const on = editor.designPick.plant.includes(p.id);")).toBe(true);
    expect(src("DesignList.svelte").includes('<input type="checkbox" class="tk" tabindex="-1" checked={r.ticked}')).toBe(true);
    expect(src("DesignList.svelte").includes('<input type="checkbox" class="gtk"')).toBe(true);
    expect(s.includes('if (held(e, "list-tick")) tick(id);')).toBe(true);
    expect(s.includes('else if (held(e, "list-range")) range(id);')).toBe(true);
    expect(s.includes('held(e, "select-add")')).toBe(false);
    expect(s.includes("const span = shownIds.slice(Math.min(from, to), Math.max(from, to) + 1);")).toBe(true);
  });
  test("Parts: its rows' Ctrl and Shift as the plant list's (a strip's row, back with v0.9 E411, is never ticked)", () => {
    const s = src("DevicesView.svelte");
    expect(s.includes('if (e && held(e, "list-tick"))')).toBe(true);
    expect(s.includes('if (e && held(e, "list-range"))')).toBe(true);
    // A strip's row (gone with v0.9 E397, back with E411) opens its page, Ctrl and Shift or not: no device is picked for it.
    expect(s.indexOf('if (key.startsWith("strip:")) {')).toBeLessThan(s.indexOf('if (e && held(e, "list-tick"))'));
  });
});
