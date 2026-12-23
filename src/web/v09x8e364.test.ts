/** v0.9.x8 PR 2: several picked, listed on the page (E364). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const read = (f: string) => readFileSync(`src/web/components/${f}`, "utf8");

describe("v0.9 E364", () => {
  test("the plant page for several: What they share, then Picked, a row each", () => {
    const page = read("PlantPage.svelte");
    expect(page.indexOf("<ManyPlantProps {editor} {many} />")).toBeLessThan(page.indexOf("<PickedCard {editor} {many} />"));
    const c = read("PickedCard.svelte");
    // Its tick box lets it go; its tag and description in place; its system only where they come from more than one.
    expect(c).toContain("onchange={() => untick(p.id)}");
    expect(c).toContain("updatePlant(q, p.id, { tag: e.currentTarget.value })");
    expect(c).toContain("updatePlant(q, p.id, { description: e.currentTarget.value })");
    expect(c).toContain("{#if systems.size > 1}<th>System</th>{/if}");
    // Its device, its badges, Check's mark, and its buttons; a click away from its fields opens its page.
    expect(c).toContain("giveDevice(p.id, e.currentTarget.value)");
    expect(c).toContain("<TypeBadge type={k} />");
    expect(c).toContain('if ((e.target as HTMLElement).closest("input, select, button, label")) return;');
    expect(c).toContain("(editor.setUpAsk = p.id)");
    expect(c).toContain("(editor.termsAsk = p.id)");
  });
  test("Parts the same with several ticked", () => {
    expect(read("PartPage.svelte")).toMatch(/\{#if editor\.deviceTicks\.length > 1\}[\s\S]*?<PartsPicked \{editor\} \/>/);
    expect(read("PartsPicked.svelte")).toContain("setDevices(p, [r.key], e.currentTarget.value || null)");
  });
});
