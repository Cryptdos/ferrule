import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { buildPack, marksOf, piecesOf, type PackPage } from "./buildpack";
import { deviceLabels } from "./devicelabels";
import { bareCutout } from "./forshow";
import { inventory } from "./inventory";
import type { GaItem, Project } from "./model";
import { FIT_ROW, fitPages, PIECE_LIST, pieceList, type FitRow } from "./packfit";
import { PACK_LIST, PACK_T, PACK_TOP, PACK_WHERE, pageKey, plainFrame, sideKey, SIDE_KEY, wrapWords } from "./packpages";
import { plateTag } from "./ga";
import { addGaItem } from "./ops";
import { textWidth } from "./textwidth";

/**
 * v0.9 E905 (ruled 1 Jan 2027, 07:44 and 07:58: "I'm not against as long as they maintain the readability that we need"): a
 * door, or any piece with label plates or cut-outs, is fitted on one step, its plates first, then what goes through it in
 * the order of its holes' letters. CP-02's door was eighteen pages of four parts each.
 */
const all: [string, Project][] = ([["KS-01", buildKs01], ["CP-01", buildCp01], ["CP-02", buildCp02], ["DB-01", buildDb01], ["BMS-01", buildBms01]] as const).map(([n, b]) => [n, b(null).project]);
const packs = new Map(all.map(([n, p]) => [n, buildPack(p)] as const));
const fits = (n: string) => packs.get(n)!.filter((q) => q.fit);
const rows = (pages: PackPage[]) => pages.flatMap((q) => q.fit!.lines.map((l) => l.line.row));
const items = (p: Project) => new Map<string, GaItem>(p.pages.flatMap((pg) => (pg.gaItems ?? []).map((it) => [it.id, it] as const)));

describe("v0.9 E905: a piece fitted on one step", () => {
  test("every label plate, and everything that goes through a door, a wall or a cut-out on a plate, fitted once, a step a piece", () => {
    for (const [name, p] of all) {
      const by = new Map<string, Set<number>>();
      for (const q of fits(name)) by.set(q.of, (by.get(q.of) ?? new Set()).add(q.step!));
      for (const [of, steps] of by) expect([name, of, steps.size]).toEqual([name, of, 1]);
      const listed = rows(fits(name)).map((r) => r.id);
      expect([name, new Set(listed).size]).toEqual([name, listed.length]);
      // All that has a mark of its own on a piece, and every plate: nothing that's drilled or cut for is left unfitted.
      const want = new Set<string>();
      for (const pc of piecesOf(p)) {
        for (const m of marksOf(p, pc)) if (m.id) want.add(m.id);
        for (const it of (pc.page.gaItems ?? []).filter((x) => x.kind === "label" && pc.holds(x))) want.add(it.id);
      }
      expect([name, [...want].filter((id) => !listed.includes(id)), listed.filter((id) => !want.has(id))]).toEqual([name, [], []]);
      // What's listed on a page is what's drawn heavy on it.
      for (const q of fits(name)) expect(rows([q]).map((r) => r.id).sort()).toEqual(q.items.filter((it) => it.heavy).map((it) => it.id).sort());
    }
  });
  test("its label plates first, in their numbers' order, then what goes through by the letter each hole was marked out with", () => {
    for (const [name, p] of all) {
      const at = items(p);
      for (const of of new Set(fits(name).map((q) => q.of))) {
        const mine = rows(fits(name).filter((q) => q.of === of));
        const plates = mine.filter((r) => at.get(r.id)!.kind === "label");
        expect(mine.slice(0, plates.length)).toEqual(plates);
        expect(plates.map((r) => r.mark)).toEqual(plates.map((r) => plateTag(at.get(r.id)!)).sort((a, b) => Number(a.slice(2)) - Number(b.slice(2))));
        // The same letter as on its marking out, A to Z and then AA.
        const letters = new Map(packs.get(name)!.filter((q) => q.title === "Mark out" && (q.of === of || q.of.startsWith(`${of} (`))).flatMap((q) => q.marks!.filter((m) => m.id && m.letter).map((m) => [m.id!, m.letter!] as const)));
        const through = mine.slice(plates.length);
        expect([name, of, through.map((r) => r.mark)]).toEqual([name, of, through.map((r) => letters.get(r.id)!)]);
        const order = through.map((r) => r.mark.padStart(3));
        expect(order).toEqual([...order].sort());
      }
    }
  });
  test("CP-02's door is two pages: each lamp by its colour, in the list and on the picture, and what its plate says", () => {
    const door = fits("CP-02").filter((q) => q.of === "Door");
    expect(door.length).toBe(2);
    const line = rows(door).find((r) => r.tag === "P2-21")!;
    expect(line).toMatchObject({ what: "Indicator lamp 22 mm, 230 V AC, yellow", colour: "Ye", words: "PANEL LIVE" });
    const lamp = door.flatMap((q) => q.items).find((it) => it.id === line.id && it.heavy)!;
    expect(lamp).toMatchObject({ look: "lamp", colour: "Ye", mark: line.mark });
    const looks = door.flatMap((q) => q.items).filter((it) => it.heavy).map((it) => it.look ?? it.kind);
    expect(["lamp", "button", "selector", "label", "device"].every((l) => looks.includes(l as never))).toBe(true);
  });
  test("each lamp, button and switch's line is the inventory's, so what's fitted is what was got; a grommet's too", () => {
    for (const [name, p] of all) {
      const got = new Set(inventory(p).parts.map((r) => r.what));
      const at = items(p);
      const said = rows(fits(name)).filter((r) => at.get(r.id)!.kind !== "label").map((r) => r.what.replace(/, its legend plate by .*/, ""));
      // A cable gland's hole has no grommet: it's by its own name.
      expect([name, said.filter((w) => !got.has(w) && !/gland/.test(w))]).toEqual([name, []]);
    }
  });
  test("every line has where it goes from the datum: a plate's nearest corner, the rest's middle, as each was marked out", () => {
    for (const [name, p] of all) for (const pc of piecesOf(p)) {
      const lines = rows(fits(name).filter((q) => q.of === pc.name));
      const marks = marksOf(p, pc);
      const over = (x: number) => String(Math.round(pc.kind === "inside" ? Math.round(pc.w) - x : x));
      for (const r of lines) {
        const it = items(p).get(r.id)!;
        const [x, y] = pc.at(it.x, it.y);
        const m = marks.find((q) => q.id === r.id);
        if (it.kind === "label") expect([name, r.mark, r.at]).toEqual([name, r.mark, { across: over(Math.round(pc.kind === "inside" ? x + it.w : x)), down: String(Math.round(y)) }]);
        // The figures its hole was marked out by, word for word.
        else if (m!.kind === "hole") {
          const marked = packs.get(name)!.filter((q) => q.title === "Mark out" && (q.of === pc.name || q.of.startsWith(`${pc.name} (`))).flatMap((q) => q.list!.flatMap((l) => l.lines)).find((l) => l.letter === r.mark)!;
          expect([name, r.mark, r.at]).toEqual([name, r.mark, { across: marked.across!.split(" (")[0]!, down: marked.down!.split(" (")[0]! }]);
        }
      }
    }
  });
  test("a plate stuck on has no hole to go by: its figures round the picture too, by its number; one that's riveted has none", () => {
    const stuck = fits("KS-01").filter((q) => q.runs).map((q) => [q.of, q.datum, q.runs!.map((r) => [r.dir, r.text, r.check, r.nos])]);
    expect(stuck).toEqual([
      ["Door: inside", "right", [["h", "710", "190", ["LP22"]], ["h", "528", "372", ["LP23"]], ["v", "20", "1020", ["LP22"]], ["v", "170", "870", ["LP23"]]]],
      ["Door", "left", [["h", "420", "480", ["LP4"]], ["v", "520", "520", ["LP4"]]]],
    ]);
    for (const q of fits("KS-01").filter((x) => x.runs)) for (const tag of new Set(q.runs!.flatMap((r) => r.nos!))) {
      const [h, v] = ["h", "v"].map((d) => q.runs!.find((r) => r.dir === d && r.nos!.includes(tag))!.text);
      expect(rows([q]).find((r) => r.mark === tag)!.at).toEqual({ across: h!, down: v! });
    }
    for (const name of ["CP-01", "CP-02", "DB-01", "BMS-01"]) expect(fits(name).filter((q) => q.runs)).toEqual([]);
  });
  test("what fixes the most of its plates is said once over them, and by the line of any other", () => {
    const said = (n: string, of: string) => fits(n).filter((q) => q.of === of).map((q) => q.fit!.held);
    expect([said("KS-01", "Door"), said("KS-01", "Door: inside"), said("CP-02", "Door"), said("DB-01", "Door")]).toEqual([["Each plate with 2 × push rivet Ø3.2", undefined], ["Each plate adhesive, stuck on"], ["Each plate with 2 × push rivet Ø3.2", undefined], [undefined]]);
    const by = new Map(rows(fits("KS-01")).map((r) => [r.mark, r.what]));
    expect(["LP1", "LP4", "LP22", "LP25"].map((m) => by.get(m))).toEqual(["Label plate 280 × 70 mm", "Label plate 210 × 40 mm, adhesive", "Label plate 170 × 50 mm", "Label plate 50 × 30 mm, 2 fixings to suit Ø4"]);
    expect(rows(fits("DB-01"))[0]!.what).toBe("Label plate 300 × 90 mm, 2 × push rivet Ø3.2");
  });
  test("its device labels are said once, as many as Schedules has for it", () => {
    for (const [name, p] of all) {
      const back = new Set(deviceLabels(p).filter((l) => l.back).map((l) => l.id));
      const foot = fits(name).filter((q) => q.fit!.foot);
      const n = foot.reduce((a, q) => a + Number(/^\d+/.exec(q.fit!.foot!)![0]), 0);
      expect([name, n]).toEqual([name, rows(fits(name)).filter((r) => back.has(r.id)).length]);
      expect(new Set(foot.map((q) => q.of)).size).toBe(foot.length);
    }
    expect(fits("CP-02").filter((q) => q.of === "Door").map((q) => q.fit!.foot)).toEqual([undefined, "61 device labels: one for each, inside the door above it"]);
  });
  test("a grommet in a cut-out on a backplate is fitted too, by the letter it was marked with", () => {
    const { project: p } = buildKs01(null);
    const plate = p.pages.find((x) => x.surface && x.ga?.view === "backplate" && x.title.includes("C2"))!;
    const it = addGaItem(p, plate.id, { kind: "device", x: 200, y: 800, w: 40, h: 40, text: "TO THE DOOR", cutout: "Ø32" } as never);
    expect(bareCutout(p, it)).toEqual({ d: 32 });
    const q = buildPack(p).find((x) => x.fit && x.of === "Backplate C2")!;
    expect(rows([q]).find((r) => r.id === it.id)).toMatchObject({ what: "Grommet, Ø32", words: "TO THE DOOR", tag: "", mark: expect.stringMatching(/^[A-Z]+$/) });
    expect(q.items.find((x) => x.id === it.id)).toMatchObject({ kind: "cutout", d: 32, heavy: true });
  });
});

describe("v0.9 E905: the page", () => {
  const plate = (i: number): FitRow => ({ id: `p${i}`, mark: `LP${i}`, what: "Label plate 80 × 30 mm, 2 × push rivet Ø3.2", words: "PUMP 1", tag: "" });
  const lamp = (i: number): FitRow => ({ id: `l${i}`, mark: `A${i}`, what: "Indicator lamp 22 mm, 24 V AC, red", colour: "Rd", words: "PUMP 1 FAULT", tag: `P1-${i}` });
  const many = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i + 1));
  test("down its first column and on under Where you are, in order, each line in its column and none on another", () => {
    for (const [a, b] of [[2, 30], [0, 80], [31, 24], [60, 60]] as const) {
      const placed = pieceList(many(a, plate), many(b, lamp));
      expect(placed.map((q) => q.line.row.id)).toEqual([...many(a, plate), ...many(b, lamp)].map((r) => r.id));
      const end = new Map<string, number>();
      for (const q of placed) {
        const key = `${q.page}/${q.col}`;
        expect(q.line.y).toBeCloseTo(end.get(key) ?? (q.col ? PIECE_LIST.second : PIECE_LIST.top), 6);
        end.set(key, q.line.y + q.line.tall);
        expect(end.get(key)!).toBeLessThanOrEqual(PIECE_LIST.foot + 1e-6);
      }
    }
  });
  test("where it's more than a page anyway, its plates are on theirs and what goes through starts the next, if that's no more pages", () => {
    const first = (a: number, b: number) => pieceList(many(a, plate), many(b, lamp)).find((q) => q.line.row.id === "l1")!;
    // KS-01's: 31 plates and 24 parts, two pages either way.
    expect(first(31, 24)).toMatchObject({ page: 1, col: 0, line: { y: PIECE_LIST.top } });
    expect(fitPages(pieceList(many(31, plate), many(24, lamp)))).toBe(2);
    // All on one page, and where its plates on their own would make another: on from the last plate.
    expect(first(2, 30)).toMatchObject({ page: 0 });
    expect(first(2, 60)).toMatchObject({ page: 0 });
  });
  test("its words clear of the next column and of a lamp's colour", () => {
    for (const [name] of all) for (const q of fits(name)) for (const { line: l } of q.fit!.lines) {
      // Its figures, and a gap before them, on every line.
      const room = PIECE_LIST.across - PIECE_LIST.figure - PIECE_LIST.what - (l.row.colour ? PIECE_LIST.lens : 0);
      expect([name, textWidth(l.row.at!.across, PACK_T) < PIECE_LIST.figure - 1, textWidth(l.row.at!.down, PACK_T) < PIECE_LIST.down - PIECE_LIST.across - 2]).toEqual([name, true, true]);
      for (const w of l.what) expect([name, w, textWidth(w, PACK_T) <= room]).toEqual([name, w, true]);
      for (const w of l.words) expect([name, w, textWidth(w, FIT_ROW.small) <= room]).toEqual([name, w, true]);
      // The letter clear of the words.
      expect(PIECE_LIST.mark + textWidth(l.row.mark, PACK_T)).toBeLessThan(PIECE_LIST.what);
    }
  });
  test("the piece is as large as its lists, its datum and its figures leave room for, whole on the page", () => {
    for (const [w, h] of [[600, 1200], [1750, 1950], [400, 2000], [1200, 300]] as const) for (const x0 of [141, PACK_LIST.x + 2 * PACK_LIST.w + 10]) for (const round of [{}, { left: 20, top: 17 }, { top: 6, right: 7.6 }]) {
      const f = plainFrame({ w, h }, x0, round);
      const { left = 0, top = 0, right = 0 } = round as { left?: number; top?: number; right?: number };
      expect([f.x >= x0 + left - 1e-6, f.y >= 28 + top - 1e-6, f.x + w * f.k <= 288 - right + 1e-6, f.y + h * f.k <= 200 + 1e-6]).toEqual([true, true, true, true]);
      expect(Math.min(f.x - x0 - left, 200 - f.y - h * f.k)).toBeCloseTo(0, 6);
    }
  });
  test("its key clears the second column, beside Where you are, with what's said at its foot under it", () => {
    const w = PACK_LIST.w - PACK_WHERE.w - 6;
    for (const [name] of all) for (const q of fits(name)) {
      const key = sideKey(pageKey(q), w);
      expect(key.rows.map((r) => r.g ?? r.short)).toEqual([...pageKey(q).marks, ...pageKey(q).forms.map((f) => f.short)]);
      const foot = q.fit!.foot ? wrapWords(q.fit!.foot, w).length : 0;
      const two = q.fit!.lines.some((l) => l.col === 1);
      expect([name, q.of, !two || PACK_TOP + key.tall + 1 + foot * SIDE_KEY.line < PIECE_LIST.second - 3]).toEqual([name, q.of, true]);
    }
  });
});
