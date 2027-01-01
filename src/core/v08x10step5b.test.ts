/** v0.8.x10 step 5b: an earth bar is its thread and its ways; the rest is worked out (E254, turning E229 round). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { earthPointsLine } from "./checks";
import { earthBarHoles, earthBarLength, earthBarPitch, earthBarSize, earthBarWidth, railMidway } from "./ga";
import { EARTH_BAR_THREADS, newProject, type Project } from "./model";
import { addEarthBar, addGaItem, addGaPage, updateGaItem } from "./ops";
import { billOfMaterials } from "./schedules";
import { parseProject } from "./validate";

const props = readFileSync(new URL("../web/components/GaProps.svelte", import.meta.url), "utf8");
const canvas = readFileSync(new URL("../web/components/Canvas.svelte", import.meta.url), "utf8");

function plate() {
  const p = newProject("x");
  const b = addGaPage(p, "Back", { scale: 5, enclosure: { w: 600, h: 800 }, view: "backplate" });
  return { p, b };
}
const bars = (p: Project) => p.pages.flatMap((pg) => (pg.gaItems ?? []).filter((it) => it.kind === "earthbar"));

describe("E254: the thread's pitch and width", () => {
  test("pitch 3 × thread + 7; width 3 × thread, up to the next 5", () => {
    // M4 first since v0.9 E343.
    expect(EARTH_BAR_THREADS.map(earthBarPitch)).toEqual([19, 22, 25, 31, 37]);
    expect(EARTH_BAR_THREADS.map(earthBarWidth)).toEqual([15, 15, 20, 25, 30]);
  });
  test("length (ways + 2) × pitch, up to the next 10: the entry's table", () => {
    // M4's first since v0.9 E343: (ways + 2) × 19.
    const table: [number, number[]][] = [
      [4, [120, 140, 150, 190, 230]],
      [6, [160, 180, 200, 250, 300]],
      [10, [230, 270, 300, 380, 450]],
      [16, [350, 400, 450, 560, 670]],
      [20, [420, 490, 550, 690, 820]],
      [30, [610, 710, 800, 1000, 1190]],
    ];
    for (const [ways, lengths] of table) expect(EARTH_BAR_THREADS.map((t) => earthBarLength(ways, t))).toEqual(lengths);
  });
});

describe("E254: picked, the thread and the ways; nothing sized by hand", () => {
  test("a new bar is M5, 10 ways: 270 × 15", () => {
    const { p, b } = plate();
    const it = addEarthBar(p, b.id, [300, 400]);
    expect(earthBarSize(it)).toEqual({ length: 270, width: 15, points: 10, hole: "M5" });
  });
  test("ways 2 to 40; threads M4 (v0.9 E343), M5, M6, M8, M10; the size follows, its start kept", () => {
    const { p, b } = plate();
    const it = addEarthBar(p, b.id, [300, 400]);
    const x = it.x;
    updateGaItem(p, b.id, it.id, { points: 16, hole: "M10" });
    expect([it.x, it.w, it.h]).toEqual([x, 670, 30]);
    updateGaItem(p, b.id, it.id, { points: 2, hole: "m8" });
    expect([it.w, it.h, it.hole]).toEqual([130, 25, "M8"]);
    expect(() => updateGaItem(p, b.id, it.id, { points: 1 })).toThrow(/2 to 40 ways/);
    expect(() => updateGaItem(p, b.id, it.id, { points: 41 })).toThrow(/2 to 40 ways/);
    expect(() => updateGaItem(p, b.id, it.id, { hole: "M3" })).toThrow(/M4, M5, M6, M8, M10/);
  });
  test("a length or width typed or dragged doesn't stick", () => {
    const { p, b } = plate();
    const it = addEarthBar(p, b.id, [300, 400]);
    updateGaItem(p, b.id, it.id, { w: 500, h: 40 });
    expect([it.w, it.h]).toEqual([270, 15]);
  });
  test("upright, the same along it", () => {
    const { p, b } = plate();
    const it = addEarthBar(p, b.id, [300, 400]);
    [it.w, it.h] = [it.h, it.w];
    updateGaItem(p, b.id, it.id, { points: 4, hole: "M6" });
    expect([it.w, it.h]).toEqual([20, 150]);
  });
  test("a file's bar is sized from its thread and ways as it's opened; no thickness kept", () => {
    const { project } = buildKs01(null);
    const raw = JSON.parse(JSON.stringify(project));
    const bar = raw.pages.flatMap((pg: { gaItems?: Record<string, unknown>[] }) => pg.gaItems ?? []).find((it: Record<string, unknown>) => it.kind === "earthbar");
    bar.w = 999;
    bar.h = 3;
    bar.thick = 6;
    const again = bars(parseProject(raw))[0]!;
    expect([again.w, again.h]).toEqual([earthBarLength(again.points!, again.hole!), earthBarWidth(again.hole!)]);
    expect("thick" in again).toBe(false);
  });
  test("Properties: Thread and Ways, no length, width or thickness box; no handle to drag", () => {
    // Rows of the grid (v0.9 E414): its thread a selection row, its ways a number; its size read, from them.
    expect(props).toContain('add({ id: "thread", category: c, label: "Thread", value: z.hole, editor: chooserFor(EARTH_BAR_THREADS.map((t) => gopt(t, t)))');
    expect(props).toContain('add({ id: "points", category: c, label: "Ways", value: String(z.points), editor: { kind: "number", min: EARTH_BAR_WAYS[0], max: EARTH_BAR_WAYS[1], step: 1 }');
    expect(props).toContain('add({ id: "barSize", category: c, label: "Size", value: `${z.length} × ${z.width} mm`, editor: { kind: "read" }');
    // No width or height rows for it: its size is its thread's and its ways'.
    expect(props).toContain('if (it.kind === "frame" || it.kind === "earthbar") {');
    expect(props).not.toMatch(/Thickness \(mm\)|sizeEarthBar|Length \(mm\), from its points/);
    // A strip's drag handle went with the strip item (v0.9 E397): its blocks are its rail's.
    expect(canvas).toContain('it.kind === "earthbar" || doorDevicePart(editor.project, it) || partDeviceSize(editor.project, it))) return null;');
  });
});

describe("E254: drawn and listed", () => {
  test("holes at the pitch, centred along the bar; a slot at each end", () => {
    const { p, b } = plate();
    const it = addEarthBar(p, b.id, [300, 400]);
    updateGaItem(p, b.id, it.id, { points: 4, hole: "M6" });
    const h = earthBarHoles(it);
    const xs = h.points.map((q) => q[0]);
    expect(xs).toEqual([37.5, 62.5, 87.5, 112.5]);
    expect((xs[0]! + xs[3]!) / 2).toBe(it.w / 2);
    expect(h.slots.map((q) => q[0])).toEqual([18.75, 131.25]);
    expect(h.slots[0]![0] + h.slot / 2).toBeLessThan(xs[0]! - h.d / 2);
  });
  test("the bill of materials line: thread, ways, length × width", () => {
    const { p, b } = plate();
    const it = addEarthBar(p, b.id, [300, 400]);
    updateGaItem(p, b.id, it.id, { points: 6, hole: "M8" });
    expect(billOfMaterials(p).map((r) => r.item)).toContain("Earth bar M8, 6 ways, 250 × 25 mm");
  });
  test("CK-84 reads the ways", () => {
    const { project } = buildKs01(null);
    // 31 since v0.9 E343's M4 bar of 2 ways; 16 connections since v0.9 E609's bonded secondary, v0.9 E611's fans on sheet 45 and
    // sheet 46's earth terminal.
    expect(earthPointsLine(project)).toBe("17 earth connections on the drawing; the layout's bars have 31 ways");
  });
});

describe("E254 with E208: the pair held midway with the bar's new width", () => {
  test("an M10 bar, 30 mm wide, beside a rail: the pair's outline midway between the runs", () => {
    const p = newProject("T");
    const back = addGaPage(p, "Back", { scale: 5, enclosure: { w: 550, h: 750 }, view: "backplate" });
    addGaItem(p, back.id, { kind: "trunking", x: 0, y: 100, w: 500, h: 40 });
    addGaItem(p, back.id, { kind: "trunking", x: 0, y: 400, w: 500, h: 40 });
    const bar = addEarthBar(p, back.id, [200, 320]);
    updateGaItem(p, back.id, bar.id, { points: 6, hole: "M10" });
    expect(bar.h).toBe(30);
    const m = railMidway(back, { x: 50, y: 230, w: 400, h: 35 }, { w: 500, h: 700 }, 40)!;
    expect(m.pair).toBe(true);
    expect(m.hi).toBe(bar.y + 30);
    expect(m.lo - m.a).toBeCloseTo(m.b - m.hi, 6);
  });
});

describe("E254: the fixtures' bars rebuilt to it", () => {
  test("KS-01: 3 ways M6, 130 × 20; 2 ways M5, 90 × 15", () => {
    const { ga } = buildKs01(null);
    expect([earthBarSize(ga.earthBar1!), earthBarSize(ga.earthBar2!)]).toEqual([
      { length: 130, width: 20, points: 3, hole: "M6" },
      { length: 90, width: 15, points: 2, hole: "M5" },
    ]);
  });
  test("CP-01, CP-02 and DB-01: each bar at its worked-out size", () => {
    for (const { project } of [buildCp01(null), buildCp02(null), buildDb01(null)]) {
      const bs = bars(project);
      expect(bs.length).toBeGreaterThan(0);
      for (const it of bs) {
        const z = earthBarSize(it);
        expect([z.length, z.width]).toEqual([earthBarLength(z.points, z.hole), earthBarWidth(z.hole)]);
      }
    }
  }, 60000);
});
