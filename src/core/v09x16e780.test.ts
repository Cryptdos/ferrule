import { describe, expect, test } from "bun:test";
import { buildCp02 } from "../bench/cp02";
import { checkProject } from "./checks";
import { clone, type Project } from "./model";
import { moduleDrawn, runOf } from "./modules";
import { moduleSheets, placeModuleSheets, sheetCuts, usualStart, SHEET_ROOM } from "./modulesheets";
import { addNetSet, allGroups, placeSetBlock, setSetPattern, syncSetBlocks } from "./runs";
import { addNetwork, updateNetwork } from "./network";
import { connect } from "./ops";
import { viewsOf } from "./modules";
import { localGeometry } from "./symbols";

/** v0.9 E780: *Place sheets*, a sheet for each of a controller's modules that isn't drawn. */
const bare = (() => {
  const p = clone(buildCp02(null).project);
  const mods = new Set(p.plant.filter((x) => x.module).map((x) => x.id));
  for (const pg of p.pages) {
    const gone = new Set(pg.elements.filter((e) => e.symbol === "plant-view" && mods.has(String(e.params.plant))).map((e) => e.id));
    pg.elements = pg.elements.filter((e) => !gone.has(e.id));
    pg.segments = pg.segments.filter((s) => !gone.has(s.from[0]) && !gone.has(s.to[0]));
  }
  return p;
})();
const sheetsOf = (p: Project) => p.pages.filter((x) => !x.surface);

describe("v0.9 E780: what it'd make", () => {
  const rows = moduleSheets(bare);
  test("the power supply and the host on one sheet, the overview, then a sheet or more a module, in rail order", () => {
    expect([...new Map(rows.map((r) => [r.sheet, r.title])).values()].slice(0, 5)).toEqual(["Module 1 · PSU, Module 2 · Host", "IO module overview", "Module 3 · IO1–8", "Module 3 · IO9–16", "Module 4 · IO1–8"]);
    expect(rows.filter((r) => r.map).length).toBe(1);
  });
  test("a module whose plant is wider than a sheet is shared out evenly; one that fits is whole; none is too wide", () => {
    const m3 = rows.filter((r) => r.module === rows[3]!.module);
    expect(m3.map((r) => r.count)).toEqual([8, 8]);
    for (const r of rows) expect(Math.max(r.wide, r.under)).toBeLessThanOrEqual(SHEET_ROOM);
  });
  test("a row given fewer channels leaves the rest to the next; one left out has no sheet; one can share the sheet above", () => {
    const key = rows[3]!.key;
    const cut = moduleSheets(bare, { cuts: { [key]: 6 } }).filter((r) => r.module === rows[3]!.module);
    expect(cut.map((r) => [r.first, r.count])).toEqual([[0, 6], [6, 10]]);
    const out = moduleSheets(bare, { out: new Set([key]) });
    expect(out.find((r) => r.key === key)!.sheet).toBeUndefined();
    const last = rows[rows.length - 1]!;
    const shared = moduleSheets(bare, { shares: { [last.key]: true } }).find((r) => r.key === last.key)!;
    expect([shared.shares, shared.sheet]).toEqual([true, last.sheet! - 1]);
    expect(sheetCuts(bare, rows[3]!).at(-1)!.fits).toBe(false);
  });
});

describe("v0.9 E780: the most channels on a view, and how wide it sits (18:15)", () => {
  const counts = (most?: number) => {
    const rows = moduleSheets(bare, { most });
    const di = rows.find((r) => r.title.startsWith("Module 6 "))!.module;
    return [rows.filter((r) => r.module === rows.find((x) => x.title.startsWith("Module 3 "))!.module).map((r) => r.count), rows.filter((r) => r.module === di).map((r) => r.count)];
  };
  test("filled to it where it's what splits a module, shared evenly where its plant is; never a host's ports", () => {
    expect(counts()).toEqual([[8, 8], [16]]);
    expect(counts(8)).toEqual([[8, 8], [8, 8]]);
    expect(counts(12)).toEqual([[8, 8], [12, 4]]);
    expect(counts(6)[1]).toEqual([6, 6, 4]);
    expect(moduleSheets(bare, { most: 4 })[0]!.title).toBe("Module 1 · PSU, Module 2 · Host");
  });
  test("as wide as asked, between them where two share a sheet, never narrower than their terminals need", () => {
    for (const wide of [40, 70, 90]) {
      const p = clone(bare);
      const pg = placeModuleSheets(p, moduleSheets(p, { most: 8 }), 1, null, wide).find((x) => x.title === "Module 5 · DI1–8")!;
      const b = localGeometry(pg.elements.find((e) => e.symbol === "plant-view")!, "").body;
      expect(Math.abs(b.w - Math.max(44, 1.5 * wide))).toBeLessThanOrEqual(2);
    }
  });
});

describe("v0.9 E780: placed", () => {
  const p = clone(bare);
  const at = 4;
  const was = sheetsOf(p).map((x) => x.id);
  const made = placeModuleSheets(p, moduleSheets(p), at, 66);
  test("from the sheet asked for, those after it moved down, nothing of theirs changed", () => {
    expect(made.map((x) => x.number)).toEqual(made.map((_, i) => at + i));
    expect(sheetsOf(p).filter((x) => !made.includes(x)).map((x) => x.id)).toEqual(was);
  });
  test("every channel of every module is drawn once, and there's nothing left to place", () => {
    expect(p.plant.filter((x) => x.module && !moduleDrawn(p, x)).length).toBe(0);
    expect(moduleSheets(p)).toEqual([]);
  });
  test("each is spread over about four fifths of its sheet, centred, its top at one height; the boundary under it, none on the overview", () => {
    for (const pg of made) {
      const views = pg.elements.filter((e) => e.symbol === "plant-view");
      if (!views.length) {
        expect([pg.boundaryY, pg.elements.map((e) => [e.symbol, e.params.io])]).toEqual([null, [["ctrlmap", true]]]);
        continue;
      }
      expect(pg.boundaryY).toBe(66);
      if (views.length > 1) continue;
      const b = localGeometry(views[0]!, "").body;
      expect(b.w).toBeGreaterThanOrEqual(112);
      expect(b.w).toBeLessThanOrEqual(120);
      expect(Math.abs(views[0]!.pos[0] + b.x + b.w / 2 - 75)).toBeLessThanOrEqual(1);
      expect(Math.abs(views[0]!.pos[1] + b.y - 8)).toBeLessThanOrEqual(1);
      expect(runOf(views[0]!)).not.toBeNull();
    }
  });
  test("by itself it starts after the last sheet with a module on it", () => expect(usualStart(p)).toBe(at + made.length));
});

describe("v0.9 E771: a bus's block, its reference and its screen", () => {
  test("Check misses the pair, by its letters, and never a reference or a screen nobody's brought to it", () => {
    const p = clone(buildCp02(null).project);
    const host = p.plant.find((x) => x.module && viewsOf(p, x.id).length && Object.values(x.pins ?? {}).some((g) => g.port))!;
    const group = Object.values(host.pins!).find((g) => g.port)!.group!;
    const { el, page } = viewsOf(p, host.id)[0]!;
    const net = addNetwork(p, "bus");
    updateNetwork(p, net.id, { port: { plant: host.id, group } });
    const set = addNetSet(p, net.id, { device: "VAV" });
    setSetPattern(p, net.id, set.id, "VAV-[1..4]");
    const block = placeSetBlock(p, page.id, allGroups(p).find((g) => g.net.id === net.id)!.group.id, [20, 80]);
    syncSetBlocks(p);
    const said = () => checkProject(p).filter((f) => f.ids?.includes(block.id) && /connected/.test(f.message)).map((f) => f.message.replace(/^[^:]*: /, ""));
    expect(said()).toEqual([`${net.name}'s Networked Devices isn't connected`]);
    const pins = host.terminals.filter((t) => host.pins?.[t]?.group === group);
    connect(p, page.id, [el.id, pins[0]!], [block.id, "O+"]);
    expect(said()[0]).toMatch(new RegExp(`^${net.name}'s Networked Devices: OUT \\S+ not connected$`));
    connect(p, page.id, [el.id, pins[1]!], [block.id, "O-"]);
    expect(said()).toEqual([]);
  });
});
