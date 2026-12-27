import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { STRIP_PAGE, stripSteps } from "./buildpack";
import type { Project } from "./model";
import { PIC_RAIL, picLayout, railWords } from "./strippic";
import { placedStrips } from "./strips";

// v0.9 E572 (ruled 27 Dec 2026, 08:43, as last drafted): the rail drawn behind the strip, to the picture's scale and
// outlined, so it reads in black and white, a short stretch of it either side; at its left a break, the rest of it not
// drawn, and from there an arrow to the strip's first piece with its distance written, not to scale: *227 mm from the
// rail's left end*. The grey bar under the strip goes; the first end bracket's line says it (E576). Found on a print in
// black and white: a grey bar under the strip, nothing to say where on its rail it goes.
const ks = buildKs01(null).project as Project;
const step = (s: string) => stripSteps(ks, placedStrips(ks).find((q) => q.rs.strip === s)!)[0]!;
const lay = (s: string) => picLayout(step(s), STRIP_PAGE.pic);
const pp = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");

describe("v0.9 E572: where the strip goes on its rail, the rail drawn, the strip's place on it said", () => {
  test("its place on its rail: X22 24 mm from the rail's left end, to the rail's right end; X19 10 mm in, the rail going on", () => {
    expect(step("X22").rail).toMatchObject({ start: 24, from: 24, upright: false });
    const x22 = lay("X22").rail!;
    expect(x22.words).toEqual(["24 mm from", "the rail's left end"]);
    expect([x22.breakLeft, x22.breakRight]).toEqual([true, false]);
    const x19 = lay("X19").rail!;
    expect(x19.words).toEqual(["10 mm from", "the rail's left end"]);
    expect([x19.breakLeft, x19.breakRight]).toEqual([true, true]);
    // As the first end bracket's line says it (v0.9 E576).
    expect(step("X22").lines[0]!.do[0]).toBe("Clip it on 24 mm from the rail's left end");
  });
  test("drawn to the picture's scale, 35 mm across; its left stretch long enough for its words; the arrow to the first piece", () => {
    const l = lay("X22");
    const r = l.rail!;
    expect(r.across).toBeCloseTo(PIC_RAIL.across * l.k, 6);
    expect(r.to).toBe(l.xs[0]);
    expect(r.x0).toBeLessThan(r.to - PIC_RAIL.least + 0.01);
    expect(r.x1).toBeCloseTo(l.xs[0]! + l.w + PIC_RAIL.right, 6);
    // At the rail's end, nothing to measure; upright, from its top.
    expect(railWords({ from: 0, upright: false })).toEqual(["At", "the rail's left end"]);
    expect(railWords({ from: 120, upright: true })).toEqual(["120 mm from", "the rail's top"]);
  });
  test("drawn behind the strip, outlined, broken at its left; the grey bar under the strip gone", () => {
    expect(pp).not.toContain('class="sp-rail"');
    expect(pp).toContain('<path class="sp-railbody" d={railBody(r, top, mid, foot)} />');
    expect(pp).toContain('<polyline class="sp-railbreak" points={zig(r.x0)} />');
    expect(pp).toContain('<line class="sp-railarrow"');
    // Before the pieces, so they're over it.
    expect(pp.indexOf('class="sp-railbody"')).toBeLessThan(pp.indexOf('<g class="sp-shapes"'));
  });
});
