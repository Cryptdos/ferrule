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
import { flowOnPage } from "./flow";
import { parseProject } from "./validate";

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

  // An analogue point's Supply went with v0.9 E61: the actuator is powered by its power point, and takes its signal only
  // while that's powered.
  test("powered by its power point, an actuator takes its signal only while it's powered", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const { cct, ov } = controlBusbars(p, pg);
    const act = addPlant(p, "U4-12", "Valve actuator", ["G", "G0", "Y"], { points: [{ name: "Power", form: "supply-in", pins: ["G", "G0"], roles: { G: "+v", G0: "0v" } }, { name: "Position", form: "analogue-in", pins: ["Y"], roles: { Y: "signal" } }] });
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

describe("v0.6 step 6: E17, current flowing", () => {
  /** A switch and a coil between the control rails, and a second switch feeding nothing. */
  function rung() {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const page = p.pages[0]!;
    const { cct, ov } = controlBusbars(p, pg);
    const sw = addElement(p, pg, "contact", [20, 30]);
    const k = addElement(p, pg, "coil", [20, 60]);
    connect(p, pg, [cct.id, "20"], [sw.id, "13"]);
    connect(p, pg, [sw.id, "14"], [k.id, "A1"]);
    connect(p, pg, [k.id, "A2"], [ov.id, "20"]);
    const dead = addElement(p, pg, "contact", [60, 30]);
    connect(p, pg, [cct.id, "60"], [dead.id, "13"]);
    const seg = (a: string, b: string) => page.segments.find((x) => [x.from[0], x.to[0]].includes(a) && [x.from[0], x.to[0]].includes(b))!;
    return { p, page, cct, ov, sw, k, dead, seg };
  }

  test("a wire carries current on a loop from the supply, through something that's on, back to its return; which way", () => {
    const { p, page, cct, ov, sw, k, dead, seg } = rung();
    const c = sim.compile(p);
    let s = sim.initialState(c);
    expect(flowOnPage(page, c, s).size).toBe(0);
    s = sim.toggle(c, s, sw.id);
    expect(s.energised[k.id]).toBe(true);
    const f = flowOnPage(page, c, s);
    // From the live side round to the return: rail to switch, switch to coil, coil to 0 V.
    const dir = (a: string, b: string) => {
      const x = seg(a, b);
      return x.from[0] === a ? f.get(x.id) : f.get(x.id) === undefined ? undefined : -f.get(x.id)!;
    };
    expect(dir(cct.id, sw.id)).toBe(1);
    expect(dir(sw.id, k.id)).toBe(1);
    expect(dir(k.id, ov.id)).toBe(1);
    // Live, and going nowhere: red and still.
    expect(s.live).toContain(seg(cct.id, dead.id).conductor);
    expect(f.has(seg(cct.id, dead.id).id)).toBe(false);
  });

  test("a live wire into an input with no return carries nothing; with its return wired, it does", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const page = p.pages[0]!;
    const { cct, ov } = controlBusbars(p, pg);
    const fan = addPlant(p, "U1", "Fan", ["1", "2", "3", "4"], { points: [
      { name: "Run", form: "powered-in", pins: ["1", "2"], roles: { "1": "signal", "2": "return" } },
      { name: "Stop", form: "powered-in", pins: ["3", "4"], roles: { "3": "signal", "4": "return" } },
    ] });
    const v = placePlantView(p, pg, fan.id, [60, 70]);
    connect(p, pg, [cct.id, "60"], [v.id, "1"]);
    connect(p, pg, [v.id, "2"], [ov.id, "62"]);
    connect(p, pg, [cct.id, "66"], [v.id, "3"]);
    const c = sim.compile(p);
    const s = sim.initialState(c);
    const f = flowOnPage(page, c, s);
    const to = (pin: string) => page.segments.find((x) => [x.from, x.to].some(([e, t]) => e === v.id && t === pin))!;
    expect(f.has(to("1").id)).toBe(true);
    expect(f.has(to("2").id)).toBe(true);
    expect(s.live).toContain(to("3").conductor);
    expect(f.has(to("3").id)).toBe(false);
  });

  test("a lamp with both sides on 0 V: nothing live, nothing flowing", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const page = p.pages[0]!;
    const { ov } = controlBusbars(p, pg);
    const h = addElement(p, pg, "lamp", [40, 50]);
    connect(p, pg, [ov.id, "38"], [h.id, "+V"]);
    connect(p, pg, [h.id, "-V"], [ov.id, "42"]);
    const c = sim.compile(p);
    const s = sim.initialState(c);
    expect(flowOnPage(page, c, s).size).toBe(0);
    // The lamp's own wires (the supply's feed to CCT is live, as it should be).
    expect(page.segments.filter((x) => x.from[0] === h.id || x.to[0] === h.id).some((x) => s.live.includes(x.conductor))).toBe(false);
  });
});

describe("v0.6 step 6: E18, a follow's delay is for coming on, going off, or both", () => {
  function fan(delayFor?: "off" | "both") {
    const p = newProject("t");
    const item = addPlant(p, "U1-28", "Fan", ["1", "2", "3", "4"], {
      points: [
        { name: "Speed", form: "powered-out", pins: ["1", "2"] },
        { name: "Running", form: "contact", pins: ["3", "4"], follows: [{ ref: "", on: true }], delay: 0.5, ...(delayFor ? { delayFor } : {}) },
      ],
    });
    item.points![1]!.follows = [{ ref: pointRef(item.id, "Speed"), on: true }];
    const c = sim.compile(p);
    return { c, speed: pointRef(item.id, "Speed"), running: pointRef(item.id, "Running") };
  }
  const run = (delayFor?: "off" | "both") => {
    const { c, speed, running } = fan(delayFor);
    const on = (s: sim.SimState) => c.states.get(running)!(s);
    let s = sim.toggle(c, sim.initialState(c), speed);
    const out = [on(s)];
    s = sim.advance(c, s, 0.5);
    out.push(on(s));
    s = sim.toggle(c, s, speed);
    out.push(on(s));
    s = sim.advance(c, s, 0.5);
    out.push(on(s));
    return out;
  };

  test("Coming on, the default: it spins up for the delay, and stops at once", () => {
    expect(run()).toEqual([false, true, false, false]);
  });
  test("Going off: on at once, off after the delay", () => {
    expect(run("off")).toEqual([true, true, true, false]);
  });
  test("Both: held back each way", () => {
    expect(run("both")).toEqual([false, true, true, false]);
  });
  test("kept in the file; anything else is Coming on", () => {
    const p = newProject("t");
    addPlant(p, "U1", "Fan", ["1", "2"], { points: [{ name: "Running", form: "contact", pins: ["1", "2"], delay: 2, delayFor: "off" }] });
    const raw = JSON.parse(JSON.stringify(p));
    expect(parseProject(raw).plant[0]!.points![0]!.delayFor).toBe("off");
    raw.plant[0].points[0].delayFor = "sideways";
    expect(parseProject(raw).plant[0]!.points![0]!.delayFor).toBeUndefined();
  });
});
