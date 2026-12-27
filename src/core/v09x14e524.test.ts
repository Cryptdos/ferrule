import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { sharedNarrowing } from "./narrow";

// v0.9 E524: Parts' narrowing kept as more are picked (as drafted). Found on 0.9.153: a new pick cleared the chips, so
// R1-57's 2 poles were lost as R3-27 was picked with it.
const card = readFileSync(new URL("../web/components/PartDevice.svelte", import.meta.url), "utf8");

describe("v0.9 E524: each part's narrowing kept; several show it as they share it", () => {
  test("a new pick no longer clears the chips: each part's narrowing is kept by its key", () => {
    expect(card).not.toContain("filters = {};");
    expect(card).toContain("let narrowBy: Record<string, Record<string, string>> = $state({});");
    expect(card).toContain("for (const r of rows) next[r.key] = { ...(next[r.key] ?? {}), [key]: value };");
  });
  test("several picked: the value they agree on lit, none lit and (mixed) where they don't; one with none reads Any", () => {
    expect(sharedNarrowing([{ poles: "2" }, { poles: "2" }], "poles")).toEqual({ value: "2", mixed: false });
    expect(sharedNarrowing([{ poles: "2" }, {}], "poles")).toEqual({ value: "", mixed: true });
    expect(sharedNarrowing([{}, {}], "poles")).toEqual({ value: "", mixed: false });
    expect(card).toContain('{#if sh.mixed}<span class="mixed">(mixed)</span>{/if}');
  });
  test("mixed narrows nothing; its lead reads Narrow the list:", () => {
    expect(card).toContain("return !sh.mixed && !!sh.value && n.of(c.d) !== sh.value;");
    expect(card).toContain('<p class="lead">Narrow the list:</p>');
  });
});
