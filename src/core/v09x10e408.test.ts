import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { clone, type Project } from "./model";
import { addCovers, setBlocks } from "./ops";
import { COVER_FORMS, coverOff, placedStrips, stripBlocks, stripBom, stripCovers, type PlacedStrip } from "./strips";
import { blockRows } from "./termpage";
import { tableRows } from "./termtable";

/** v0.9 E408: spares, covers and notes (ruled 15:52, ruling 24; 16:04, ruling 27). */
const ks = buildKs01(null).project;
const strip = (p: Project, name: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === name)!;
const where = (p: Project, name: string) => ({ page: strip(p, name).page.id, rail: strip(p, name).rail.id });

describe("v0.9 E408: warning covers are the designer's, each form by its block's connection", () => {
  test("a clip-on cover over a screw block's screw; on push-in, a flash marker or a cover across a group", () => {
    expect(COVER_FORMS).toEqual({ screw: ["clip"], push: ["marker", "group"] });
    expect(coverOff("clip", "push")).toBe("a clip-on cover goes over a screw block's screw");
    expect(coverOff("group", "screw")).toBe("a flash marker or a cover across a group is a push-in block's");
    expect(coverOff("marker", "push")).toBe("");
  });
  test("Add cover puts the form on every picked block that takes it, in one go; the rest are counted and left", () => {
    const p = clone(ks);
    const w = where(p, "X6");
    const bs = stripBlocks(strip(p, "X6").rs);
    expect(addCovers(p, w.page, w.rail, "X6", bs.map((b) => b.id), "marker")).toEqual({ covered: 4, skipped: 1 });
    expect(stripBlocks(strip(p, "X6").rs).map((b) => b.cover)).toEqual(["marker", "marker", "marker", "marker", "clip"]);
    expect(() => addCovers(p, w.page, w.rail, "X6", [bs[0]!.id], "clip")).toThrow("None of those blocks takes a clip-on cover");
    addCovers(p, w.page, w.rail, "X6", [bs[0]!.id], null);
    expect(stripBlocks(strip(p, "X6").rs)[0]!.cover).toBeUndefined();
  });
  test("a block's page greys the forms its connection can't take", () => {
    const ps = strip(ks, "X0");
    const rows = blockRows(ks, ps, stripBlocks(ps.rs)[4]!, 3);
    const c = rows.find((r) => r.id === "cover")!.editor;
    expect(c.kind === "select" && c.options.map((o) => [o.value, !!o.off])).toEqual([["", false], ["clip", true], ["marker", false], ["group", false]]);
  });
  test("nothing's offered or added by itself: only the grid's mains mark says where a cover might go", () => {
    const rows = tableRows(ks, strip(ks, "X0"));
    expect(rows.filter((r) => r.mains).map((r) => r.no)).toEqual(["1", "2", "3", "28"]);
    expect(rows.filter((r) => r.cover).map((r) => [r.no, r.cover])).toEqual([["1", "marker"], ["2", "group"], ["3", "group"]]);
  });
});

describe("v0.9 E408: named generically, counted, fitted", () => {
  test("KS-01: a flash marker on X0's L1, one cover across L2 and L3, a clip-on cover on X6's screw block", () => {
    expect(stripCovers(ks, strip(ks, "X0").rs).map((c) => [c.what, c.blocks.length])).toEqual([
      ["Warning marker, flash symbol", 1],
      ["Warning cover, flash symbol, across 2 terminal blocks", 2],
    ]);
    expect(stripCovers(ks, strip(ks, "X6").rs).map((c) => c.what)).toEqual(["Warning cover, flash symbol, for 4 mm² terminal blocks"]);
  });
  test("on the bill and the pick list, by name; in the pack's steps with their blocks, a group's after its last", () => {
    const bom = stripBom(ks, strip(ks, "X0").rs, strip(ks, "X0").pieces);
    expect(bom.filter((l) => l.what.startsWith("Warning"))).toEqual([
      { what: "Warning marker, flash symbol", n: 1 },
      { what: "Warning cover, flash symbol, across 2 terminal blocks", n: 1 },
    ]);
    const x0 = buildPack(ks).filter((pg) => pg.strip?.name === "X0");
    const lines = x0.flatMap((pg) => pg.strip!.lines);
    expect(lines.find((l) => l.marker === "1-8")!.what).toBe("Feed-through: marker in, click it on, a flash marker in by its marker");
    const i = lines.findIndex((l) => l.marker === "1-11");
    expect(lines[i + 1]!.what).toBe("Warning cover, flash symbol, across 2 terminal blocks: clip it on across blocks 2 to 3");
    const x6 = buildPack(ks).filter((pg) => pg.strip?.name === "X6").flatMap((pg) => pg.strip!.lines);
    expect(x6.find((l) => l.what.includes("warning cover on"))!.what).toMatch(/^Fused \/ Feed-through.*, its warning cover on$/);
  });
  test("a spare is the designer's, placed like any block, its note saying what it's provision for (C5)", () => {
    const p = clone(ks);
    const w = where(p, "X5");
    const b = stripBlocks(strip(p, "X5").rs)[0]!;
    setBlocks(p, w.page, w.rail, "X5", [b.id], { note: "spare: a second sensor" });
    expect(tableRows(p, strip(p, "X5")).find((r) => r.no === "1")!.said).toBe("spare: a second sensor");
  });
});
