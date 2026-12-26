/** v0.9.x8 PR 2: several picked, listed on the page (E364). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const read = (f: string) => readFileSync(`src/web/components/${f}`, "utf8");

describe("v0.9 E364", () => {
  test("the plant page for several: What they share, then Picked, a row each", () => {
    const page = read("PlantPage.svelte");
    expect(page.indexOf("<ManyPlantProps {editor} {many} />")).toBeLessThan(page.indexOf("<PickedCard"));
    const c = read("PickedCard.svelte");
    // Its tick box lets it go; its tag and description in place; its system only where they come from more than one.
    // On the one Picked card since v0.9 E383: its rows, boxes and clicks the card's, its cells the plant's.
    const t = read("PickedTable.svelte");
    expect(c).toContain("onuntick={untick}");
    expect(t).toContain("onchange={() => onuntick(r.key)}");
    expect(c).toContain("updatePlant(q, p.id, { tag: e.currentTarget.value })");
    expect(c).toContain("updatePlant(q, p.id, { description: e.currentTarget.value })");
    expect(c).toContain('...(systems.size > 1 ? ["System"] : [])');
    // Its device, its badges, Check's mark, and its buttons; a click away from its fields opens its page.
    expect(c).toContain("giveDevice(p.id, e.currentTarget.value)");
    expect(c).toContain("<TypeBadge type={k} />");
    expect(t).toContain('if ((e.target as HTMLElement).closest("input, select, button, label")) return;');
    // Its buttons work in place since v0.9 E385: Set up over the page, Terminals folded open under its row.
    expect(c).toContain("onclick={() => onsetup(id)}");
    expect(c).toContain("onclick={() => fold(id)}");
  });
  test("Parts with several picked: one device given to them all at its right (v0.9 E473; a row each before)", () => {
    expect(read("PartPage.svelte")).toMatch(/\{#if several\.length > 1\}[\s\S]*?<PartDevice \{editor\} keys=\{several\.map\(\(r\) => r\.key\)\} \/>/);
  });
});
