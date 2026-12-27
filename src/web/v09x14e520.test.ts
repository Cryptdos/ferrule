import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E520: Check's sheets read their number apart from their name (as drafted). Found on 0.9.153: *4 Numbers*, one string.
const dlg = readFileSync(new URL("./components/ChecksDialog.svelte", import.meta.url), "utf8");

describe("v0.9 E520: a sheet's number faint before its name", () => {
  test("each sheet row has its number and its name apart", () => {
    expect(dlg).toContain('...(n ? { num: n, title: pg?.title ?? "" } : {})');
    expect(dlg).toContain('{#if by === "sheet"}<span class="snum">{x.num ?? ""}</span>{/if}<span class="name">{x.num ? x.title : x.name}</span>');
  });
  test("the number faint and fixed width, as the sheets' list has it", () => {
    expect(dlg).toMatch(/\.srow \.snum \{\s+flex: none;\s+min-width: 1\.5em;\s+text-align: right;\s+color: var\(--text-3\);/);
  });
});
