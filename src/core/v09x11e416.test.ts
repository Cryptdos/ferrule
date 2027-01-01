import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { CHECK_GROUP_NAMES } from "./checks";

/** v0.9 E416: Check's search, and its kinds as chips with counts. */
const dlg = readFileSync(new URL("../web/components/ChecksDialog.svelte", import.meta.url), "utf8");

describe("v0.9 E416: Check's search and its kinds", () => {
  test("a search at its head, by a tag, words or a sheet", () => {
    expect(dlg).toContain('placeholder="Find a tag, words or a sheet…"');
    // A sheet by its number, with or without the word; else the finding's words, its tags among them.
    expect(dlg).toContain("const sheet = /^(?:sheet\\s*)?(\\d+)$/.exec(t);");
    expect(dlg).toContain("if (sheet && sheetOf(f) === Number(sheet[1])) return true;");
    expect(dlg).toContain("return f.message.toLowerCase().includes(t);");
  });
  test("its eight kinds, their counts following the search and the level (P2): a list at its left since v0.9 E463", () => {
    expect(CHECK_GROUP_NAMES).toEqual(["Wiring", "Logic", "Numbering and tags", "Supplies and loads", "Devices", "Plant and controller", "Network", "Panel"]);
    expect(dlg).toContain("const leveled = $derived(kind === \"all\" ? searched : searched.filter((f) => f.level === kind));");
    expect(dlg).toContain("return CHECK_GROUP_NAMES.map((n) => ({ key: n, name: n, n: leveled.filter((f) => kindOf(f) === n).length }));");
    expect(dlg).toContain('<span class="name">All</span>');
    // One picked at a time; one that's emptied goes back to all, as a level does.
    expect(dlg).toContain("if (only && !side.some((x) => x.key === only && x.n > 0)) only = \"\";");
  });
  test("its levels as before, and what's left said", () => {
    for (const k of ['["error", "Errors"]', '["warning", "Warnings"]', '["info", "Info"]']) expect(dlg).toContain(k);
    expect(dlg).toContain("{#if kind !== \"all\" || only || q.trim()}<span class=\"showing\">Showing {findings.length} of {all.length}</span>{/if}");
    expect(dlg).toContain("Nothing found for “{q.trim()}”");
    // The headings by kind still fold, with their counts.
    // Folded as the window opens since v0.9 E469 (P24).
    // Severity first since v0.9 E518: the levels' headings fold.
    expect(dlg).toContain('<button class="fold" aria-expanded={!open.folded(l.key)} onclick={() => open.toggle(l.key)}>');
  });
});
