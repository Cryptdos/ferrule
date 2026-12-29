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
    expect(rules).toContain("  - **P24.** Every list grouped under headings opens with its groups folded, their counts showing, *Expand all* at its head;");
  });
  test("the groups opened are kept, so every one starts folded, a new one too", () => {
    const o = src("opened.svelte.ts");
    expect(o).toContain("keys: string[] = $state([]);");
    expect(o).toContain("folded = (k: string): boolean => !this.keys.includes(k);");
    expect(o).toContain("allFolded = (ks: string[]): boolean => ks.length > 0 && ks.every((k) => !this.keys.includes(k));");
  });
  test("each list keeps what's opened: Devices, Parts, the controller, Network, Check, the Table, Schedules", () => {
    for (const [f, made] of [
      ["DevicesWindow.svelte", "const open = new Opened();"],
      ["DevicesView.svelte", "const open = new Opened();"],
      ["ControllerView.svelte", "const ctrlOpen = new Opened();"],
      // Network has no list since v0.9 E648: *To add*'s groups start folded as each first appears, a search opening them.
      ["NetworkView.svelte", "const gridOpen = new Opened();"],
      ["ChecksDialog.svelte", "const open = new Opened();"],
      ["TableView.svelte", "const open = new Opened();"],
      ["SchedGrid.svelte", "const open = new Opened();"],
    ] as const)
      expect(comp(f)).toContain(made);
  });
  test("Equipment's systems and Place parts' kinds the same, kept as those opened", () => {
    expect(src("editor.svelte.ts")).toContain("designOpened: string[] = $state([]);");
    expect(src("editor.svelte.ts")).not.toContain("designFolded");
    expect(comp("PlantList.svelte")).toContain("const folded = (k: string) => !editor.designOpened.includes(k);");
    expect(comp("GroupedList.svelte")).toContain("const isFolded = (k: string) => !opened.includes(k);");
    expect(comp("PlacePartsDialog.svelte")).toContain("bind:opened noun=\"parts\"");
    // A plant made, or brought in, opens its system so it's seen.
    expect(comp("NewPlant.svelte")).toContain("if (!editor.designOpened.includes(now.system)) editor.designOpened = [...editor.designOpened, now.system];");
    expect(comp("ImportDialog.svelte")).toContain("editor.designOpened = [...new Set([...editor.designOpened, ...systems])];");
  });
  // The fold button since v0.9 E583, its name on hover: *Expand all* while they're folded, *Collapse all* once one's open.
  test("Expand all at each one's head, Collapse all once one's open", () => {
    expect(comp("DesignList.svelte")).toContain("<FoldAllButton expands={allFolded}");
    for (const f of ["ControllerView.svelte", "ChecksDialog.svelte", "TableView.svelte", "SchedGrid.svelte", "NetworkView.svelte"]) expect(comp(f)).toMatch(/<FoldAllButton expands=\{[^}]*allFolded/);
    expect(comp("PlacePartsDialog.svelte")).toContain("<FoldAllButton expands={allF}");
    expect(comp("FoldAllButton.svelte")).toContain('const name = $derived(expands ? "Expand all" : "Collapse all");');
  });
  test("kinds in alphabetical order: Devices', Parts' and Place parts', a catch-all last", () => {
    expect(comp("DevicesWindow.svelte")).toContain('Number(a === "") - Number(b === "") || categoryLabel(a).localeCompare(categoryLabel(b))');
    expect(comp("DevicesView.svelte")).toContain("[...DEVICE_GROUPS].sort((a, b) => a.label.localeCompare(b.label))");
    expect(comp("PlacePartsDialog.svelte")).toContain("sort((a, b) => kindPlural(a).localeCompare(kindPlural(b)))");
  });
});
