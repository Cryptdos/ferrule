/** v0.8.x12 step 8: *Export label plates…* (E4b): the pages laid out for the engraver. */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { newProject } from "./model";
import { platesToMake } from "./platemake";
import { CELL, layoutPlates, spread, ordinates, plateScale, PLATES_BOTTOM, PLATES_PAGE, PLATES_TOP, SCHEDULE_COLUMNS, scheduleRow, scaleNote } from "./platesheet";

const ks = buildKs01(null);
const plates = platesToMake(ks.project);
const pages = layoutPlates(plates);

describe("E4b: the label plates' PDF", () => {
  test("the schedule's columns, as the plan names them", () => {
    expect(SCHEDULE_COLUMNS.map((c) => c.label)).toEqual(["Tag", "Size, mm", "Colours", "Engraving", "Text height, mm", "Cut-outs", "Fixing", "Where"]);
    expect(SCHEDULE_COLUMNS.reduce((a, c) => a + c.w, 0)).toBeLessThanOrEqual(PLATES_PAGE.w - 20);
  });
  test("every plate once in the schedule and once drawn, never merged; the schedule first", () => {
    const rows = pages.flatMap((p) => p.schedule?.rows ?? []);
    const drawn = pages.flatMap((p) => p.cells.map((c) => c.plate.tag));
    expect(rows).toHaveLength(plates.length);
    expect(drawn).toEqual(plates.map((p) => p.tag));
    expect(new Set(drawn).size).toBe(drawn.length);
    expect(pages[0]!.schedule).toBeDefined();
    expect(rows.map((r) => r.cells[0]!.join(" "))).toEqual(plates.map((p) => p.tag));
  });
  test("the LP plates first, then the legend plates under their device's tag", () => {
    const tags = plates.map((p) => p.tag);
    const firstLegend = plates.findIndex((p) => p.kind === "legend");
    expect(firstLegend).toBeGreaterThan(0);
    expect(plates.slice(0, firstLegend).every((p) => /^LP\d+$/.test(p.tag))).toBe(true);
    expect(plates.slice(firstLegend).every((p) => p.kind === "legend" && / legend$/.test(p.tag))).toBe(true);
    expect(tags).toContain("LP24");
  });
  test("each at the largest scale that fits, never over 1:1, and stated", () => {
    expect(plateScale({ w: 100, h: 40 })).toBe(1);
    expect(plateScale({ w: 400, h: 100 })).toBe(2);
    expect(plateScale({ w: 900, h: 540 })).toBe(5);
    expect(plateScale({ w: 2000, h: 300 })).toBe(10);
    expect([scaleNote(1), scaleNote(2)]).toEqual(["1:1", "drawn 1:2"]);
    for (const pg of pages)
      for (const c of pg.cells) {
        expect(c.scale).toBeGreaterThanOrEqual(1);
        expect(c.x + c.plate.w / c.scale + CELL.right).toBeLessThanOrEqual(PLATES_PAGE.w);
        expect(c.y - CELL.top).toBeGreaterThanOrEqual(PLATES_TOP);
        expect(c.y + c.plate.h / c.scale + CELL.bottom).toBeLessThanOrEqual(PLATES_BOTTOM);
      }
  });
  test("dimensioned from its top left corner: its ends, cut-out centres and holes", () => {
    const lp = plates.find((p) => p.holes.at.length === 2 && p.cutouts.length)!;
    const o = ordinates(lp);
    expect(o.xs[0]).toBe(0);
    expect(o.xs.at(-1)).toBe(lp.w);
    expect(o.ys.at(-1)).toBe(lp.h);
    for (const c of lp.cutouts) expect(o.xs).toContain(Math.round(c.at[0] * 10) / 10);
    for (const h of lp.holes.at) expect(o.ys).toContain(Math.round(h[1] * 10) / 10);
  });
  test("ordinates' figures never touch: pushed apart, each still led to its mark", () => {
    expect(spread([0, 10, 20])).toEqual([0, 10, 20]);
    const f = spread([0, 76, 78, 150]);
    expect(f[2]! - f[1]!).toBeGreaterThanOrEqual(2.29);
    expect([f[0], f[3]]).toEqual([0, 150]);
  });
  test("a row's cells wrap, its height the longest's", () => {
    const row = scheduleRow({ ...plates[0]!, lines: [{ text: "A VERY LONG ENGRAVING THAT RUNS ON AND ON PAST ITS COLUMN", mm: 6, at: [0, 0], anchor: "middle" }] });
    expect(row.cells[3]!.length).toBeGreaterThan(1);
    expect(row.h).toBeGreaterThan(scheduleRow(plates[0]!).h);
  });
  test("a project with no plates has nothing to export", () => {
    expect(platesToMake(newProject("none"))).toEqual([]);
    expect(layoutPlates([]).flatMap((p) => p.cells)).toEqual([]);
  });
});
