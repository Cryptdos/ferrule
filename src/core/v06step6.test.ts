/** v0.6 step 6: Simulate (design-v0.6.md §4). */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addElement, addPlant, connect, placePlantView, setExpectation, updatePin } from "./ops";
import { addController, addModule } from "./controllers";
import { controlBusbars } from "./testing";
import { checkProject } from "./checks";
import { pointRef, things } from "./points";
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

describe("v0.6 step 6: E11, analogue points simulate as present or not", () => {
  test("an analogue output is clicked on and off; an analogue input is on when the signal reaches it", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const pcb = addPlant(p, "U1-42", "Fan PCB", ["CTRL", "COM"], { points: [{ name: "Signal", form: "analogue-out", pins: ["CTRL"], roles: { CTRL: "signal" } }] });
    const fan = addPlant(p, "U1-28", "Fan", ["Y", "0V"], { points: [{ name: "Speed", form: "analogue-in", pins: ["Y"], roles: { Y: "signal" } }] });
    // Each signal on one terminal, against its device's plant common (E14).
    updatePin(p, pcb.id, "COM", { common: true });
    updatePin(p, fan.id, "0V", { common: true });
    const a = placePlantView(p, pg, pcb.id, [30, 70]);
    const b = placePlantView(p, pg, fan.id, [90, 70]);
    connect(p, pg, [a.id, "CTRL"], [b.id, "Y"]);
    connect(p, pg, [a.id, "COM"], [b.id, "0V"]);
    const c = sim.compile(p);
    const speed = pointRef(fan.id, "Speed");
    let s = sim.initialState(c);
    expect(c.states.get(speed)!(s)).toBe(false);
    expect(c.inputs.some((i) => i.el === pointRef(pcb.id, "Signal"))).toBe(true);
    s = sim.toggle(c, s, pointRef(pcb.id, "Signal"));
    expect(c.states.get(speed)!(s)).toBe(true);
    // Offered wherever a point is picked: Follows and expectations.
    expect(things(p).map((t) => t.name)).toEqual(expect.arrayContaining(["Fan Speed (U1-28)", "Fan PCB Signal (U1-42)"]));
  });

  test("with a Supply, an actuator takes its signal only while it's powered", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const { cct, ov } = controlBusbars(p, pg);
    const act = addPlant(p, "U4-12", "Valve actuator", ["G", "G0", "Y"], { points: [{ name: "Position", form: "analogue-in", pins: ["G", "Y"], roles: { G: "supply", Y: "signal" } }] });
    updatePin(p, act.id, "G0", { common: true });
    const ctrl = addController(p, "Controller");
    const ao = addModule(p, ctrl.id, { type: "ao", channels: 1, pattern: { channels: 1, ids: "VO RET", first: 1, group: "AO#", form: "analogue-out", roles: { VO: "signal", RET: "return" } } });
    const v = placePlantView(p, pg, act.id, [60, 70]);
    const m = placePlantView(p, pg, ao.id, [100, 20]);
    const sw = addElement(p, pg, "contact", [40, 30]);
    connect(p, pg, [cct.id, "40"], [sw.id, "13"]);
    connect(p, pg, [sw.id, "14"], [v.id, "G"]);
    connect(p, pg, [v.id, "G0"], [ov.id, "60"]);
    connect(p, pg, [m.id, "1"], [v.id, "Y"]);
    connect(p, pg, [m.id, "2"], [ov.id, "100"]);
    const c = sim.compile(p);
    const pos = pointRef(act.id, "Position");
    const ao1 = pointRef(ao.id, "AO1");
    let s = sim.initialState(c);
    // The controller's AO is switched on to prove the wiring: unpowered, the actuator takes nothing.
    s = sim.toggle(c, s, ao1);
    expect(c.states.get(pos)!(s)).toBe(false);
    s = sim.toggle(c, s, sw.id);
    expect(c.states.get(pos)!(s)).toBe(true);
    s = sim.toggle(c, s, ao1);
    expect(c.states.get(pos)!(s)).toBe(false);
  });
});
