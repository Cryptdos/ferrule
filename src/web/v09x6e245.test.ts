/** v0.9.x6 PR 3: on a layout, a strip's name on a plate, and a tag in the middle of its box (E245). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const layer = readFileSync(new URL("./components/GaLayer.svelte", import.meta.url), "utf8");
const pack = readFileSync(new URL("./components/PackPrint.svelte", import.meta.url), "utf8");

describe("v0.9 E245: names on a layout", () => {
  test("every device's tag is centred on its capitals, not the font's middle line", () => {
    // What's left by the font's line is a door part's legend, a plate's words and a rail's number, sized and placed their own way.
    const tags = layer.split("\n").filter((l) => /<text class="tag( halo)?"/.test(l) && l.includes("text-anchor=\"middle\""));
    expect(tags.filter((l) => l.includes("onCaps(")).length).toBeGreaterThanOrEqual(6);
    for (const l of tags.filter((x) => x.includes('dominant-baseline="central"'))) expect(l).toMatch(/sp\.textMm|lsz\[/);
    expect(layer).toContain("y={onCaps(y + fit.h / 2, fit.size)}");
  });
  test("inside its box at 1.8 mm, nothing's knocked out round it", () => {
    expect(layer).toContain("halo: size < SMALLEST && !insideAt(");
  });
  test("a strip's name is on a plate over the strips, on its first bracket where it shows it there (v0.9 E405), and it has no tag across its terminals", () => {
    expect(layer).toContain('<rect class="stripplate"');
    expect(layer).toContain('pieces.findIndex((q) => q.kind === "clamp")');
    // Nor a shelf, its name on its lip (v0.9 E931).
    expect(layer).toMatch(/\{#if !sp\?\.length && !isShelf\(it\)\}\s*<text\s+class="tag"/);
    expect(layer.indexOf('class="stripplate"')).toBeGreaterThan(layer.indexOf('class="stripend"') === -1 ? 0 : layer.indexOf('class="stripend"'));
  });
  test("the pack's numbers the same", () => {
    const nos = pack.match(/<text class="no"[^\n]*/g) ?? [];
    expect(nos.length).toBeGreaterThan(1);
    for (const l of nos) expect(l).toContain("CAP_HEIGHT");
  });
});
