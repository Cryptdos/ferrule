/**
 * v0.9 E859: CP-02's heat pump 2 can't heat and cool at once, each relay's closed contact in the wire back from the other's
 * output; the kitchen sink's has no interlock, as CP-02's was, and both its relays come in with both outputs on.
 */
import { describe, expect, test } from "bun:test";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { compile, initialState, settle, type SimState } from "./sim";
import { contactPole } from "./symbols";

/** Every switch position with every output: Hand-off-auto 0, I, II; Heating or Cooling; each output off or on. */
const ALL = [0, 1, 2].flatMap((hoa) => [0, 1].flatMap((mode) => [0, 1].flatMap((heat) => [0, 1].map((cool) => ({ hoa, mode, heat, cool })))));
type At = (typeof ALL)[number];

describe("v0.9 E859: heating and cooling together", () => {
  test("CP-02: no switch position or output brings the two relays in together, from any other", () => {
    const { project: p, plant, parts, modules } = buildCp02(null);
    const c = compile(p);
    const healthy = { [`plant:${plant.FAI!.id}:Healthy`]: 1, [`plant:${plant.ES!.id}:Healthy`]: 1, [`plant:${plant.PU1!.id}:Healthy`]: 1, [`plant:${plant.PU2!.id}:Healthy`]: 1 };
    const out = (ch: string) => `plant:${modules[8]!.id}:${ch}`;
    const to = (s: SimState, a: At) => settle(c, { ...s, inputs: { ...healthy, [parts.selHOA2!.id]: a.hoa, [parts.selMode!.id]: a.mode, [out("DO2")]: a.heat, [out("DO3")]: a.cool } });
    const both = (s: SimState) => ({ heat: !!s.energised[parts.kHeat!.id], cool: !!s.energised[parts.kCool!.id] });
    expect(ALL).toHaveLength(24);
    const off = to(initialState(c), ALL[0]!);
    for (const a of ALL) {
      // Switched on one thing at a time, as hands and outputs do: a relay already in keeps the other out.
      const s = to(to(off, { ...a, heat: 0, cool: 0 }), { ...a, cool: 0 });
      const now = both(to(s, a));
      expect(now.heat && now.cool).toBe(false);
      // What it's for still works: by hand as the mode's set, in Auto by its output, nothing in Off.
      const hand = a.hoa === 1;
      expect(now.heat).toBe(hand ? a.mode === 0 : a.hoa === 2 && a.heat === 1);
      expect(now.cool).toBe(hand ? a.mode === 1 : a.hoa === 2 && a.cool === 1 && a.heat === 0);
      // And on to each that's one change away, whatever's in when it's made.
      const from = to(s, a);
      for (const b of ALL.filter((x) => (["hoa", "mode", "heat", "cool"] as const).filter((k) => x[k] !== a[k]).length === 1)) {
        const t = both(to(from, b));
        expect([a, b, t.heat && t.cool]).toEqual([a, b, false]);
        // By hand it's always as the mode's set, whichever was in before: none holds itself in by the way round (E862).
        if (b.hoa === 1) expect([a, b, t.heat, t.cool]).toEqual([a, b, b.mode === 0, b.mode === 1]);
      }
    }
    // Told to go in at the same instant, neither's there first to keep the other out: Simulate says so.
    expect(to(initialState(c), { hoa: 2, mode: 0, heat: 1, cool: 1 }).unstable).toBe(true);
  }, 60000);

  test("each relay's closed contact is on its spare pole, so nothing else of it's renumbered", () => {
    const { project: p, parts } = buildCp02(null);
    for (const [of, other] of [["kHeat", "kCool"], ["kCool", "kHeat"]] as const) {
      const poles = p.pages.flatMap((pg) => pg.elements.filter((e) => e.symbol === "contact" && e.links.includes(parts[of]!.id)).map((e) => ({ pg, e })));
      expect(poles.map((x) => contactPole(x.e, false)).sort()).toEqual([1, 2, 3, 4]);
      const nc = poles.find((x) => x.e.params.contact === "nc")!;
      expect(contactPole(nc.e, false)).toBe(4);
      // In the wire back from the other's output: one end on that relay's coil, the other on a link arrow.
      expect(nc.pg.segments.some((s) => [s.from, s.to].some((r) => r[0] === nc.e.id) && [s.from, s.to].some((r) => r[0] === parts[other]!.id && r[1] === "A1"))).toBe(true);
      expect(nc.pg.segments.some((s) => [s.from, s.to].some((r) => r[0] === nc.e.id) && [s.from, s.to].some((r) => nc.pg.elements.find((e) => e.id === r[0])?.symbol === "link"))).toBe(true);
    }
  });

  test("the kitchen sink's, as it was: both in with both outputs on, by hand or in Auto, and no other way", () => {
    const { project: p, parts, plant } = buildKs01(null);
    const c = compile(p);
    const out = (ch: string) => `plant:${plant.backfeed!.id}:${ch}`;
    const to = (a: At) => settle(c, { ...initialState(c), inputs: { [parts.pumpHand!.id]: a.hoa, [parts.pumpMode!.id]: a.mode, [out("DO1")]: a.heat, [out("DO2")]: a.cool } });
    const both = ALL.filter((a) => {
      const s = to(a);
      return s.energised[parts.relayHeat!.id] && s.energised[parts.relayCool!.id];
    });
    expect(both).toEqual(ALL.filter((a) => a.hoa > 0 && a.heat === 1 && a.cool === 1));
    expect(both).toHaveLength(4);
    // By hand with neither output on, only the one picked.
    const s = to({ hoa: 1, mode: 0, heat: 0, cool: 0 });
    expect([!!s.energised[parts.relayHeat!.id], !!s.energised[parts.relayCool!.id]]).toEqual([true, false]);
  }, 60000);
});
