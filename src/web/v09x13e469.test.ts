import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E469 (ruled 25 Dec 2026, 15:27 and 16:56, on mock-up 08): every list grouped under headings opens with its groups
// folded, their counts showing, Expand all at its head; what's opened stays so while it's open; kinds alphabetical. P24.
const src = (f: string) => readFileSync(new URL(`./${f}`, import.meta.url), "utf8");
const comp = (f: string) => src(`components/${f}`);
const rules = readFileSync(new URL("../../docs/rules.md", import.meta.url), "utf8");

describe("v0.9 E469: every grouped list opens folded (P24)", () => {
  test("P24 is R54's, and R54 says P1 to P24", () => {
    expect(rules).toContain("**R54. Design follows its pattern, P1 to P24**");
    expect(rules).toContain("  - **P24.** Every list or grid grouped under headings opens with its groups folded, their counts showing, one button at its head to open or fold them all;");
  });
  test("the groups opened are kept, so every one starts folded, a new one too", () => {
    const o = src("opened.svelte.ts");
    expect(o).toContain("keys: string[] = $state([]);");
    expect(o).toContain("folded = (k: string): boolean => !this.keys.includes(k);");
    expect(o).toContain("allFolded = (ks: string[]): boolean => ks.length > 0 && ks.every((k) => !this.keys.includes(k));");
  });
  // Devices, Parts, the controller and Network are grids or boards of their own since v0.9 E705.
  test("each list keeps what's opened: Check, the Table, Schedules", () => {
    for (const [f, made] of [
      ["ChecksDialog.svelte", "const open = new Opened();"],
      ["TableView.svelte", "const open = new Opened();"],
      ["SchedGrid.svelte", "const open = new Opened();"],
    ] as const)
      expect(comp(f)).toContain(made);
  });
  test("Place parts' kinds the same, kept as those opened", () => {
    expect(comp("GroupedList.svelte")).toContain("const isFolded = (k: string) => !opened.includes(k);");
    expect(comp("PlacePartsDialog.svelte")).toContain("bind:opened noun=\"parts\"");
  });
  // The fold button since v0.9 E583, its name on hover: *Expand all* while they're folded, *Collapse all* once one's open.
  test("Expand all at each one's head, Collapse all once one's open", () => {
    for (const f of ["ChecksDialog.svelte", "TableView.svelte", "SchedGrid.svelte"]) expect(comp(f)).toMatch(/<FoldAllButton expands=\{[^}]*allFolded/);
    expect(comp("PlacePartsDialog.svelte")).toContain("<FoldAllButton expands={allF}");
    // A grid grouped by one of its columns (v0.9 E761), the same button.
    expect(comp("GroupBy.svelte")).toContain("<FoldAllButton expands={grid.anyShut()}");
    expect(comp("FoldAllButton.svelte")).toContain('const name = $derived(expands ? "Expand all" : "Collapse all");');
  });
  test("kinds in alphabetical order", () => {
    expect(comp("PlacePartsDialog.svelte")).toContain("sort((a, b) => kindPlural(a).localeCompare(kindPlural(b)))");
  });
});
