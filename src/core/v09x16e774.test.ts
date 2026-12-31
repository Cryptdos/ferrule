import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { addStripJumper, moveStripPieces } from "./ops";
import { placedStrips, stripBlocks } from "./strips";

/** v0.9 E774: the Terminals table on the grid, and a jumper as its rows are dragged. */
describe("v0.9 E774: rows dragged through a jumper", () => {
  const base = buildCp01(null).project;
  const at = (p: typeof base, name: string) => placedStrips(p).find((s) => s.rs.strip === name)!;
  test("it goes on joining what it joined; what comes between at another potential, or an earth, has its tooth out", () => {
    const p = structuredClone(base);
    const s = at(p, "X2");
    const bs = stripBlocks(s.rs);
    const j = addStripJumper(p, s.page.id, s.rail.id, "X2", [bs[5]!.id, bs[7]!.id], 0);
    // Its first block dragged up to second: 2, then what was 2 to 5 between, then what was 7, 8.
    moveStripPieces(p, s.page.id, s.rail.id, "X2", [bs[5]!.id], bs[1]!.id);
    const now = at(p, "X2").rs.jumpers!.find((x) => x.id === j.id)!;
    expect([now.from, now.to]).toEqual([bs[5]!.id, bs[7]!.id]);
    expect(now.out).toEqual([bs[1]!.id, bs[2]!.id, bs[3]!.id, bs[4]!.id, bs[6]!.id]);
  });
  test("dragged past its other end, its ends are the first and the last of its blocks", () => {
    const p = structuredClone(base);
    const s = at(p, "X2");
    const bs = stripBlocks(s.rs);
    const j = addStripJumper(p, s.page.id, s.rail.id, "X2", [bs[5]!.id, bs[6]!.id], 0);
    moveStripPieces(p, s.page.id, s.rail.id, "X2", [bs[5]!.id], bs[7]!.id);
    const now = at(p, "X2").rs.jumpers!.find((x) => x.id === j.id)!;
    expect([now.from, now.to]).toEqual([bs[6]!.id, bs[5]!.id]);
    expect(now.out).toBeUndefined();
  });
  test("a strip's table isn't sorted or grouped: its order is the rail's", () => {
    const src = readFileSync(new URL("../web/components/TermTable.svelte", import.meta.url), "utf8");
    expect(src).toMatch(/\n    ordered\n/);
  });
});
