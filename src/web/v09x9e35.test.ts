import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E35: the Mounting list closes on a click beside it", () => {
  const ga = src("GaProps.svelte");
  test("its label is its word alone, tied to the list, so a click beside it in Properties doesn't reach the list", () => {
    expect(ga).toContain('<div class="field">\n        <label for="{uid}-mount">Mounting</label>');
    expect(ga).toContain('<select id="{uid}-mount" value={one.mount ?? ""}');
    // No label holds it: a label round it sent a click beside the word, off the list, to the list, opening it again.
    const labels = [...ga.matchAll(/<label\b[^>]*>([\s\S]*?)<\/label>/g)].map((m) => m[1]!);
    expect(labels.some((b) => b.includes("one.mount ?? \"\""))).toBe(false);
    expect(ga).toContain("const uid = $props.id();");
  });
  test("laid out as the labels around it: the word over the list, the list across", () => {
    expect(ga).toMatch(/\.field \{\s*display: flex;\s*flex-direction: column;\s*gap: 2px;\s*font-size: 12px;\s*\}/);
    expect(ga).toMatch(/\.field select \{\s*width: 100%;/);
    // The word only as wide as it is: a label stretched across its box would take a click beside it.
    expect(ga).toMatch(/\.field > label \{\s*align-self: flex-start;\s*\}/);
  });
});
