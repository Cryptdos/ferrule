/** v0.9.x7 PR 7: an M4 earth bar, in steel (E343). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { drivenFields } from "./devices";
import { earthBarLength, earthBarPitch, earthBarSize, earthBarWidth } from "./ga";
import { EARTH_BAR_THREADS, newProject } from "./model";
import { addEarthBar, ensurePanel, setPanelSize, updateGaItem } from "./ops";
import { EARTH_BAR_BRASS, EARTH_BAR_STEEL, earthBarModel } from "./partmodels";
import { panel3d } from "./panel3d";
import type { Solid } from "./solids";

const colours = (ss: readonly Solid[]): string[] => ss.flatMap((s) => (s.t === "group" ? colours(s.parts) : "c" in s ? [s.c] : []));

describe("v0.9 E343: an M4 earth bar", () => {
  test("M4 joins the threads, first; its pitch and width by the others' rule: 19 mm a way, 15 mm wide", () => {
    expect([...EARTH_BAR_THREADS]).toEqual(["M4", "M5", "M6", "M8", "M10"]);
    expect([earthBarPitch("M4"), earthBarWidth("M4"), earthBarLength(2, "M4"), earthBarLength(10, "M4")]).toEqual([19, 15, 80, 230]);
    // On an earth bar's device too, as a file has it.
    expect(drivenFields({ thread: "M4" })).toEqual({ thread: "M4" });
    expect(drivenFields({ thread: "M3" })).toEqual({});
  });
  test("a bar set to M4 is sized from it, as any is", () => {
    const p = newProject("t");
    ensurePanel(p);
    setPanelSize(p, { w: 600, h: 800, d: 250 });
    const plate = p.pages.find((x) => x.ga?.view === "backplate")!;
    const it = addEarthBar(p, plate.id, [300, 400]);
    updateGaItem(p, plate.id, it.id, { points: 3, hole: "M4" });
    expect([it.w, it.h, earthBarSize(it).hole]).toEqual([100, 15, "M4"]);
  });
  test("in 3D an M4 bar is steel, the rest brass; its stand-offs and screws as any bar's", () => {
    const size = { w: 80, h: 15, d: 30 };
    const pts: [number, number][] = [[30, 7.5], [50, 7.5]];
    const slots: [number, number][] = [[10, 7.5], [70, 7.5]];
    const brass = earthBarModel(size, pts, slots, 3);
    const steel = earthBarModel(size, pts, slots, 3, true);
    expect(colours(brass)).toContain(EARTH_BAR_BRASS);
    expect(colours(brass)).not.toContain(EARTH_BAR_STEEL);
    expect(colours(steel)).toContain(EARTH_BAR_STEEL);
    expect(colours(steel)).not.toContain(EARTH_BAR_BRASS);
    // Only the bar's own colour differs.
    expect(colours(steel).filter((c) => c !== EARTH_BAR_STEEL)).toEqual(colours(brass).filter((c) => c !== EARTH_BAR_BRASS));
  });
  test("KS-01: its third bar on C2 is M4, 80 × 15, steel in 3D beside its M6 and M5 bars in brass", () => {
    const { project: p, ga } = buildKs01(null);
    const bar = ga.earthBar3!;
    expect([bar.w, bar.h, bar.points, bar.hole]).toEqual([80, 15, 2, "M4"]);
    const blocks = panel3d(p)!.blocks;
    const of = (id: string) => colours(blocks.find((b) => b.id === id)!.model!);
    expect(of(bar.id)).toContain(EARTH_BAR_STEEL);
    for (const other of [ga.earthBar1!, ga.earthBar2!]) {
      expect(of(other.id)).toContain(EARTH_BAR_BRASS);
      expect(of(other.id)).not.toContain(EARTH_BAR_STEEL);
    }
  });
});
