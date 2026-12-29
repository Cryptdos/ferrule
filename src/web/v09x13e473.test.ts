import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";

// v0.9 E473 (ruled 25 Dec 2026, 16:58 and 16:59, on mock-up 09): Parts is a data grid alone, as Equipment's *Grid* is,
// the picked part's device at its right; no list and no fly-out. Its rows have no tick boxes and are picked as the
// Table's and Equipment's grids pick; a row with an outstanding warning has E468's little dot. Found on 0.9.145: a list,
// a page and a fly-out whose steps were only there to pick a device.
const web = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const view = web("DevicesView.svelte");
const page = web("PartPage.svelte");
const card = web("PartDevice.svelte");
const grid = web("DataGrid.svelte");

describe("v0.9 E473: Parts as a data grid, its picked part's device at its right", () => {
  test("a data grid alone in the list's place: a part a row, its tag, kind, label and device, and Check's mark", () => {
    expect(view).toContain('{ key: "tag", label: "Tag", w: 90 },');
    expect(view).toContain('{ key: "kind", label: "Kind", w: 130 },');
    expect(view).toContain('{ key: "label", label: "Label", w: 140 },');
    expect(view).toContain('{ key: "device", label: "Device", w: 170, drop: true },');
    expect(view).toContain('<DataGrid bind:this={grid} groups={gridGroups} cols={COLS} label="Parts"');
    expect(view).toContain('markHead="Check"');
    expect(grid).toContain('<th class="mh">{markHead}</th>');
    // On the parent list still (v0.9 E383): its head, Sort by, search and chips; its rows the grid, in its body.
    expect(view).toContain("{#snippet body()}");
    expect(web("DesignList.svelte")).toContain("{#if body}{@render body()}{:else}");
  });
  test("grouped by kind, folded as it opens (E469), each heading its count and what's left at its right", () => {
    expect(view).toContain("head: { label: `${g.label} (${g.rows.length})`, sub: \"\", ...right }, folded: open.folded(g.key)");
    expect(view).toContain("onfold={open.toggle}");
    expect(grid).toContain('{#if l.g.head!.right}<span class="gright" class:error={l.g.head!.right.level === "error"}>');
  });
  test("no tick boxes: a row picked as a spreadsheet picks; one, its device at the right; several, one device for them all", () => {
    expect(view).not.toContain("ontick={(");
    expect(view).toContain("{onpick}");
    expect(view).toContain("if (parts.length > 1) {\n      gridTicks = parts;\n      if (!same(editor.deviceTicks, parts)) editor.deviceTicks = parts;");
    expect(page).toContain('<strong class="pt-tag">{several.length} parts picked</strong>');
    expect(page).toContain('{#key several.map((r) => r.key).join(",")}<PartDevice {editor} keys={several.map((r) => r.key)} />{/key}');
    expect(page).toContain("{#key row.key}<PartDevice {editor} keys={[row.key]} />{/key}");
  });
  test("the device a drop-down cell, set as any cell is, the rows picked with it too, one undo (E467)", () => {
    // Its label edited too since v0.9 E595.
    expect(view).toContain('const editable = (row: GRow, col: string) => (col === "device" && !!rowOf(row.id) && rowNeedsDevice(rowOf(row.id)!)) || (col === "label" && labelled(row.id));');
    expect(view).toContain('const choices = (row: GRow, col: string): GChoices | undefined => (col === "device" ? { list: [{ text: "none yet" }, ...offers(row.id)');
    expect(view).toContain('const commitMany = (rs: GRow[], col: string, value: string) => (col === "device" ? giveTo(rs.map((r) => r.id), value) : col === "label" ? labelTo(rs.map((r) => r.id), value) : undefined);');
    expect(view).toContain("giveOffer(editor, keys, o ?? null, (id) => deviceLibrary.get(id));");
    // Its ▾, as drawn: pressed, the list opens.
    expect(grid).toContain('{#if c.drop && canEdit(l, c.key)}<button type="button" class="dd" tabindex="-1"');
  });
  test("a row with an outstanding warning has the little dot (16:59, E468's), red for an error, its why on hover", () => {
    expect(view).toContain("title: m.said, dot: true } } : {});");
    expect(grid).toContain('{#if l.r.mark?.dot}<span class="cdot" class:err={l.r.mark.level === "error"} title={l.r.mark.title}');
    expect(/\.mark \.cdot \{\s*display: inline-block;\s*width: 7px;\s*height: 7px;\s*border-radius: 50%;\s*background: var\(--warn\);/.test(grid)).toBe(true);
  });
  test("at its right: the drop-down, what its drawing says narrowing the list, the devices that fit best first, its data read only", () => {
    expect(card).toContain('<select aria-label="Device"');
    // *Narrow the list:* since v0.9 E524.
    expect(card).toContain('<p class="lead">Narrow the list:</p>');
    expect(card).toContain('{offered.length} that fit{offered.length > 1 ? ", best first" : ""}');
    expect(card).toContain("const offered = $derived(all.filter((c) => !reason(c)).sort((a, b) => used(b) - used(a)");
    expect(card).toContain('<div class="fhead off">Don\'t fit</div>');
    expect(card).toContain('<div class="kv"><span class="k">Size mm</span><span>{sizeText(current)}</span></div>');
    expect(card).toContain('onclick={() => editor.goToDevice(current.id)} title="The Devices window with this device picked, to edit it">Edit in Devices →</button>');
  });
  test("no fly-out: its set-up's steps, its tick boxes' bar and its Picked page have gone", () => {
    expect(page).not.toContain("<Flyout");
    expect(page).not.toContain("<Steps");
    expect(existsSync(new URL("./components/PartsPicked.svelte", import.meta.url))).toBe(false);
    expect(existsSync(new URL("./components/DeviceSetUp.svelte", import.meta.url))).toBe(false);
    expect(view).not.toContain("tickedRows");
  });
  test("the grid a width of its own (760 px to start), dragged by the lists' edge and kept apart from theirs", () => {
    const d = web("DesignView.svelte");
    expect(d).toContain('const GRID_KEY = "ferrule.partsGrid";');
    expect(d).toContain("return Number.isFinite(v) && v >= GRID_LEAST ? v : 760;");
    expect(d).toContain("grid-template-columns: var(--parts-grid, 760px) minmax(0, 1fr);");
  });
  test("the grid says what's picked only when it changes: its owner's change (Like these) isn't undone by the old pick", () => {
    expect(grid).toContain("const p = picked();\n    untrack(() => onpick?.(p));");
  });
  test("a part picked from outside (Show, Go to it) opens its kind and is picked in the grid", () => {
    expect(view).toContain("if (g) open.open(g);\n      void settled().then(() => grid?.pickRow(key));");
    expect(grid).toContain("export function pickRow(id: string)");
  });
});

describe("v0.9 E473: R49 and P1 turned round for Parts", () => {
  const rules = readFileSync(new URL("../../docs/rules.md", import.meta.url), "utf8");
  test("R49 struck through and reworded: every Design view but Parts a list, a page and its fly-out", () => {
    expect(rules).toContain("*Reworded by v0.9 E473, 25 Dec 2026 (v0.9.x13): Parts a data grid alone, the picked part's device at its right; no page or fly-out.*");
    expect(rules).toContain("and for Parts by v0.9 E473, 25 Dec 2026). Every Design view but Parts is a list, a page and its fly-out.");
    expect(rules).toContain("**Parts is a data grid alone** (ruled 25 Dec 2026, 16:58, on mock-up 09");
  });
  test("P1 says so", () => {
    expect(rules).toContain("  - **P1.** List, page, fly-out. Parts is a data grid alone, the picked part's device at its right, its rows picked as a grid's, with no tick boxes (turned round for Parts by v0.9 E473");
  });
  test("several picked from outside the grid (Like these) are picked in it; its pick stays on its rows as its lines change", () => {
    expect(view).toContain("void settled().then(() => grid?.pickRows(t));");
    expect(grid).toContain("export function pickRows(ids: string[])");
    expect(grid).toContain("$effect.pre(() => {\n    const ids = nav.map(lineId);");
    expect(page).toContain('<button onclick={likeThese} title="Pick every part of the kinds picked">Like these</button>');
  });
});
