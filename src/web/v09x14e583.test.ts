import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";

// v0.9 E583 (ruled 27 Dec 2026, 08:43, as drafted): every *Expand all* / *Collapse all* button a small ⇕ icon button, the
// same everywhere, its name on hover and for a screen reader, doing what it did; the property grid given the same icon
// in its head, beside *A↓* and its search, opening or folding every category. Found on To draw's concepts (E582): the
// arrow much cleaner than the words.
const dir = new URL("./components/", import.meta.url);
const comp = (f: string) => readFileSync(new URL(f, dir), "utf8");
const all = readdirSync(dir).filter((f) => f.endsWith(".svelte"));

describe("v0.9 E583: Expand all and Collapse all an icon, everywhere, the property grid too", () => {
  test("no list or grid says Expand all or Collapse all on a button: every one's the one ⇕", () => {
    for (const f of all.filter((x) => x !== "FoldAllButton.svelte")) expect([f, /"Expand all" : "Collapse all"|"Collapse all" : "Expand all"/.test(comp(f))]).toEqual([f, false]);
    const using = all.filter((f) => comp(f).includes("<FoldAllButton "));
    for (const f of ["TableView.svelte", "NetworkView.svelte", "ChecksDialog.svelte", "ControllerView.svelte", "DesignList.svelte", "PlacePartsDialog.svelte", "PlaceViewsDialog.svelte", "SchedGrid.svelte", "ToDrawView.svelte", "PropGrid.svelte"]) expect(using).toContain(f);
    // Two in the Network view: its grid's and its list's.
    expect(comp("NetworkView.svelte").match(/<FoldAllButton /g)).toHaveLength(2);
  });
  test("doing what each did: Expand all where they're folded, Collapse all where one's open", () => {
    expect(comp("TableView.svelte")).toContain("<FoldAllButton expands={open.allFolded(keysShown)} onclick={() => open.all(keysShown, !open.allFolded(keysShown))} />");
    expect(comp("DesignList.svelte")).toContain("<FoldAllButton expands={allFolded} disabled={!groups.length} onclick={() => onfoldall(keys, !allFolded)} />");
  });
  test("the property grid's head: the ⇕ beside A↓ and its search, every category opened or folded; none by name", () => {
    const g = comp("PropGrid.svelte");
    const head = g.slice(g.indexOf('<div class="head">'), g.indexOf("</div>", g.indexOf('<div class="head">')));
    expect(head.indexOf(">A↓</button>")).toBeLessThan(head.indexOf("<FoldAllButton "));
    expect(head.indexOf("<FoldAllButton ")).toBeLessThan(head.indexOf('<input class="find"'));
    expect(head).toContain("<FoldAllButton expands={catsFolded} disabled={byName || !headed.length} onclick={() => foldCats(!catsFolded)} />");
    expect(g).toContain("const catsFolded = $derived(headed.length > 0 && headed.every((c) => folded[c]));");
  });
  test("the one icon, ⇕, drawn as the app's icons are", () => {
    const icons = readFileSync(new URL("./icons.ts", import.meta.url), "utf8");
    expect(icons).toContain(`foldAll: '<path d="M12 4v16"/><path d="M8 8l4-4 4 4"/><path d="M8 16l4 4 4-4"/>',`);
  });
});
