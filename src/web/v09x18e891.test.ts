/** v0.9 E891: parts with nothing in common say so in a line, and *Nothing matches* is only ever said of a search. */
import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("a pick with nothing in common (v0.9 E891)", () => {
  it("has a line and no empty list", () => {
    expect(src("Props.svelte")).toContain("{#if sel.length > 1 && manyRows.length}");
    expect(src("Props.svelte")).toContain("These parts have no settings in common.");
  });
  it("says Nothing matches only where something's been searched for", () => expect(src("PropGrid.svelte")).toContain('{words.trim() ? "Nothing matches." : "Nothing to set here."}'));
});
