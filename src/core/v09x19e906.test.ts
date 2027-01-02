import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { buildPack, marksOf, ovalCentres, piecesOf, type PackMark, type PackPage } from "./buildpack";
import type { Project } from "./model";
import { oddSizes, PACK_T, pageKey, placeLetters } from "./packpages";
import { pieceFrame } from "./packplace";
import { layTable, TABLE } from "./packtable";
import { textWidth } from "./textwidth";

/**
 * v0.9 E906 (ruled 1 Jan 2027, 07:44, "as long as they maintain the readability that we need"): a piece is drilled and cut on
 * one page, a size at a time, each hole by the letter it was marked out with. CP-02's door was four pages, KS-01's eleven.
 */
const all: [string, Project][] = ([["KS-01", buildKs01], ["CP-01", buildCp01], ["CP-02", buildCp02], ["DB-01", buildDb01], ["BMS-01", buildBms01]] as const).map(([n, b]) => [n, b(null).project]);
const packs = new Map(all.map(([n, p]) => [n, buildPack(p)] as const));
const drills = (n: string) => packs.get(n)!.filter((q) => q.holes);
/** Every hole and cut-out on a page's list: its letter, what it's under, and a cut-out's row. */
const each = (q: PackPage) => [
  ...q.holes!.flatMap((g) => g.each.flatMap((e) => e.letters.map((letter) => ({ letter, what: g.what, plate: e.says, row: undefined })))),
  ...q.rows.map((row) => ({ letter: row.mark!, what: row.what, plate: undefined, row })),
];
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
          const size = m.kind === "hole" ? `Ø${m.d}: ` : m.kind === "unset" ? "No size set" : m.kind === "oval" ? `Oval ${m.w} × ${m.h}: ` : `${m.w} × ${m.h}`;
          expect([name, e.letter, e.what.startsWith(size)]).toEqual([name, e.letter, true]);
          // What a cut-out's for, by it: its tag, or its name.
          if (e.row) expect([name, e.letter, e.row.tag ?? e.row.note]).toEqual([name, e.letter, m.tag ?? m.of]);
        }
        // What's ticked off a page's list is what's heavy on it, by the same letters.
        for (const q of pages) expect(q.marks!.filter((m) => m.heavy).map((m) => m.letter).sort()).toEqual(each(q).map((e) => e.letter).sort());
      }
    }
  });
  test("a size at a time, the smallest first, then the cut-outs, then what has no size set; how many of each", () => {
    for (const [name] of all) for (const q of drills(name)) {
      const whats = q.holes!.map((g) => g.what);
      const d = whats.map((w) => Number(/^Ø([\d.]+): /.exec(w)![1]));
      expect(d).toEqual([...d].sort((a, b) => a - b));
      for (const g of q.holes!) expect([g.what, Number(/: (\d+) hole/.exec(g.what)![1])]).toEqual([g.what, g.each.flatMap((e) => e.letters).length]);
      expect(q.rows.map((r) => r.group)).toEqual([...q.rows.map((r) => r.group)].sort());
    }
    expect(drills("CP-02").map((q) => [q.head, q.holes!.map((g) => g.what), q.rows.map((r) => [r.what, r.tag, r.across, r.down])])).toEqual([["Drill and cut the door", ["Ø3.2: 4 holes for label plates: offer each plate up to its marks first", "Ø22.3: 60 holes", "Ø22.5: 1 hole"], [["190 × 130", "DSP-01", "375 to 565 (435)", "185 to 315 (1485)"]]]]);
  });
  // v0.9 E939, ruled 2 Jan 2027, 05:56: "to be able to offer it up … hole by hole to see", and 06:59: "can we fix this padding".
  test("a label plate's holes are ticked together by its number, in the plates' order, their boxes in line; the plate offered up first", () => {
    for (const [name] of all) for (const q of drills(name)) {
      for (const g of q.holes!) {
        const plates = g.each.filter((e) => e.says);
        expect([g.what, plates.length === 0 || plates.length === g.each.length, / offer each plate up /.test(g.what)]).toEqual([g.what, true, plates.length > 0]);
        expect(plates.map((e) => e.says!)).toEqual([...plates.map((e) => e.says!)].sort((a, b) => a.localeCompare(b, "en", { numeric: true })));
        for (const e of plates) expect(e.letters.length).toBeGreaterThan(1);
      }
      // Its boxes: ten places to a row, a plate's every two and a half, each clear of the next and of the table's edge.
      for (const l of layTable(q).lines) {
        if (l.t !== "holes") continue;
        for (const [i, e] of l.each.entries()) {
          const n = e.x / TABLE.hole;
          expect([name, e.letters, Math.abs(n / (e.says ? 2.5 : 1) - Math.round(n / (e.says ? 2.5 : 1))) < 1e-9]).toEqual([name, e.letters, true]);
          const ends = e.x + TABLE.box + 2.2 + textWidth(e.says ? `${e.says} · ${e.letters}` : e.letters, PACK_T) * 1.06;
          expect([name, e.letters, ends < (l.each[i + 1]?.x ?? TABLE.w) + 0.5]).toEqual([name, e.letters, true]);
        }
      }
    }
    expect(drills("KS-01")[0]!.holes![0]!.each.slice(0, 3).map((e) => e.says)).toEqual(["LP1", "LP2", "LP3"]);
  });
  // v0.9 E938, ruled 2 Jan 2027, 05:56: a hole saw each end, then cut between.
  test("an oval is marked and drilled by a centre at each end, then cut between", () => {
    const { project: p } = buildKs01(null);
    const ovals = packs.get("KS-01")!.filter((q) => q.marks?.some((m) => m.kind === "oval" && m.letter));
    expect(ovals.length).toBeGreaterThan(1);
    for (const q of ovals) for (const m of q.marks!.filter((x) => x.kind === "oval" && x.letter && (q.title.startsWith("Mark") || x.heavy))) {
      const r = q.rows.find((x) => x.mark === m.letter)!;
      const pc = piecesOf(p).find((x) => x.name === q.of)!;
      const [a, b] = ovalCentres(m);
      const at = (v: readonly number[], of: number) => v.map((x) => `${x} (${Math.round(of) - x})`).join("\n");
      expect([r.across, r.down]).toEqual([at([a[0], b[0]], pc.w), at([a[1], b[1]], pc.h)]);
      expect(r.what).toMatch(q.title.startsWith("Mark") ? /^Oval \d+ × \d+, Ø\d+ at each end$/ : /^Oval \d+ × \d+: Ø\d+ at each end, then cut between$/);
    }
  });
  test("one page a piece: CP-02's door was four, KS-01's eleven; its step says whether it's drilled, cut or both", () => {
    for (const [name] of all) for (const q of drills(name)) expect([name, q.of, q.title]).toEqual([name, q.of, "Drill and cut"]);
    expect(drills("KS-01").map((q) => q.head)).toEqual(["Drill and cut the door", "Cut-outs in the right side", "Drill the bottom", "Drill and cut wall C1|C2, left face"]);
    expect(drills("KS-01").map((q) => q.say)).toEqual(["Drill and cut these, each by the letter it was marked with", "Cut these, each by the letter it was marked with", "Drill these, each by the letter it was marked with", "Drill and cut these, each by the letter it was marked with"]);
  });
  // Ruled 1 Jan 2027, 20:52: "no dimensions for cut out?"
  test("a cut-out has its edges from the datum, as it was marked out, on its line and round the picture; a round hole has none", () => {
    for (const [name, p] of all) for (const pc of piecesOf(p)) for (const q of drills(name).filter((x) => x.of === pc.name)) {
      const marked = new Map(packs.get(name)!.filter((x) => x.title === "Mark out" && x.of.replace(/ \((part|pass)[^)]*\)$/, "") === pc.name).flatMap((x) => x.rows).filter((r) => r.mark).map((r) => [r.mark!, r] as const));
      for (const r of q.rows) expect([name, r.mark, r.across, r.down]).toEqual([name, r.mark, marked.get(r.mark!)!.across, marked.get(r.mark!)!.down]);
      expect([name, q.of, !!q.runs?.length, !!q.datum]).toEqual([name, q.of, q.rows.length > 0, q.rows.length > 0]);
      if (!q.rows.length) continue;
      // Each figure in the table is round the picture, and none there that isn't in the table.
      const figs = (k: "across" | "down") => [...new Set(q.rows.flatMap((r) => r[k]!.replace(/\([^)]*\)/g, "").match(/\d+/g)!))].sort();
      for (const [dir, k] of [["h", "across"], ["v", "down"]] as const) expect([name, q.of, [...new Set(q.runs!.filter((r) => r.dir === dir).map((r) => r.text))].sort()]).toEqual([name, q.of, figs(k)]);
      expect(pageKey(q).marks.some((g) => g === "datum" || g === "edges")).toBe(true);
    }
  });
});

describe("v0.9 E906: the page", () => {
  const hole = (letter: string, x: number, y: number, d = 3.2): PackMark => ({ kind: "hole", x, y, d, letter });
  test("a hole that looks like the rest and isn't has its size by its letter: the fewer of two sizes near enough to mistake", () => {
    const marks = [...Array.from({ length: 5 }, (_, i) => hole(`A${i}`, 50 * i, 0, 22.3)), hole("B", 400, 0, 22.5), hole("C", 500, 0, 3.2)];
    expect(oddSizes(marks).map((m) => m.letter)).toEqual(["A0", "A1", "A2", "A3", "A4", "B Ø22.5", "C"]);
    const door = drills("KS-01")[0]!;
    expect(oddSizes(door.marks!.filter((m) => m.heavy)).map((m) => m.letter!).filter((l) => l.includes("Ø")).sort()).toEqual(["BK Ø30", "BS Ø4", "BT Ø4", "K Ø30", "Z Ø22.5"]);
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
