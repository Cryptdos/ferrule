import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { clone, type Project } from "./model";
import { placedStrips, stripBlocks, type PlacedStrip } from "./strips";
import { tableRows } from "./termtable";
import { addStripPiece, addStripJumper, moveStripPieces, removeStripPieces, setStripGap, stripInNumberOrder } from "./ops";
import { ownNumbers } from "./ownnumbers.testkit";

/** v0.9 E400: the Terminals window, the table first. */
// Every supply ticked Number by terminal (v0.9 E483's opt-out): the terminals keep the sheet-columns these tests read.
const ks = ownNumbers(buildKs01(null).project);
const strip = (p: Project, name: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === name)!;
const where = (p: Project, name: string) => ({ page: strip(p, name).page.id, rail: strip(p, name).rail.id });
const kinds = (p: Project, name: string) => tableRows(p, strip(p, name)).map((r) => `${r.no ?? "-"} ${r.what}`);

describe("v0.9 E400: every piece on the rail is a row, in rail order (16:33)", () => {
  test("blocks numbered 1 to n; brackets and plates carry no number and say they're put in by themselves (16:52)", () => {
    const rows = tableRows(ks, strip(ks, "X6"));
    expect(rows.map((r) => `${r.no ?? "-"} ${r.what}${r.byItself ? " (by itself)" : ""}`)).toEqual([
      "- End bracket (by itself)",
      "1 Feed-through",
      "2 Feed-through",
      "3 Feed-through",
      "4 Feed-through",
      "- End plate (by itself)",
      "5 Fused / Feed-through",
      "5.1 Lower · Feed-through",
      "5.2 Upper · Fused",
      "- End plate (by itself)",
      "- End bracket (by itself)",
    ]);
  });
  test("a plate says which block dictates it and why; a bracket says it carries the group marker where the strip shows it", () => {
    const rows = tableRows(ks, strip(ks, "X6"));
    expect(rows[5]!.note).toBe("block 4 dictates it: the profile changes");
    expect(rows[9]!.note).toBe("block 5 dictates it: it closes the run");
    expect(tableRows(ks, strip(ks, "X7"))[0]!.note).toBe("X7 on it as the group marker, the strip's setting");
    expect(rows[0]!.note).toBe("");
  });
  test("a stacked block is one row, a sub-row a level, the lower first (17:29, 09:45), each with its own number", () => {
    const rows = tableRows(ks, strip(ks, "X19"));
    const b = rows.find((r) => r.no === "1")!;
    expect(b).toMatchObject({ kind: "block", what: "Feed-through / Disconnect / Feed-through", note: "3 levels" });
    expect([b.level, b.number]).toEqual([undefined, undefined]);
    expect(rows.filter((r) => r.kind === "level").map((r) => `${r.no} ${r.what}`)).toEqual(["1.1 Lower · Feed-through", "1.2 Middle · Disconnect", "1.3 Upper · Feed-through"]);
    expect(rows.filter((r) => r.kind === "level").map((r) => r.level)).toEqual([2, 1, 0]);
    expect(rows.filter((r) => r.kind === "level").every((r) => /^\d+-\d+$/.test(r.number!.tag))).toBe(true);
  });
  test("a block's row has its one number (v0.9 E904), or nothing", () => {
    const rows = tableRows(ks, strip(ks, "X0"));
    expect(rows.find((r) => r.no === "1")!.number!.tag).toMatch(/^\d+-\d+$/);
    const p = clone(ks);
    const b = stripBlocks(strip(p, "X0").rs)[0]!;
    delete b.levels[0]!.on;
    expect(tableRows(p, strip(p, "X0")).find((r) => r.no === "1")!.number).toBeUndefined();
  });
  test("a level's potential is its number's wire: its line and number, as Simulate says it", () => {
    const rows = tableRows(ks, strip(ks, "X0")).filter((r) => r.potential);
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) expect(r.potential!.name).toBeTruthy();
  });
});

describe("v0.9 E400: adding without going back to the top, taking out, dragging (16:50, 17:26)", () => {
  test("a copy of the block above takes its levels and setup, never its numbers; the strip's default; a gap, 10 mm", () => {
    const p = clone(ks);
    const w = where(p, "X6");
    const b5 = stripBlocks(strip(p, "X6").rs)[4]!;
    const copy = addStripPiece(p, w.page, w.rail, "X6", "copy", b5.id);
    expect(copy.kind).toBe("block");
    expect(copy.kind === "block" && copy.levels.map((l) => [l.fn, l.on])).toEqual([["fuse", undefined], ["feed", undefined]]);
    const d = addStripPiece(p, w.page, w.rail, "X6", "default", copy.id);
    expect(d.kind === "block" && d.levels).toEqual([{ fn: "feed" }]);
    const g = addStripPiece(p, w.page, w.rail, "X6", "gap", d.id);
    expect(g).toMatchObject({ kind: "gap", len: 10 });
    expect(kinds(p, "X6").slice(6)).toEqual(["5 Fused / Feed-through", "5.1 Lower · Feed-through", "5.2 Upper · Fused", "6 Fused / Feed-through", "6.1 Lower · Feed-through", "6.2 Upper · Fused", "- End plate", "7 Feed-through", "- End plate", "- End bracket", "- Gap", ]);
  });
  test("a gap closes one run and starts the next, each with its brackets; its length is typed", () => {
    const p = clone(ks);
    const w = where(p, "X6");
    const b2 = stripBlocks(strip(p, "X6").rs)[1]!;
    const g = addStripPiece(p, w.page, w.rail, "X6", "gap", b2.id);
    setStripGap(p, w.page, w.rail, "X6", g.id, 24);
    const rows = tableRows(p, strip(p, "X6"));
    const gi = rows.findIndex((r) => r.kind === "gap");
    expect(rows[gi]).toMatchObject({ len: 24, w: 24 });
    expect([rows[gi - 2]!.what, rows[gi - 1]!.what, rows[gi + 1]!.what]).toEqual(["End plate", "End bracket", "End bracket"]);
    expect(() => setStripGap(p, w.page, w.rail, "X6", g.id, -1)).toThrow();
  });
  test("Del takes out only what's picked, an empty block too; a jumper from or to a block taken out goes with it", () => {
    const p = clone(ks);
    const w = where(p, "X6");
    const bs = stripBlocks(strip(p, "X6").rs);
    const before = (strip(p, "X6").rs.jumpers ?? []).length;
    const j = strip(p, "X6").rs.jumpers![0]!;
    removeStripPieces(p, w.page, w.rail, "X6", [j.to]);
    expect(stripBlocks(strip(p, "X6").rs).length).toBe(bs.length - 1);
    expect((strip(p, "X6").rs.jumpers ?? []).length).toBe(before - 1);
    expect(() => removeStripPieces(p, w.page, w.rail, "X6", ["nothing"])).toThrow();
  });
  test("rows dragged into a new order: the picked ones together, before the row dropped on; a stacked block's levels with it", () => {
    const p = clone(ks);
    const w = where(p, "X6");
    const bs = stripBlocks(strip(p, "X6").rs);
    moveStripPieces(p, w.page, w.rail, "X6", [bs[4]!.id], bs[0]!.id);
    expect(stripBlocks(strip(p, "X6").rs).map((b) => b.id)).toEqual([bs[4]!.id, bs[0]!.id, bs[1]!.id, bs[2]!.id, bs[3]!.id]);
    moveStripPieces(p, w.page, w.rail, "X6", [bs[4]!.id], null);
    expect(stripBlocks(strip(p, "X6").rs).map((b) => b.id)).toEqual(bs.map((b) => b.id));
  });
  test("Put in number order: blocks moved with their numbers, empty ones after them, gaps where they were; one undo", () => {
    const p = clone(ks);
    const w = where(p, "X0");
    const bs = stripBlocks(strip(p, "X0").rs);
    moveStripPieces(p, w.page, w.rail, "X0", [bs[0]!.id], null);
    const empty = addStripPiece(p, w.page, w.rail, "X0", "default", bs[2]!.id);
    stripInNumberOrder(p, w.page, w.rail, "X0");
    const after = stripBlocks(strip(p, "X0").rs);
    expect(after[0]!.id).toBe(bs[0]!.id);
    expect(after.at(-1)!.id).toBe(empty.id);
  });
  test("a jumper's blocks are kept as ids, so a row dragged takes its end with it", () => {
    const p = clone(ks);
    const w = where(p, "X0");
    const bs = stripBlocks(strip(p, "X0").rs);
    const j = addStripJumper(p, w.page, w.rail, "X0", [bs[0]!.id, bs[1]!.id], 0);
    moveStripPieces(p, w.page, w.rail, "X0", [bs[1]!.id], bs[0]!.id);
    expect(strip(p, "X0").rs.jumpers!.find((x) => x.id === j.id)).toMatchObject({ from: bs[1]!.id, to: bs[0]!.id });
  });
});
