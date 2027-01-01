/** v0.9.x6 PR 4: a whole rail on a page (E241), each part with how far along it starts (E238). */
import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { buildPack, type PackPage, type PackRail } from "./buildpack";
import { fitPages, railList, type FitRow } from "./packfit";
import { RAIL_PAGE, railDrawn, railRoom } from "./packpages";
import { placedStrips, stripItem } from "./strips";
import type { Project } from "./model";
import { textWidth } from "./textwidth";

const all: [string, Project][] = ([["KS-01", buildKs01], ["CP-01", buildCp01], ["CP-02", buildCp02], ["DB-01", buildDb01], ["BMS-01", buildBms01]] as const).map(([n, b]) => [n, b(null).project]);
const rails = (p: Project) => buildPack(p).filter((q) => q.rail);

describe("v0.9 E241: what goes on one rail is one step, on one page", () => {
  test("each rail with anything on it once, its parts in order along it, every one on one page and none twice", () => {
    for (const [name, p] of all) {
      const by = new Map<string, PackPage[]>();
      for (const q of rails(p)) by.set(q.rail!.id, [...(by.get(q.rail!.id) ?? []), q]);
      for (const pages of by.values()) {
        expect([name, new Set(pages.map((q) => q.step)).size]).toEqual([name, 1]);
        const rail = pages[0]!.rail!;
        expect(pages.flatMap((q) => q.rows.map((r) => r.no))).toEqual(rail.parts.map((q) => q.no));
        expect(rail.parts.map((q) => q.at)).toEqual(rail.parts.map((q) => q.at).sort((a, b) => a - b));
        // A page holds all it can before the next, its picture as far down as it goes (v0.9 E907; 24 a page before).
        const rows = pages.flatMap((q) => q.rail!.lines.map((l) => l.line.row));
        expect(pages.length).toBe(fitPages(railList(rows, Math.min(24, Math.floor(railRoom(rail) / 6) * 6))));
      }
    }
  });
  test("a terminal strip is one line at its place, and its own pages follow its rail's", () => {
    for (const [, p] of all) {
      const pack = buildPack(p);
      const strips = pack.flatMap((q, i) => (q.rail?.parts ?? []).filter((x) => x.strip && x.here).map((x) => ({ x, i, title: q.title })));
      for (const s of strips) {
        // Its rail's page names the rail and its cut piece; the strip's names the rail alone (v0.9 E390).
        const at = pack.findIndex((q) => q.title === `${s.title.replace(" (continued)", "").replace(/, cut piece \d+$/, "")}: terminal strip ${s.x.tag}`);
        expect(at).toBeGreaterThan(s.i);
        expect(pack.slice(s.i + 1, at).every((q) => q.rail?.id === pack[s.i]!.rail!.id || q.strip)).toBe(true);
      }
    }
    const cp = buildPack(all[2]![1]);
    // 23 since v0.9 E397: its strips are longer as they're built (brackets, plates, the tolerance), so a part goes on.
    expect(cp.filter((q) => q.rail && q.title === "On rail 2").map((q) => q.rows.length)).toEqual([23]);
    expect(cp.find((q) => q.title === "On rail 2")!.rows.find((r) => r.tag === "X1")).toMatchObject({ what: "Terminal strip", note: "built up on its own page, after this" });
  });
  test("long names take more of a column, so fewer go on a page; nothing's cut short", () => {
    const rows = (what: string): FitRow[] => Array.from({ length: 30 }, (_, i) => ({ id: `${i}`, mark: `${i + 1}`, what, words: "Lift 1 critical fault", tag: "K1", along: "10 mm" }));
    const first = (what: string) => railList(rows(what)).filter((q) => !q.page);
    expect([first("Relay").length, first("Relay").filter((q) => !q.col).length]).toEqual([24, 12]);
    const long = first("A name long enough that it takes three lines of the column it's in, or four");
    expect(long.length).toBeLessThan(24);
    expect(long[0]!.line.what.join(" ")).toBe(long[0]!.line.row.what);
  });
});

describe("v0.9 E238: how far along", () => {
  test("each part's figure and the rail's start are its place on the plate; one that touches the last has none", () => {
    for (const [name, p] of all) {
      let measured = 0;
      for (const q of rails(p)) {
        const page = p.pages.find((x) => x.gaItems?.some((it) => it.id === q.rail!.id))!;
        // A strip's place is its own on its rail (v0.9 E397), as an item stands for it.
        const strips = placedStrips(p, page).map(stripItem);
        const item = (id: string) => page.gaItems!.find((it) => it.id === id) ?? strips.find((it) => it.id === id)!;
        const r = item(q.rail!.id);
        const start = (it: { x: number; y: number }) => (q.rail!.up ? it.y : it.x);
        for (const [i, part] of q.rail!.parts.entries()) {
          expect(Math.abs(start(r) + part.at - start(item(part.id)))).toBeLessThan(1e-6);
          if (part.from !== undefined) expect(Math.abs(start(r) + part.from - start(item(part.id)))).toBeLessThanOrEqual(0.5);
          else {
            const last = q.rail!.parts[i - 1]!;
            expect(part.at - last.at - last.w).toBeLessThan(0.5);
          }
        }
        for (const row of q.rows) {
          const part = q.rail!.parts[row.no - 1]!;
          expect(row.along).toBe(part.from === undefined ? "touching the last" : `${part.from} mm`);
          if (part.from !== undefined) measured++;
          expect(!!part.strip).toBe(part.id.startsWith("strip:"));
        }
        // The first on every page has a figure.
        expect(q.rows[0]!.along).toMatch(/^\d+ mm$/);
      }
      expect([name, measured > 0]).toEqual([name, true]);
    }
  });
  test("the rail along the foot: everything on it in its place, at most half size, its figures on none of the others", () => {
    for (const [, p] of all) for (const q of rails(p)) {
      const d = railDrawn(q.rail!);
      expect(d.k).toBeLessThanOrEqual(0.5);
      expect(d.rail.x + d.rail.w).toBeLessThanOrEqual(RAIL_PAGE.foot.x + RAIL_PAGE.foot.w + 0.01);
      for (const b of d.parts) {
        expect(b.box.y).toBeGreaterThanOrEqual(RAIL_PAGE.foot.y - 0.01);
        expect(b.box.y + b.box.h).toBeLessThanOrEqual(RAIL_PAGE.foot.y + RAIL_PAGE.foot.h + 0.01);
        expect(b.no.size).toBeGreaterThanOrEqual(1.8);
      }
      const figs = d.parts.flatMap((b) => (b.fig ? [b.fig] : []));
      for (const [i, a] of figs.entries()) for (const b of figs.slice(i + 1)) if (a.level === b.level) expect(Math.abs(a.x - b.x)).toBeGreaterThan((textWidth(a.text, RAIL_PAGE.fig) + textWidth(b.text, RAIL_PAGE.fig)) / 2);
      expect(Math.max(...figs.map((f) => f.y))).toBeLessThan(183);
    }
  });
  test("parts too narrow for a figure each have theirs on rows under each other", () => {
    const rail: PackRail = { id: "r", long: 1000, up: false, second: true, lines: [], parts: Array.from({ length: 12 }, (_, i) => ({ id: `${i}`, no: i + 1, at: 800 + i * 8, w: 6.2, up: 45, h: 90, tag: `K${i}`, from: 800 + i * 8, here: true })) };
    expect(railDrawn(rail).levels).toBeGreaterThan(1);
    expect(railDrawn(rail).levels).toBeLessThan(5);
  });
});
