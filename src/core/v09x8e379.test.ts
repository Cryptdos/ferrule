import { describe, expect, test } from "bun:test";
import { PAN_START, panBarLength, panParts, panSize } from "./pan";

const six = { ...PAN_START, ways: 6, nBars: 2 as const, eBars: 1 as const };

describe("v0.9 E379: a pan drawn after the common design", () => {
  test("six ways: 350 × 421 or so; the busbar from 33 mm; the shroud under its ways, its legs either side of the incomer", () => {
    const z = panSize(six);
    expect(z.w).toBe(350);
    expect(Math.abs(z.h - 421)).toBeLessThan(5);
    const p = panParts(six, z.w, z.h);
    expect(p.bus.y).toBe(33);
    const [l, r] = p.shroud.legs;
    expect(p.shroud.band.y).toBeGreaterThanOrEqual(p.poles.at(-1)!.y + p.poles.at(-1)!.h);
    expect(l.x + l.w).toBeLessThanOrEqual(p.slot.x);
    expect(r.x).toBeGreaterThanOrEqual(p.slot.x + p.slot.w);
  });
  test("a neutral bar under each leg; the earth bar down the right edge, a second down the left; terminals 8 mm apart", () => {
    const z = panSize(six);
    const p = panParts(six, z.w, z.h);
    p.neutral.forEach((n, i) => {
      const leg = p.shroud.legs[i]!;
      expect(n.x).toBeGreaterThanOrEqual(leg.x);
      expect(n.x + n.w).toBeLessThanOrEqual(leg.x + leg.w);
    });
    expect(p.earth).toHaveLength(1);
    expect(p.earth[0]!.x + p.earth[0]!.w).toBeGreaterThan(z.w - 5);
    expect(panParts({ ...six, eBars: 2 }, z.w, z.h).earth[1]!.x).toBeLessThan(5);
    expect(panBarLength(10)).toBe(100);
  });
});

