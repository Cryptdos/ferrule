/**
 * v0.9.x14 PR 6: the picture's scales in its row of view buttons (v0.9 E549, as drafted). Found on 0.9.153: at the foot.
 * *2:1* and *4:1* went with v0.9 E903: the wheel and a drag, *Fit* alone left.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const win = readFileSync(new URL("./components/TerminalsWindow.svelte", import.meta.url), "utf8");

describe("v0.9 E549: the picture's scales in its row", () => {
  test("Fit at the end of the picture's row, after 3D, a gap between; gone from the foot", () => {
    const row = win.slice(win.indexOf('<div class="rh">'), win.indexOf('<div class="rv"'));
    const foot = win.slice(win.indexOf('<footer class="status">'), win.indexOf("</footer>"));
    expect(row).toContain("onclick={() => (zoom = 0)}");
    expect(row).not.toMatch(/"[24]:1"/);
    expect(row.indexOf('<span class="zoom"')).toBeGreaterThan(row.indexOf(">3D</button>"));
    expect(row.indexOf('<span class="zoom"')).toBeGreaterThan(row.indexOf("Open the panel in 3D"));
    expect(foot).not.toContain("zoom");
    expect(win).toContain(".rh .zoom {\n    margin-left: 10px;");
  });
});
