import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { gridCategories, gridMerged, gridSearch, gridSorted, optionLabel, type GridRow } from "./grid";
import { clone, type Page, type Project, type TermBlock } from "./model";
import { railNumber } from "./ga";
import { blockBuilderNotes, blockNumbers, placedStrips, stripBlocks, type PlacedStrip } from "./strips";
import { applyBlockRow, blockMarks, blockNotes, blockRows, largestWire, PUSH_HINT } from "./termpage";
import { tableRows } from "./termtable";
import { addStripPiece, setBlocks, setWires, splitIntoCommon } from "./ops";
import { isEarthWire, isFieldWire } from "./wires";
import { applyStripRow, stripRows } from "./termpage";
import { ownNumbers } from "./ownnumbers.testkit";
import { pushIn } from "./pushin.testkit";

/** v0.9 E404: the property grid, one component, and a block's page. */
// Every supply ticked Number by terminal (v0.9 E483's opt-out): the terminals keep the sheet-columns these tests read.
const ks = ownNumbers(pushIn(buildKs01(null).project));
const strip = (p: Project, name: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === name)!;
const rowsOf = (p: Project, name: string, n: number) => {
  const ps = strip(p, name);
  const b = stripBlocks(ps.rs)[n - 1]!;
  return { ps, b, rows: blockRows(p, ps, b, railNumber(ps.page as Page, ps.rail)) };
};
const row = (rows: GridRow[], id: string) => rows.find((r) => r.id === id)!;
const r = (id: string, category: string, label: string, value: string, more: Partial<GridRow> = {}): GridRow => ({ id, category, label, value, editor: { kind: "text" }, ...more });

describe("v0.9 E404: the grid knows nothing of what it's of (13:23)", () => {
  const rows = [
    r("a", "Part", "Kind", "Coil, relay", { editor: { kind: "read" } }),
    r("b", "Part", "Shows", "tag", { editor: { kind: "select", options: [{ value: "tag", label: "Tag and label" }] } }),
    r("c", "Look", "Mirror", "1", { editor: { kind: "tick" } }),
    r("d", "Look", "Rotation", "90", { editor: { kind: "number", unit: "°" } }),
  ];
  test("its categories in the order their rows come; A↓ sorts every row by its label", () => {
    expect(gridCategories(rows)).toEqual(["Part", "Look"]);
    expect(gridSorted(rows).map((x) => x.label)).toEqual(["Kind", "Mirror", "Rotation", "Shows"]);
  });
  test("the search finds a label or a value as read, any case", () => {
    expect(gridSearch(rows, "tag AND").map((x) => x.id)).toEqual(["b"]);
    expect(gridSearch(rows, "rot").map((x) => x.id)).toEqual(["d"]);
    expect(gridSearch(rows, "  ").length).toBe(4);
  });
  test("each editor's value as it reads: a choice's label, a tick's Yes, a number with its unit", () => {
    expect(rows.map(optionLabel)).toEqual(["Coil, relay", "Tag and label", "Yes", "90 °"]);
  });
  test("several picked: the rows they all have, (mixed) where they differ, ■ where any is set here", () => {
    const other = rows.map((x) => (x.id === "d" ? { ...x, value: "0", from: "here" } : x));
    const m = gridMerged([rows, other.filter((x) => x.id !== "a")]);
    expect(m.map((x) => x.id)).toEqual(["b", "c", "d"]);
    expect(m.find((x) => x.id === "d")).toMatchObject({ mixed: true, value: "", from: "here" });
    expect(optionLabel(m.find((x) => x.id === "d")!)).toBe("(mixed)");
  });
  test("the component takes rows and says what's changed: values only, each in its own editor, the why in its foot", () => {
    const src = readFileSync(new URL("../web/components/PropGrid.svelte", import.meta.url), "utf8");
    for (const k of ["text", "number", "select", "colour", "tick", "choices", "steps", "link", "collection"]) expect(src).toContain(`e.kind === "${k}"`);
    expect(src).toContain('placeholder="Search properties…"');
    expect(src).toContain("A↓");
    expect(src).toContain('class="why"');
    expect(src).toContain("Category: {pickedRow.category}");
    // It reads nothing but its rows (and Svelte's type for a held editor, where a combo's drop-down opens, v0.9 E415, and the tag box's capitals, v0.9 E414).
    // A colour's own list closes as a drop-down does (v0.9 E435), by `dismiss`; its right-click menu and the copy it holds,
    // every grid's alike (v0.9 E557).
    // A value of several's Values window (v0.9 E570) reads its fields, as data, and a key typed on it through keys.ts (E207).
    // Its head's fold button is every list's (v0.9 E583), knowing nothing but whether it opens or folds.
    expect([...src.matchAll(/from "([^"]+)"/g)].map((m) => m[1]).filter((f) => !["svelte", "../popat", "../portal", "../tagbox", "../dismiss", "./ContextMenu.svelte", "../heldcopy", "../keys", "../../core/valuefields", "./FoldAllButton.svelte", "../dottip.svelte", "./Icon.svelte", "../icons"].includes(f!))).toEqual(["../../core/grid"]);
  });
});

describe("v0.9 E404: a block's page, down its hierarchy (11:50)", () => {
  test("a plain block: Family, Size, Levels, its level, Finish, the block it comes to and Place, the strip's marked so", () => {
    const { rows } = rowsOf(ks, "X0", 6);
    // Unnumbered since v0.9 E555.
    expect(gridCategories(rows)).toEqual(["Family", "Size", "Levels", "Level", "Finish", "The block it comes to", "Place"]);
    expect(row(rows, "connection")).toMatchObject({ value: "push", from: "the strip's", hint: PUSH_HINT });
    expect(row(rows, "size")).toMatchObject({ value: "2.5", from: "the strip's" });
    expect(row(rows, "size").editor.kind).toBe("steps");
    expect(row(rows, "levels").editor).toMatchObject({ kind: "choices" });
    expect(row(rows, "name").value).toBe("Terminal block, push-in, 2.5 mm², feed-through");
    expect(row(rows, "place").value).toBe("block 6 of 28 · X0 on rail 3");
  });
  test("a level's one *Terminal* reads its number and what it does (v0.9 E904), free where it has none", () => {
    const { rows } = rowsOf(ks, "X0", 6);
    expect(row(rows, "L0.on")).toMatchObject({ label: "Terminal" });
    expect(row(rows, "L0.on").shown).toMatch(/^\d+-\d+/);
    expect(rows.some((x) => /^L0\.[fp][12]$/.test(x.id))).toBe(false);
    const p = clone(ks);
    delete stripBlocks(strip(p, "X0").rs)[5]!.levels[0]!.on;
    expect(row(rowsOf(p, "X0", 6).rows, "L0.on").shown).toBe("free");
  });
  test("a stacked block: a category a level, the lower first (09:45), each by its place, with its function", () => {
    const { rows } = rowsOf(ks, "X19", 1);
    expect(gridCategories(rows).filter((c) => / level$/.test(c))).toEqual(["Lower level", "Middle level", "Upper level"]);
    expect(["L0.fn", "L1.fn", "L2.fn"].map((id) => row(rows, id).value)).toEqual(["feed", "disconnect", "feed"]);
  });
  test("a blue block is marked exotic; X19's middle-level knife is speculative (09:19), its grey exotic, its three levels discouraged", () => {
    const x5 = strip(ks, "X5");
    expect(blockMarks(ks, "X5", stripBlocks(x5.rs)[3]!).map((m) => m.mark)).toEqual(["exotic"]);
    const x19 = strip(ks, "X19");
    expect(blockMarks(ks, "X19", stripBlocks(x19.rs)[0]!).map((m) => `${m.mark}: ${m.why}`)).toEqual([
      "speculative: Feed-through / disconnect / feed-through: no such block in the catalogue: its figures are estimated",
      "exotic: A colour other than beige is usually to order",
      "discouraged: Three levels",
    ]);
  });
  test("a size is suggested from its largest wire, ferruled, and only where it differs: never applied (V3, V23)", () => {
    const p = clone(ks);
    const ps = strip(p, "X0");
    // A panel wire on one of its numbers, set by hand (v0.9 E928: a length's, on its legs).
    const on = (x: Parameters<typeof blockNumbers>[0]) => p.pages.flatMap((pg) => pg.segments.filter((s) => [s.from[0], s.to[0]].some((e) => blockNumbers(x).includes(e)) && !isFieldWire(pg, s) && !isEarthWire(p, pg, s)).map((s) => ({ pg, s })))[0];
    const b = stripBlocks(ps.rs).find((x) => on(x))!;
    setWires(p, on(b)!.pg.id, [on(b)!.s.id], { size: "6.0" });
    expect(largestWire(p, b)).toBe(6);
    const rows = blockRows(p, ps, b, 3);
    expect(row(rows, "size").suggested).toMatchObject({ value: "6" });
    expect(row(rows, "size").value).toBe("2.5");
  });
  test("its levels' potentials head their categories; the family and size say they're the strip's", () => {
    const { b } = rowsOf(ks, "X0", 6);
    const notes = blockNotes(ks, b);
    expect(notes["Family"]).toBe("the strip's");
    expect(notes["The block it comes to"]).toBe("read only");
  });
});

describe("v0.9 E404: what a change on the page does, on every block picked, one undo", () => {
  const ids = (p: Project, name: string, ns: number[]) => ns.map((n) => stripBlocks(strip(p, name).rs)[n - 1]!.id);
  const at = (p: Project, name: string) => ({ page: strip(p, name).page.id, rail: strip(p, name).rail.id });
  // The note for the builder since v0.9 E553 (a block's *Note* gone): X0's blocks carry Draft's terminals, so it's theirs.
  test("size, colour, cover, note for the builder and part set on the blocks picked; a value that's the strip's goes back to it", () => {
    const p = clone(ks);
    const w = at(p, "X0");
    const two = ids(p, "X0", [2, 3]);
    applyBlockRow(p, w.page, w.rail, "X0", two, "size", "4");
    applyBlockRow(p, w.page, w.rail, "X0", two, "colour", "Bu");
    // Its flash cover, ticked (v0.9 E476: the one cover).
    applyBlockRow(p, w.page, w.rail, "X0", two, "flash", "1");
    applyBlockRow(p, w.page, w.rail, "X0", two, "builderNote", " spare for EF-02 ");
    applyBlockRow(p, w.page, w.rail, "X0", two, "part", "TB-25");
    const bs = stripBlocks(strip(p, "X0").rs);
    for (const b of [bs[1]!, bs[2]!]) {
      expect(b).toMatchObject({ size: 4, colour: "Bu", flash: true, part: "TB-25" });
      expect(blockBuilderNotes(p, b)).toEqual(["spare for EF-02"]);
    }
    expect(bs[3]!.size).toBeUndefined();
    applyBlockRow(p, w.page, w.rail, "X0", two, "size", "2.5");
    expect(stripBlocks(strip(p, "X0").rs)[1]!.size).toBeUndefined();
  });
  test("levels: one more takes the function that makes a catalogued stack, one less goes with its numbers (09:14)", () => {
    const p = clone(ks);
    const w = at(p, "X6");
    const [id] = ids(p, "X6", [5]);
    // Fused / feed-through, screw 4 mm², grows to fused / feed-through / earth, its PE foot.
    applyBlockRow(p, w.page, w.rail, "X6", [id!], "levels", "3");
    expect(stripBlocks(strip(p, "X6").rs)[4]!.levels.map((l) => l.fn)).toEqual(["fuse", "feed", "earth"]);
    applyBlockRow(p, w.page, w.rail, "X6", [id!], "levels", "1");
    expect(stripBlocks(strip(p, "X6").rs)[4]!.levels.map((l) => l.fn)).toEqual(["fuse"]);
  });
  test("a level keeps its number whatever its connections (v0.9 E904); a two-level block of four isn't offered (V30)", () => {
    const p = clone(ks);
    const w = at(p, "X0");
    const [id] = ids(p, "X0", [2]);
    const lv = () => stripBlocks(strip(p, "X0").rs)[1]!.levels[0]!;
    const on = lv().on!;
    expect(on).toBeTruthy();
    for (const [conns, is] of [["4", 4], ["3", 3], ["2", undefined], ["3", 3]] as const) {
      applyBlockRow(p, w.page, w.rail, "X0", [id!], "L0.conns", conns);
      expect([lv().conns, lv().on]).toEqual([is, on]);
    }
    applyBlockRow(p, w.page, w.rail, "X0", [id!], "L0.twoOn", "panel");
    expect(stripBlocks(strip(p, "X0").rs)[1]!.levels[0]).toMatchObject({ conns: 3, twoOn: "panel" });
    // Two levels of four connections: in no catalogue we know, so speculative, allowed and marked (09:25).
    applyBlockRow(p, w.page, w.rail, "X0", [id!], "L0.conns", "4");
    applyBlockRow(p, w.page, w.rail, "X0", [id!], "levels", "2");
    expect(blockMarks(p, "X0", stripBlocks(strip(p, "X0").rs)[1]!)[0]).toEqual({ mark: "speculative", why: "A two-level block of four connections: none in the catalogue: its figures are estimated" });
  });
  test("Split into common blocks: a block of levels made into one block a level, its numbers with each", () => {
    const p = clone(ks);
    const w = at(p, "X6");
    const b = stripBlocks(strip(p, "X6").rs)[4]! as TermBlock;
    const nums = b.levels.map((l) => l.on);
    const made = splitIntoCommon(p, w.page, w.rail, "X6", b.id);
    const bs = stripBlocks(strip(p, "X6").rs);
    expect(made.length).toBe(2);
    // The lower level's block first (09:45), so the numbers read on along the strip.
    expect(bs.slice(4).map((x) => x.levels.map((l) => l.fn))).toEqual([["feed"], ["fuse"]]);
    expect(bs.slice(4).map((x) => x.levels[0]!.on)).toEqual([...nums].reverse());
  });
  test("nothing is refused for a mark: a screw block in a push-in strip is set, and only marked", () => {
    const p = clone(ks);
    const w = at(p, "X0");
    const [id] = ids(p, "X0", [1]);
    setBlocks(p, w.page, w.rail, "X0", [id!], { connection: "screw" });
    const b = stripBlocks(strip(p, "X0").rs)[0]!;
    expect(b.connection).toBe("screw");
    expect(blockMarks(p, "X0", b).map((m) => m.why)).toContain("A screw block in a push-in strip");
  });
});

describe("ruled 24 Dec 2026, 09:14 to 09:25: speculative blocks are allowed and marked; only the impossible is refused", () => {
  const ids = (p: Project, name: string, ns: number[]) => ns.map((n) => stripBlocks(strip(p, name).rs)[n - 1]!.id);
  const at = (p: Project, name: string) => ({ page: strip(p, name).page.id, rail: strip(p, name).rail.id });
  test("fused over disconnect over feed-through is speculative, and allowed; a third switch, or a second fuse, is impossible: greyed, with why, and refused", () => {
    const p = clone(ks);
    const w = at(p, "X0");
    const [id] = ids(p, "X0", [2]);
    applyBlockRow(p, w.page, w.rail, "X0", [id!], "levels", "3");
    applyBlockRow(p, w.page, w.rail, "X0", [id!], "L0.fn", "fuse");
    applyBlockRow(p, w.page, w.rail, "X0", [id!], "L1.fn", "disconnect");
    const b = stripBlocks(strip(p, "X0").rs)[1]!;
    expect(b.levels.map((l) => l.fn)).toEqual(["fuse", "disconnect", "feed"]);
    expect(blockMarks(p, "X0", b)[0]!.mark).toBe("speculative");
    const fn = row(rowsOf(p, "X0", 2).rows, "L2.fn").editor;
    expect(fn.kind === "select" && fn.options.filter((o) => o.off).map((o) => `${o.value}: ${o.off}`)).toEqual([
      "fuse: Impossible: three switchable levels: no body has room for three switches",
      "disconnect: Impossible: three switchable levels: no body has room for three switches",
    ]);
    // On the upper level only (09:33): a fuse on the middle level isn't offered either.
    const mid = row(rowsOf(p, "X0", 2).rows, "L1.fn").editor;
    expect(mid.kind === "select" && mid.options.find((o) => o.value === "fuse")!.off).toBe("Impossible: a fused lower level: a fuse fits the upper level only, a lower level's switch area being inset");
    expect(() => applyBlockRow(p, w.page, w.rail, "X0", [id!], "L2.fn", "disconnect")).toThrow("Impossible: block 2 would be three switchable levels");
    expect(() => applyBlockRow(p, w.page, w.rail, "X0", [id!], "L1.fn", "fuse")).toThrow("Impossible: block 2 would be a fused lower level");
    // Refused, it's as it was.
    expect(stripBlocks(strip(p, "X0").rs)[1]!.levels.map((l) => l.fn)).toEqual(["fuse", "disconnect", "feed"]);
  });
  test("a fuse on the upper level only (09:30, 09:33): fused over fused and disconnect over fused are out of the table", () => {
    const p = clone(ks);
    const w = at(p, "X0");
    const [id] = ids(p, "X0", [3]);
    applyBlockRow(p, w.page, w.rail, "X0", [id!], "levels", "2");
    applyBlockRow(p, w.page, w.rail, "X0", [id!], "L0.fn", "fuse");
    const fn = row(rowsOf(p, "X0", 3).rows, "L1.fn").editor;
    expect(fn.kind === "select" && fn.options.find((o) => o.value === "fuse")!.off).toBe("Impossible: a fused lower level: a fuse fits the upper level only, a lower level's switch area being inset");
    // Fused over disconnect: a fuse plug in the upper level of a disconnect over disconnect body, catalogued and exotic.
    expect(fn.kind === "select" && fn.options.find((o) => o.value === "disconnect")!.off).toBeUndefined();
    applyBlockRow(p, w.page, w.rail, "X0", [id!], "L1.fn", "disconnect");
    expect(blockMarks(p, "X0", stripBlocks(strip(p, "X0").rs)[2]!).map((m) => m.mark)).toEqual(["exotic"]);
  });
  test("a size a stack isn't catalogued in is allowed and marked speculative, its figures estimated", () => {
    const p = clone(ks);
    const w = at(p, "X6");
    applyBlockRow(p, w.page, w.rail, "X6", ids(p, "X6", [5]), "size", "6");
    const b = stripBlocks(strip(p, "X6").rs)[4]!;
    expect(b.size).toBe(6);
    expect(blockMarks(p, "X6", b)[0]).toEqual({ mark: "speculative", why: "Fused / feed-through, screw: catalogued in 4 mm² only: its figures are estimated" });
  });
  test("X19 stays as it was, speculative; it's edited and copied as any block (made a default: E405's tests)", () => {
    const p = clone(ks);
    const w = at(p, "X19");
    const [id] = ids(p, "X19", [1]);
    expect(tableRows(p, strip(p, "X19")).find((r) => r.no === "1")!.notMade).toBe("feed-through / disconnect / feed-through: no such block in the catalogue");
    applyBlockRow(p, w.page, w.rail, "X19", [id!], "L0.fn", "fuse");
    expect(stripBlocks(strip(p, "X19").rs)[0]!.levels.map((l) => l.fn)).toEqual(["fuse", "disconnect", "feed"]);
    expect(addStripPiece(p, w.page, w.rail, "X19", "copy", id!).kind).toBe("block");
  });
  test("an impossible block already there (an old file's) is kept and said so; it isn't copied (nor made a default: E405's tests)", () => {
    const p = clone(ks);
    const w = at(p, "X19");
    const b = stripBlocks(strip(p, "X19").rs)[0]!;
    b.levels = [{ fn: "disconnect" }, { fn: "disconnect" }, { fn: "disconnect" }];
    expect(() => addStripPiece(p, w.page, w.rail, "X19", "copy", b.id)).toThrow("No copy of that block: it's impossible");
    expect(blockMarks(p, "X19", b)[0]).toEqual({ mark: "impossible", why: "Impossible: three disconnect levels: no body has room for three switches" });
    expect(blockMarks(p, "X19", b).map((m) => m.mark)).not.toContain("speculative");
    const row = tableRows(p, strip(p, "X19")).find((r) => r.key === b.id)!;
    expect([row.impossible, row.notMade]).toEqual(["three disconnect levels: no body has room for three switches", undefined]);
  });
  test("a strip's size is any of them: blocks it isn't catalogued for are marked, never refused", () => {
    const p = clone(ks);
    const size = stripRows(p, "X6").find((r) => r.id === "s.size")!.editor;
    expect(size.kind === "steps" && size.options.every((o) => !o.off)).toBe(true);
    applyStripRow(p, "X6", "s.size", "35");
    expect(blockMarks(p, "X6", stripBlocks(strip(p, "X6").rs)[0]!)[0]).toEqual({ mark: "speculative", why: "Feed-through, push-in: catalogued in 2.5, 4, 6, 10, 16 mm² only: its figures are estimated" });
  });
});
