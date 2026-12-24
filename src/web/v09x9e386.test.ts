import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E386: a plain click in Parts' list replaces the pick", () => {
  const view = src("DevicesView.svelte");
  const pick = view.slice(view.indexOf("function pickRow("), view.indexOf("const tickedRows"));
  test("a plain click lets go of the ticks and opens that part's page, ticking it, as the plant list's does (E325)", () => {
    // Every row's ticked since v0.9 E397: a strip has none.
    expect(pick).toContain("editor.deviceTicks = [r.key];");
    expect(pick).toContain("editor.designPick = { plant: [], row: r.key };");
  });
  test("Ctrl and a click still adds or takes one; Shift and a click a range from the last", () => {
    expect(pick).toMatch(/held\(e, "list-tick"\)\) \{\s*tick\(r\.key, !ticked\(r\.key\)\);/);
    expect(pick).toContain('held(e, "list-range")');
    expect(pick).toContain("shownKeys.slice(Math.min(from, to), Math.max(from, to) + 1)");
  });
});
