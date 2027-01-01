import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { buildPack, outlinesOf, piecesOf, type PackItem, type PackPage, type PackRow } from "./buildpack";
import { inventory } from "./inventory";
import { speakerOf } from "./logicsaid";
import type { Project } from "./model";
import { FIT_ROW, FIT_TABLE, fitColumns, fitLines, fitPages, fitTable, fitTableRows, heldBy, RAIL_LIST, type FitRow } from "./packfit";
import { PACK_T, RAIL_PAGE, railDrawn, railRoom } from "./packpages";
import { cutPieces } from "./schedules";
import { placedStrips } from "./strips";
import { displayTag } from "./tags";
import { textWidth } from "./textwidth";

/**
 * v0.9 E907 (ruled 1 Jan 2027, 07:58: "what am I gonna pick up? I'm gonna pick up this relay, why for this purpose, and
 * then it's this tag"): every fitting list is a line a part, in the order it goes on, with no headings by kind.
 */
const all: [string, Project][] = ([["KS-01", buildKs01], ["CP-01", buildCp01], ["CP-02", buildCp02], ["DB-01", buildDb01], ["BMS-01", buildBms01]] as const).map(([n, b]) => [n, b(null).project]);
const packs = new Map(all.map(([n, p]) => [n, buildPack(p)] as const));
const cp02 = all[2]![1];
const grouped = <T>(list: readonly T[], key: (t: T) => string): Map<string, T[]> => {
  const out = new Map<string, T[]>();
  for (const t of list) out.set(key(t), [...(out.get(key(t)) ?? []), t]);
  return out;
};
const rails = (n: string) => packs.get(n)!.filter((q) => q.rail);
const row = (n: string, tag: string) => packs.get(n)!.flatMap((q) => (q.rail || /^(Screwed|On )/.test(q.title) ? q.rows : [])).find((r) => r.tag === tag)!;

describe("v0.9 E907: a line a part, what it is, what it's for and its tag", () => {
  test("CP-02's relays say what they're for off the wiring, its modules what they do", () => {
    const said = (tag: string) => (({ what, note }) => [what, note])(row("CP-02", tag));
    expect(said("R6-21")).toEqual(["Relay 24 V AC, two changeover", "Lift 7 critical fault"]);
    expect(said("R8-16")).toEqual(["Relay 24 V AC, two changeover", "HP-02 Heating"]);
    // One that only passes a signal on: what works it.
    expect(said("R3-50")).toEqual(["Relay 24 V AC, two changeover", "SEF-01 running"]);
    expect(said("R11-32")).toEqual(["Relay 24 V AC, two changeover", "EF-01-DPS proven"]);
    expect(said("A20-7")).toEqual(["Generic DI-16X", "Digital inputs, 16 channels"]);
  });
  test("what's written by a part on the drawing is what it's for, once: not again where its line says it", () => {
    expect(row("BMS-01", "R2-29")).toMatchObject({ what: "Relay, 24 V DC, needs at least 4 poles", note: "AHU-01 ENABLE RELAY" });
    // A breaker whose label is its rating.
    const breakers = packs.get("CP-02")!.flatMap((q) => q.rows).filter((r) => r.tag?.startsWith("F") && /breaker|MCB/i.test(r.what));
    expect(breakers.length).toBeGreaterThan(3);
    for (const r of breakers) expect(r.note ?? "").not.toMatch(/^C?\d+\s?A\b/);
  });
  test("every part's line is the inventory's line for it, so what's picked up is what was got", () => {
    for (const [name, p] of all) {
      const got = new Set(inventory(p).parts.map((r) => r.what));
      const parts = packs.get(name)!.filter((q) => q.rail || /^(Screwed down|On PAN\d+:|On \w+: what stands)/.test(q.title)).flatMap((q) => q.rows).filter((r) => r.what !== "Terminal strip" && !/^(Earth bar|PAN\d)/.test(r.what));
      // An earth bar's by its length, as its piece is on the cut list.
      const bars = packs.get(name)!.filter((q) => /^Screwed down/.test(q.title)).flatMap((q) => q.rows).filter((r) => r.what.startsWith("Earth bar")).map((r) => r.what).sort();
      expect([name, bars]).toEqual([name, cutPieces(p).filter((c) => c.section.startsWith("Earth bar")).map((c) => `${c.section}, ${Math.round(c.length)} mm`).sort()]);
      expect([name, parts.filter((r) => !got.has(r.what)).map((r) => r.what)]).toEqual([name, []]);
    }
  });
  test("none under a heading, and none out of its order along its rail", () => {
    for (const [name] of all) for (const q of rails(name)) {
      expect(q.rail!.lines.map((l) => l.line.row.mark)).toEqual(q.rows.map((r) => String(r.no)));
      const at = q.rail!.lines.map((l) => q.rail!.parts.find((x) => x.id === l.line.row.id)!.at);
      expect(at).toEqual([...at].sort((a, b) => a - b));
    }
  });
  test("a rail with nothing but terminal strips on it has no page of its own; each strip's says where along it goes", () => {
    for (const [name, p] of all) {
      const paged = new Set(rails(name).map((q) => q.rail!.id));
      for (const pg of p.pages.filter((x) => x.ga && x.ga.view !== "detail")) {
        const by = grouped(placedStrips(p, pg), (s) => s.rail.id);
        for (const [rail, strips] of by) {
          const alone = !packs.get(name)!.some((q) => q.rail?.id === rail && q.rail!.parts.some((x) => !x.strip));
          expect([name, rail, paged.has(rail)]).toEqual([name, rail, !alone]);
          for (const s of strips) {
            const steps = packs.get(name)!.filter((q) => q.strip?.name === s.rs.strip);
            expect([name, s.rs.strip, steps[0]?.strip!.lines[0]!.do.some((d) => /^Clip it on .* from the rail's (left end|top)$/.test(d))]).toEqual([name, s.rs.strip, true]);
          }
        }
      }
    }
  });
});

describe("v0.9 E907: what a relay's for, held once with Logic's", () => {
  test("one that only passes a signal on is said by what works it, there as in the pack", () => {
    const at = new Map(cp02.pages.flatMap((pg) => pg.elements).filter((e) => e.symbol === "coil").map((e) => [displayTag(e, cp02), e.id] as const));
    const sub = (tag: string) => speakerOf(cp02).out({ kind: "relay", ref: at.get(tag)! }).sub;
    expect([sub("R3-50"), sub("R7-43"), sub("R29-19")]).toEqual(["SEF-01 running", "HP-01-DPS-01 proven", "HP-02-MV-01 open"]);
    expect([sub("R8-16"), sub("R6-21")]).toEqual(["for HP-02 Heating", "lights Lift 7 critical fault"]);
  });
});

describe("v0.9 E907: a rail's page", () => {
  test("CP-02's rail 3 has its 26 parts on one page, its picture further down it", () => {
    const pages = rails("CP-02").filter((q) => q.title.replace(" (continued)", "") === "On rail 3");
    expect(pages.map((q) => q.rows.length)).toEqual([26]);
    expect(pages[0]!.rail!.down).toBeGreaterThan(0);
  });
  test("its lines over its picture, and its picture's figures over the page's foot, on every example", () => {
    for (const [name] of all) for (const q of rails(name)) {
      const down = q.rail!.down ?? 0;
      for (const l of q.rail!.lines) expect([name, q.title, l.line.y + l.line.tall <= RAIL_LIST.foot + down + 1e-6]).toEqual([name, q.title, true]);
      const r = railDrawn(q.rail!, { ...RAIL_PAGE.foot, y: RAIL_PAGE.foot.y + down });
      expect([name, q.title, r.low + 4.2 + r.levels * 3.3 <= 200]).toEqual([name, q.title, true]);
      expect(down).toBeLessThanOrEqual(railRoom(q.rail!));
    }
  });
  test("its words clear of its tags, and its tags of its figures", () => {
    for (const [name] of all) for (const q of rails(name)) for (const { line: l } of q.rail!.lines) {
      for (const w of l.what) expect([name, w, textWidth(w, PACK_T) <= RAIL_LIST.tag - RAIL_LIST.what || !w.includes(" ")]).toEqual([name, w, true]);
      const room = / mm$/.test(l.row.along!) ? RAIL_LIST.w - RAIL_LIST.what : RAIL_LIST.w - RAIL_LIST.what - textWidth("touching the last", 2);
      for (const w of l.words) expect([name, w, textWidth(w, FIT_ROW.small) <= room]).toEqual([name, w, true]);
    }
  });
});

describe("v0.9 E907: a part's number the same in all three places", () => {
  // Ruled 1 Jan 2027, 19:39.
  test("in its ring in the list, on the part and by each of its figures", () => {
    const print = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");
    expect(print.match(/\{@render ringed\(/g)!.length).toBe(3);
    expect(print).toContain("{@render ringed(r.no, BOX.x");
  });
});

describe("v0.9 E907: the lists, set out", () => {
  const line = (i: number, over: Partial<FitRow> = {}): FitRow => ({ id: `${i}`, mark: `${i}`, what: "Relay", words: "", tag: "R1", along: "10 mm", ...over });
  const wide = { what: () => 40, words: () => 40 };
  test("down one column, then the next, then the next page; each in its column, in order, none on another", () => {
    const cols = [{ top: 30, foot: 60 }, { top: 40, foot: 60 }];
    const rows = Array.from({ length: 25 }, (_, i) => line(i + 1, i % 3 ? {} : { words: "What it's for, in more words than one line of its column has the room to take" }));
    const placed = fitColumns(rows, cols, wide);
    expect(placed.map((q) => q.line.row.id)).toEqual(rows.map((r) => r.id));
    expect(fitPages(placed)).toBeGreaterThan(2);
    const last = new Map<string, number>();
    for (const q of placed) {
      const key = `${q.page}/${q.col}`;
      expect(q.line.y).toBeCloseTo(last.get(key) ?? cols[q.col]!.top, 6);
      last.set(key, q.line.y + q.line.tall);
      expect(q.line.y + q.line.tall).toBeLessThanOrEqual(cols[q.col]!.foot + 1e-6);
    }
  });
  test("a row's as tall as its words take, and touching the last is a line of its own under its tag", () => {
    const tall = (r: Partial<FitRow>) => (({ line: l }) => [fitLines(l), l.tall])(fitColumns([line(1, r)], [{ top: 0, foot: 100 }], wide)[0]!);
    expect(tall({})).toEqual([1, FIT_ROW.one]);
    expect(tall({ along: "touching the last" })).toEqual([2, FIT_ROW.two]);
    expect(tall({ words: "Fire alarm activated" })).toEqual([2, FIT_ROW.two]);
  });
  const part = (i: number, over: Partial<PackRow> = {}): PackRow => ({ no: i, what: "Isolator, 4 pole, 32 A", size: "72 × 90", tag: `Q${i}-1`, fixed: "fixings, through its own holes", down: "1060 to 1150", across: "140 to 212", ...over });
  test("a table's page is cut by how tall its lines are, and none of a line is cut short", () => {
    const rows = Array.from({ length: 30 }, (_, i) => part(i + 1, i % 2 ? { note: "MAIN SWITCH FOR THE PLANT ROOM'S AIR HANDLING AND ITS EXTRACT FANS, BOTH FLOORS" } : {}));
    const n = fitTableRows(rows);
    const sum = (k: number) => fitTable(rows.slice(0, k)).talls.reduce((a, t) => a + t, 0);
    expect([n > 5, sum(n) <= FIT_TABLE.room, sum(n + 1) > FIT_TABLE.room]).toEqual([true, true, true]);
    const t = fitTable(rows.slice(0, n));
    for (const [i, r] of rows.slice(0, n).entries()) {
      expect(t.cells[i]!.map((c) => c.join(" "))).toEqual([String(r.no), r.what, r.down!, r.across!]);
      // Its tag first, under what it is: what's screwed down mostly has none (ruled 19:33).
      expect([t.tags[i], t.notes[i]!.join(" ")]).toEqual([r.tag!, [r.tag, r.note].filter(Boolean).join(" · ")]);
      expect(t.notes[i]![0]!.startsWith(r.tag!)).toBe(true);
      t.cells[i]!.forEach((c, j) => c.forEach((w) => expect(textWidth(w, PACK_T)).toBeLessThanOrEqual(t.cols[j]!.w)));
    }
  });
  test("what holds them is said once over the list, and by the line of one that's held otherwise", () => {
    const pan = part(3, { what: "Pan assembly", fixed: "fixings to suit, through its own holes", note: "MAIN PAN" });
    const t = fitTable([part(1), part(2), pan]);
    expect([t.held, heldBy([pan]), heldBy([])]).toEqual(["fixings, through its own holes", "fixings to suit, through its own holes", ""]);
    expect(t.notes.map((n) => n.join(" "))).toEqual(["Q1-1", "Q2-1", "Q3-1 · MAIN PAN · fixings to suit, through its own holes"]);
  });
  test("its columns are what its rows have: where each part's corners are only on what's screwed down, a tag's where any line has one", () => {
    const bare = ({ down: _, across: __, ...r }: PackRow): PackRow => r;
    const titles = (r: PackRow[]) => fitTable(r).cols.map((c) => c.title);
    expect(titles([part(1)])).toEqual(["No.", "What, and what it's for", "Down", "Across"]);
    expect(titles([bare(part(1))])).toEqual(["No.", "What, and what it's for", "Tag", "Size, mm"]);
    expect(titles([bare(part(1, { tag: undefined }))])).toEqual(["No.", "What, and what it's for", "Size, mm"]);
    for (const r of [[part(1)], [bare(part(1))]]) expect(fitTable(r).w).toBe(fitTable(r).cols.at(-1)!.x + fitTable(r).cols.at(-1)!.w);
    // Narrower with its corners than with its size, so a wide plate beside it is drawn no smaller for them (ruled 19:29).
    expect(fitTable([part(1)]).w).toBeLessThan(fitTable([bare(part(1))]).w);
    // A plate near 2 m each way: its figures on one line.
    expect(fitTable([part(1, { down: "1700 to 1936", across: "1700 to 1936" })]).cells[0]!.slice(-2)).toEqual([["1700 to 1936"], ["1700 to 1936"]]);
  });
  // Ruled 1 Jan 2027, 19:14 to 19:19: "something that shows what line dictates what", the figures on the drawing as they
  // were "and also add the table cols".
  test("each part screwed down has its own corners on its line, as its outline was marked out", () => {
    for (const [name, p] of all) {
      const outs = new Map(piecesOf(p).flatMap((pc) => outlinesOf(p, pc)).map((o) => [o.id, { down: o.down.join(" to "), across: o.across.join(" to ") }] as const));
      for (const q of packs.get(name)!.filter((x) => /^Screwed down/.test(x.title))) {
        const heavy = q.items.filter((it) => it.heavy);
        expect([name, q.rows.map(({ down, across }) => ({ down, across }))]).toEqual([name, heavy.map((it) => outs.get(it.id)!)]);
      }
    }
  });
  test("round its picture each figure says whose it is, and its line goes in to the furthest of them", () => {
    for (const [name] of all) for (const q of packs.get(name)!.filter((x) => /^Screwed down/.test(x.title))) {
      const heavy = q.items.filter((it) => it.heavy);
      const edges = (it: PackItem, dir: "h" | "v") => (dir === "h" ? [it.x, it.x + it.w] : [it.y, it.y + it.h]).map(Math.round);
      for (const r of q.runs!) {
        const of = heavy.filter((it) => edges(it, r.dir).includes(r.at));
        expect([name, q.of, r.text, r.nos]).toEqual([name, q.of, r.text, of.map((it) => it.no!)]);
        expect(r.to).toBeCloseTo(Math.max(...of.map((it) => (r.dir === "h" ? it.y : it.x))), 6);
        expect(of.length).toBeGreaterThan(0);
      }
      // Every edge of every part has its figure, down and across.
      for (const it of heavy) for (const dir of ["h", "v"] as const) for (const at of edges(it, dir)) expect(q.runs!.some((r) => r.dir === dir && r.at === at && r.nos!.includes(it.no!))).toBe(true);
    }
    const c2 = packs.get("KS-01")!.find((q) => q.title === "Screwed down" && q.of === "Backplate C2")!;
    expect(c2.runs!.filter((r) => r.dir === "v" && r.text === "338").map((r) => r.nos)).toEqual([[3, 4, 5]]);
  });
  test("what's screwed down is one step a surface, in order down it, and carried on where it's long", () => {
    const of = (q: PackPage) => `${q.title.replace(" (continued)", "")} ${q.of}`;
    for (const [name] of all) {
      const pages = packs.get(name)!.filter((q) => /^Screwed down/.test(q.title));
      const steps = grouped(pages, of);
      for (const [key, qs] of steps) {
        expect([name, key, new Set(qs.map((q) => q.step)).size]).toEqual([name, key, 1]);
        expect(qs.flatMap((q) => q.rows.map((r) => r.no))).toEqual(qs.flatMap((q) => q.rows).map((_, i) => i + 1));
        for (const q of qs) expect(fitTable(q.rows).talls.reduce((a, t) => a + t, 0)).toBeLessThanOrEqual(FIT_TABLE.room);
      }
    }
    expect(packs.get("KS-01")!.find((q) => q.title === "Screwed down" && q.of === "Backplate C2")!.rows.length).toBe(8);
  });
});
