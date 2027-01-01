import { describe, expect, test } from "bun:test";
import { buildPack, PACK_STEP_MAX, stepsOf } from "./buildpack";
import { buildKs01 } from "../bench/ks01";

// v0.9 E22: like fitting jobs together, up to four a step.
describe("v0.9 E22: like fitting jobs together, up to four a step", () => {
  const k = (t: { k: string }) => t.k;
  const never = () => false;
  test("four at most a step", () => expect(PACK_STEP_MAX).toBe(4));
  test("alike jobs go together wherever they are, not only side by side; unlike ones keep their own steps", () => {
    const a = (k: string) => ({ k });
    const s = stepsOf([a("A"), a("B"), a("A"), a("A"), a("B"), a("A"), a("A")], k, never);
    expect(s.map((x) => x.map((t) => t.k).join(""))).toEqual(["AAAA", "BB", "A"]);
  });
  test("one with fixings of its own, or that must go in first, is a step of its own", () => {
    const a = (k: string, alone = false) => ({ k, alone });
    const s = stepsOf([a("A"), a("A", true), a("A"), a("A")], k, never, { alone: (t) => t.alone });
    expect(s.map((x) => x.length)).toEqual([3, 1]);
    expect(s[1]![0]!.alone).toBe(true);
  });
  test("along a rail the order holds: only alike ones next to each other go together", () => {
    const a = (k: string) => ({ k });
    const s = stepsOf([a("A"), a("B"), a("A")], k, () => true, { inOrder: true });
    expect(s.map((x) => x.length)).toEqual([1, 1, 1]);
  });
  const pack = buildPack(buildKs01(null).project);
  const fitting = pack.filter((p) => p.area && p.items.some((i) => i.heavy) && !/^(Mark|Drill|Cut)/.test(p.title) && !p.title.includes(": terminal strip "));
  test("no step of the door's holds more than four, and each lists every item it fits", () => {
    for (const p of fitting) {
      const heavy = p.items.filter((i) => i.heavy).length;
      // Every other list is as long as its page (v0.9 E242, E241, E907).
      if (/ (label plates|what's fitted)$/.test(p.title)) expect(heavy).toBeLessThanOrEqual(PACK_STEP_MAX);
      expect(p.rows.length).toBe(heavy + (p.rail?.parts.filter((q) => q.strip && q.here).length ?? 0));
    }
  });
  test("what's screwed down, and rails and trunking, a line each, near ones in one step (v0.9 E112; a step each before)", () => {
    for (const t of ["Screwed down", "Rail and trunking"]) expect(fitting.filter((x) => x.title === t).some((p) => p.rows.length > 1)).toBe(true);
  });
  test("KS-01's door: alike parts fitted through it together", () => {
    const door = fitting.filter((p) => /what's fitted/.test(p.title));
    expect(door.length).toBeGreaterThan(0);
    expect(door.some((p) => p.rows.length > 1)).toBe(true);
  });
});
