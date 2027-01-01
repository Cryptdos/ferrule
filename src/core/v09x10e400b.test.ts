/**
 * v0.9.x10 PR 4: E400 aligned with its entry and `v2-loose-b3.png` (asked in chat, 24 Dec 2026, 13:21): a run of
 * numbers dropped on the foot row, and a fused or disconnect terminal's potential, found while checking.
 */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { blocksForNumbers } from "./ops";
import { stripNumbers } from "./termnums";
import { placedStrips, stripBlocks } from "./strips";
import type { TermBlock } from "./model";

const fresh = () => buildKs01(null).project;
const strip = (p: ReturnType<typeof fresh>, name: string) => placedStrips(p).find((q) => q.rs.strip === name)!;

describe("E400: a run of numbers dropped on the foot row, a block each, copies of the last (16:48)", () => {
  test("each number on its own copy's lower level, in the order dropped; one undo's worth, the copies picked", () => {
    const p = fresh();
    // X25, the 24 V ring's two blocks of three connections (v0.9 E584): both their numbers dropped on the foot row.
    const x25 = strip(p, "X25");
    const two = stripBlocks(x25.rs).map((b) => b.levels[0]!.on!);
    const { made, left } = blocksForNumbers(p, x25.page.id, x25.rail.id, "X25", two);
    expect([made.length, left]).toEqual([2, []]);
    const bs = stripBlocks(strip(p, "X25").rs);
    // Copies of the last: its levels and connections, never its numbers; the two they came off left free, where they are.
    expect(bs.map((b) => [b.levels[0]!.conns, b.levels[0]!.on])).toEqual([[3, undefined], [3, undefined], [3, two[0]], [3, two[1]]]);
  });
  test("a stacked last block's copies take each number on the lower level (R56)", () => {
    const p = fresh();
    const x22 = strip(p, "X22");
    const n = stripBlocks(x22.rs)[4]!.levels[1]!.on!;
    const { made } = blocksForNumbers(p, x22.page.id, x22.rail.id, "X22", [n]);
    expect((made[0] as TermBlock).levels.map((l) => l.on)).toEqual([undefined, n]);
  });
  test("a number that isn't the strip's is left, and said; none of them its own, nothing changes", () => {
    const p = fresh();
    const x22 = strip(p, "X22");
    const before = JSON.stringify(x22.rs);
    expect(() => blocksForNumbers(p, x22.page.id, x22.rail.id, "X22", ["nothing-of-the-strip"])).toThrow("That number isn't X22's");
    expect(JSON.stringify(x22.rs)).toBe(before);
  });
});

describe("E400: a fused or disconnect terminal's potential, found while checking", () => {
  test("its line's (its supply side), whatever order its two wires were made in", () => {
    const p = fresh();
    const tag = (n: string) => stripNumbers(p, "X19").find((x) => x.tag === n)!.potential?.name;
    expect([tag("41-14"), tag("41-24")]).toEqual(["24V 3", "24V 3"]);
    p.conductors.reverse();
    expect([tag("41-14"), tag("41-24")]).toEqual(["24V 3", "24V 3"]);
  });
});
