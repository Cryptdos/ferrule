/** v0.9.x6 PR 4: one list at the front of the pack (E235): how many first, a box each, nothing twice, and everything on it in a step. */
import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { INV, inventory, inventoryPages } from "./inventory";
import { newProject, type Project } from "./model";
import { addGaItem, addProjectDevice, ensurePanel, setPanelSize } from "./ops";
import { panelPlates } from "./ga";
import { PACK_BOTTOM, PACK_TOP } from "./packpages";
import { TABLE } from "./packtable";
import { cutPieces } from "./schedules";

const all: [string, Project][] = ([["KS-01", buildKs01], ["CP-01", buildCp01], ["CP-02", buildCp02], ["DB-01", buildDb01], ["BMS-01", buildBms01]] as const).map(([n, b]) => [n, b(null).project]);

describe("v0.9 E235: one list at the front", () => {
  test("no checklist; the inventory straight after what the marks mean, before step 1", () => {
    for (const [, p] of all) {
      const titles = buildPack(p).map((q) => q.title);
      expect(titles.some((t) => t.startsWith("Checklist"))).toBe(false);
      expect(titles[1]).toBe("Build inventory");
    }
  });
  test("nothing on two lines, on any example; no rail, trunking or earth bar among the parts", () => {
    for (const [name, p] of all) {
      const inv = inventory(p);
      const keys = inv.parts.map((r) => `${r.what}|${r.maker ?? ""}|${r.unpicked ?? ""}`);
      expect([name, keys.filter((k, i) => keys.indexOf(k) !== i)]).toEqual([name, []]);
      expect(inv.parts.filter((r) => /^(DIN rail|Trunking|Earth bar)/.test(r.what))).toEqual([]);
      expect(inv.parts.filter((r) => r.what.includes("no device picked"))).toEqual([]);
      const fix = inv.fixings.map((r) => r.what);
      expect(new Set(fix).size).toBe(fix.length);
      // Every piece has one box.
      expect(inv.cut.flatMap((s) => s.rows.flatMap((r) => r.pieces)).sort((a, b) => a - b)).toEqual(cutPieces(p).map((c) => c.no));
      for (const r of inv.cut.flatMap((s) => s.rows)) expect(r.pieces).toHaveLength(r.n);
    }
  });
  test("CP-02's four DI modules on one line; KS-01's rail there once, its metres in all", () => {
    // No tags since v0.9 E933: which each is, its step says.
    const cp = inventory(all[2]![1]).parts.filter((r) => r.what === "Generic DI-16X");
    expect(cp.map((r) => [r.n, r.tags])).toEqual([["4", undefined]]);
    const ks = inventory(all[0]![1]);
    // An M4 bar's since v0.9 E343.
    expect(ks.cut.map((s) => s.section)).toEqual(["Trunking 40 wide × 60 deep", "Trunking 30 wide, depth not set", "Trunking 40 wide, depth not set", "DIN rail 35 mm", "Earth bar M6, 3 ways", "Earth bar M5, 2 ways", "Earth bar M4, 2 ways"]);
    expect(ks.parts.find((r) => r.what.startsWith("Pan assembly"))!.what).toBe("Pan assembly, 8 way TP, fixings to suit");
    // A label plate by what it looks like, its number under it (v0.9 E933); by its size alone before.
    expect(ks.parts.filter((r) => /^Label plate/.test(r.what))).toEqual([]);
    expect(ks.plates.filter((r) => r.plate.w === 80 && r.plate.h === 40).map((r) => r.marks)).toEqual([["LP27"], ["LP28"], ["LP29"]]);
  });
  test("everything on it is in a step, and every step's things are on it: each thing laid out is fitted once", () => {
    for (const [name, p] of all) {
      const pack = buildPack(p);
      const fitted = new Map<string, number>();
      for (const q of pack.filter((x) => x.step && !x.marks)) {
        // A strip built up over more than one page is one step.
        if (q.strip && q.title.endsWith("(continued)")) continue;
        for (const it of q.items.filter((i) => i.heavy)) fitted.set(it.id, (fitted.get(it.id) ?? 0) + 1);
      }
      const laid = p.pages.filter((x) => x.ga && x.ga.view !== "detail" && x.surface).flatMap((x) => (x.gaItems ?? []).filter((it) => !["dim", "detail", "frame"].includes(it.kind)));
      expect([name, laid.filter((it) => fitted.get(it.id) !== 1).map((it) => `${it.kind} ${it.text ?? it.tag ?? it.id}: ${fitted.get(it.id) ?? 0}`)]).toEqual([name, []]);
    }
  });
  test("an earth bar's maker and part, where a device is picked for it, are under its length", () => {
    const p = newProject("t");
    ensurePanel(p);
    setPanelSize(p, { w: 600, h: 800, d: 250 });
    const plate = panelPlates(p)[0]!;
    const bar = addGaItem(p, plate.id, { kind: "earthbar", x: 100, y: 100, w: 150, h: 15, points: 6, hole: "M5" });
    expect(inventory(p).cut[0]!.foot).toBeUndefined();
    const d = addProjectDevice(p, { name: "Earth bar 6 way", maker: "Maker A", part: "EB-6", kind: "", w: 150, h: 15 } as never);
    bar.device = d.id;
    expect(inventory(p).cut[0]!.foot).toBe("Maker A EB-6");
    expect(inventory(p).parts).toEqual([]);
  });
});

describe("v0.9 E235: its pages", () => {
  test("every line inside the page, in order, none on another; a list carried on has its heading again", () => {
    for (const [, p] of all) {
      const pages = inventoryPages(inventory(p));
      for (const lines of pages) {
        for (const l of lines) {
          expect(l.t === "plate" ? l.x >= INV.xs[0] : INV.xs.some((x) => x === l.x)).toBe(true);
          expect(l.y).toBeGreaterThanOrEqual(PACK_TOP);
          expect(l.y + (l.t === "title" || l.t === "head" ? 0 : l.tall)).toBeLessThanOrEqual(PACK_BOTTOM);
        }
        // Down each of its two columns (v0.9 E935), a row under the last, each column's first a list's title.
        for (const x of INV.xs) {
          const mine = lines.filter((l) => l.x >= x && l.x < x + INV.w);
          if (!mine.length) continue;
          expect(mine[0]!.t).toBe("title");
          for (const [i, l] of mine.slice(1).entries()) if (l.t !== "plate") expect(l.y).toBeGreaterThanOrEqual(mine[i]!.y + mine[i]!.tall - 1e-9);
          for (const l of mine) if (l.t === "got" || l.t === "cut") expect(l.tall).toBeGreaterThanOrEqual(TABLE.row);
        }
      }
      for (const lines of pages.slice(1)) expect(lines.filter((l) => l.t === "title").length).toBeGreaterThan(0);
    }
  });
  test("twenty pieces of one length: a box each, on a line more where one is full", () => {
    const p = newProject("t");
    ensurePanel(p);
    setPanelSize(p, { w: 1000, h: 2000, d: 250 });
    const plate = panelPlates(p)[0]!;
    for (let i = 0; i < 20; i++) addGaItem(p, plate.id, { kind: "rail", x: 50, y: 50 + i * 90, w: 800, h: 35 });
    const [page] = inventoryPages(inventory(p));
    const cut = page!.filter((l) => l.t === "cut");
    expect(cut.map((l) => (l.t === "cut" ? [l.n, l.long, l.pieces.map((q) => q.length)] : []))).toEqual([[20, 800, [INV.piece.a, INV.piece.a, 20 - 2 * INV.piece.a]]]);
  });
});
