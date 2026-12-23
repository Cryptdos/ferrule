/** v0.9 E322: New plant's Throw away and Done once, at the fly-out's foot. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const s = readFileSync(new URL("./components/NewPlant.svelte", import.meta.url), "utf8");

describe("E322: the pair at the fly-out's foot only", () => {
  test("rendered once, as the fly-out's foot; the page's head keeps its title and line", () => {
    expect(s.match(/\{@render buttons\(\)\}/g) ?? []).toHaveLength(0);
    expect(s).toContain("foot={buttons}");
    expect(s).toContain('<strong class="pt-tag">New plant</strong>');
    expect(s).toContain(' · pick where it starts from"}</span>');
  });
  test("Done, greyed, says why", () => {
    expect(s).toContain('<button class="primary" disabled={!plant} onclick={done} title={plant ? "Add it to the list, picked" : "Pick where it starts from first"}>Done</button>');
  });
});
