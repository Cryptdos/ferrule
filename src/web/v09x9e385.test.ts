import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E385: a picked plant's buttons work in place", () => {
  const card = src("PickedCard.svelte");
  const page = src("PlantPage.svelte");
  test("Set up opens that plant's fly-out over the Picked page, the pick kept; closing it comes back", () => {
    expect(card).toContain("onclick={() => onsetup(id)}");
    expect(page).toContain("onsetup={(id) => (setUpFor = id)}");
    // The fly-out is for the plant it was opened on, whichever page is under it.
    expect(page).toContain("const fly = $derived(!point && setUpFor ? many.find((p) => p.id === setUpFor) : undefined);");
    expect(page).toMatch(/\{:else if fly\}\s*<!-- Set up/);
    // It no longer goes to the plant's own page to do it.
    expect(card).not.toContain("editor.setUpAsk = id");
  });
  test("Terminals folds its table open under its row, as the page's foot does (P8)", () => {
    expect(card).toContain("onclick={() => fold(id)}");
    expect(card).toContain("<TerminalsBody {editor} {id} />");
    expect(card).toContain("class:active={folds.includes(id)}");
    const table = src("PickedTable.svelte");
    expect(table).toContain("{#if below && unfolded.includes(r.key)}");
    expect(table).toMatch(/<tr class="under"><td colspan=\{columns\.length \+ 3\}>\{@render below\(r\.key\)\}<\/td><\/tr>/);
    // The table's own cells only: the terminals' table under a row keeps its look.
    expect(table).toContain("table.picked > tbody > tr > :global(td)");
    expect(table).not.toContain("table.picked :global(td)");
    // Its page's *Terminals* ask went with it.
    expect(readFileSync(new URL("./editor.svelte.ts", import.meta.url), "utf8")).not.toContain("termsAsk");
    expect(page).not.toContain("termsAsk");
  });
  test("··· opens its menu where it's clicked, its items for that plant alone", () => {
    expect(card).toContain("use:dismiss={{ isOpen: () => menuFor === id, close: () => (menuFor = \"\") }}");
    expect(card).toContain("use:fixedAt={menuAt}");
    for (const t of [">Duplicate ×n…</button>", ">Save as template…</button>", ">Delete</button>"]) expect(card).toContain(t);
    expect(page).toContain("onduplicate={(id) => ((editor.duplicateOf = [id]), (editor.open.designDuplicate = true))}");
    expect(page).toContain("onsave={(id) => ((saveOf = [id]), (saving = true))}");
    expect(page).toContain("ondelete={(id) => remove([id])}");
    // Duplicate copies the one it was opened on, else the pick.
    const dup = src("DuplicateDialog.svelte");
    expect(dup).toContain("const from = $derived(editor.duplicateOf.length ? editor.duplicateOf : editor.designPick.plant);");
    // A set's tags as well since v0.9 E671 (*Ranges…*): cleared with it.
    expect(src("EditorView.svelte")).toContain("onclose={() => ((editor.open.designDuplicate = false), (editor.duplicateOf = []), (editor.duplicateSet = null))}");
  });
  test("a click on a row away from its buttons still opens its own page (E364)", () => {
    expect(card).toContain("onopen={open}");
    expect(card).toContain("const open = (id: string) => (editor.designPick = { plant: [id] });");
  });
});
