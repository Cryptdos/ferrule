import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { clone, type Project, type TermBlock } from "./model";
import { setBlocks } from "./ops";
import { placedStrips, stripBlocks, stripBom, stripBuilt, stripCovers, type PlacedStrip } from "./strips";
import { blockRows } from "./termpage";

// v0.9 E562: a part's setup stays free for the bill (ruled 26 Dec 2026, 23:18), R57. Ferrule doesn't refuse a setting
// because one maker's range lacks it: a finish, a cover or a colour stays offered, so the bill can be right for another
// maker's, drawn as set. Raised on 0.9.153: an earth block's Colour and Flash cover, and a fused block's flash cover
// (a two-level fused block's fuse is an add-on, so the photographed one takes no cover).
const ks = buildKs01(null).project;
const strip = (p: Project, n: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === n)!;

describe("v0.9 E562: a part's setup stays free for the bill (R57)", () => {
  test("rules.md holds R57, after R56, its number not used before", () => {
    const rules = readFileSync(new URL("../../docs/rules.md", import.meta.url), "utf8");
    expect(rules).toContain("**R57. A part's setup isn't held to what one maker makes** (v0.9 E562, ruled 26 Dec 2026, 23:18)");
    expect(rules.match(/\*\*R57\./g)!.length).toBe(1);
    expect(rules).toContain("an earth block keeps its *Colour* and *Flash cover*, a fused block its flash cover");
  });
  test("an earth block offers its Colour and Flash cover; a fused block its Flash cover", () => {
    const blocks = (n: string) => stripBlocks(strip(ks, n).rs);
    const rows = (n: string, b: TermBlock) => blockRows(ks, strip(ks, n), b, 1).map((r) => r.id);
    const earth = placedStrips(ks).flatMap((ps) => stripBlocks(ps.rs).filter((b) => b.levels.every((l) => l.fn === "earth")).map((b) => ({ n: ps.rs.strip, b })))[0]!;
    expect(rows(earth.n, earth.b)).toEqual(expect.arrayContaining(["colour", "flash"]));
    const fused = blocks("X22").find((b) => b.levels.some((l) => l.fn === "fuse"))!;
    expect(rows("X22", fused)).toContain("flash");
  });
  test("a fused block given a flash cover has it counted on the bill, nothing refusing it", () => {
    const p = clone(ks);
    const ps = strip(p, "X22");
    const fused = stripBlocks(ps.rs).find((b) => b.levels.some((l) => l.fn === "fuse"))!;
    setBlocks(p, ps.page.id, ps.rail.id, "X22", [fused.id], { flash: true });
    const after = strip(p, "X22");
    expect(stripCovers(p, after.rs).flatMap((c) => c.blocks.map((b) => b.id))).toContain(fused.id);
    expect(stripBom(p, after.rs, stripBuilt(p, after.rs)).some((l) => l.what.startsWith("Flash cover"))).toBe(true);
  });
});
