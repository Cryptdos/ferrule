import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { clone, type Project } from "./model";
import { setBlockBuilderNote, setBlocks } from "./ops";
import { placedStrips, stripBlocks, stripBom, stripCovers, type PlacedStrip } from "./strips";
import { applyBlockRow, blockRows } from "./termpage";
import { tableRows } from "./termtable";
import { pushIn } from "./pushin.testkit";

/** v0.9 E408: spares, covers and notes (ruled 15:52, ruling 24; 16:04, ruling 27). */
const ks = pushIn(buildKs01(null).project);
const strip = (p: Project, name: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === name)!;
const where = (p: Project, name: string) => ({ page: strip(p, name).page.id, rail: strip(p, name).rail.id });

describe("v0.9 E408: warning covers are the designer's; v0.9 E476: one, the flash cover", () => {
  test("a flash cover is set in the block's page, ticked or not, on every block picked in one go (no Add cover since v0.9 E444)", () => {
    const p = clone(ks);
    const w = where(p, "X6");
    const bs = stripBlocks(strip(p, "X6").rs);
    applyBlockRow(p, w.page, w.rail, "X6", bs.slice(0, 4).map((b) => b.id), "flash", "1");
    expect(stripBlocks(strip(p, "X6").rs).map((b) => b.flash)).toEqual([true, true, true, true, true]);
    applyBlockRow(p, w.page, w.rail, "X6", [bs[0]!.id], "flash", "0");
    expect(stripBlocks(strip(p, "X6").rs)[0]!.flash).toBeUndefined();
  });
  test("a block's page has it as a tick, whatever the block's connection", () => {
    const ps = strip(ks, "X0");
    const row = blockRows(ks, ps, stripBlocks(ps.rs)[4]!, 3).find((r) => r.id === "flash")!;
    expect(row).toMatchObject({ category: "Finish", label: "Flash cover", value: "0", editor: { kind: "tick" } });
  });
  test("nothing's offered or added by itself: only the grid's mains mark says where a cover might go", () => {
    const rows = tableRows(ks, strip(ks, "X0"));
    expect(rows.filter((r) => r.mains).map((r) => r.no)).toEqual(["1", "2", "3", "28"]);
    expect(rows.filter((r) => r.flash).map((r) => r.no)).toEqual(["1"]);
  });
});

describe("v0.9 E408, E476: named generically, counted, fitted", () => {
  test("KS-01: X0's L1, push-in, and X6's screw block each with a flash cover, by connection and size", () => {
    expect(stripCovers(ks, strip(ks, "X0").rs).map((c) => [c.what, c.blocks.length])).toEqual([["Flash cover, for 2.5 mm² push-in terminal blocks", 1]]);
    expect(stripCovers(ks, strip(ks, "X6").rs).map((c) => c.what)).toEqual(["Flash cover, for 4 mm² screw terminal blocks"]);
  });
  test("on the bill and the pick list, a line a connection and size; in the pack's steps on their blocks' lines", () => {
    const bom = stripBom(ks, strip(ks, "X0").rs, strip(ks, "X0").pieces);
    expect(bom.filter((l) => l.what.startsWith("Flash"))).toEqual([{ what: "Flash cover, for 2.5 mm² push-in terminal blocks", n: 1 }]);
    const x0 = buildPack(ks).filter((pg) => pg.strip?.name === "X0");
    const lines = x0.flatMap((pg) => pg.strip!.lines);
    // X0's first, on L1, numbered by where it is (v0.9 E804).
    // Its part, then what to do under it, since v0.9 E576.
    const l1 = lines.find((l) => l.do.includes("Its flash cover on"))!;
    expect(l1.marker).toMatch(/^\d+-\d+$/);
    expect(l1.do).toEqual([`Marker in on the field side: ${l1.marker}`, "Its flash cover on"]);
    expect(lines.some((l) => /across blocks|Warning cover/.test(l.what))).toBe(false);
    const x6 = buildPack(ks).filter((pg) => pg.strip?.name === "X6").flatMap((pg) => pg.strip!.lines);
    expect(x6.find((l) => l.do.includes("Its flash cover on"))!.part).toMatch(/^Screw, fused \/ feed-through/);
  });
  // Its note for the builder since v0.9 E553 (its *Note*, printed nowhere, gone): a spare has no terminal in Draft.
  test("a spare is the designer's, placed like any block, its note for the builder saying what it's provision for (C5)", () => {
    const p = clone(ks);
    const w = where(p, "X30");
    const b = stripBlocks(strip(p, "X30").rs)[0]!;
    setBlockBuilderNote(p, w.page, w.rail, "X30", [b.id], "spare: a second sensor");
    expect(tableRows(p, strip(p, "X30")).find((r) => r.no === "1")!.forBuilder).toBe("spare: a second sensor");
  });
});
