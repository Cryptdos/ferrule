import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { placedStrips, stripBlocks, type PlacedStrip } from "./strips";
import { tableRows } from "./termtable";

// v0.9 E452: a worked-out panel end, and an earth's (ruled 15:39, as suggested): an earth's panel end is worked out as a
// potential's is, so the two read alike; a worked-out end stays one you can type over, its hover saying so. Found on
// 0.9.145: an earth's Panel 1 read *free*, where a boundary terminal's showed its number, dashed.
const ks = buildKs01(null).project;
const strip = (p: Project, n: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === n)!;

describe("v0.9 E452: an earth's panel end worked out", () => {
  test("X5's earth, not at the boundary: its panel end shows its field number, worked out, as a boundary terminal's does", () => {
    const ps = strip(ks, "X5");
    const earth = stripBlocks(ps.rs).find((b) => b.levels.every((l) => l.fn === "earth"))!;
    const row = tableRows(ks, ps).find((r) => r.block === earth.id && r.kind === "block")!;
    const f1 = row.cells!.find((c) => c.conn === "f1")!;
    const p1 = row.cells!.find((c) => c.conn === "p1")!;
    expect(f1.worked).toBeUndefined();
    expect(p1).toMatchObject({ worked: true, id: f1.id, tag: f1.tag });
  });
  test("its hover says it's worked out, and can be typed over", () => {
    const win = readFileSync(new URL("../web/components/TerminalsWindow.svelte", import.meta.url), "utf8");
    expect(win).toContain("Worked out: the boundary or earth terminal's panel end, the same number. Type over it to put a number of your own here; empty it and this comes back");
  });
});
