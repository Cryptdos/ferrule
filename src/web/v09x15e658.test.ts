import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E658 (ruled 28 Dec 2026, 23:58, as on the board; with v0.9 E557's menu): a property copied as its name and its
// value. Found: Copy took its value alone (10.10.10.2 - 20), not the pair as it reads.
const pg = readFileSync(new URL("./components/PropGrid.svelte", import.meta.url), "utf8");

describe("v0.9 E658: Copy as name and value, Copy value alone", () => {
  test("Copy takes the pair as it reads: its name, a colon, its value", () => {
    expect(pg).toContain("const pair = text ? `${r.label}: ${text}` : \"\";");
    expect(pg).toContain('{ label: "Copy", run: () => void copyText(pair), off: !text, title: text ? `Copy “${pair}”`');
  });
  test("Copy value under it takes the value alone, for pasting into another property", () => {
    expect(pg.indexOf('{ label: "Copy", run:')).toBeLessThan(pg.indexOf('{ label: "Copy value", run:'));
    expect(pg).toContain('{ label: "Copy value", run: () => void copyText(text), off: !text, title: text ? `Copy “${text}” alone` : "Nothing to copy" },');
  });
  test("every property grid's, Paste and Reset after them as before", () => {
    expect(pg).toContain('if (pastedValue(r, "") !== null) out.push({ label: "Paste"');
    expect(pg).toContain('if (resettable(r)) out.push({ label: "Reset"');
  });
});
