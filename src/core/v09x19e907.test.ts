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
import { EDGE, PACK_MARKS, PACK_T, RAIL_PAGE, railDrawn, railRoom } from "./packpages";
import { heldBy, layTable, lineAt, RAIL_TABLES, railTables, spansWide, TABLE, type Span } from "./packtable";
import { cutPieces } from "./schedules";
import { placedStrips } from "./strips";
import { displayTag } from "./tags";
import { textWidth } from "./textwidth";

/**
 * v0.9 E907 (ruled 1 Jan 2027, 07:58: "what am I gonna pick up? I'm gonna pick up this relay, why for this purpose, and
 * then it's this tag"): every rail's list is a line a part, in the order it goes on, with no headings by kind; in the one
 * table every page has since v0.9 E935.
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
const words = (lines: readonly Span[][]) => lines.map((l) => l.map((x) => x.text).join(""));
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
    expect(row("BMS-01", "R2-29")).toMatchObject({ what: "Relay 24 V DC, four changeover", note: "AHU-01 ENABLE RELAY" });
    // A breaker whose label is its rating.
    const breakers = packs.get("CP-02")!.flatMap((q) => q.rows).filter((r) => r.tag?.startsWith("F") && /breaker|MCB/i.test(r.what));
    expect(breakers.length).toBeGreaterThan(3);
    for (const r of breakers) expect(r.note ?? "").not.toMatch(/^C?\d+\s?A\b/);
  });
  test("every part's line is the inventory's line for it, so what's picked up is what was got", () => {
    for (const [name, p] of all) {
      // A pan assembly's fixings are its maker's: said on the inventory, and over its step's list.
      const got = new Set(inventory(p).parts.map((r) => r.what.replace(", fixings to suit", "")));
      // What's screwed down by itself, or on one page with its rail and trunking (v0.9 E949).
      const down = packs.get(name)!.flatMap((q) => (/^Screwed down/.test(q.title) ? q.rows : q.fitRuns ? q.rows.filter((r) => /^Screwed down/.test(r.group!)) : []));
      const parts = [...down, ...packs.get(name)!.filter((q) => q.rail || /^(On PAN\d+:|On \w+: what stands)/.test(q.title)).flatMap((q) => q.rows)].filter((r) => r.what !== "Terminal strip" && !r.covers && !/^Earth bar/.test(r.what));
      // An earth bar's by its length, as its piece is on the cut list.
      const bars = down.filter((r) => r.what.startsWith("Earth bar")).map((r) => r.what).sort();
      expect([name, bars]).toEqual([name, cutPieces(p).filter((c) => c.section.startsWith("Earth bar")).map((c) => `${c.section}, ${Math.round(c.length)} mm`).sort()]);
      expect([name, parts.filter((r) => !got.has(r.what)).map((r) => r.what)]).toEqual([name, []]);
    }
  });
  test("none under a heading, and none out of its order along its rail", () => {
    for (const [name] of all) for (const q of rails(name)) {
      expect(q.rows.some((r) => r.group || r.alike)).toBe(false);
      const at = q.rows.map((r) => q.rail!.parts.find((x) => x.id === r.id)!);
      expect(at.map((x) => x.no)).toEqual(q.rows.map((r) => r.no!));
      expect(at.map((x) => x.at)).toEqual([...at.map((x) => x.at)].sort((m, n) => m - n));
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
  test("CP-02's rail 3: its first five relays and its strip on a page, and the twenty after the strip on one", () => {
    const pages = rails("CP-02").filter((q) => q.title.startsWith("On rail 3"));
    expect(pages.map((q) => q.rows.length)).toEqual([6, 20]);
    expect(pages[0]!.rows.at(-1)).toMatchObject({ what: "Terminal strip", tag: "X2", note: "built next, on its own page" });
    // From its edge to its edge (v0.9 E935), the first on a page whatever it touches; then one that touches the last says so.
    expect(pages[1]!.rows[0]!.along).toBe("334 to 350");
  });
  test("its picture goes further down the page where that gets its list on one", () => {
    const rows = Array.from({ length: 26 }, (_, i): PackRow => ({ no: i + 1, id: `${i}`, what: "Relay 24 V AC, two changeover", tag: "R1-1", note: "Lift 1 critical fault", along: "10 to 26" }));
    const rail = { id: "r", long: 900, up: false, parts: [] };
    expect([0, 24].map((down) => railTables({ say: "Fit these, left to right", rail, rows }, down).rows)).toEqual([22, 26]);
  });
  test("its rows over its picture, in two tables side by side, and its picture's figures over the page's foot, on every example", () => {
    for (const [name] of all) for (const q of rails(name)) {
      const down = q.rail!.down ?? 0;
      const { tables, rows } = railTables(q, down);
      expect([name, q.title, rows]).toEqual([name, q.title, q.rows.length]);
      for (const t of tables) expect([name, q.title, t.foot <= RAIL_TABLES.foot + down + 1e-6]).toEqual([name, q.title, true]);
      // The second's columns' names level with the first's.
      expect(new Set(tables.map((t) => t.heads)).size).toBe(1);
      const r = railDrawn(q.rail!, { ...RAIL_PAGE.foot, y: RAIL_PAGE.foot.y + down });
      expect([name, q.title, r.low + 4.2 + r.levels * 3.3 <= 200]).toEqual([name, q.title, true]);
      expect(down).toBeLessThanOrEqual(railRoom(q.rail!));
    }
    expect([RAIL_TABLES.xs[0] + TABLE.short < RAIL_TABLES.xs[1], RAIL_TABLES.xs[1] + TABLE.short < RAIL_PAGE.side]).toEqual([true, true]);
  });
  test("its words clear of its figures, and its tag first under what it is", () => {
    for (const [name] of all) for (const q of rails(name)) for (const t of railTables(q, q.rail!.down ?? 0).tables) for (const l of t.lines) {
      if (l.t !== "row") continue;
      for (const w of l.words) expect([name, l.row.no, TABLE.what + (l.row.colour ? TABLE.lens : 0) + spansWide(w) <= TABLE.across]).toEqual([name, l.row.no, true]);
      for (const f of l.figs[0]!) expect(TABLE.across + spansWide(f)).toBeLessThanOrEqual(TABLE.short);
      // Ruled 1 Jan 2027, 19:51: no column of its own, here or on any page; bold, as the figures are.
      if (l.row.tag) expect([name, l.words.flat().filter((x) => x.b).map((x) => x.text)]).toEqual([name, [l.row.tag]]);
      expect(words(l.words).some((w) => w.startsWith(l.row.tag ?? ""))).toBe(true);
    }
  });
  // Ruled 1 Jan 2027, 19:49: "so it's always built left to right … stopping placing relays mid way to start placing a
  // terminal strip".
  test("built left to right: up to a strip, the strip, then on from it; every part once, none fitted over a gap still to be filled", () => {
    for (const [name] of all) {
      const pack = packs.get(name)!;
      const done = new Map<string, number>();
      for (const q of pack.filter((x) => x.rail || x.strip)) {
        if (!q.rail) continue;
        const nos = q.rows.map((r) => r.no!);
        const at = pack.indexOf(q);
        // Every strip before it along the rail has been built on a page before this one.
        for (const s of q.rail.parts.filter((x) => x.strip && x.no < nos[0]!)) expect([name, s.tag, pack.findIndex((x) => x.strip?.name === s.tag) < at]).toEqual([name, s.tag, true]);
        // Its list goes on from where the last one stopped; a strip is the last on its page, and its own pages are next.
        const last = done.get(q.rail.id) ?? 0;
        const before = q.rail.parts.filter((x) => x.no > last && x.no < nos[0]!);
        expect([name, q.title, before.filter((x) => !x.strip)]).toEqual([name, q.title, []]);
        const strips = q.rail.parts.filter((x) => x.strip && nos.includes(x.no));
        expect(strips.length).toBeLessThanOrEqual(1);
        if (strips[0]) expect([name, strips[0].no, pack[at + 1]!.strip!.name]).toEqual([name, nos.at(-1)!, strips[0].tag]);
        // What's still to come is dashed, what's on already light.
        for (const x of q.rail.parts) expect([!!x.later, x.here]).toEqual([x.no > nos.at(-1)!, nos.includes(x.no)]);
        done.set(q.rail.id, nos.at(-1)!);
      }
    }
    expect(rails("CP-02").map((q) => q.title).filter((t) => t.startsWith("On rail 3"))).toEqual(["On rail 3", "On rail 3, after X2"]);
  });
});

// Ruled 1 Jan 2027, 20:02: "just realised why across and down look wrong -- there are no units attached"; 20:07, off a print
// at 300 dpi: the figures round the plate "a bit hard to read"; 20:21, on a marking-out page: "bring inline?".
describe("v0.9 E907: its figures say their unit, and are the same on every page", () => {
  const src = (f: string) => readFileSync(new URL(`../web/components/${f}.svelte`, import.meta.url), "utf8");
  test("every column of figures has its unit in its heading, and the key says which corner they're from", () => {
    const heads = new Set<string>();
    for (const [name] of all) for (const q of packs.get(name)!.filter((x) => x.area && !x.strip)) {
      const cols = (q.rail ? railTables(q, q.rail.down ?? 0).tables[0]! : layTable(q)).cols;
      if (cols.length) expect([name, q.title, cols.slice(0, 3).map((c) => c.text)]).toEqual([name, q.title, ["Done", "Mark", "What"]]);
      for (const c of cols.slice(3)) heads.add(c.text);
    }
    expect([...heads].sort()).toEqual(["Across, mm", "Along, mm", "Down, mm", "Size, mm"]);
    expect([PACK_MARKS.datum[0], PACK_MARKS.edges[0]].every((w) => /\bmm\b/.test(w) || /\bmm\b/.test(PACK_MARKS.datum[1]))).toBe(true);
  });
  test("round a piece's edge, 2.4 mm, and the table's the same: drawn in the one place for every page that draws a piece", () => {
    expect([EDGE.t, PACK_T]).toEqual([2.4, 2.4]);
    expect(src("PackPiece").match(/font-size=\{EDGE\.t\}/g)!.length).toBe(2);
    expect(src("PackPrint")).not.toContain("EDGE");
    expect(src("PackPrint").match(/<PackPiece /g)!.length).toBe(1);
    expect(src("PackPrint").match(/<PackTable /g)!.length).toBe(2);
    expect((src("PackPrint") + src("PackPiece")).match(/>DATUM<\/text>/g)!.length).toBe(1);
  });
});

describe("v0.9 E907: the lists, set out", () => {
  const part = (i: number, over: Partial<PackRow> = {}): PackRow => ({ no: i, id: `${i}`, what: "Isolator, 4 pole, 32 A", tag: `Q${i}-1`, fixed: "fixings, through its own holes", down: "1060 to 1150 (550)", across: "140 to 212 (388)", ...over });
  const row = (r: PackRow, held?: string) => ((l) => (l.t === "row" ? l : undefined)!)(layTable({ rows: [r], ...(held ? { held } : {}) }).lines[0]!);
  test("down its table in order, each under the last, its words in the middle of it and clear of its rule", () => {
    const t = layTable({ say: "Fit these", rows: Array.from({ length: 12 }, (_, i) => part(i + 1, i % 2 ? { note: "MAIN SWITCH FOR THE PLANT ROOM'S AIR HANDLING AND ITS EXTRACT FANS, BOTH FLOORS" } : {})) });
    let y = t.heads + TABLE.rule;
    for (const l of t.lines) {
      expect(l.y).toBeCloseTo(y, 6);
      y += l.tall;
      const n = l.t === "row" ? l.words.length : 1;
      expect([lineAt(l, n) - 1.8 > l.y + 0.4, lineAt(l, n, n - 1) < l.y + l.tall - 0.4, l.tall >= TABLE.box + 1.5]).toEqual([true, true, true]);
    }
    expect(t.foot).toBeCloseTo(y, 6);
  });
  test("under what it is, its tag and then what it's for; no figure parted from its unit at a line's end", () => {
    expect(words(row(part(1, { note: "Fire alarm activated", fixed: undefined }), "").words)).toEqual(["Isolator, 4 pole, 32 A", "Q1-1 · Fire alarm activated"]);
    expect(words(row(part(1, { fixed: undefined }), "").words)).toEqual(["Isolator, 4 pole, 32 A", "Q1-1"]);
    const said = "Push button 22 mm, illuminated green and then some, 24 V AC, 2 pole, 400 mm, 230 V AC, 16 A, 4 contacts, 10 kA, 3 position";
    for (let pad = 0; pad < 24; pad++) {
      const all = words(row(part(1, { what: `${"x".repeat(pad)} ${said}`.trim(), tag: undefined, fixed: undefined })).words);
      for (const l of all.slice(0, -1)) expect([pad, l, /(\d|V)$/.test(l)]).toEqual([pad, l, false]);
    }
  });
  test("what holds them is said once over the list, and by the line of one that's held otherwise", () => {
    const pan = part(3, { what: "Pan assembly", fixed: "fixings to suit, through its own holes", note: "MAIN PAN" });
    const held = heldBy([part(1), part(2), pan]);
    expect([held, heldBy([pan]), heldBy([])]).toEqual(["fixings, through its own holes", "fixings to suit, through its own holes", ""]);
    const t = layTable({ rows: [part(1), part(2), pan], held });
    expect(t.lines.map((l) => (l.t === "row" ? words(l.words).slice(1).join(" ") : ""))).toEqual(["Q1-1", "Q2-1", "Q3-1 · MAIN PAN · fixings to suit, through its own holes"]);
  });
  // Ruled 1 Jan 2027, 19:14 to 19:19: "something that shows what line dictates what", the figures on the drawing as they
  // were "and also add the table cols". Across then down: "I would usually work across then down" (19:49).
  test("each part screwed down has its own corners on its line, as its outline was marked out, and by the same number", () => {
    for (const [name, p] of all) for (const pc of piecesOf(p)) {
      const outs = new Map(outlinesOf(p, pc).map((o) => [o.id, o] as const));
      const marked = new Map(packs.get(name)!.filter((q) => q.title.startsWith("Mark out") && (q.of === pc.name || q.of.startsWith(`${pc.name} (`))).flatMap((q) => q.rows).map((r) => [r.id, r] as const));
      for (const q of packs.get(name)!.filter((x) => /^Screwed down/.test(x.title) && x.of === pc.name)) for (const r of q.rows) {
        const o = outs.get(r.id!)!;
        expect([name, r.no, r.across!.split(" (")[0], r.down!.split(" (")[0]]).toEqual([name, o.no, o.across.join(" to "), o.down.join(" to ")]);
        expect([name, marked.get(r.id)!.no, marked.get(r.id)!.across, marked.get(r.id)!.down]).toEqual([name, r.no, r.across, r.down]);
      }
    }
  });
  test("round its picture each figure's line goes in to the furthest thing at it, and every edge of every part has its figure", () => {
    for (const [name] of all) for (const q of packs.get(name)!.filter((x) => /^Screwed down/.test(x.title))) {
      const heavy = q.items.filter((it) => it.heavy);
      const edges = (it: PackItem, dir: "h" | "v") => (dir === "h" ? [it.x, it.x + it.w] : [it.y, it.y + it.h]).map(Math.round);
      for (const r of q.runs!) {
        const of = heavy.filter((it) => edges(it, r.dir).includes(r.at));
        expect(of.length).toBeGreaterThan(0);
        expect([name, q.of, r.text, Math.abs(r.to - Math.max(...of.map((it) => (r.dir === "h" ? it.y : it.x)))) < 1]).toEqual([name, q.of, r.text, true]);
      }
      for (const it of heavy) for (const dir of ["h", "v"] as const) for (const at of edges(it, dir)) expect([name, q.of, it.no, dir, q.runs!.some((r) => r.dir === dir && r.at === at)]).toEqual([name, q.of, it.no, dir, true]);
    }
  });
  test("what's screwed down is one step a surface, in order down it, and carried on where it's long", () => {
    const of = (q: PackPage) => `${q.title.replace(" (continued)", "")} ${q.of}`;
    for (const [name] of all) {
      const pages = packs.get(name)!.filter((q) => /^Screwed down/.test(q.title));
      for (const [key, qs] of grouped(pages, of)) {
        expect([name, key, new Set(qs.map((q) => q.step)).size]).toEqual([name, key, 1]);
        const nos = qs.flatMap((q) => q.rows.map((r) => r.no!));
        expect([name, key, nos]).toEqual([name, key, [...nos].sort((a, b) => a - b)]);
      }
    }
    expect(packs.get("KS-01")!.find((q) => q.title === "Screwed down" && q.of === "Backplate C2")!.rows.length).toBe(8);
  });
});
