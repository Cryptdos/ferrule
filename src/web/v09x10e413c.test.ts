// v0.9 E413 (3 of 4): the pack's strip picture from the one geometry, with the strip's tag; its pick list by setup.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const web = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E413: the pack draws the one geometry", () => {
  test("to scale both ways, its band taller where the list leaves room; a piece to come outlined", () => {
    const pp = web("PackPrint.svelte");
    expect(pp).toContain("{#each q.shapes as s, n (n)}{@render pshape(s, sp.k, q.at)}{/each}");
    expect(pp).toContain("const k = Math.min(4, (STRIP_PIC.w - STRIP_TAG) / total, bandH / tall)");
    expect(pp).toContain("const h = Math.min(44, Math.max(STRIP_PIC.h, foot - listEnd - 10))");
    expect(pp).toContain('{#if at === "later"}');
  });
  test("its tag at its picture's left, pointing up, as on the layouts; its pick list's colours in its words", () => {
    const pp = web("PackPrint.svelte");
    // Pointing down where the strip's turned on its rail since v0.9 E479.
    expect(pp).toContain("{#if st.field && st.turned}");
    expect(pp).toContain("{:else if st.field}");
    expect(pp).toContain('<text class="sp-field"');
    expect(pp).toContain('<polygon class="sp-up"');
    expect(pp).not.toContain(">Colour</text>");
  });
});
