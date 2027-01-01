import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { buildPack, marksOf, piecesOf, type PackMark, type PackPage } from "./buildpack";
import type { Project } from "./model";
import { DRILL_LIST, drillList, fitPages, type DrillGroup } from "./packfit";
import { oddSizes, pageKey, placeLetters } from "./packpages";
import { pieceFrame } from "./packplace";

/**
 * v0.9 E906 (ruled 1 Jan 2027, 07:44, "as long as they maintain the readability that we need"): a piece is drilled and cut on
 * one page, a size at a time, each hole by the letter it was marked out with. CP-02's door was four pages, KS-01's eleven.
 */
const all: [string, Project][] = ([["KS-01", buildKs01], ["CP-01", buildCp01], ["CP-02", buildCp02], ["DB-01", buildDb01], ["BMS-01", buildBms01]] as const).map(([n, b]) => [n, b(null).project]);
const packs = new Map(all.map(([n, p]) => [n, buildPack(p)] as const));
const drills = (n: string) => packs.get(n)!.filter((q) => q.drill);
const each = (q: PackPage) => q.drill!.flatMap((g) => g.rows.flatMap((r) => r.each.map((e) => ({ ...e, what: g.what }))));
/** A piece's marks by the letter each has on its marking out. */
const marked = (name: string, of: string) => new Map(packs.get(name)!.filter((q) => q.title === "Mark out" && q.of.replace(/ \((part|pass)[^)]*\)$/, "") === of).flatMap((q) => q.marks!.filter((m) => m.letter).map((m) => [m.letter!, m] as const)));

describe("v0.9 E906: a piece drilled and cut on one page", () => {
  test("every hole and every cut-out once, on its own piece, by the letter it was marked out with and at its size", () => {
    for (const [name, p] of all) {
      for (const pc of piecesOf(p)) {
        const want = marksOf(p, pc).filter((m) => m.kind !== "shaft");
        const pages = drills(name).filter((q) => q.of === pc.name);
        expect([name, pc.name, new Set(pages.map((q) => q.step)).size]).toEqual([name, pc.name, want.length ? 1 : 0]);
        const by = marked(name, pc.name);
        const got = pages.flatMap(each);
        expect([name, pc.name, got.length, new Set(got.map((e) => e.letter)).size]).toEqual([name, pc.name, want.length, want.length]);
        for (const e of got) {
          const m = by.get(e.letter)!;
          const size = m.kind === "hole" ? `Ø${m.d}: ` : m.kind === "unset" ? "Size not set: ask before cutting" : `${m.w} × ${m.h} mm`;
          expect([name, e.letter, e.what.startsWith(size)]).toEqual([name, e.letter, true]);
          // What a cut-out's for, by it.
          expect([name, e.letter, e.says]).toEqual([name, e.letter, m.kind === "hole" ? undefined : (m.of ?? "")]);
        }
        // What's ticked off a page's list is what's heavy on it, by the same letters.
        for (const q of pages) expect(q.marks!.filter((m) => m.heavy).map((m) => m.letter).sort()).toEqual(each(q).map((e) => e.letter).sort());
      }
    }
  });
  test("a size at a time, the smallest first, then the cut-outs, then what has no size set; how many of each", () => {
    for (const [name] of all) for (const q of drills(name)) {
      const kind = (w: string) => (/^Ø/.test(w) ? 0 : /^Size not set/.test(w) ? 2 : 1);
      const whats = q.drill!.map((g) => g.what);
      expect(whats.map(kind)).toEqual(whats.map(kind).sort());
      const d = whats.filter((w) => !kind(w)).map((w) => Number(/^Ø([\d.]+)/.exec(w)![1]));
      expect(d).toEqual([...d].sort((a, b) => a - b));
      for (const g of q.drill!) if (kind(g.what) < 2 && !g.what.endsWith("(continued)")) expect([g.what, Number(/: (\d+) /.exec(g.what)![1])]).toEqual([g.what, g.rows.flatMap((r) => r.each).length]);
    }
    expect(drills("CP-02").map((q) => [q.head, q.drill!.map((g) => g.what)])).toEqual([["Drill and cut the door", ["Ø3.2: 4 holes", "Ø22.3: 60 holes", "190 × 130 mm: 1 cut-out", "Size not set: ask before cutting"]]]);
  });
  test("one page a piece: CP-02's door was four, KS-01's eleven; its step says whether it's drilled, cut or both", () => {
    for (const [name] of all) for (const q of drills(name)) expect([name, q.of, q.title]).toEqual([name, q.of, "Drill and cut"]);
    expect(drills("KS-01").map((q) => q.head)).toEqual(["Drill and cut the door", "Cut-outs in the right side", "Drill the bottom", "Drill and cut wall C1|C2, left face"]);
  });
  // Ruled 1 Jan 2027, 20:52: "no dimensions for cut out?"
  test("a cut-out has its edges from the datum, as it was marked out, on its line and round the picture; a round hole has none", () => {
    for (const [name, p] of all) for (const pc of piecesOf(p)) for (const q of drills(name).filter((x) => x.of === pc.name)) {
      const by = marked(name, pc.name);
      const over = (x: number) => (pc.kind === "inside" ? Math.round(pc.w) - x : x);
      const cuts = each(q).filter((e) => by.get(e.letter)!.kind !== "hole");
      for (const e of each(q)) {
        const m = by.get(e.letter)!;
        if (m.kind === "hole") expect([e.across, e.down]).toEqual([undefined, undefined]);
        else if (m.w === undefined) expect([e.across, e.down]).toEqual([String(over(m.x)), String(m.y)]);
        else expect([e.across, e.down]).toEqual([[over(m.x), over(m.x + m.w)].sort((a, b) => a - b).join(" to "), `${m.y} to ${m.y + m.h!}`]);
      }
      const sized = cuts.filter((e) => by.get(e.letter)!.w !== undefined);
      expect([name, q.of, !!q.runs, !!q.datum]).toEqual([name, q.of, sized.length > 0, sized.length > 0]);
      if (!sized.length) continue;
      // Each figure by its letter, and both of its edges each way there.
      for (const e of sized) for (const [dir, said] of [["h", e.across!], ["v", e.down!]] as const) expect([name, e.letter, said.split(" to ").every((f) => q.runs!.some((r) => r.dir === dir && r.text === f && r.nos!.includes(e.letter)))]).toEqual([name, e.letter, true]);
      expect(new Set(q.runs!.flatMap((r) => r.nos!))).toEqual(new Set(sized.map((e) => e.letter)));
      expect(pageKey(q).marks.some((g) => g === "datum" || g === "edges")).toBe(true);
    }
  });
});

describe("v0.9 E906: the page", () => {
  const holes = (d: number, n: number, from = 0): DrillGroup => ({ what: `Ø${d}: ${n} holes`, each: Array.from({ length: n }, (_, i) => ({ letter: `H${from + i}` })) });
  const cuts = (n: number): DrillGroup => ({ what: `92 × 92 mm: ${n} cut-outs`, each: Array.from({ length: n }, (_, i) => ({ letter: `C${i}`, says: "a meter", across: "1 to 2", down: "3 to 4" })) });
  test("its boxes a dozen across, a cut-out a row; each clear of the next, in the room over Where you are", () => {
    for (const groups of [[holes(3.2, 40), holes(22.3, 61), cuts(6)], [holes(3.2, 400)], [cuts(60)], [holes(3.2, 1)]]) {
      const placed = drillList(groups);
      expect(placed.flatMap((g) => g.rows.flatMap((r) => r.each.map((e) => e.letter)))).toEqual(groups.flatMap((g) => g.each.map((e) => e.letter)));
      for (let page = 0; page < fitPages(placed); page++) {
        let y: number = DRILL_LIST.top;
        for (const g of placed.filter((q) => q.page === page)) {
          expect(g.y).toBeGreaterThan(y);
          for (const r of g.rows) {
            expect(r.y - DRILL_LIST.row / 2).toBeGreaterThanOrEqual(y - 1e-6);
            y = r.y + DRILL_LIST.row / 2;
            expect(r.each.length).toBeLessThanOrEqual(r.each[0]!.says === undefined ? DRILL_LIST.across : 1);
          }
          expect(g.foot).toBeCloseTo(y, 6);
        }
        expect(y).toBeLessThanOrEqual(DRILL_LIST.foot);
      }
    }
    // The examples' all go on one; four hundred holes carry on, and say so.
    expect(fitPages(drillList([holes(3.2, 56), holes(4, 2), holes(22.3, 20), holes(22.5, 1), holes(30, 2), cuts(1)]))).toBe(1);
    const long = drillList([holes(3.2, 400)]);
    expect(fitPages(long)).toBe(2);
    expect(long.map((g) => g.what)).toEqual(["Ø3.2: 400 holes", "Ø3.2: 400 holes (continued)"]);
  });
  const hole = (letter: string, x: number, y: number, d = 3.2): PackMark => ({ kind: "hole", x, y, d, letter });
  test("a hole that looks like the rest and isn't has its size by its letter: the fewer of two sizes near enough to mistake", () => {
    const marks = [...Array.from({ length: 5 }, (_, i) => hole(`A${i}`, 50 * i, 0, 22.3)), hole("B", 400, 0, 22.5), hole("C", 500, 0, 3.2)];
    expect(oddSizes(marks).map((m) => m.letter)).toEqual(["A0", "A1", "A2", "A3", "A4", "B Ø22.5", "C"]);
    const door = drills("KS-01")[0]!;
    expect(oddSizes(door.marks!.filter((m) => m.heavy)).map((m) => m.letter!).filter((l) => l.includes("Ø")).sort()).toEqual(["BQ Ø4", "BR Ø4", "BU Ø22.5", "BV Ø30", "CH Ø30"]);
  });
  test("of two holes close together each has its letter on its outer side, and every letter's its own hole's", () => {
    const view = { x: 0, y: 0, w: 600, h: 400 };
    const pair = placeLetters([hole("AA", 300, 200), hole("AB", 322, 200)], 0.16, view);
    expect([pair[0]!.at[0] < 300 * 0.16, pair[1]!.at[0] > 322 * 0.16, Math.abs(pair[0]!.at[1] - 32) < 0.01, Math.abs(pair[1]!.at[1] - 32) < 0.01]).toEqual([true, true, true, true]);
    for (const [name] of all) for (const q of drills(name)) {
      const { k } = pieceFrame(q);
      const ms = oddSizes(q.marks!.filter((m) => m.heavy));
      const round = ms.filter((m) => m.kind === "hole");
      for (const l of placeLetters(ms, k, { x: 0, y: 0, w: q.area!.w, h: q.area!.h }).filter((x) => !x.to)) {
        const own = round.find((m) => m.letter === l.letter);
        if (!own) continue;
        const off = (m: PackMark) => Math.hypot(m.x * k - l.at[0], m.y * k - l.at[1]);
        expect([name, l.letter, round.every((m) => m === own || off(m) > off(own))]).toEqual([name, l.letter, true]);
      }
    }
  });
  test("a row of letters is in line: J, narrow enough to go beside its hole, is under it as the rest are", () => {
    const row = ["G", "H", "J", "K", "L"].map((l, i) => hole(l, 100 + 95 * i, 200, 22.3));
    const at = placeLetters(row, 0.09, { x: 0, y: 0, w: 600, h: 400 });
    expect(new Set(at.map((l) => l.at[1].toFixed(3))).size).toBe(1);
    at.forEach((l, i) => expect(l.at[0]).toBeCloseTo(row[i]!.x * 0.09, 6));
  });
});
