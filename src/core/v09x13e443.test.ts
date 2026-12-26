import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E443 (ruled 16:54, on mock-up 05): a steps bar (a block's size) shows the value it's on while it's dragged; it's
// set when it's let go, as before.
const grid = readFileSync(new URL("../web/components/PropGrid.svelte", import.meta.url), "utf8");

describe("v0.9 E443: the size bar shows the size while it's dragged", () => {
  test("its value follows the drag beside it and for a screen reader; it's set only when let go", () => {
    expect(grid).toContain("oninput={(ev) => (sliding = { id: r.id, at: Number(ev.currentTarget.value) })}");
    expect(grid).toContain('<span class="stepv">{sliding?.id === r.id ? (e.options[sliding.at]?.label ?? "") : r.mixed ? "(mixed)" : optionLabel(r)}</span>');
    expect(grid).toContain('aria-valuetext={sliding?.id === r.id ? (e.options[sliding.at]?.label ?? "") : r.mixed ? "(mixed)" : optionLabel(r)}');
    // Set on change, as now: the drag's steps never commit by themselves.
    expect(grid).toMatch(/onchange=\{\(ev\) => \{\s*sliding = null;\s*const o = e\.options\[Number\(ev\.currentTarget\.value\)\];\s*commit\(r, o\?\.value \?\? r\.value\);/);
  });
});
