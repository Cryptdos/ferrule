/** v0.8.x13 step 3: a rail's slots are one size, short rails solid (E313); a distance typed on a rail is kept (E314). */
import { describe, expect, test } from "bun:test";
import { RAIL_SLOT, railPlacement, railSlots } from "./ga";
import { buildKs01 } from "../bench/ks01";
import type { GaItem, Page } from "./model";

describe("E313: a rail too small for a whole slot is drawn solid", () => {
  test("a slot is always 18 × 6.3 mm, never shortened", () => {
    for (const w of [26, 28, 40, 77, 330]) for (const q of railSlots({ w, h: 35 }).slots) expect(q.length).toBe(RAIL_SLOT.length);
  });
  test("under 26 mm long, none; the 28 mm rail keeps its one whole slot", () => {
    expect(railSlots({ w: 25.9, h: 35 }).slots).toEqual([]);
    expect(railSlots({ w: 20, h: 35 }).slots).toEqual([]);
    expect(railSlots({ w: 7.5, h: 35 }).slots).toEqual([]);
    expect(railSlots({ w: 26, h: 35 }).slots).toEqual([{ along: 13, length: 18 }]);
    expect(railSlots({ w: 28, h: 35 }).slots).toEqual([{ along: 14, length: 18 }]);
  });
  test("under 12.3 mm across, none, upright too", () => {
    expect(railSlots({ w: 100, h: 12 }).slots).toEqual([]);
    expect(railSlots({ w: 12, h: 100, upright: true }).slots).toEqual([]);
  });
  test("KS-01 has rails of 20, 15 and 7.5 mm beside the 28 mm one, each solid", () => {
    const { project } = buildKs01(null);
    const rails = project.pages.flatMap((p) => p.gaItems ?? []).filter((i) => i.kind === "rail" && i.h === 35 && i.w < 26);
    expect(rails.map((r) => r.w).sort((a, b) => a - b)).toEqual([7.5, 15, 20]);
    for (const r of rails) expect(railSlots(r).slots).toEqual([]);
  });
});

describe("E314: a distance typed for a part on a rail is kept", () => {
  const rail: GaItem = { id: "r", kind: "rail", x: 0, y: 0, w: 200, h: 35 };
  const q: GaItem = { id: "q", kind: "device", x: 0, y: -22.5, w: 36, h: 80, refs: ["a"] };
  const strip: GaItem = { id: "x", kind: "device", x: 36, y: 0, w: 30, h: 60, refs: ["b"] };
  const page = { id: "p", gaItems: [rail, q, strip] } as unknown as Page;
  const at = (x: number, typed: boolean) => railPlacement(page, { x, y: 0, w: strip.w, h: strip.h }, { ignore: ["x"], typed });
  test("20 typed from its neighbour: it goes 20 mm from it and stays (a drop there would butt it back)", () => {
    expect(at(56, false)).toMatchObject({ x: 36 });
    expect(at(56, true)).toMatchObject({ x: 56, pushes: [] });
  });
  test("0 typed puts it against its neighbour", () => {
    expect(at(36, true)).toMatchObject({ x: 36 });
  });
  test("a figure that puts it over its neighbour or off the rail is refused, with why", () => {
    expect(at(20, true)).toEqual({ error: "That would put it over its neighbour: nothing moved" });
    expect(at(180, true)).toEqual({ error: "That would run it off the rail's end: nothing moved" });
  });
});
