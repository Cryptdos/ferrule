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
  test("Parts: a grid since v0.9 E473, picked as the Table's and Equipment's grids pick, with no tick boxes", () => {
    const s = src("DevicesView.svelte");
    expect(s).toContain("<DataGrid bind:this={grid} groups={gridGroups}");
    expect(s).not.toContain('held(e, "list-tick")');
    // A strip's row opens its page: no device is picked for it.
    expect(s).toContain('const t = k.startsWith("strip:") ? [] : [k];');
  });
});
