import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { buildLargest } from "../bench/largest";
import { buildPack, passesOf, type PackMark } from "./buildpack";
import type { Project } from "./model";

/**
 * v0.9 E948 (ruled 2 Jan 2027, 06:46, on a page of a door whose fourth lamp of a row was on the next): "can we prioritise same
 * row/col going in at the same time. or the same type. so you pick up the same type things at the same time". Marked out a
 * row at a time; fitted a type at a time (its tests are v0.9 E905's).
 */
const hole = (x: number, y: number, of = "", plate = false): PackMark => ({ kind: "hole", x, y, d: plate ? 3.2 : 22.3, of, ...(plate ? { plate: true as const } : {}) });
const row = (n: number, y: number, x0 = 50) => Array.from({ length: n }, (_, i) => hole(x0 + i * 60, y));
const room = (max: number) => ({ lines: () => 1, max });
const sizes = (ps: PackMark[][]) => ps.map((p) => p.length);

describe("v0.9 E948: marked out a row at a time", () => {
  test("down the piece, and a row isn't split between two pages where it goes whole on one", () => {
    // Two rows of five, seven to a page: five and five, not seven and three.
    const two = passesOf([...row(5, 100), ...row(5, 200)], 15, room(7));
    expect(two.map((p) => [...new Set(p.map((m) => m.y))])).toEqual([[100], [200]]);
    // Three of four, ten to a page: two on the first and the last on the next, as four and four and two would take as many.
    expect(sizes(passesOf([...row(4, 100), ...row(4, 200), ...row(4, 300)], 15, room(10)))).toEqual([8, 4]);
  });
  test("one longer than a page takes is split, and a row is where keeping it whole would take a page more", () => {
    expect(sizes(passesOf(row(12, 100), 15, room(10)))).toEqual([10, 2]);
    // Rows of six, ten to a page, five of them: whole they'd take five pages, and three split.
    expect(passesOf([1, 2, 3, 4, 5].flatMap((i) => row(6, 100 * i)), 15, room(10)).length).toBe(3);
  });
  test("a column at a time only where that's fewer", () => {
    // Columns 60 apart and rows 10: no two rows on a page at 15, so a page a row; down the columns it's no better, and the rows stay.
    const grid = [0, 1, 2].flatMap((r) => row(4, 100 + 10 * r));
    expect(passesOf(grid, 15).every((p) => new Set(p.map((m) => m.y)).size === p.length / 4)).toBe(true);
  });
  test("a label plate's holes on the one page (v0.9 E939)", () => {
    const plates = ["LP1", "LP2", "LP3"].flatMap((of, i) => [hole(100, 300 + 40 * i, of, true), hole(300, 300 + 40 * i, of, true)]);
    for (const p of passesOf([...row(5, 100), ...plates], 15, room(8))) for (const of of new Set(p.filter((m) => m.plate).map((m) => m.of))) expect([of, p.filter((m) => m.of === of).length]).toEqual([of, 2]);
  });
  test("on the examples: no row of holes is on two pages, nor a plate's; but where a door has more than its figures allow", () => {
    const all: [string, Project][] = [...([["KS-01", buildKs01], ["CP-01", buildCp01], ["CP-02", buildCp02], ["DB-01", buildDb01], ["BMS-01", buildBms01]] as const).map(([n, b]): [string, Project] => [n, b(null).project]), ["the largest", buildLargest()]];
    for (const [name, p] of all) {
      const on = new Map<string, Set<number>>();
      buildPack(p).forEach((q, n) => {
        if (q.title !== "Mark out") return;
        const piece = q.of.replace(/ \((?:part|pass) .*\)$/, "");
        for (const m of q.marks!.filter((x) => x.letter && x.kind === "hole")) {
          const key = m.plate ? `${piece} ${m.of}` : `${piece} at ${m.y}`;
          on.set(key, (on.get(key) ?? new Set()).add(n));
        }
      });
      const split = [...on].filter(([, pages]) => pages.size > 1).map(([key]) => key);
      expect([name, split]).toEqual([name, SPLIT[name] ?? []]);
    }
  });
});
/** KS-01's door has marks too near each other to be on one page together (v0.9 E109). */
const SPLIT: Record<string, string[]> = { "KS-01": ["Door at 286"] };
