import { describe, expect, test } from "bun:test";
import { ownSignal } from "./iotype";
import * as model from "./model";
import { FORMAT_VERSION, POINT_ROLES, newProject, type IoPoint } from "./model";
import { addPlant, addProjectDevice, setDevices, updatePoint, updateProjectDevice } from "./ops";
import { channelRefuses, sensorKindsFor, updateChannel, updateDesignPoint } from "./design";
import { addController, addModule, updateModule } from "./controllers";
import * as modules from "./modules";
import { inputsOf } from "./modules";
import { parseProject } from "./validate";

const kinds = (s?: string) => sensorKindsFor(s).map((k) => k.value);

describe("v0.9 E61: a point's choices narrow at each step", () => {
  test("a sensor's kinds are only those its signal can be", () => {
    // A signal is what it is, no range or curve, since v0.9 E797.
    expect(kinds("Voltage")).toEqual(["active-v"]);
    expect(kinds("Current")).toEqual(["loop", "active-i"]);
    expect(kinds("Resistance")).toEqual(["passive"]);
    expect(kinds(undefined)).toHaveLength(4);
  });

  test("a signal with one kind sets it; a kind its signal can't be is refused; a new signal clears one it can't be", () => {
    const p = newProject("t");
    const s = addPlant(p, "TT1", "Sensor", [], { points: [{ name: "Value", form: "analogue-out", pins: [] }] });
    updateDesignPoint(p, s.id, "Value", { signal: "Voltage" });
    expect(s.points![0]!.sensor).toBe("active-v");
    expect(() => updateDesignPoint(p, s.id, "Value", { sensor: "loop" })).toThrow(/voltage sensor can't be loop-powered/i);
    updateDesignPoint(p, s.id, "Value", { signal: "Current" });
    expect(s.points![0]!.sensor).toBeUndefined();
    updateDesignPoint(p, s.id, "Value", { sensor: "loop" });
    updateDesignPoint(p, s.id, "Value", { signal: "Resistance" });
    expect(s.points![0]!.sensor).toBe("passive");
    // A digital one's signal is its form's, none held on it, since v0.9 E797.
    const c = addPlant(p, "PS1", "Switch", [], { points: [{ name: "Run", form: "none", pins: [] }] });
    updateDesignPoint(p, c.id, "Run", { form: "contact" });
    expect(ownSignal(c.points![0]!)).toBe("Volt-free");
  });

  test("an analogue point has no Supply: its plant's power point powers it", () => {
    // FE after them since v0.9 E611: drawn only, a screen or a clean earth.
    expect(POINT_ROLES["analogue-out"].map((r) => r.role)).toEqual(["signal", "return", "fe"]);
    expect(POINT_ROLES["analogue-in"].map((r) => r.role)).toEqual(["signal", "return", "fe"]);
    const p = newProject("t");
    const s = addPlant(p, "TT1", "Sensor", ["S", "G"], { points: [{ name: "Value", form: "analogue-out", pins: ["S", "G"] }] });
    expect(() => updatePoint(p, s.id, "Value", { roles: { G: "supply" as never } })).toThrow(/isn't a role/);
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

  test("a channel's device says what it reads, and a point it can't is refused with why", () => {
    const p = newProject("t");
    const ctrl = addController(p, "Controller");
    const uio = addModule(p, ctrl.id, { type: "uio", channels: 2 });
    const dev = addProjectDevice(p, { name: "UIO, currents only", maker: "Maker A", part: "U8", kind: "module", w: 50, h: 90, d: 60 });
    setDevices(p, [`plant:${uio.id}`], dev.id);
    updateProjectDevice(p, dev.id, { channelCaps: { all: { di: true, do: true, ai: ["Current"], ao: ["Voltage"], loop: false } } });
    const ch = uio.points![0]!;
    const pt = (signal: string): IoPoint => ({ name: "x", form: "analogue-out", pins: [], signal });
    expect(channelRefuses(p, uio, ch, pt("Current"))).toBeUndefined();
    expect(channelRefuses(p, uio, ch, pt("Voltage"))?.says).toBe("doesn't read a voltage");
  });

  test("a module's digital inputs read its device's voltages before its own (R46); kept in the file", () => {
    const p = newProject("t");
    const ctrl = addController(p, "Controller");
    const di = addModule(p, ctrl.id, { type: "di", channels: 2 });
    updateModule(p, di.id, { diReads: ["24 V DC", "24 V AC"], diWets: "24 V DC" });
    expect(inputsOf(p, di).reads).toEqual(["24 V DC", "24 V AC"]);
    const dev = addProjectDevice(p, { name: "DI 8", maker: "Maker A", part: "D8", kind: "module", w: 50, h: 90, d: 60 });
    setDevices(p, [`plant:${di.id}`], dev.id);
    updateProjectDevice(p, dev.id, { diReads: ["24 V DC"] });
    expect(inputsOf(p, di).reads).toEqual(["24 V DC"]);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.plant.find((x) => x.id === di.id)!.module!.diWets).toBe("24 V DC");
    expect(back.devices!.find((d) => d.id === dev.id)!.diReads).toEqual(["24 V DC"]);
  });

  test("the format moves", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(84);
  });
});
