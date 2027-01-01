import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { buildPack, passesOf, STRIP_PAGE, stripColRows, type PackMark } from "./buildpack";
import { inventory } from "./inventory";
import type { Project } from "./model";
import { panFreePoles } from "./pan";
import { railDrawn } from "./packpages";
import { billOfMaterials } from "./schedules";

/** v0.9 E912: the pack's plain faults, found going over every pack page by page on 1 Jan 2027. */
const print = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");
const all = (
  [
    ["CP-01", buildCp01(null).project],
    ["CP-02", buildCp02(null).project],
    ["DB-01", buildDb01(null).project],
    ["BMS-01", buildBms01(null).project],
    ["KS-01", buildKs01(null).project],
  ] as [string, Project][]
).map(([n, p]) => [n, p, buildPack(p)] as const);
const ks = all.at(-1)!;

describe("v0.9 E912: the datum", () => {
  // "datum triangle facing the wrong way?" (1 Jan 2027, 19:17): it touched its corner with a point.
  test("its square corner on the datum, its edges in line with the piece's, drawn once for every page and key that has it", () => {
    expect(print).toContain('points="{x},{y} {right ? x + size : x - size},{y} {x},{y - size}"');
    expect(print.match(/class="datum"/g)!.length).toBe(1);
    expect(print.match(/\{@render datumAt\(/g)!.length).toBe(2);
    expect(print.match(/\{@render datumOf\(/g)!.length).toBe(5);
  });
});

describe("v0.9 E912: a pan's ways", () => {
  const ways = ks[2].filter((q) => q.title === "On PAN1: its ways");
  test("all its breakers on one page, each by what it is; its way covers a line of their own after them, as many as the inventory has", () => {
    expect(ways).toHaveLength(1);
    const rows = ways[0]!.rows;
    expect(rows.filter((r) => !r.covers).map((r) => r.no)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (const r of rows.filter((q) => !q.covers)) expect([r.what, r.tag]).toEqual([expect.stringMatching(/^MCB \dP \d+ A type [BC]$/), expect.stringMatching(/^F\d+-\d+$/)]);
    const pan = ks[1].pages.flatMap((p) => p.gaItems ?? []).find((it) => it.kind === "assembly" && it.tag === "PAN1") ?? ks[1].pages.flatMap((p) => p.gaItems ?? []).find((it) => it.kind === "assembly")!;
    const free = panFreePoles(ks[1], pan).length;
    expect(free).toBeGreaterThan(0);
    expect(rows.at(-1)).toEqual({ no: 0, what: `${free} × Way cover`, size: "", note: "one on each pole left empty, yellow on the picture", covers: true });
    expect(inventory(ks[1]).parts.find((r) => r.what === "Way cover")!.n).toBe(String(free));
  });
  test("each yellow on the picture, on its pole, clear of the breakers", () => {
    const covers = ways[0]!.items.filter((it) => it.kind === "waycover");
    const breakers = ways[0]!.items.filter((it) => it.heavy && it.kind === "device");
    expect(covers.length).toBeGreaterThan(0);
    expect(covers.every((c) => c.heavy && c.no === undefined)).toBe(true);
    for (const c of covers) for (const b of breakers) expect(c.x + c.w <= b.x + 0.01 || b.x + b.w <= c.x + 0.01 || c.y + c.h <= b.y + 0.01 || b.y + b.h <= c.y + 0.01).toBe(true);
    expect(print).toMatch(/\.item\.waycover \{\s*fill: #f6cf3a;/);
  });
  test("a pan with every pole taken has none, and neither has anything that isn't a pan", () => {
    for (const [, , pack] of all) for (const q of pack) if (!/its ways$/.test(q.title)) expect(q.rows.some((r) => r.covers)).toBe(false);
  });
});

describe("v0.9 E912: one name a part, one label a device", () => {
  test("a strip's fuse the same on its pick list, the inventory and the bill: by its rating, NO RATING where it has none", () => {
    for (const [name, p, pack] of all) {
      const pick = new Map<string, number>();
      for (const r of pack.flatMap((q) => q.strip?.pick ?? [])) if (r.what.startsWith("Fuse, ")) pick.set(r.what, (pick.get(r.what) ?? 0) + r.n);
      const bill = new Map<string, number>();
      for (const r of billOfMaterials(p)) if (r.strip && /^Fuse/.test(r.item)) bill.set(r.item, (bill.get(r.item) ?? 0) + r.quantity);
      expect([name, [...pick].sort()]).toEqual([name, [...bill].sort()]);
      expect([name, inventory(p).strips.filter((r) => /^Fuse/.test(r.what)).map((r) => [r.what, Number(r.n)]).sort()]).toEqual([name, [...bill].sort()]);
      for (const k of bill.keys()) expect(k).toMatch(/^Fuse, 5×20 mm, (\d+(\.\d+)? m?A|NO RATING)$/);
    }
  });
  test("a rail's picture has each device's one label, above it where it goes; its number in the middle of it", () => {
    for (const [, , pack] of all)
      for (const q of pack.filter((x) => x.rail))
        for (const b of railDrawn(q.rail!).parts) {
          expect(!!b.label).toBe(!b.part.strip && !!b.part.tag);
          if (b.label) expect(b.label.y + b.label.h).toBeLessThan(b.box.y);
          expect(b.no.y).toBeCloseTo(b.box.y + b.box.h / 2, 6);
        }
    expect(print.match(/class="devlabel"/g)!.length).toBe(1);
  });
});

describe("v0.9 E912: what goes through is marked out first", () => {
  const hole = (x: number, y: number, plate?: true): PackMark => ({ kind: "hole", x, y, d: plate ? 3.2 : 22.3, text: "", ...(plate ? { plate } : {}) }) as unknown as PackMark;
  test("a row of lamps isn't split by a label plate's hole between them", () => {
    const lamps = [100, 150, 200, 250].map((x) => hole(x, 300));
    // A plate's fixing 5 mm to the left of the second lamp: it was marked with the first, and the lamp left for the next pass.
    const fixing = hole(145, 200, true);
    const passes = passesOf([...lamps, fixing], 15);
    expect(passes.map((q) => q.length)).toEqual([4, 1]);
    expect(passes[0]!.every((m) => !m.plate)).toBe(true);
  });
  test("the plates' fixings in the order that takes the fewest passes: KS-01's door no more than it took", () => {
    const door = ks[2].filter((q) => q.title === "Mark out" && /^Door/.test(q.of) && (q.marks?.length ?? 0) > 0);
    const on = ks[2].filter((q) => /^Door \(pass \d of \d\)$/.test(q.of));
    expect(on.length || door.length).toBe(4);
  });
});

describe("v0.9 E912: a strip's rows close up where that saves a page", () => {
  const strips = all.flatMap(([name, , pack]) => {
    const on = new Map<string, NonNullable<(typeof pack)[number]["strip"]>[]>();
    for (const q of pack) if (q.strip) on.set(q.strip.name, [...(on.get(q.strip.name) ?? []), q.strip]);
    return [...on].map(([s, pages]) => ({ key: `${name} ${s}`, pages }));
  });
  test("BMS-01's X1 on one page, its last end bracket with the rest", () => {
    const x1 = strips.find((q) => q.key === "BMS-01 X1")!.pages;
    expect(x1).toHaveLength(1);
    expect(x1[0]!.row).toBe(STRIP_PAGE.close);
    expect(x1[0]!.lines.at(-1)!.part).toStartWith("End bracket");
  });
  test("nowhere else: one that fits, or takes as many pages either way, keeps its rows", () => {
    expect(strips.filter((q) => q.pages.some((p) => p.row)).map((q) => q.key)).toEqual(["BMS-01 X1"]);
    for (const q of strips) for (const p of q.pages) for (const l of p.lines) expect(l.at + l.rows.length).toBeLessThanOrEqual(stripColRows(p.band, p.row));
  });
});

describe("v0.9 E912: the small ones", () => {
  test("Butts up to only where a piece does", () => {
    expect(print).toContain('...(pg.rows.some((r) => r.butts) ? [[84, "Butts up to"] as [number, string]] : [])');
    const runs = all.flatMap(([, , pack]) => pack.filter((q) => q.title.startsWith("Rail and trunking")));
    expect(runs.some((q) => q.rows.some((r) => r.butts))).toBe(true);
    expect(runs.some((q) => !q.rows.some((r) => r.butts))).toBe(true);
  });
  test("the arrow for a part's top no larger than 4 mm on the page, however large the part", () => {
    expect(print).toContain("{@const ah = Math.min(Math.min(it.w, it.h) * 0.25, 4 / f.k)}");
  });
  test("a label plate's blank line isn't said, and no part's line says its name twice", () => {
    for (const [name, , pack] of all)
      for (const r of pack.flatMap((q) => [...q.rows.map((x) => [x.what, x.note ?? ""]), ...(q.fit?.lines ?? []).map((l) => [l.line.row.what, l.line.row.words])])) {
        expect([name, / \/ \//.test(r.join(" · "))]).toEqual([name, false]);
        expect([name, r[0], r[0] !== "" && r[0] === r[1]]).toEqual([name, r[0], false]);
      }
  });
});
