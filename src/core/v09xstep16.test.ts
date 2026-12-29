import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as model from "./model";
import { FORMAT_VERSION, POINT_ROLES, READ_GROUPS, DRIVEN_GROUPS, DIGITAL_GROUPS, newProject, type IoPoint } from "./model";
import { addPlant, addProjectDevice, setDevices, updatePoint, updateProjectDevice } from "./ops";
import * as design from "./design";
import { allocate, channelRefuses, sensorKindsFor, updateChannel, updateDesignPoint } from "./design";
import { addController, addModule, updateModule } from "./controllers";
import * as modules from "./modules";
import { pointsSchedule } from "./schedules";
import { parseProject } from "./validate";

const web = (f: string) => readFileSync(join(import.meta.dir, "../web/components", f), "utf8");
const kinds = (s?: string) => sensorKindsFor(s).map((k) => k.value);

describe("v0.9 E61: a point's choices narrow at each step", () => {
  test("a sensor's kinds are only those its signal can be", () => {
    for (const v of ["0–10 V", "2–10 V", "0–5 V", "Other voltage"]) expect(kinds(v)).toEqual(["active-v"]);
    expect(kinds("4–20 mA")).toEqual(["loop", "active-i"]);
    expect(kinds("0–20 mA")).toEqual(["active-i"]);
    for (const v of ["PT100", "PT1000", "Ni1000", "NTC 10k", "NTC 20k", "Other resistance", "Potentiometer"]) expect(kinds(v)).toEqual(["passive"]);
    expect(kinds(undefined)).toHaveLength(4);
  });

  test("the signal lists are grouped by family, each group ending with its Other; a potentiometer a family of its own", () => {
    expect(READ_GROUPS.map((g) => g.label)).toEqual(["Voltage", "Current", "Resistance (passive)", "Potentiometer"]);
    for (const g of [...READ_GROUPS, ...DRIVEN_GROUPS, ...DIGITAL_GROUPS]) expect(g.list.at(-1)).toMatch(/^Other /);
    expect(READ_GROUPS[3]!.list).toContain("Potentiometer");
    const groups = (design as unknown as { signalGroups: (s: string[]) => { label: string; list: string[] }[] }).signalGroups;
    expect(groups(["0–10 V", "Other voltage", "4–20 mA"]).map((g) => [g.label, g.list])).toEqual([["Voltage", ["0–10 V", "Other voltage"]], ["Current", ["4–20 mA"]]]);
  });

  test("a signal with one kind sets it; a kind its signal can't be is refused; a new signal clears one it can't be", () => {
    const p = newProject("t");
    const s = addPlant(p, "TT1", "Sensor", [], { points: [{ name: "Value", form: "analogue-out", pins: [] }] });
    updateDesignPoint(p, s.id, "Value", { signal: "0–10 V" });
    expect(s.points![0]!.sensor).toBe("active-v");
    expect(() => updateDesignPoint(p, s.id, "Value", { sensor: "loop" })).toThrow(/0–10 V sensor can't be loop-powered/);
    updateDesignPoint(p, s.id, "Value", { signal: "4–20 mA" });
    expect(s.points![0]!.sensor).toBeUndefined();
    updateDesignPoint(p, s.id, "Value", { sensor: "loop" });
    updateDesignPoint(p, s.id, "Value", { signal: "PT1000" });
    expect(s.points![0]!.sensor).toBe("passive");
    // A form with one signal is given it, the step set and skipped.
    const c = addPlant(p, "PS1", "Switch", [], { points: [{ name: "Run", form: "none", pins: [] }] });
    updateDesignPoint(p, c.id, "Run", { form: "contact" });
    expect(c.points![0]!.signal).toBe("Volt-free");
  });

  test("an analogue point has no Supply: its plant's power point powers it", () => {
    // FE after them since v0.9 E611: drawn only, a screen or a clean earth.
    expect(POINT_ROLES["analogue-out"].map((r) => r.role)).toEqual(["signal", "return", "fe"]);
    expect(POINT_ROLES["analogue-in"].map((r) => r.role)).toEqual(["signal", "return", "fe"]);
    const p = newProject("t");
    const s = addPlant(p, "TT1", "Sensor", ["S", "G"], { points: [{ name: "Value", form: "analogue-out", pins: ["S", "G"] }] });
    expect(() => updatePoint(p, s.id, "Value", { roles: { G: "supply" as never } })).toThrow(/isn't a role/);
  });

  test("an Other is judged only as far as its family goes", () => {
    const p = newProject("t");
    const ctrl = addController(p, "Controller");
    const uio = addModule(p, ctrl.id, { type: "uio", channels: 2 });
    const dev = addProjectDevice(p, { name: "UIO, currents only", maker: "Maker A", part: "U8", kind: "module", w: 50, h: 90, d: 60 });
    setDevices(p, [`plant:${uio.id}`], dev.id);
    updateProjectDevice(p, dev.id, { channelCaps: { all: { di: true, do: true, ai: ["4–20 mA"], ao: ["0–10 V"], loop: false } } });
    const ch = uio.points![0]!;
    const pt = (signal: string): IoPoint => ({ name: "x", form: "analogue-out", pins: [], signal });
    expect(channelRefuses(p, uio, ch, pt("Other current"))).toBeUndefined();
    expect(channelRefuses(p, uio, ch, pt("Other voltage"))?.says).toBe("doesn't read a voltage");
  });

  test("Measures and Type on a reading point, for reference: kept in the file and shown in the points schedule", () => {
    const p = newProject("t");
    const s = addPlant(p, "TT1", "Sensor", [], { points: [{ name: "Value", form: "analogue-out", pins: [] }] });
    updateDesignPoint(p, s.id, "Value", { signal: "PT1000", measures: "Temperature", sensorType: "a curve code" } as never);
    const back = parseProject(JSON.parse(JSON.stringify(p))).plant[0]!.points![0]!;
    expect([back.measures, back.sensorType]).toEqual(["Temperature", "a curve code"]);
    const row = pointsSchedule(p).find((r) => r.point === "Value") as unknown as Record<string, string>;
    expect([row.measures, row.sensorType]).toEqual(["Temperature", "a curve code"]);
    const v = addPlant(p, "V1", "Valve", [], { points: [{ name: "Pos", form: "analogue-in", pins: [] }] });
    expect(() => updateDesignPoint(p, v.id, "Pos", { measures: "Position" } as never)).toThrow(/isn't a reading point/);
  });

  test("a DO is more than a relay: its kind sets its terminals' roles, IN, NO, and NC on a changeover only", () => {
    expect(model.OUTPUT_TYPES.map((t) => t.value)).toEqual(["relay", "relay-no", "transistor", "triac", "ssr"]);
    const rolesFor = (modules as unknown as { rolesFor: (...a: unknown[]) => { role: string; label: string }[] }).rolesFor;
    const p = newProject("t");
    const ctrl = addController(p, "Controller");
    const dom = addModule(p, ctrl.id, { type: "do", channels: 1 });
    const ch = () => dom.points![0]!;
    const pin = ch().pins[0]!;
    // FE after them since v0.9 E611.
    expect(rolesFor(p, dom, ch()).map((r) => r.label)).toEqual(["IN", "NO", "NC", "FE"]);
    updatePoint(p, dom.id, ch().name, { roles: { [pin]: "nc" } });
    expect(ch().roles?.[pin]).toBe("nc");
    updateChannel(p, dom.id, ch().name, { outType: "relay-no" } as never);
    expect(rolesFor(p, dom, ch()).map((r) => r.label)).toEqual(["IN", "NO", "FE"]);
    // Cleared, not guessed (R10).
    expect(ch().roles?.[pin]).toBeUndefined();
    expect(() => updatePoint(p, dom.id, ch().name, { roles: { [pin]: "nc" } })).toThrow(/isn't a role/);
  });

  test("a channel's device says what its digital inputs read; a plant's digital voltage point on one is offered only those", () => {
    const p = newProject("t");
    const ctrl = addController(p, "Controller");
    const di = addModule(p, ctrl.id, { type: "di", channels: 2 });
    const plant = addPlant(p, "K1", "Starter", [], { points: [{ name: "Run", form: "powered-out", pins: [] }] });
    allocate(p, plant.id, "Run", { module: di.id, point: di.points![0]!.name });
    const offered = (design as unknown as { signalsOffered: (...a: unknown[]) => string[] }).signalsOffered;
    expect(offered(p, plant, plant.points![0]!)).toContain("230 V AC");
    updateModule(p, di.id, { diReads: ["24 V DC", "24 V AC"], diWets: "24 V DC" } as never);
    expect(offered(p, plant, plant.points![0]!)).toEqual(["24 V DC", "24 V AC"]);
    // Its device's govern the module's own (R46).
    const dev = addProjectDevice(p, { name: "DI 8", maker: "Maker A", part: "D8", kind: "module", w: 50, h: 90, d: 60 });
    setDevices(p, [`plant:${di.id}`], dev.id);
    updateProjectDevice(p, dev.id, { diReads: ["24 V DC"] } as never);
    expect(offered(p, plant, plant.points![0]!)).toEqual(["24 V DC"]);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.plant.find((x) => x.id === di.id)!.module!.diWets).toBe("24 V DC");
    expect((back.devices!.find((d) => d.id === dev.id) as unknown as { diReads: string[] }).diReads).toEqual(["24 V DC"]);
  });

  test("the format moves", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(84);
  });

  test("the fly-out: the signal a list grouped by family; the sensor only its signal's; Measures; a module's Inputs; a device's Inputs", () => {
    const set = web("PointSetUp.svelte");
    expect(set).toContain('<select class="sigs" aria-label="Signal"');
    expect(set).toContain("<optgroup label={sg.label}>");
    expect(set).toContain('{ key: "measures", label: "Measures"');
    // Asked only where its signal can be powered more than one way, since v0.9 E319 (set by itself before).
    expect(set).toContain("reading && point.signal && sensorKinds.length > 1");
    expect(web("ControllerProps.svelte")).toContain('{ key: "inputs", label: "Inputs"');
    // A category of its page's grid since v0.9 E415.
    expect(web("DeviceProps.svelte")).toContain('add({ id: "inputs", category: "Inputs"');
  });
});
