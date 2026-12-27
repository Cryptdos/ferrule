// v0.9 E413 (2 of 4): a layout draws the one geometry, a strip's tag (B), and its gaps measured where they're placed.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const web = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E413: a layout draws the one geometry", () => {
  test("at its scale, its middle and its markers' words left out; no run outlined apart; on an upright rail turned a quarter clockwise", () => {
    const ga = web("GaLayer.svelte");
    expect(ga).toContain("stripPieceShapes(project, ps!, p, { middle: false, text: false })");
    expect(ga).toContain("translate(${x + w / 2} ${y + a}) scale(${k}) rotate(90)");
    expect(ga).toContain("rotate(90 ${cx} ${cy})");
    expect(ga).not.toContain("runsOf(sp)");
    // No line thinner than a print shows; earth stripes the layout's own, in the piece's mm.
    expect(ga).toContain("const thin = (screen ? screen * 0.5 : 0.025) / k");
    expect(ga).toContain('id="ga-gnye-mm"');
  });
  test("a strip's tag: its name and field in one tag pointing to its field side, level; every strip's since v0.9 E581 (its name alone and the plain arrow to its up before, with no field terminal)", () => {
    const ga = web("GaLayer.svelte");
    expect(ga).toContain("function stripTag(it: GaItem)");
    expect(ga).toContain('<polygon class="stripplate" points={q.points} />');
    expect(ga).toContain('<text class="fieldword" x={q.cx} y={onCaps(fieldY, q.small)} font-size={q.small} text-anchor="middle">field</text>');
    // The tag stands for the arrow on every strip; the arrow's left for a device on a rail (on an upright rail its up to its right).
    expect(ga).toContain("{#if ps && stripTag(it)}");
    expect(ga).not.toContain("stripHasField(");
    expect(ga).toContain("{:else if ps && it.upright}");
    expect(ga).not.toContain("function stripPlate(");
  });
  test("a dimension's ends snap to a strip's runs on the canvas, and are read back from them", () => {
    const c = web("Canvas.svelte");
    expect(c).toContain("...stripRuns(editor.project, on).map((it) => ({ it, own: true, back: false }))");
  });
});
