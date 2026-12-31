/** v0.9 E325: several picked by tick boxes, in every list. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

// Equipment's and Devices' tick boxes went with their lists (v0.9 E705, E811): picked as a spreadsheet picks.
describe("E325: several picked, Ctrl and Shift as any Windows list", () => {
  test("Parts: a grid since v0.9 E473, picked as the Table's and Equipment's grids pick, with no tick boxes", () => {
    const s = src("DevicesView.svelte");
    expect(s).toContain("<DataGrid bind:this={gridOf} groups={gridGroups}");
    expect(s).not.toContain('held(e, "list-tick")');
    // A strip's row opens its page: no device is picked for it.
    expect(s).toContain('const t = k.startsWith("strip:") ? [] : [k];');
  });
});
