/** v0.8.x8 step 2b: E203, an expectation waits on a delay the drawing sets; E158 is the editor's (plan §6). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import * as sim from "./sim";

const { project: p } = buildKs01(null);
const c = sim.compile(p);
const exp = p.expectations!.find((e) => e.note?.includes("10 s travel"))!;
const io7 = exp.when[0]!.ref;

describe("E203: Waiting while what an expectation waits on is still timing", () => {
  test("the actuator's travel is found through the wire from its Feedback to IO8", () => {
    expect([...sim.timersFor(c, exp)].some((id) => id.endsWith("Feedback:f"))).toBe(true);
  });
  test("where nothing ties the point to its condition, it's Broken at once, not Waiting", () => {
    // IO8 expected on when IO7 is off: nothing the drawing does makes that so, and no delay stands between.
    const lone = { ...exp, id: "lone", when: [{ ref: io7, on: false }] };
    const s = sim.initialState(c);
    expect(sim.judge(c, s, lone)).toBe("bad");
    expect(sim.waitLeft(c, s, lone)).toBeNull();
  });
  test("a never statement never waits", () => {
    const never = { ...exp, id: "never", kind: "never" as const };
    expect(sim.waitLeft(c, sim.toggle(c, sim.initialState(c), io7), never)).toBeNull();
  });
});
