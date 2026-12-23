import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E387: the badges' cell on a Picked card stays a table cell", () => {
  test("the cell a table cell, the badges in a box inside it, keeping their spacing", () => {
    const card = src("PickedCard.svelte");
    expect(card).toContain('<td><span class="badges">{#each kinds(p) as k (k)}<TypeBadge type={k} />{/each}</span></td>');
    expect(card).not.toContain('<td class="badges">');
    expect(card).toMatch(/\.badges \{\s*display: inline-flex;\s*gap: 3px;/);
  });
});
