// v0.9 E413 (3 of 4): the pack's strip picture from the one geometry, with the strip's tag; its pick list by setup.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const web = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E413: the pack draws the one geometry", () => {
  test("to scale both ways, in its band along the page's foot; a piece to come outlined", () => {
    const pp = web("PackPrint.svelte");
    expect(pp).toContain("{#each q.shapes as s, n (n)}{@render pshape(s, sp.k, q.at)}{/each}");
    expect(pp).toContain("const k = Math.min(4, (STRIP_PIC.w - STRIP_TAG) / total, bandH / tall)");
    // Under the fitting list's two columns since v0.9 E578, as tall as the core pages it (taller where the list left room, before).
    expect(pp).toContain("return { y: STRIP_PAGE.pic.foot - STRIP_BAND, h: STRIP_BAND };");
    expect(pp).toContain('{#if at === "later"}');
  });
  test("its tag at its picture's left, pointing up, as on the layouts; its pick list's colours in its words", () => {
    const pp = web("PackPrint.svelte");
    // Pointing down where the strip's turned on its rail since v0.9 E479; every strip's saying field since v0.9 E581,
    // the plain up arrow of one with no field terminal gone.
    expect(pp).toContain("{#if st.turned}\n          <!-- Turned (v0.9 E479): pointing down to its field side");
    expect(pp).toContain('<text class="sp-field"');
    expect(pp).not.toContain('<polygon class="sp-up"');
    expect(pp).not.toContain(">Colour</text>");
  });
});
