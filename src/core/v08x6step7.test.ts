/** v0.8.x6 step 7 (E126): KS-01's 24 V actuator, its feedback coming up ten seconds after its control. */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { pointRef } from "./points";
import * as sim from "./sim";

await AvoidLib.load();
const ks = buildKs01(AvoidLib.getInstance());
const { project: p, plant } = ks;
const c = sim.compile(p);
const io7 = pointRef(plant.uio!.id, "IO7");
const io8 = pointRef(plant.uio!.id, "IO8");
const control = pointRef(plant.actuator!.id, "Control");
const feedback = pointRef(plant.actuator!.id, "Feedback");
const on = (s: sim.SimState, ref: string) => !!c.states.get(ref)?.(s);
const exp = p.expectations.find((e) => e.point === io8)!;

describe("E126: a 24 V actuator", () => {
  test("built from what's there: its Feedback follows its Control after 10 s, on its rise only; IO7 and IO8 allocated", () => {
    const fb = plant.actuator!.points!.find((x) => x.name === "Feedback")!;
    expect(fb.follows).toEqual([{ ref: control, on: true }]);
    expect(fb.delay).toBe(10);
    expect(plant.actuator!.points!.find((x) => x.name === "Control")!.channel).toEqual({ module: plant.uio!.id, point: "IO7" });
    expect(fb.channel).toEqual({ module: plant.uio!.id, point: "IO8" });
    expect(exp).toBeDefined();
  });
  test("at rest everything's off; IO7 on: Control sees it, Feedback still off", () => {
    let s = sim.initialState(c);
    expect([io7, control, feedback, io8].map((r) => on(s, r))).toEqual([false, false, false, false]);
    s = sim.toggle(c, s, io7);
    expect([io7, control, feedback, io8].map((r) => on(s, r))).toEqual([true, true, false, false]);
    s = sim.advance(c, s, 9.9);
    expect(on(s, feedback)).toBe(false);
    s = sim.advance(c, s, 0.2);
    expect(on(s, feedback)).toBe(true);
    expect(on(s, io8)).toBe(true);
    expect(sim.judge(c, s, exp)).toBe("ok");
    // Off: it drops at once.
    s = sim.toggle(c, s, io7);
    expect([io7, control, feedback, io8].map((r) => on(s, r))).toEqual([false, false, false, false]);
  });
  test("while it travels, the expectation is Waiting, ten seconds counting down; then Held (v0.8 E203, turning round x6's finding)", () => {
    let s = sim.toggle(c, sim.initialState(c), io7);
    expect(sim.judge(c, s, exp)).toBe("wait");
    expect(sim.waitLeft(c, s, exp)).toBeCloseTo(10, 5);
    s = sim.advance(c, s, 5);
    expect(sim.judge(c, s, exp)).toBe("wait");
    expect(sim.waitLeft(c, s, exp)).toBeCloseTo(5, 5);
    s = sim.advance(c, s, 5.1);
    expect(sim.judge(c, s, exp)).toBe("ok");
    expect(sim.waitLeft(c, s, exp)).toBeNull();
  });
});
