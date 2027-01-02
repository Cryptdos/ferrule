import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildKs01 } from "../bench/ks01";
import { buildPack, passesOf, type PackMark } from "./buildpack";

const hole = (x: number, y: number): PackMark => ({ kind: "hole", x, y, d: 4 });

describe("v0.9 E20: marking out in passes, the figures the mark-out spacing apart (5 mm then, 10 by v0.9 E109)", () => {
  test("the entry's case: 4, 5, 10, 12, 15, 18, 19 make 4, 10, 15; 5, 12, 18; 19", () => {
    const ps = passesOf([4, 5, 10, 12, 15, 18, 19].map((x) => hole(x, 50)), 5);
    expect(ps.map((p) => p.map((m) => m.x))).toEqual([[4, 10, 15], [5, 12, 18], [19]]);
  });
  test("a mark's two figures on one pass: down as well as across", () => {
    const ps = passesOf([hole(10, 10), hole(30, 12), hole(50, 40)]);
    expect(ps.map((p) => p.map((m) => [m.x, m.y]))).toEqual([[[10, 10], [50, 40]], [[30, 12]]]);
  });
  test("KS-01: each pass's figures at least 10 mm apart; a later pass greys what's made, without its figures", () => {
    const { project: p } = buildKs01(null);
    const pages = buildPack(p).filter((pg) => pg.title === "Mark out");
    expect(pages.some((pg) => /pass 2 of/.test(pg.of))).toBe(true);
    for (const pg of pages) {
      // A page of centre lines and outlines has all its figures (v0.9 E935), one under another; nothing's drilled by them.
      for (const dir of pg.drawn ? [] : (["h", "v"] as const)) {
        const at = (pg.runs ?? []).filter((r) => r.dir === dir).map((r) => r.at).sort((a, b) => a - b);
        for (let i = 1; i < at.length; i++) expect(at[i]! - at[i - 1]!).toBeGreaterThanOrEqual(10);
      }
      if (/pass [2-9]/.test(pg.of)) expect(pg.marks!.some((m) => m.done)).toBe(true);
    }
    const s = readFileSync(join(import.meta.dir, "../web/components/PackPiece.svelte"), "utf8");
    expect(s).toContain("class:light={drills ? !m.heavy : m.done}");
  });
});
