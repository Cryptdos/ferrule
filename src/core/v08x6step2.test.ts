/**
 * v0.8.x6 step 2 (E118): a load that's on or off shows one figure; a load with no draw says so, and the
 * panel counts them; a figure that can't be given in amps says why.
 */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { pointRef } from "./points";
import * as sim from "./sim";
import { deviceFigureLines, loadFigureLines, NO_DRAW, NO_VOLTS_GIVES, NO_VOLTS_SUPPLY, noDrawText, supplyFigureLines, supplyLoads, type LoadFigure } from "./supplyload";

await AvoidLib.load();
const build = () => buildKs01(AvoidLib.getInstance());
const ks = build();
const { project: p, parts, plant } = ks;
const c = sim.compile(p);
const s = sim.initialState(c);
const L = supplyLoads(p, c, s);
const load = (id: string) => L.loads.find((l) => l.id === id)!;

describe("E118: one figure on a load", () => {
  test("each 24 V lamp on sheet 1 shows its draw once: 5 VA, or its amps at 24 V, lit or not", () => {
    for (const el of [parts.lamp1!, parts.ltLamp!, parts.on1!, parts.fusedLamp!]) {
      expect(loadFigureLines(load(el.id), "VA")).toEqual(["5 VA"]);
      expect(loadFigureLines(load(el.id), "A")).toEqual(["0.21 A"]);
    }
    // TESTED is dark at rest, and still shows its draw.
    expect(s.lamps[parts.ltLamp!.id]).toBeFalsy();
  });
  test("a coil and a motor the same: RUN's 8 VA; PUMP's 1.5 kVA, a line's in amps", () => {
    expect(loadFigureLines(load(parts.runCoil!.id), "VA")).toEqual(["8 VA"]);
    expect(loadFigureLines(load(pointRef(plant.pumpMotor!.id, "Power")), "VA")).toEqual(["1.5 kVA"]);
    expect(loadFigureLines(load(pointRef(plant.pumpMotor!.id, "Power")), "A")[0]).toMatch(/^\d\.\d\d A a phase$/);
  });
  test("what carries other loads keeps live and max: a supply, a protective device, a load that feeds a supply", () => {
    const tx = L.supplies.find((x) => x.id === parts.tx!.id)!;
    expect(supplyFigureLines(tx, "A")[0]).toMatch(/^[0-9.]+ [kA-Z]+ · max .* of /);
    const sec = L.devices.find((d) => d.id === parts.secondary!.id)!;
    expect(deviceFigureLines(sec, "A")[0]).toMatch(/^[0-9.]+ [kA-Z]+ · max /);
    const feeding: LoadFigure = { id: "x", name: "PSU", three: false, liveVa: 10, worstVa: 20, amps: { live: 0.04, worst: 0.09 }, drawn: true, feeds: true, volts: 230 };
    expect(loadFigureLines(feeding, "VA")).toEqual(["10 VA · max 20 VA"]);
  });
});

describe("E118: no draw set", () => {
  test("a load with no device reads no draw set and counts as 0: TIED, with none", () => {
    const tied = load(pointRef(plant.tiedMotor!.id, "Power"));
    expect(tied.drawn).toBe(false);
    expect(loadFigureLines(tied, "A")).toEqual([NO_DRAW]);
    expect(tied.worstVa).toBe(0);
  });
  test("a lamp's device taken away: no draw set, and one more counted in the panel's line", () => {
    const k = build();
    const before = supplyLoads(k.project, sim.compile(k.project), sim.initialState(sim.compile(k.project))).loads.filter((l) => !l.drawn).length;
    delete k.parts.lamp1!.device;
    const c2 = sim.compile(k.project);
    const L2 = supplyLoads(k.project, c2, sim.initialState(c2));
    expect(loadFigureLines(L2.loads.find((l) => l.id === k.parts.lamp1!.id)!, "VA")).toEqual([NO_DRAW]);
    expect(L2.loads.filter((l) => !l.drawn).length).toBe(before + 1);
  });
  test("the panel's line counts them, and isn't a fault", () => {
    expect(noDrawText(1)).toBe("1 load has no draw set: it counts as 0");
    expect(noDrawText(3)).toBe("3 loads have no draw set: they count as 0");
  });
});

describe("E118: -- A stays, and says why", () => {
  test("a transformer with no Gives: its figure -- A, and why is to set what its device gives; what it feeds the same", () => {
    const k = build();
    const dev = k.project.devices!.find((d) => d.id === k.parts.tx!.device)!;
    delete dev.gives;
    const c2 = sim.compile(k.project);
    const L2 = supplyLoads(k.project, c2, sim.initialState(c2));
    const tx = L2.supplies.find((x) => x.id === k.parts.tx!.id)!;
    expect(supplyFigureLines(tx, "A")[0]).toContain("-- A");
    expect(tx.why).toBe(NO_VOLTS_GIVES);
    expect(L2.loads.find((l) => l.id === k.parts.lamp1!.id)!.why).toBe(NO_VOLTS_GIVES);
    expect(loadFigureLines(L2.loads.find((l) => l.id === k.parts.lamp1!.id)!, "A")).toEqual(["-- A"]);
    // Nothing's taken away: in VA it's known.
    expect(supplyFigureLines(tx, "VA")[0]).not.toContain("--");
  });
  test("an Incoming supply with no voltage: why is to set the supply's voltage", () => {
    const k = build();
    const mains = k.project.supplies!.find((x) => x.name === "Mains")!;
    mains.voltage = 0;
    const c2 = sim.compile(k.project);
    const L2 = supplyLoads(k.project, c2, sim.initialState(c2));
    expect(L2.supplies.find((x) => x.id === k.parts.inc!.id)!.why).toBe(NO_VOLTS_SUPPLY);
  });
  test("where amps are known, no why: on KS-01, sheet 7's transformer, which has no device, and sheet 5's analogue outputs (E126) say it", () => {
    expect(L.supplies.filter((x) => x.why).map((x) => [x.name, x.why])).toEqual([
      ["TX-7-13", NO_VOLTS_GIVES],
      // Sheet 45's bonded transformer (v0.9 E609's case), with no device either.
      ["TX-45-16", NO_VOLTS_GIVES],
      ["A5-6:IO7 (5-31)", NO_VOLTS_GIVES],
      ["Damper actuator Feedback (M5-34)", NO_VOLTS_GIVES],
      // Sheet 33's analogue outputs (v0.8 E341's cases): the module's IO6 and the sensors, the same.
      ["A33-7:IO6", NO_VOLTS_GIVES],
      ["Active sensor, unpowered Value (B33-5)", NO_VOLTS_GIVES],
      ["Active sensor, powered Value (B33-13)", NO_VOLTS_GIVES],
      ["Loop transmitter Value (B33-21)", NO_VOLTS_GIVES],
      ["Pressure transmitter Value (B33-28)", NO_VOLTS_GIVES],
      ["PT1000 sensor Value (B33-36)", NO_VOLTS_GIVES],
      // Sheet 35's (v0.8 E342's cases).
      ["Temperature sensor, unscreened Value (B35-11)", NO_VOLTS_GIVES],
      ["Temperature sensor, screened to the strip Value (B35-26)", NO_VOLTS_GIVES],
      ["Temperature sensor, screened to earth Value (B35-41)", NO_VOLTS_GIVES],
      ["Temperature sensor, in a cable with no screen Value (B35-61)", NO_VOLTS_GIVES],
      // Sheet 40's two drives, with no device (v0.9 E246's cases), say what their motor outs give since v0.9 E611: a power
      // point's voltage, 400 V AC, given them.
    ]);
    // What those analogue outputs feed (the actuator's Control, IO8) says it too; every other load's amps are known.
    // Sheet 33's inputs those feed (IO1 to IO5, and the valve's Control from IO6) the same, and sheet 35's IO1 to IO4.
    // Sheet 45's lamp on the bonded transformer (v0.9 E609's case), on what that transformer gives.
    expect(L.loads.filter((l) => l.why).map((l) => l.name).sort()).toEqual(["A33-7:IO1", "A33-7:IO2", "A33-7:IO3", "A33-7:IO4", "A33-7:IO5", "A35-6:IO1", "A35-6:IO2", "A35-6:IO3", "A35-6:IO4", "A5-6:IO8 (5-31)", "Damper actuator Control (M5-34)", "P45-16", "Valve actuator Control (M33-43)"]);
  });
});
