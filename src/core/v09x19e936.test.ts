import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { buildLargest } from "../bench/largest";
import { buildPack } from "./buildpack";
import { buttsUp, fitOrder, type Run } from "./fitorder";
import { panelPlates } from "./ga";
import { cutPieces } from "./schedules";

/**
 * v0.9 E936 (ruled 2 Jan 2027, 05:56: "you'd probably want to fit starting from say the top down … I feel like if you did one
 * then two, then you gotta fit three, you gotta squeeze three in between"): rail and trunking go on from the top down and
 * left to right, and nothing's squeezed in between two pieces that are fixed.
 */
const run = (id: string, x: number, y: number, w: number, h: number): Run => ({ id, x, y, w, h, up: h > w });
const ids = (rs: readonly Run[]) => rs.map((r) => r.id).join("");
/** Those that go on with a piece fixed at each of their two ends already. */
const squeezed = (out: readonly Run[]): string[] => out.filter((r, i) => new Set(buttsUp(r, out.slice(0, i)).map((q) => q.end)).size > 1).map((r) => r.id);

describe("v0.9 E936: from the top down", () => {
  test("KS-01's first plate, which it was found on: its top, its left side, the row between, its right side, then its foot", () => {
    const { project: p } = buildKs01(null);
    const plate = panelPlates(p)[0]!;
    const at = new Map(plate.gaItems!.map((it) => [it.id, it]));
    const mine = cutPieces(p).filter((c) => c.page === plate.id && c.section.startsWith("Trunking")).map((c) => at.get(c.id)!);
    expect(mine.map((it) => [it.x, it.y, it.upright ? "up" : "across"])).toEqual([
      [25, 620, "across"],
      [25, 660, "up"],
      [65, 740, "across"],
      [385, 660, "up"],
      [25, 920, "across"],
      [185, 920, "across"],
    ]);
    // The same numbers on the step, in the same order, its rail after them.
    const step = buildPack(p).find((q) => q.fitRuns && q.of === "Backplate C1")!;
    expect(step.rows.filter((r) => /^(Trunking|DIN rail)/.test(r.group!)).map((r) => r.no)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
  test("a bay at a time where uprights run the whole height, each row before the upright that would close it in", () => {
    // Three uprights, three rows in each of the two bays between them.
    const rs = [run("L", 0, 0, 40, 400), run("M", 200, 0, 40, 400), run("R", 400, 0, 40, 400), ...[0, 150, 300].flatMap((y, i) => [run(String(i + 1), 40, y, 160, 40), run(String(i + 4), 240, y, 160, 40)])];
    expect(ids(fitOrder(rs))).toBe("L123M456R");
    expect(squeezed(fitOrder(rs))).toEqual([]);
  });
  test("top to bottom and left to right where nothing closes another in; end to end, and round a ring, each once", () => {
    expect(ids(fitOrder([run("c", 20, 400, 300, 40), run("b", 340, 20, 300, 40), run("a", 20, 20, 300, 40)]))).toBe("abc");
    expect(ids(fitOrder([run("b", 100, 0, 300, 40), run("a", 0, 0, 100, 40)]))).toBe("ab");
    const ring = [run("a", 0, 0, 160, 40), run("b", 160, 0, 40, 160), run("c", 40, 160, 160, 40), run("d", 0, 40, 40, 170)];
    expect(ids(fitOrder(ring))).toBe("abdc");
    expect(squeezed(fitOrder(ring))).toEqual([]);
  });
  test("whatever the frame: every piece once, none squeezed in, and none before one that's higher and left of it but to keep it so", () => {
    // Frames by the thousand: rows and uprights at random, some through, some between.
    let seed = 1;
    const rnd = (n: number) => ((seed = (seed * 48271) % 2147483647) % n);
    for (let t = 0; t < 2000; t++) {
      const xs = [0, ...Array.from({ length: 1 + rnd(3) }, (_, i) => 200 * (i + 1))];
      const ys = [0, ...Array.from({ length: 1 + rnd(4) }, (_, i) => 150 * (i + 1))];
      const rs: Run[] = [];
      const through = rnd(2) === 0;
      if (through) {
        for (const x of xs) rs.push(run(`u${x}`, x, 0, 40, ys.at(-1)! + 40));
        for (const y of ys) for (const [i, x] of xs.slice(1).entries()) if (rnd(4)) rs.push(run(`r${x}.${y}`, xs[i]! + 40, y, x - xs[i]! - 40, 40));
      } else {
        for (const y of ys) rs.push(run(`r${y}`, 0, y, xs.at(-1)! + 40, 40));
        for (const x of xs) for (const [i, y] of ys.slice(1).entries()) if (rnd(4)) rs.push(run(`u${x}.${y}`, x, ys[i]! + 40, 40, y - ys[i]! - 40));
      }
      const out = fitOrder(rs);
      expect([...out].map((r) => r.id).sort()).toEqual(rs.map((r) => r.id).sort());
      expect(squeezed(out)).toEqual([]);
    }
  });
  test("the largest panel's plate: a left side, its rows down to its foot, the middle, the next rows, the right", () => {
    const p = buildLargest();
    const plate = panelPlates(p)[1]!;
    const at = new Map(plate.gaItems!.map((it) => [it.id, it]));
    const mine = cutPieces(p).filter((c) => c.page === plate.id && c.section.startsWith("Trunking")).map((c) => at.get(c.id)!);
    expect(mine.map((it) => (it.upright || it.h > it.w ? "|" : "-")).join("")).toBe("|------|------|");
  });
});
