/** v0.6 step 6: Simulate (design-v0.6.md §4). */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addPlant, placePlantView, setExpectation } from "./ops";
import { checkProject } from "./checks";
import { pointRef } from "./points";
import * as sim from "./sim";
import * as interlocks from "./interlocks";

describe("v0.6 step 6: E19, Check logic and Prove go", () => {
  test("nothing searches every sequence, and nothing proves an interlock", () => {
    for (const k of ["search", "influences", "breaks"]) expect(k in sim).toBe(false);
    for (const k of ["proveInterlocks", "provingJob", "interlockStatus", "circuitKey", "proofsFromSearch", "mergeProofs", "neverOn"]) expect(k in interlocks).toBe(false);
    expect("judge" in sim).toBe(true);
  });

  test("an expectation naming a point on no sheet is a warning, any expectation; drawn, it's quiet", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const fan = addPlant(p, "U1-28", "Fan", ["1", "2"], { points: [{ name: "Running", form: "contact", pins: ["1", "2"] }] });
    const pump = addPlant(p, "U1-21", "Condense pump", ["3", "4"], { points: [{ name: "Safety Switch", form: "contact", pins: ["3", "4"] }] });
    setExpectation(p, { kind: "never", when: [{ ref: pointRef(fan.id, "Running"), on: true }, { ref: pointRef(pump.id, "Safety Switch"), on: true }], join: "and" });
    placePlantView(p, pg, fan.id, [30, 70]);
    const e = p.expectations[0]!;
    const f = checkProject(p).filter((x) => x.expectation === e.id);
    expect(f.map((x) => [x.level, x.message])).toEqual([["warning", "Never: Fan Running (U1-28) on and Condense pump Safety Switch (U1-21) on: Condense pump Safety Switch (U1-21) isn't on any sheet"]]);
    placePlantView(p, pg, pump.id, [90, 70]);
    expect(checkProject(p).filter((x) => x.expectation === e.id)).toEqual([]);
  });
});
