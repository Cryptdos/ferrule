/**
 * v0.8.x10 step 4: Simulate. A rail with nothing wired to it is lit by its line (E244); a door selector's knob turns to
 * its position (E255); *This sheet* on a layout sheet lists what its door works (E259).
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildKs01 } from "../bench/ks01";
import { doorDevicePart, doorSheetParts, selectorAngle } from "./ga";

const { project: ks, sheets } = buildKs01(null);

describe("E244: a rail is lit by its line", () => {
  test("the canvas lights a rail whose distribution is live on any sheet, wired on this one or not", () => {
    const src = readFileSync(join(import.meta.dir, "..", "web", "components", "Canvas.svelte"), "utf8");
    expect(src).toContain("const liveLines = $derived.by(");
    expect(src).toMatch(/const byLine = typeof el\.params\.dist === "string" && liveLines\.has\(el\.params\.dist\);/);
  });
});

describe("E255: a door selector turns to its position in Simulate", () => {
  test("by E192's directions: two positions -45 and 45, three -45, 0 and 45 (OFF the middle), four spread", () => {
    const sel = (positions: string) => ({ id: "s", symbol: "selector", pos: [0, 0], rot: 0, label: "", tag: "", params: { positions }, links: [] }) as never;
    expect([0, 1].map((p) => selectorAngle(sel("2"), p))).toEqual([-45, 45]);
    expect([1, 0, 2].map((p) => selectorAngle(sel("3"), p))).toEqual([-45, 0, 45]);
    expect([1, 2, 3, 4].map((p) => selectorAngle(sel("4"), p))).toEqual([-67.5, -22.5, 22.5, 67.5]);
  });
});

describe("E259: This sheet on a door sheet", () => {
  test("KS-01's door lists the parts its devices are, lamps included", () => {
    const parts = doorSheetParts(ks, sheets.doorFront)!;
    const expected = (sheets.doorFront.gaItems ?? []).map((it) => doorDevicePart(ks, it)?.el.id).filter(Boolean);
    expect(parts.size).toBeGreaterThan(4);
    for (const id of expected) expect(parts.has(id!)).toBe(true);
    const kinds = new Set((sheets.doorFront.gaItems ?? []).map((it) => doorDevicePart(ks, it)?.kind).filter(Boolean));
    expect(kinds.has("lamp")).toBe(true);
  });
  test("a detail sheet lists the door devices its details show", () => {
    const parts = doorSheetParts(ks, sheets.details)!;
    expect(parts.size).toBeGreaterThan(0);
  });
  test("a schematic sheet isn't a layout sheet: none", () => {
    expect(doorSheetParts(ks, sheets.current)).toBeNull();
  });
});
