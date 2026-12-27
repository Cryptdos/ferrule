import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E519: Check's *Show* is the grid's ↗ (as drafted). Found on 0.9.153: a button with its word on every finding.
const dlg = readFileSync(new URL("./components/ChecksDialog.svelte", import.meta.url), "utf8");
const rowAt = dlg.indexOf("{#snippet row(f: Finding)}");
const row = dlg.slice(rowAt, dlg.indexOf("{/snippet}", rowAt));

describe("v0.9 E519: each finding's ↗", () => {
  test("every Show is the ↗ the grid's rows have, its hover Show it", () => {
    expect(row).not.toContain(">Show</button");
    expect(row.match(/class="go"\n\s+title="Show it"/g)!.length).toBe(5);
    expect(dlg).toContain("li .go {");
  });
  test("one about several steps through them, 1 of 3 beside the ↗", () => {
    expect(row).toContain('title="Show it: {(at % f.ids.length) + 1} of {f.ids.length}"');
    expect(row).toContain('<span class="of">{(at % f.ids.length) + 1} of {f.ids.length}</span>');
    expect(row).not.toContain("Next (");
  });
});
