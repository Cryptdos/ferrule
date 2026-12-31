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
  // The whole width since v0.9 E705, its panel at its right; where it's drawn and whether it's in the panel with it.
  test("a data grid: a part a row, its tag, kind, label and device, where it's drawn and whether it's in the panel", () => {
    for (const c of ["Tag", "Kind", "Label", "Device", "Drawn", "Section", "In the panel"]) expect(view).toContain(`label: "${c}", w: `);
    expect(view).toContain('<DataGrid bind:this={gridOf} groups={gridGroups} cols={COLS} label="Parts"');
    expect(view).toContain('<GridShell\n  store="parts"');
  });
  test("grouped by kind, or by what's asked (v0.9 E761), a heading its count and what's left at its right", () => {
    expect(view).toContain('groupBy="kind"');
    expect(view).toContain("<GroupBy grid={gridOf} by={BY} />");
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
    expect(view).toMatch(/const choices = \(row: GRow, col: string\)[^\n]*col === "device"[^\n]*"none yet"[^\n]*offers\(row\.id\)/);
    expect(view).toContain('const commitMany = (rs: GRow[], col: string, value: string) => (col === "device" ? giveTo(rs.map((r) => r.id), value) : col === "label" ? labelTo(rs.map((r) => r.id), value) : undefined);');
    expect(view).toContain("giveOffer(editor, keys, o ?? null, (id) => deviceLibrary.get(id));");
    // Its ▾, as drawn: pressed, the list opens.
    expect(grid).toContain('{#if c.drop && canEdit(l, c.key)}<button type="button" class="dd" tabindex="-1"');
  });
  test("a row with an outstanding warning has the little dot (16:59, E468's), red for an error, its why on hover", () => {
    // In its tag's cell since v0.9 E705, pointed at to list what (v0.9 E738).
    expect(view).toContain('const checkDot = (r: DeviceRow) => { const l = flagOf(r); return l ? { dot: { level: l, title: markFor(r)?.said ?? "" } } : {}; };');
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
  test("the grid says what's picked only when it changes: its owner's change (Like these) isn't undone by the old pick", () => {
    expect(grid).toContain("const p = picked();\n    untrack(() => onpick?.(p));");
  });
  test("a part picked from outside (Show, Go to it) is picked in the grid", () => {
    expect(view).toContain("void settled().then(() => gridOf?.pickRow(key));");
    expect(grid).toContain("export function pickRow(id: string");
  });
});

describe("v0.9 E473: several picked", () => {
  test("several picked from outside the grid (Like these) are picked in it; its pick stays on its rows as its lines change", () => {
    expect(view).toContain("void settled().then(() => gridOf?.pickRows(t));");
    expect(grid).toContain("export function pickRows(ids: string[])");
    expect(grid).toContain("$effect.pre(() => {\n    const ids = nav.map(lineId);");
    expect(page).toContain('<button onclick={likeThese} title="Pick every part of the kinds picked">Like these</button>');
  });
});
