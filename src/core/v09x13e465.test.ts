import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E465 (ruled 25 Dec 2026, 17:00, on mock-up 12): the Table's head has no plant drop-down; the search finds a plant by
// its tag, as it did.
const tv = readFileSync(new URL("../web/components/TableView.svelte", import.meta.url), "utf8");

describe("v0.9 E465: the Table's head, no plant drop-down", () => {
  test("no drop-down of every plant by its tag, nor what it filtered by", () => {
    expect(tv).not.toContain('aria-label="Plant"');
    expect(tv).not.toContain("All plant");
    expect(tv).not.toContain("let plant = $state(");
    expect(tv).not.toContain("plantId");
  });
  test("the search kept: a plant found by its tag, its views by theirs, a label by its fields as they read", () => {
    expect(tv).toContain('<input bind:value={text} placeholder="Search tag, type or label" aria-label="Search tag, type or label" />');
    expect(tv).toContain("return rows.filter((r) => !t || `${r.tag} ${r.type} ${r.shown}`.toLowerCase().includes(t));");
    expect(tv).toContain('shown: t.kind === "el" ? resolveFields(t.el.label, editor.project) : ""');
  });
});
