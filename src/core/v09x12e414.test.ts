import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { partDriven } from "./drives";
import { gridMerged } from "./grid";
import { chooserFor, paramId, paramKeyOf, paramRows, paramValue, sharedRows, smallRange } from "./partpage";
import { requireSymbol } from "./symbols";
import { displayTag } from "./tags";

// v0.9 E414: Draft's and Panel's Properties as the property grid (N11, ruled 23 Dec 2026, 18:05 and 18:17; 25 Dec, 05:58,
// 06:01, 06:26, 06:46, 07:02, 07:06 and 07:20).
const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const props = web("Props.svelte");
const ga = web("GaProps.svelte");
const grid = web("PropGrid.svelte");
const { project } = buildKs01(null);
const all = project.pages.flatMap((pg) => pg.elements);
const byTag = (t: string) => all.find((e) => displayTag(e, project) === t)!;
const opts = (...ls: string[]) => ls.map((l) => ({ value: l.toLowerCase(), label: l }));

describe("v0.9 E414: a part's settings as rows, each its editor by 05:58's rule", () => {
  test("a few short choices a selection row where they fit a narrow panel's line; more, or longer, a drop-down (08:24)", () => {
    expect(chooserFor(opts("Rail", "Feed")).kind).toBe("choices");
    expect(chooserFor(opts("1", "2", "3", "4")).kind).toBe("choices");
    // Where, as a selection, took two lines (08:24): a drop-down.
    expect(chooserFor(opts("Above", "Below", "Left", "Right")).kind).toBe("select");
    expect(chooserFor(opts("1", "2", "3", "4", "5", "6")).kind).toBe("select");
    expect(chooserFor(opts("Isolator", "Contactor main contacts")).kind).toBe("select");
  });
  test("Where, Fixing and Symbol drop-downs (ruled 08:24), a plate's symbols under their headings; Arrow and a pocket's paper too", () => {
    for (const id of ["legendAt", "plateFixing", "lpFixing", "plateSymbol", "lpSymbol", "plateArrow", "lpArrow", "paper"]) expect(ga).toMatch(new RegExp(`add\\(\\{ id: "${id}"[^\\n]*editor: dd\\(`));
    expect(ga).toContain("const symbols: GridOption[] = [gopt(\"\", \"None\"), ...PLATE_SYMBOLS.map((x) => ({ value: x.value, label: x.label, group: x.group }))];");
    expect(grid).toContain("{#if g.name}<optgroup label={g.name}>");
  });
  test("a small range of whole numbers a selection row, as a device's poles (07:20); one held outside it kept; a wide range a number", () => {
    const fuse = all.find((e) => e.symbol === "fuse")!;
    const poles = requireSymbol("fuse").params.find((p) => p.key === "poles")!;
    expect(smallRange(poles, fuse)!.map((o) => o.value)).toEqual(["1", "2", "3", "4"]);
    expect(smallRange(poles, fuse, 6)!.map((o) => o.value)).toEqual(["1", "2", "3", "4", "6"]);
    const terms = requireSymbol("connector-block").params.find((p) => p.key === "terminals");
    if (terms) expect(smallRange(terms, fuse)).toBeUndefined();
    const row = paramRows(project, fuse, "Part").find((r) => r.id === paramId("poles"))!;
    expect(row.editor.kind).toBe("choices");
    expect(paramValue(poles, "3")).toBe(3);
  });
  test("its rows keyed by setting, its value as it reads now; a rating a combo, the usual ones first (06:26)", () => {
    const fuse = all.find((e) => e.symbol === "fuse")!;
    const rows = paramRows(project, fuse, "Part");
    expect(rows.every((r) => paramKeyOf(r.id) && r.category === "Part")).toBe(true);
    const rating = rows.find((r) => r.id === paramId("rating"))!;
    expect(rating.editor.kind).toBe("combo");
    if (rating.editor.kind === "combo") expect(rating.editor.options.slice(0, 3).map((o) => o.value)).toEqual(["1A", "2A", "4A"]);
  });
  test("what its device sets reads its device's, □ its device (R46); its own kept under it", () => {
    const lit = byTag("P1-28");
    const colour = paramRows(project, lit, "Lamp").find((r) => r.id === paramId("colour"))!;
    expect(colour.editor.kind).toBe("read");
    expect(colour.from).toBe("its device");
    expect(colour.shown).toContain("(its device's)");
    const own = paramRows(project, byTag("P1-23"), "Lamp").find((r) => r.id === paramId("colour"))!;
    expect(own.editor.kind).not.toBe("read");
    // Set here only where it isn't its kind's default (v0.9 E437, E441).
    expect(own.from).toBe(own.value !== "Wh" ? "here" : undefined);
  });
  test("one drawn otherwise than its device, where that changes its terminals, said in amber with what it's drawn with (R48)", () => {
    const warned = all.flatMap((e) => paramRows(project, e, "Part")).filter((r) => r.warn);
    expect(warned.length).toBeGreaterThan(0);
    expect(warned.every((r) => r.hint?.startsWith("Drawn with ") && r.from === "its device")).toBe(true);
  });
  test("a setting that doesn't apply as it's set reads where it comes from, read only; else it isn't shown (DR-14, v0.9 E441)", () => {
    const fixed = all.flatMap((e) => paramRows(project, e, "Part")).filter((r) => r.shown === "From its device");
    expect(fixed.length).toBeGreaterThan(0);
    expect(fixed.every((r) => r.editor.kind === "read")).toBe(true);
    expect(all.flatMap((e) => paramRows(project, e, "Part")).some((r) => r.why?.startsWith("Doesn't apply to this ") && !r.warn)).toBe(false);
  });
  test("a part's figures change as they're typed (v0.9 E223): its number rows live", () => {
    const nums = all.flatMap((e) => paramRows(project, e, "Part")).filter((r) => r.editor.kind === "number");
    expect(nums.length).toBeGreaterThan(0);
    expect(nums.every((r) => r.editor.kind === "number" && r.editor.live)).toBe(true);
  });
});

describe("v0.9 E414: several picked, what they share, (mixed) where they differ (18:05, 07:06)", () => {
  const lamps = all.filter((e) => e.symbol === "lamp" && !partDriven(project, e).length);
  test("lamps of two colours: their colour (mixed), a change for them all; alike, its value", () => {
    const a = lamps[0]!;
    const b = lamps.find((e) => String(e.params.colour ?? "") !== String(a.params.colour ?? ""))!;
    const c = lamps.find((e) => e.id !== a.id && String(e.params.colour ?? "") === String(a.params.colour ?? ""));
    const mixed = sharedRows(project, [a, b]).find((r) => r.id === paramId("colour"))!;
    expect(mixed.mixed).toBe(true);
    expect(mixed.value).toBe("");
    if (c) expect(sharedRows(project, [a, c]).find((r) => r.id === paramId("colour"))!.mixed).toBeUndefined();
  });
  test("one a device sets on any of them is shown, its device's value counted (v0.9 E493: it was dropped)", () => {
    const lit = byTag("P1-28");
    expect(sharedRows(project, [lit, lamps[0]!]).some((r) => r.id === paramId("colour"))).toBe(true);
  });
  test("the grid's (mixed): a box's placeholder, a drop-down's first line, a half-ticked box, read text", () => {
    expect(grid).toContain('placeholder={r.mixed ? "(mixed)" : (e.placeholder ?? "")}');
    expect(grid).toContain('{#if r.mixed}<option value={"\\u0000"} disabled>(mixed)</option>{/if}');
    expect(grid).toContain("indeterminate={!!r.mixed}");
    expect(gridMerged([[{ id: "x", category: "A", label: "X", value: "1", editor: { kind: "text" } }], [{ id: "x", category: "A", label: "X", value: "2", editor: { kind: "text" } }]])[0]!.mixed).toBe(true);
  });
});

describe("v0.9 E414: Draft's Properties on the grid", () => {
  test("one part: its rows in the grid, its editors held where no simple one can be; several: what they share", () => {
    // The rows Check warns of marked since v0.9 E468.
    expect(props).toContain('<div class="pgrid"><PropGrid rows={withChecks(rows, editor.findings, [one.id])} onchange={change} onlive={live} onlink={link} held={heldOne} actions={oneActions} onreset={reset}');
    // Its own settings under no heading since v0.9 E430, under General since v0.9 E594 (several's under Common), the one
    // deciding its letters first among them since v0.9 E603 (it headed Tag and text).
    expect(props).toContain("out.push(...(lr ? [lr, ...own.filter((r) => r !== lr)] : own));");
    expect(props).toContain('const shared = sameKind ? sharedRows(proj, sel, "Common") : [];');
    expect(props).toContain('label="What they have in common"');
    expect(props).not.toContain("import SharedProps");
  });
  test("a held box as the grid's own (06:46): plain until hovered; its field's preview under it, not beside it", () => {
    // One box for both since v0.9 E855.
    const box = readFileSync(new URL("../web/components/RowField.svelte", import.meta.url), "utf8");
    expect(box).toContain("flex-direction: column;");
    expect(box).toContain(":global(.row:hover) .hed :global(.field input)");
    for (const src of [props, ga]) expect(src).toContain("<RowField {editor}");
  });
});

describe("v0.9 E414: Panel's Properties on the grid, each kind placed on a surface the same way", () => {
  test("one item: its rows by kind in the grid, Delete under it; several: their shared rows, (mixed), Rotate where all turn", () => {
    expect(ga).toContain("const gaRows = $derived(one ? gaRowsOf(one) : []);");
    expect(ga).toContain('<div class="gagrid"><PropGrid rows={withChecks(gaRows, editor.findings, [one.id])} onchange={gaChange} onlink={gaLink} held={heldGa} label="Properties" /></div>');
    expect(ga).toContain('return gridMerged(items.map(gaRowsOf)).filter((r) => r.id !== "editedOn");');
    expect(ga).toContain("for (const it of its) gaChangeOn(p, it, id, value);");
    // Delete beside the head since v0.9 E432, for one and for several.
    expect((ga.match(/class="danger del"/g) ?? []).length).toBe(2);
  });
  test("its categories by kind, named", () => {
    // No *Part* group since v0.9 E430: what it's of comes under no heading.
    for (const c of ['let c = "";', 'c = "Detail";', 'c = it.surface ? "View" : "Detail frame";', 'c = "Rail";', 'c = "Dimension";', 'const c = "Label plate";', 'c = "Handle";', 'c = "Legend";', 'const c = "Legend plate";', 'c = "Device";', 'c = "Generic part";', 'c = "Pan assembly";', 'const c = "Earth bar";', 'c = "Place and size";', 'category: "Look"'])
      expect(ga).toContain(c);
  });
  test("everything each section edited is kept: a row, an action in place, or a link", () => {
    for (const w of ["Free its handle", "Line up again", "Back to its label", "Take the device's", '"Terminals…"', "Fit, ", "Go to device", '"inDesign"', "Through its plate", "Engraved text height", "Second line", "Hole Ø", "Text position", "Stands on", "Mounting", "Fixed to", "Door cut-out", "Its paper", "Shape", "Its incomer", "The job needs", "rotationRow("])
      expect(ga).toContain(w);
    // A trunking's width on a bar, a standard series as a wire's size (05:58); a rail 35 mm.
    expect(ga).toContain('editor: { kind: "steps", unit: "mm", options: widths.map(');
    expect(ga).toContain('add({ id: "rWidth", category: c, label: "Width", value: String(DIN_RAIL_MM)');
  });
  test("a library device's pictures shown, added and taken off only where the caller takes them", () => {
    expect(ga).toContain('editor: { kind: "pictures", items: lib.files.map(');
    expect(grid).toContain("{#if onpicture}");
  });
  test("a link row one line, cut short with the whole on hover", () => {
    expect(grid).toContain('<button type="button" class="link" title={r.shown ?? r.value}');
    expect(grid).toMatch(/\.link \{\n {4}min-width: 0;\n {4}max-width: 100%;\n {4}white-space: nowrap;/);
  });
});
