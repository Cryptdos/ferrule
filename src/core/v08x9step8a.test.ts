/** v0.8.x9 step 8a: a distance typed to place a layout item (E216); a rail and its earth bar held midway as a pair (E208). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { dragGaps, gapMove, railMidway } from "./ga";
import { newProject } from "./model";
import { addGaItem, addGaPage, moveGaItems } from "./ops";

const canvas = readFileSync(new URL("../web/components/Canvas.svelte", import.meta.url), "utf8");
const area = { w: 500, h: 700 };
function setup() {
  const p = newProject("T");
  const back = addGaPage(p, "Back", { scale: 5, enclosure: { w: 550, h: 750 }, view: "backplate" });
  const run = (r: { x: number; y: number; w: number; h: number }) => addGaItem(p, back.id, { kind: "trunking", ...r });
  return { p, back, run };
}

describe("E208: a rail with an earth bar beside it, the pair held midway", () => {
  test("between two runs: the gap from each run to the nearer of the two is the same, the rail off centre", () => {
    const { p, back, run } = setup();
    run({ x: 0, y: 100, w: 500, h: 40 });
    run({ x: 0, y: 400, w: 500, h: 40 });
    const bar = addGaItem(p, back.id, { kind: "earthbar", x: 60, y: 300, w: 200, h: 15 });
    const m = railMidway(back, { x: 50, y: 230, w: 400, h: 35 }, area, 20)!;
    expect(m.pair).toBe(true);
    // The pair from the rail's top to the bar's bottom, as far from each run.
    const barBottom = bar.y + bar.h;
    expect(m.lo - m.a).toBeCloseTo(m.b - barBottom, 6);
    expect(m.hi).toBe(barBottom);
    expect(m.gap).toBe(Math.round((m.lo - m.a) * 10) / 10);
    // Not the rail's own midway.
    expect(m.at).not.toBe((140 + 400) / 2);
    expect(m.at + 17.5).toBeLessThanOrEqual(bar.y);
  });
  test("the bar on the other side: the same, mirrored", () => {
    const { p, back, run } = setup();
    run({ x: 0, y: 100, w: 500, h: 40 });
    run({ x: 0, y: 400, w: 500, h: 40 });
    addGaItem(p, back.id, { kind: "earthbar", x: 60, y: 160, w: 200, h: 15 });
    const m = railMidway(back, { x: 50, y: 343, w: 400, h: 35 }, area, 20)!;
    expect(m.lo).toBe(160);
    expect(m.lo - m.a).toBeCloseTo(m.b - m.hi, 6);
  });
  test("a bar not alongside (another channel, or not along the rail) leaves E201's midway", () => {
    const { p, back, run } = setup();
    run({ x: 0, y: 100, w: 500, h: 40 });
    run({ x: 0, y: 300, w: 500, h: 40 });
    addGaItem(p, back.id, { kind: "earthbar", x: 60, y: 350, w: 200, h: 15 });
    addGaItem(p, back.id, { kind: "earthbar", x: 470, y: 200, w: 20, h: 90, points: 2 }); // 88 mm long, clear of the runs (v0.8 E287)
    const m = railMidway(back, { x: 50, y: 200, w: 400, h: 35 }, area, 10)!;
    expect(m.pair).toBeUndefined();
    expect(m.at).toBe(220);
    expect([m.lo, m.hi]).toEqual([202.5, 237.5]);
  });
  test("KS-01's backplate: its rail, between the run above and the plate's edge, held with its earth bars below", () => {
    const { project: p, sheets } = buildKs01(null);
    const back = sheets.doorPlate;
    const rail = back.gaItems!.find((i) => i.kind === "rail")!;
    const plate = { w: 350, h: 450 };
    const m = railMidway(back, { ...rail, y: 297 }, plate, 10, [rail.id])!;
    expect(m.pair).toBe(true);
    expect(m.lo - m.a).toBe(m.b - m.hi);
    void p;
  });
  test("the gaps drawn and said measure to the outside of the pair", () => {
    expect(canvas).toContain("{#each [[m.a, m.lo], [m.hi, m.b]] as [p, q], i (i)}");
    expect(canvas).toContain("Rail and its earth bar held midway");
  });
});

describe("E216: a distance typed to place an item", () => {
  test("the item moves along the distance's line so the gap is what's typed", () => {
    const item = { x: 100, y: 60, w: 36, h: 85 };
    const gaps = dragGaps(item, [], { x0: 0, y0: 0, w: 350, h: 450 }, 500);
    const up = gaps.find((q) => q.to[1] === 0)!;
    expect(up.gap).toBe(60);
    expect(gapMove(up, 25)).toEqual([0, -35]);
    const left = gaps.find((q) => q.to[0] === 0)!;
    expect(gapMove(left, 120)).toEqual([20, 0]);
    expect(gapMove(left, 100)).toEqual([0, 0]);
  });
  test("one edit: KS-01's isolator body 25 mm from the plate's top", () => {
    const { project: p, sheets } = buildKs01(null);
    const back = sheets.doorPlate;
    const it = back.gaItems!.find((i) => i.kind === "device" && i.y === 60)!;
    const up = dragGaps(it, [], { x0: 0, y0: 0, w: 350, h: 450 }, 500).find((q) => q.to[1] === 0)!;
    moveGaItems(p, back.id, [it.id], gapMove(up, 25));
    expect(back.gaItems!.find((i) => i.id === it.id)!.y).toBe(25);
  });
  test("shown with one item picked, off with the Guides switch; typed on a click, Enter moves it, Esc leaves it", () => {
    expect(canvas).toContain("settings.guides === false) return [];");
    expect(canvas).toContain("onclick={(e) => openGapEdit(q, e)}");
    expect(canvas).toMatch(/if \(e\.key === "Escape"\) gapEdit = null;/);
    expect(canvas).toContain("dropGaDevice(p, pid, it.id, { x: n.x, y: ry ?? n.y }, { free: altHeld, typed: true });");
    // Not inside any hints block: the hint box is gone (v0.8 E289), hints are the bottom bar's.
    expect(canvas).not.toContain("{#if hintRows.length}");
    expect(canvas).toContain("{#if gapEdit}");
  });
});
