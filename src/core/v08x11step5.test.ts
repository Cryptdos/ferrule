/** v0.8.x11 step 5: load figures (E281), the bottom bar in place of the hint box (E289). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { compile } from "./sim";
import { deviceFigureLines, loadFigureLines, supplyFigureLines } from "./supplyload";

const web = (p: string) => readFileSync(new URL(`../web/${p}`, import.meta.url), "utf8");

describe("E281: load figures", () => {
  test("no figure says Live: the first is what's drawn now, max names the other", () => {
    const src = readFileSync(new URL("./supplyload.ts", import.meta.url), "utf8");
    expect(src).not.toMatch(/`Live /);
    for (const f of [supplyFigureLines, deviceFigureLines, loadFigureLines]) expect(typeof f).toBe("function");
  });
  test("1.8 mm, regular, ink blue with a hairline of paper, no slab; over and no draw set in dark amber; the drawing's colours", () => {
    const canvas = web("components/Canvas.svelte");
    const rule = canvas.slice(canvas.indexOf("  .supplyload {"), canvas.indexOf("  .supplyload.over {"));
    expect(rule).toContain("font-size: 1.8px;");
    expect(rule).toContain("font-weight: 400;");
    expect(rule).toContain("fill: var(--sim-figure);");
    expect(rule).toContain("stroke: var(--paper);");
    expect(rule).not.toContain("var(--panel)");
    expect(canvas).toMatch(/\.supplyload\.nodraw \{\s*fill: var\(--sim-figure-warn\);/);
    expect(canvas).toMatch(/\.supplyload\.over \{\s*fill: var\(--sim-figure-warn\);\s*\}/);
    const drawing = web("drawing.css");
    expect(drawing).toContain("--sim-figure: #1d4f9c;");
    expect(drawing).toContain("--sim-figure-warn: #9a5800;");
  });
});

describe("E289: the bottom bar", () => {
  const view = web("components/EditorView.svelte");
  const canvas = web("components/Canvas.svelte");
  test("one line at the foot of the window, in every workbench: hints on the left, where you are on the right", () => {
    expect(view).toContain('<footer class="bottombar" aria-label="Status">');
    expect(view).toMatch(/grid-template-rows: auto 1fr auto;/);
    for (const t of ["{pickedCount} picked", "Pointer at {editor.bar.place}", "`Sheet ${editor.page.number} / ${sheetCount(editor.project)}`", "{editor.bar.zoom}", "{savedText}"]) expect(view).toContain(t);
  });
  test("the hints are read from the one table of keys, through the active canvas; the hint box is gone", () => {
    expect(canvas).toContain("keysFor(hintBench, hintContext)");
    expect(canvas).toContain("editor.bar = {");
    expect(canvas).not.toContain('class="hints"');
    expect(canvas).not.toContain("hintsRight");
  });
  test("nothing on the bar is a button; a toast sits just above it", () => {
    const bar = view.slice(view.indexOf('<footer class="bottombar"'), view.indexOf("</footer>"));
    expect(bar).not.toContain("<button");
    expect(view.indexOf("</main>")).toBeLessThan(view.indexOf('<footer class="bottombar"'));
    expect(view.indexOf('<div class="toast"')).toBeLessThan(view.indexOf("</main>"));
  });
  test("a save is timed for the bar", () => {
    expect(web("editor.svelte.ts")).toContain("this.savedAt = Date.now();");
  });
  test("KS-01 still simulates with its figures", () => {
    const { project } = buildKs01(null);
    expect(() => compile(project)).not.toThrow();
  });
});
