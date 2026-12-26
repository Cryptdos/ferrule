/** v0.9 E410: Panel draws a rail's strips and slides them (ruled 10:11), as `v2-panel.png` draws it. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { KEYS, keysFor } from "./keys";

const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const canvas = src("./components/Canvas.svelte");
const layer = src("./components/GaLayer.svelte");
const props = src("./components/GaProps.svelte");
const view = src("./components/EditorView.svelte");

describe("v0.9 E410: a strip picked on its rail", () => {
  test("picked under the parts drawn over it, over its rail; slid along it, one edit on release", () => {
    expect(canvas).toContain('const UNDER_STRIPS = new Set(["label", "trunking", "rail", "earthbar", "assembly", "detail"]);');
    expect(canvas).toContain('kind: "stripslide"');
    expect(canvas).toContain("editor.apply((p) => slideStrip(p, editor.pageId, g.rail, g.strip, to));");
    // Along its rail only, 5 mm steps (1 mm with Ctrl), kept on the rail.
    // Its step read once since v0.9 E461, as the drag can go onto another rail or off.
    expect(canvas).toContain("const d = snapMm(g.upright ? mm[1] - g.start[1] : mm[0] - g.start[0], fine);");
    expect(canvas).toContain("g.at = Math.round(Math.max(0, Math.min(g.max, g.at0 + d)) * 10) / 10;");
  });
  test("a double-click opens it in the Terminals window, on it; it's outlined when picked", () => {
    expect(canvas).toContain("if (sp) return editor.openStrips(page.id, sp.rail.id, sp.rs.strip);");
    expect(canvas).toContain("{#each stripsPicked as s (s.id)}");
  });
  test("drawn where it's going while slid; hatched red over a part, on the canvas only", () => {
    expect(layer).toContain("const p = preview?.get(it.id);");
    expect(layer).toContain("if (!screen) return [];");
    expect(layer).toContain("for (const o of stripClear(project, ps).over)");
    expect(layer).toMatch(/\.stripover \{\s*fill: url\(#ga-over\);\s*stroke: var\(--error\);/);
  });
  test("its Properties: the property grid, with Terminals… on the strip", () => {
    expect(props).toContain("<PropGrid rows={placedStripRows(editor.project, ps)}");
    expect(props).toContain("applyPlacedStripRow(p, ip.id, ps.rail.id, ps.rs.strip, id, v)");
    expect(props).toContain("editor.openStrips(ip.id, ps.rail.id, ps.rs.strip)");
  });
  test("arrows nudge it along its rail, a run of presses one undo", () => {
    expect(view).toContain("editor.apply((p) => slideStrip(p, gaPage.id, rail, strip, to), { merge: `nudge:${nudgeRun}:${gaPage.id}:${id}` });");
  });
  test("the keys say it: drag to slide, double-click for Terminals, arrows to nudge", () => {
    const rows = keysFor("layout", ["layout-strip"]).map((r) => r.id);
    expect(rows).toEqual(expect.arrayContaining(["strip-slide", "dbl-strip", "nudge", "nudge-big"]));
    expect(KEYS.find((r) => r.id === "dbl-strip")?.does).toBe("open it in the Terminals window");
  });
});
