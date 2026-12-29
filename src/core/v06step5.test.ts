/** v0.6 step 5: points and Design (design-v0.6.md §4). E25 the forms' names, E27 terminal roles, E14 plant commons. */
import { describe, expect, test } from "bun:test";
import { terminalName } from "./terminals";
import { FORMAT_VERSION, FORM_GROUPS, POINT_FORMS, POINT_ROLES, PROTOCOLS, ROLE_NOTES, newProject, type IoPoint, type PointForm } from "./model";
import { addElement, addPlant, connect, placePlantView, updateElement, updatePin, updatePlant, updatePoint } from "./ops";
import { addInterlock, allocate, channelKind, channelTypes, channelsOf, needsLine, pointType, setPlantDesign, signalsFor, suggestAllocation, updateDesignPoint } from "./design";
import { addNetwork, putOnNetwork, updateNetwork } from "./network";
import { describeInterlock } from "./interlocks";
import { designChecks } from "./checks";
import { carryingPins, contactPins, formLabel, parseQuickEntry, plantCommons, pointName, pointRef, roleProblems, signalPins, things } from "./points";
import { compile, initialState, toggle } from "./sim";
import { controlBusbars } from "./testing";
import { parseDesignTemplate, parseProject } from "./validate";
import { addController, addModule, generateModule, moduleTemplate } from "./controllers";
import { parseModuleTemplate } from "./devices";
import { generatePins, patternSummary } from "./modules";

const sheet = () => {
  const p = newProject("t");
  return { p, pg: p.pages[0]!.id };
};
const roundTrip = (p: ReturnType<typeof newProject>) => parseProject(JSON.parse(JSON.stringify(p)));

/** Keys as what the terminals are called (v0.7 E4): their ids, where given by name. */
const named = (item: { pins?: Record<string, { id?: string }> }, keys: string[]) => keys.map((k) => terminalName(item, k));

describe("v0.6 step 5: E25, the forms' names", () => {
  test("named from the standards, grouped from the plant's side, with the controller's side beside each", () => {
    expect(POINT_FORMS.map((f) => [f.value, f.label])).toEqual([
      ["contact", "Volt-free contact"],
      ["powered-out", "Digital output (voltage)"],
      ["analogue-out", "Analogue output"],
      ["dry-in", "Dry input"],
      ["powered-in", "Digital input (voltage)"],
      ["analogue-in", "Analogue input"],
      ["supply-in", "Power input"],
      ["supply-out", "Power output"],
      // v0.8 E174.
      ["supply-io", "Power in/out"],
      // v0.7 E26.
      ["through", "Through"],
      ["comms", "Comms"],
    ]);
    expect(FORM_GROUPS.map((g) => [g.label, POINT_FORMS.filter((f) => f.group === g.value).map((f) => f.value)])).toEqual([
      ["From the plant", ["contact", "powered-out", "analogue-out"]],
      ["To the plant", ["dry-in", "powered-in", "analogue-in"]],
      ["Power", ["supply-in", "supply-out", "supply-io", "through"]],
      ["Other", ["comms"]],
    ]);
    // The side shown is the channel it needs: none for power and comms.
    for (const f of POINT_FORMS) expect(f.side).toBe(pointType(f.value));
    for (const f of POINT_FORMS) expect(f.hint.length && f.simulate.length).toBeTruthy();
  });
});

describe("v0.6 step 5: E27, each terminal's role is set by hand", () => {
  test("the roles each form offers", () => {
    const roles = (f: PointForm) => POINT_ROLES[f].map((r) => r.label);
    // FE after every form's own roles but a supply point's, which keeps Earth, and alone on a comms port (v0.9 E611).
    expect(roles("contact")).toEqual(["Common", "Normally open", "Normally closed", "FE"]);
    expect(roles("dry-in")).toEqual(["Input", "Common", "FE"]);
    expect(roles("powered-out")).toEqual(["Signal", "Return", "FE"]);
    expect(roles("powered-in")).toEqual(["Signal", "Return", "FE"]);
    // No Supply since v0.9 E61: its plant's power point powers it.
    expect(roles("analogue-in")).toEqual(["Signal", "Return", "FE"]);
    expect(roles("analogue-out")).toEqual(["Signal", "Return", "FE"]);
    expect(roles("supply-in")).toEqual(["Line", "Neutral", "+V", "0V", "Earth"]);
    expect(roles("supply-out")).toEqual(["Line", "Neutral", "+V", "0V", "Earth"]);
    expect(roles("comms")).toEqual(["FE"]);
    expect(ROLE_NOTES).toHaveLength(4);
  });

  /** A device with a contact on 11, 12, 14, wired from the control supply to a coil on each of 12 and 14. */
  function pump(roles?: IoPoint["roles"]) {
    const { p, pg } = sheet();
    const { cct, ov } = controlBusbars(p, pg);
    const item = addPlant(p, "", "Condense pump", ["11", "12", "14"], { prefix: "U", points: [{ name: "Safety", form: "contact", pins: ["11", "12", "14"], ...(roles ? { roles } : {}) }] });
    const v = placePlantView(p, pg, item.id, [60, 90]);
    const k12 = addElement(p, pg, "coil", [20, 50]);
    const k14 = addElement(p, pg, "coil", [100, 50]);
    connect(p, pg, [cct.id, "60"], [v.id, "11"]);
    connect(p, pg, [v.id, "12"], [k12.id, "A1"]);
    connect(p, pg, [v.id, "14"], [k14.id, "A1"]);
    connect(p, pg, [k12.id, "A2"], [ov.id, "20"]);
    connect(p, pg, [k14.id, "A2"], [ov.id, "100"]);
    return { p, item, k12, k14, ref: pointRef(item.id, "Safety") };
  }

  test("a normally closed contact on 11 and 12, as makers label them: closed at rest", () => {
    const { p, item, k12, k14, ref } = pump({ "11": "common", "12": "nc" });
    expect(roleProblems(item, item.points![0]!)).toEqual(["14 has no role: it does nothing in Simulate"]);
    const c = compile(p);
    let s = initialState(c);
    expect([s.energised[k12.id], s.energised[k14.id]]).toEqual([true, false]);
    s = toggle(c, s, ref);
    expect([s.energised[k12.id], s.energised[k14.id]]).toEqual([false, false]);
  });

  test("a changeover on 11, 12, 14: on, 11–14 closes and 11–12 opens", () => {
    const { p, item, k12, k14, ref } = pump({ "11": "common", "12": "nc", "14": "no" });
    expect(roleProblems(item, item.points![0]!)).toEqual([]);
    const c = compile(p);
    let s = initialState(c);
    expect([s.energised[k12.id], s.energised[k14.id]]).toEqual([true, false]);
    s = toggle(c, s, ref);
    expect([s.energised[k12.id], s.energised[k14.id]]).toEqual([false, true]);
  });

  test("nothing set up, nothing simulated: no roles, whatever the terminals are called", () => {
    const { p, item, k12, k14, ref } = pump();
    // Printed C, NC and NO: the simulator no longer reads them.
    updatePin(p, item.id, "11", { id: "C" });
    updatePin(p, item.id, "12", { id: "NC" });
    updatePin(p, item.id, "14", { id: "NO" });
    expect(contactPins(item.points![0]!)).toEqual({ c: undefined, no: undefined, nc: undefined });
    expect(roleProblems(item, item.points![0]!)).toEqual([
      "C has no role: it does nothing in Simulate",
      "NC has no role: it does nothing in Simulate",
      "NO has no role: it does nothing in Simulate",
      "It needs a Common, and a Normally open or a Normally closed, to simulate",
    ]);
    const c = compile(p);
    let s = initialState(c);
    s = toggle(c, s, ref);
    expect([s.energised[k12.id], s.energised[k14.id]]).toEqual([false, false]);
  });

  test("only the terminals that carry a point fill: one with no role, or Earth, doesn't", () => {
    const pcb: IoPoint = { name: "Signal", form: "powered-out", pins: ["CTRL", "+10V"], roles: { CTRL: "signal" } };
    expect(carryingPins(pcb)).toEqual(["CTRL"]);
    const mains: IoPoint = { name: "Mains", form: "supply-in", pins: ["L", "N", "E"], roles: { L: "line", N: "neutral", E: "earth" } };
    expect(carryingPins(mains)).toEqual(["L", "N"]);
    expect(signalPins(mains)).toEqual({ sig: "L", ret: "N" });
    const dc: IoPoint = { name: "24 V", form: "supply-in", pins: ["1", "2"], roles: { "1": "+v", "2": "0v" } };
    expect(signalPins(dc)).toEqual({ sig: "1", ret: "2" });
  });

  test("set by hand, one terminal at a time; a role the form hasn't, or a terminal the point hasn't, is refused", () => {
    const { p } = sheet();
    const item = addPlant(p, "", "Fan", ["1", "2", "3"], { prefix: "SF", points: [{ name: "Run", form: "powered-in", pins: ["1", "2"] }] });
    expect(item.points![0]!.roles).toBeUndefined();
    updatePoint(p, item.id, "Run", { roles: { "1": "signal" } });
    updatePoint(p, item.id, "Run", { roles: { "2": "return" } });
    expect(item.points![0]!.roles).toEqual({ "1": "signal", "2": "return" });
    updatePoint(p, item.id, "Run", { roles: { "1": "" } });
    expect(item.points![0]!.roles).toEqual({ "2": "return" });
    expect(() => updatePoint(p, item.id, "Run", { roles: { "1": "no" } })).toThrow(/isn't a role a digital input \(voltage\) has: Signal, Return/);
    expect(() => updatePoint(p, item.id, "Run", { roles: { "3": "signal" } })).toThrow(/no terminal 3/);
  });

  test("changing a point's form keeps the roles the new form also has and clears the rest", () => {
    const { p } = sheet();
    const item = addPlant(p, "", "Damper", ["1", "2"], { prefix: "D", points: [{ name: "Drive", form: "powered-in", pins: ["1", "2"], roles: { "1": "signal", "2": "return" } }] });
    updateDesignPoint(p, item.id, "Drive", { form: "analogue-in" });
    expect(item.points![0]!.roles).toEqual({ "1": "signal", "2": "return" });
    updatePoint(p, item.id, "Drive", { form: "contact" });
    expect(item.points![0]!.roles).toBeUndefined();
    expect(item.points![0]!.form).toBe("contact");
  });

  test("quick entry gives terminals and no roles", () => {
    const q = parseQuickEntry("Mains: L N E | Run: 1 2 | Running: C NO NC");
    expect(q.points.every((x) => !x.roles)).toBe(true);
  });

  test("roles are kept by a file, by a Design template and by a module saved as a device; ones the form hasn't are dropped", () => {
    const { p } = sheet();
    const item = addPlant(p, "", "Fan", ["1", "2", "3"], { prefix: "SF", points: [{ name: "Run", form: "dry-in", pins: ["1", "2"], roles: { "1": "input", "2": "common" } }] });
    expect(roundTrip(p).plant[0]!.points![0]!.roles).toEqual({ "1": "input", "2": "common" });
    // A build from before roles can't open the file and drop them.
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(22);
    const old = JSON.parse(JSON.stringify(p));
    old.version = 21;
    expect(() => parseProject(old)).toThrow(/Not opened/);
    const raw = JSON.parse(JSON.stringify(p));
    raw.plant[0].points[0].roles = { "1": "input", "2": "nc", "3": "common" };
    expect(parseProject(raw).plant[0]!.points![0]!.roles).toEqual({ "1": "input" });
    const t = parseDesignTemplate({ name: "Fan", plant: [JSON.parse(JSON.stringify(item))] });
    expect(t.plant[0]!.points![0]!.roles).toEqual({ "1": "input", "2": "common" });

    const ctrl = addController(p, "Controller");
    const m = addModule(p, ctrl.id, { type: "di", channels: 2, pattern: { channels: 2, ids: "I C", first: 1, group: "DI#", form: "dry-in", shared: "C", shareBy: 2, roles: { I: "input", C: "common" } } });
    const tpl = moduleTemplate(m);
    expect(tpl.points!.map((x) => x.roles)).toEqual([
      { "1": "input", "2": "common" },
      { "3": "input", "2": "common" },
    ]);
    expect(parseModuleTemplate(JSON.parse(JSON.stringify(tpl)))!.points!.map((x) => x.roles)).toEqual(tpl.points!.map((x) => x.roles));
  });

  test("Generate's pattern takes a role for each terminal id and gives it to every channel, shared ones too", () => {
    const g = generatePins({ channels: 4, ids: "I C", first: 1, group: "DI#", form: "dry-in", shared: "C", shareBy: 2, roles: { I: "input", C: "common" } });
    expect(g.points.map((x) => [x.name, x.pins, x.roles])).toEqual([
      ["DI1", ["1", "2"], { "1": "input", "2": "common" }],
      ["DI2", ["3", "2"], { "3": "input", "2": "common" }],
      ["DI3", ["4", "5"], { "4": "input", "5": "common" }],
      ["DI4", ["6", "5"], { "6": "input", "5": "common" }],
    ]);
    // None given, none made: the roles are still picked by hand, once for the pattern.
    expect(generatePins({ channels: 2, ids: "I C", first: 1, group: "DI#", form: "dry-in" }).points.every((x) => !x.roles)).toBe(true);
    // Regenerating a module gives its channels the new pattern's roles, the old ones being for the old terminals.
    const { p } = sheet();
    const ctrl = addController(p, "Controller");
    const m = addModule(p, ctrl.id, { type: "do", channels: 2, pattern: { channels: 2, ids: "C NO", first: 1, group: "DO#", form: "contact", roles: { C: "common", NO: "no" } } });
    generateModule(p, m.id, { channels: 2, ids: "C NC NO", first: 11, group: "DO#", form: "contact", roles: { C: "common", NC: "nc", NO: "no" } });
    expect(m.points!.map((x) => x.roles)).toEqual([
      { "11": "common", "12": "nc", "13": "no" },
      { "14": "common", "15": "nc", "16": "no" },
    ]);
  });
});

describe("v0.6 step 5: E14, plant commons", () => {
  /** The fan and its PCB: every signal on one terminal, COM and 0V the plant commons, wired to each other. */
  function fanAndPcb(tick = true) {
    const { p, pg } = sheet();
    const pcb = addPlant(p, "", "Fan PCB", ["CTRL", "+10V", "COM"], { prefix: "U", points: [{ name: "Signal", form: "powered-out", pins: ["CTRL", "+10V"], roles: { CTRL: "signal" } }] });
    const fan = addPlant(p, "", "Fan", ["Ctrl", "0V"], { prefix: "SF", points: [{ name: "Speed", form: "powered-in", pins: ["Ctrl"], roles: { Ctrl: "signal" } }] });
    if (tick) {
      updatePin(p, pcb.id, "COM", { common: true });
      updatePin(p, fan.id, "0V", { common: true });
    }
    const pv = placePlantView(p, pg, pcb.id, [30, 90]);
    const fv = placePlantView(p, pg, fan.id, [100, 90]);
    connect(p, pg, [pv.id, "CTRL"], [fv.id, "Ctrl"]);
    connect(p, pg, [pv.id, "COM"], [fv.id, "0V"]);
    return { p, pcb, fan, signal: pointRef(pcb.id, "Signal"), speed: pointRef(fan.id, "Speed") };
  }

  test("a point with no Return is measured against its device's plant common", () => {
    const { p, pcb, fan, signal, speed } = fanAndPcb();
    expect(named(pcb, plantCommons(pcb))).toEqual(["COM"]);
    // +10V has no role: it does nothing, and Properties says so; there's no complaint about a return.
    expect(roleProblems(pcb, pcb.points![0]!)).toEqual(["+10V has no role: it does nothing in Simulate"]);
    expect(roleProblems(fan, fan.points![0]!)).toEqual([]);
    const c = compile(p);
    let s = initialState(c);
    expect(c.states.get(speed)!(s)).toBe(false);
    s = toggle(c, s, signal);
    expect(c.states.get(speed)!(s)).toBe(true);
    s = toggle(c, s, signal);
    expect(c.states.get(speed)!(s)).toBe(false);
  });

  test("with no plant common, a point with no Return does nothing, and says so", () => {
    const { p, pcb, fan, signal, speed } = fanAndPcb(false);
    expect(roleProblems(fan, fan.points![0]!)).toEqual(["It has no Return and its device no plant common: it does nothing in Simulate"]);
    expect(roleProblems(pcb, pcb.points![0]!)).toContain("It has no Return and its device no plant common: it does nothing in Simulate");
    const c = compile(p);
    const s = toggle(c, initialState(c), signal);
    expect(c.states.get(speed)!(s)).toBe(false);
  });

  test("every plant common on a device is linked inside it: two, only one of them wired", () => {
    const { p, pg } = sheet();
    const pcb = addPlant(p, "", "Fan PCB", ["CTRL", "COM"], { prefix: "U", points: [{ name: "Signal", form: "powered-out", pins: ["CTRL"], roles: { CTRL: "signal" } }] });
    // The first common isn't wired; the second is.
    const fan = addPlant(p, "", "Fan", ["Ctrl", "C2", "C1"], { prefix: "SF", points: [{ name: "Speed", form: "powered-in", pins: ["Ctrl"], roles: { Ctrl: "signal" } }] });
    updatePin(p, pcb.id, "COM", { common: true });
    updatePin(p, fan.id, "C2", { common: true });
    updatePin(p, fan.id, "C1", { common: true });
    expect(named(fan, plantCommons(fan))).toEqual(["C2", "C1"]);
    const pv = placePlantView(p, pg, pcb.id, [30, 90]);
    const fv = placePlantView(p, pg, fan.id, [100, 90]);
    connect(p, pg, [pv.id, "CTRL"], [fv.id, "Ctrl"]);
    connect(p, pg, [pv.id, "COM"], [fv.id, "C1"]);
    const c = compile(p);
    const s = toggle(c, initialState(c), pointRef(pcb.id, "Signal"));
    expect(c.states.get(pointRef(fan.id, "Speed"))!(s)).toBe(true);
  });

  test("a point with a Return returns on it, and that terminal can be a plant common too", () => {
    const { p, pg } = sheet();
    const { cct, ov } = controlBusbars(p, pg);
    const fan = addPlant(p, "", "Fan", ["1", "COM"], { prefix: "SF", points: [{ name: "Run", form: "powered-in", pins: ["1", "COM"], roles: { "1": "signal", COM: "return" } }] });
    updatePin(p, fan.id, "COM", { common: true });
    const v = placePlantView(p, pg, fan.id, [60, 90]);
    const sw = addElement(p, pg, "contact", [60, 40]);
    connect(p, pg, [cct.id, "60"], [sw.id, "13"]);
    connect(p, pg, [sw.id, "14"], [v.id, "1"]);
    connect(p, pg, [v.id, "COM"], [ov.id, "62"]);
    const c = compile(p);
    expect(c.states.get(pointRef(fan.id, "Run"))!(toggle(c, initialState(c), sw.id))).toBe(true);
  });

  test("a relay contact on the same device as a plant common: the two stay apart", () => {
    const { p, pg } = sheet();
    const { cct, ov } = controlBusbars(p, pg);
    const dev = addPlant(p, "", "Controller", ["11", "14", "COM"], { prefix: "U", points: [{ name: "Relay", form: "contact", pins: ["11", "14"], roles: { "11": "common", "14": "no" } }] });
    updatePin(p, dev.id, "COM", { common: true });
    const v = placePlantView(p, pg, dev.id, [60, 90]);
    const k = addElement(p, pg, "coil", [100, 50]);
    // 11 on the control supply and COM on 0 V: linked, they'd short it.
    connect(p, pg, [cct.id, "60"], [v.id, "11"]);
    connect(p, pg, [v.id, "COM"], [ov.id, "70"]);
    connect(p, pg, [v.id, "14"], [k.id, "A1"]);
    connect(p, pg, [k.id, "A2"], [ov.id, "100"]);
    const c = compile(p);
    let s = initialState(c);
    expect(s.short).toBe(false);
    expect(s.energised[k.id]).toBe(false);
    s = toggle(c, s, pointRef(dev.id, "Relay"));
    expect(s.short).toBe(false);
    expect(s.energised[k.id]).toBe(true);
  });

  // Its G a power point of its own since v0.9 E61 (an analogue point has no Supply).
  test("an actuator: G its power, Y as Signal, G0 the plant common, U a point of its own", () => {
    const { p } = sheet();
    const act = addPlant(p, "", "Valve actuator", ["G", "G0", "Y", "U"], {
      prefix: "U",
      points: [
        { name: "Power", form: "supply-in", pins: ["G", "G0"], roles: { G: "+v", G0: "0v" } },
        { name: "Position", form: "analogue-in", pins: ["Y"], roles: { Y: "signal" } },
        { name: "Feedback", form: "analogue-out", pins: ["U"], roles: { U: "signal" } },
      ],
    });
    updatePin(p, act.id, "G0", { common: true });
    for (const pt of act.points!) expect(roleProblems(act, pt)).toEqual([]);
    const sp = signalPins(act.points![1]!);
    expect({ sig: named(act, [sp.sig!])[0], ret: sp.ret }).toEqual({ sig: "Y", ret: undefined });
    expect(named(act, carryingPins(act.points![1]!))).toEqual(["Y"]);
  });

  test("the tick is kept per terminal, in the file; a module's commons are its own", () => {
    const { p } = sheet();
    const fan = addPlant(p, "", "Fan", ["1", "0V"], { prefix: "SF" });
    updatePin(p, fan.id, "0V", { common: true });
    // Kept on the terminal's number, its name its id (v0.7 E4).
    expect(roundTrip(p).plant[0]!.pins).toEqual({ "2": { id: "0V", common: true } });
    updatePin(p, fan.id, "0V", { common: false });
    expect(fan.pins).toEqual({ "2": { id: "0V" } });
    // A module's one-terminal output keeps returning on its linked commons: no plant common is asked of it.
    const ctrl = addController(p, "Controller");
    const m = addModule(p, ctrl.id, { type: "ao", channels: 1, pattern: { channels: 1, ids: "Y", first: 1, group: "AO#", form: "powered-out", roles: { Y: "signal" } } });
    expect(roleProblems(m, m.points![0]!)).toEqual([]);
    expect(formLabel("powered-out")).toBe("Digital output (voltage)");
  });
});

describe("v0.6 step 5: E24, a host's own inputs and outputs", () => {
  /** A compact controller as one host: 2 DI, 4 universal inputs, 4 AO, 8 DO and a comms point. */
  function compact() {
    const { p } = sheet();
    const ctrl = addController(p, "Compact controller");
    const host = addModule(p, ctrl.id, { type: "host" });
    expect(host.terminals).toEqual([]);
    generateModule(p, host.id, { channels: 2, ids: "I C", first: 1, group: "DI#", form: "dry-in", shared: "C", shareBy: 2 });
    generateModule(p, host.id, { channels: 4, ids: "U M", first: 4, group: "UI#", form: "dry-in", universal: "in" });
    generateModule(p, host.id, { channels: 4, ids: "Y M", first: 12, group: "AO#", form: "analogue-out" });
    generateModule(p, host.id, { channels: 8, ids: "Q", first: 20, group: "DO#", form: "contact" });
    updatePlant(p, host.id, { terminals: [...host.terminals, "40", "41"], points: [...host.points!, { name: "KNX", form: "comms", pins: ["40", "41"] }] });
    return { p, ctrl, host };
  }

  test("each Generate run on a host adds to its list, and every kind is a channel", () => {
    const { p, host } = compact();
    expect(host.terminals).toHaveLength(3 + 8 + 8 + 8 + 2);
    const kinds = (host.points ?? []).map((q) => `${q.name}:${channelKind(host, q) ?? "-"}`);
    expect(kinds).toEqual([
      "DI1:DI", "DI2:DI",
      "UI1:UI", "UI2:UI", "UI3:UI", "UI4:UI",
      "AO1:AO", "AO2:AO", "AO3:AO", "AO4:AO",
      ...Array.from({ length: 8 }, (_, i) => `DO${i + 1}:DO`),
      "KNX:-",
    ]);
    // The comms point takes no channel; the host is still a host, with no channel count.
    expect(host.module!.channels).toBeUndefined();
    expect(needsLine(p).have).toEqual({ DI: 2, DO: 8, AI: 0, AO: 4, UI: 4, UIO: 0 });
  });

  test("a run that reuses a terminal number or a point name is refused, and changes nothing", () => {
    const { p, host } = compact();
    const before = JSON.stringify(host);
    expect(() => generateModule(p, host.id, { channels: 2, ids: "I C", first: 5, group: "DX#", form: "dry-in" })).toThrow(/already has a terminal 5: start the numbering at 42/);
    expect(() => generateModule(p, host.id, { channels: 2, ids: "I C", first: 50, group: "DI#", form: "dry-in" })).toThrow(/already has a point DI1/);
    expect(JSON.stringify(host)).toBe(before);
    expect(patternSummary({ channels: 4, ids: "U M", first: 50, group: "UI#", form: "dry-in", universal: "in" }, true)).toBe("Adds 4 universal input channels, numbered 50 to 57");
  });

  test("a universal input takes a plant's analogue output, and refuses a plant's dry input", () => {
    const { p, host } = compact();
    const tt = addPlant(p, "", "Temperature sensor", ["1", "2"], { prefix: "TT", points: [{ name: "Value", form: "analogue-out", pins: ["1", "2"] }] });
    const fan = addPlant(p, "", "Fan", ["1", "2", "3", "4"], { prefix: "SF", points: [{ name: "Enable", form: "dry-in", pins: ["1", "2"] }, { name: "Run", form: "contact", pins: ["3", "4"] }] });
    allocate(p, tt.id, "Value", { module: host.id, point: "UI1" });
    allocate(p, fan.id, "Run", { module: host.id, point: "UI2" });
    expect(() => allocate(p, fan.id, "Enable", { module: host.id, point: "UI3" })).toThrow(/UI3 can't take Enable: it needs a DO/);
    allocate(p, fan.id, "Enable", { module: host.id, point: "DO1" });
    expect(channelsOf(p).filter((c) => c.module === host).length).toBe(18);
  });

  test("Suggest puts a point on its own type first, then a universal input, then a universal IO", () => {
    const { p, ctrl } = compact();
    addModule(p, ctrl.id, { type: "uio", channels: 2, pattern: { channels: 2, ids: "IO C", first: 1, group: "IO#", form: "dry-in" } });
    const pts = Array.from({ length: 7 }, (_, i) => ({ name: `Status ${i + 1}`, form: "contact" as const, pins: [] }));
    const dev = addPlant(p, "", "Status", [], { prefix: "U", points: pts });
    const got = suggestAllocation(p).filter((s) => s.plant === dev.id).map((s) => s.channel?.point ?? "none");
    expect(got).toEqual(["DI1", "DI2", "UI1", "UI2", "UI3", "UI4", "IO1"]);
  });

  test("the Needs line: universal inputs cover DI then AI, universal IO what's left", () => {
    const { p, ctrl } = compact();
    addModule(p, ctrl.id, { type: "uio", channels: 2, pattern: { channels: 2, ids: "IO C", first: 1, group: "IO#", form: "dry-in" } });
    const pts: IoPoint[] = [
      ...Array.from({ length: 5 }, (_, i) => ({ name: `Status ${i + 1}`, form: "contact" as const, pins: [] })),
      ...Array.from({ length: 2 }, (_, i) => ({ name: `Temp ${i + 1}`, form: "analogue-out" as const, pins: [] })),
    ];
    addPlant(p, "", "Things", [], { prefix: "U", points: pts });
    const n = needsLine(p);
    expect(n.needs).toEqual({ DI: 5, DO: 0, AI: 2, AO: 0, UI: 0, UIO: 0 });
    // DI 2 short 3: the four universal inputs take 3 and 1 of the AI; the UIO take the other AI.
    expect(n.spare).toEqual({ DI: 0, DO: 8, AI: 0, AO: 4, UI: 0, UIO: 1 });
  });

  test("a power supply and an adapter have no channels, and a UIO module's power point isn't one", () => {
    const { p } = sheet();
    const ctrl = addController(p, "Controller");
    const psu = addModule(p, ctrl.id, { type: "psu" });
    expect(psu.points!.every((q) => !channelTypes(psu, q).length)).toBe(true);
    const ad = addModule(p, ctrl.id, { type: "adapter" });
    updatePlant(p, ad.id, { terminals: ["1", "2"], points: [{ name: "In", form: "dry-in", pins: ["1", "2"] }] });
    expect(channelTypes(ad, ad.points![0]!)).toEqual([]);
    const uio = addModule(p, ctrl.id, { type: "uio", channels: 2 });
    expect(channelTypes(uio, uio.points![0]!)).toEqual(["DI", "DO", "AI", "AO"]);
    updatePlant(p, uio.id, { terminals: [...uio.terminals, "P1", "P2"], points: [...uio.points!, { name: "Power", form: "supply-in", pins: ["P1", "P2"] }] });
    expect(channelTypes(uio, uio.points!.find((q) => q.name === "Power")!)).toEqual([]);
  });

  test("a channel's universal is kept by the file and by a module saved as a device", () => {
    const { p, host } = compact();
    const back = roundTrip(p).plant.find((x) => x.id === host.id)!;
    expect(back.points!.filter((q) => q.universal === "in").map((q) => q.name)).toEqual(["UI1", "UI2", "UI3", "UI4"]);
    const tpl = parseModuleTemplate(JSON.parse(JSON.stringify(moduleTemplate(host))))!;
    expect(tpl.points!.filter((q) => q.universal === "in")).toHaveLength(4);
  });
});

describe("v0.6 step 5: E15, a point reads as its plant's description, then its tag", () => {
  test("in every list a point or part is picked from: description, point, tag; no sheet note", () => {
    const { p, pg } = sheet();
    const fan = addPlant(p, "U1-28", "Fan", ["1", "2"], { points: [{ name: "Speed", form: "powered-in", pins: ["1", "2"] }] });
    const bare = addPlant(p, "U1-30", "", ["1", "2"], { points: [{ name: "Speed", form: "powered-in", pins: ["1", "2"] }] });
    const k = addElement(p, pg, "coil", [20, 40]);
    updateElement(p, pg, k.id, { tag: "K2-25", label: "Fan Run" });
    const k2 = addElement(p, pg, "coil", [40, 40]);
    updateElement(p, pg, k2.id, { tag: "K2-27" });
    const ctrl = addController(p, "Controller");
    const di = addModule(p, ctrl.id, { type: "di", channels: 2 });
    updatePlant(p, di.id, { tag: "A3-23" });
    const names = things(p).map((t) => t.name);
    expect(names).toEqual(expect.arrayContaining(["Fan Speed (U1-28)", "U1-30 Speed", "Fan Run (K2-25)", "K2-27", "A3-23:DI2"]));
    expect(pointName(p, fan, fan.points![0]!)).toBe("Fan Speed (U1-28)");
    expect(pointName(p, bare, bare.points![0]!)).toBe("U1-30 Speed");
    // Simulate names it the same way.
    expect(compile(p).names.get(pointRef(fan.id, "Speed"))).toBe("Fan Speed (U1-28)");
  });

  test("an interlock and Check's findings name points the same way", () => {
    const { p } = sheet();
    const pump = addPlant(p, "U1-21", "Condense pump", ["1", "2", "3", "4"], { points: [{ name: "Run", form: "dry-in", pins: ["1", "2"] }, { name: "Safety Switch", form: "contact", pins: ["3", "4"] }] });
    const il = addInterlock(p, pump.id, "Run", { ref: pointRef(pump.id, "Safety Switch"), on: false });
    expect(describeInterlock(p, pump, il)).toBe("Condense pump Run (U1-21) never on while Condense pump Safety Switch (U1-21) off");
    const c = addController(p, "Controller");
    // While no point is on a channel yet, they're one line (v0.9 E298); once one is, each is named.
    expect(designChecks(p).filter((f) => f.suggest).map((f) => f.message)).toEqual(["2 points have no channel yet"]);
    const di = addModule(p, c.id, { type: "di", channels: 4 });
    allocate(p, pump.id, "Safety Switch", { module: di.id, point: di.points![0]!.name });
    const msgs = designChecks(p).map((f) => f.message);
    expect(msgs).toContain("Condense pump Run (U1-21) goes to a channel and has none");
  });
});

describe("v0.6 step 5: E41, signals and protocols from lists, and checked", () => {
  test("a point's signal is a fixed list for its form; the analogue lists go by the controller's side", () => {
    const { p } = sheet();
    const dev = addPlant(p, "U1", "Device", [], {
      points: (["contact", "dry-in", "powered-in", "powered-out", "analogue-out", "analogue-in", "supply-in", "comms"] as PointForm[]).map((form) => ({ name: form, form, pins: [] })),
    });
    const sigs = (f: string) => signalsFor(dev, dev.points!.find((q) => q.name === f)!);
    expect(sigs("contact")).toEqual(["Volt-free"]);
    expect(sigs("dry-in")).toEqual(["Volt-free"]);
    // By family since v0.9 E61, each group ending with its Other.
    expect(sigs("powered-in")).toEqual(["12 V DC", "24 V DC", "48 V DC", "Other DC", "24 V AC", "110 V AC", "230 V AC", "Other AC"]);
    // A plant's analogue output is what the controller reads: a sensor's PT100 or NTC, a potentiometer (v0.9 E61).
    // The resistance curves controllers read since v0.9 E313, RTDs then thermistors.
    expect(sigs("analogue-out")).toEqual(["0–10 V", "2–10 V", "0–5 V", "Other voltage", "4–20 mA", "0–20 mA", "Other current", "PT100", "PT1000", "Ni1000", "Ni1000 TK5000", "NTC 10k", "NTC 20k", "10K3A1", "10K4A1", "20K6A1", "2.2K3A1", "3K3A1", "30K6A1", "50K6A1", "100K6A1", "Other resistance", "Potentiometer", "Other potentiometer"]);
    // Its analogue input is what the controller drives.
    expect(sigs("analogue-in")).toEqual(["0–10 V", "2–10 V", "Other voltage", "4–20 mA", "0–20 mA", "Other current", "PWM", "Other pulse"]);
    // A power point's voltage since v0.9 E611: a fixed list, never the project's supplies.
    expect(sigs("supply-in")).toEqual(["24 V DC", "24 V AC", "24 V AC/DC", "230 V AC", "400 V AC"]);
    expect(sigs("comms")).toEqual([]);
    // A controller's AI reads; its AO drives.
    const ctrl = addController(p, "Controller");
    const ai = addModule(p, ctrl.id, { type: "ai", channels: 1 });
    const ao = addModule(p, ctrl.id, { type: "ao", channels: 1 });
    expect(signalsFor(ai, ai.points![0]!)).toContain("PT1000");
    expect(signalsFor(ao, ao.points![0]!)).toContain("PWM");
    expect(signalsFor(ao, ao.points![0]!)).not.toContain("PT1000");
  });

  test("picked from the list, never typed; a form that hasn't it clears it; a file keeps only listed ones", () => {
    const { p } = sheet();
    const fan = addPlant(p, "SF1", "Fan", [], { points: [{ name: "Speed", form: "analogue-in", pins: [] }] });
    updateDesignPoint(p, fan.id, "Speed", { signal: "0–10 V" });
    expect(() => updateDesignPoint(p, fan.id, "Speed", { signal: "0-10V" })).toThrow(/0-10V isn't a signal for Speed: 0–10 V, 2–10 V/);
    expect(() => updateDesignPoint(p, fan.id, "Speed", { signal: "PT100" })).toThrow(/isn't a signal for Speed/);
    const raw = JSON.parse(JSON.stringify(p));
    raw.plant[0].points[0].signal = "0..10 VDC";
    expect(parseProject(raw).plant[0]!.points![0]!.signal).toBeUndefined();
    // A form with one signal is given it (v0.9 E61: a step left with one choice is set and skipped).
    updateDesignPoint(p, fan.id, "Speed", { form: "dry-in" });
    expect(fan.points![0]!.signal).toBe("Volt-free");
  });

  /** A fan's speed on its PCB's output, plant to plant. */
  function speed(pcbSignal: string, fanSignal: string) {
    const { p, pg } = sheet();
    const pcb = addPlant(p, "U1-42", "Fan PCB", ["CTRL", "COM"], { points: [{ name: "Signal", form: "analogue-out", pins: ["CTRL", "COM"], roles: { CTRL: "signal", COM: "return" } }] });
    const fan = addPlant(p, "U1-28", "Fan", ["Y", "0V"], { points: [{ name: "Speed", form: "analogue-in", pins: ["Y", "0V"], roles: { Y: "signal", "0V": "return" } }] });
    updateDesignPoint(p, pcb.id, "Signal", { signal: pcbSignal });
    updateDesignPoint(p, fan.id, "Speed", { signal: fanSignal });
    const a = placePlantView(p, pg, pcb.id, [30, 70]);
    const b = placePlantView(p, pg, fan.id, [90, 70]);
    connect(p, pg, [a.id, "CTRL"], [b.id, "Y"]);
    connect(p, pg, [a.id, "COM"], [b.id, "0V"]);
    return designChecks(p).map((f) => f.message).filter((m) => /takes|driven/.test(m));
  }

  test("Check compares the two ends of a signal: said only when they differ", () => {
    expect(speed("0–10 V", "0–10 V")).toEqual([]);
    expect(speed("0–10 V", "4–20 mA")).toEqual(["Fan Speed (U1-28) takes 4–20 mA; it's driven by Fan PCB Signal (U1-42), 0–10 V"]);
  });

  test("a plant on a network whose protocol differs is a warning; Other compares by what's typed", () => {
    const { p } = sheet();
    const net = addNetwork(p, "bus", "BACnet MS/TP");
    const meter = addPlant(p, "M1", "Meter", [], {});
    setPlantDesign(p, meter.id, { connects: "comms", protocol: "Modbus RTU" });
    putOnNetwork(p, [meter.id], net.id);
    const msgs = () => designChecks(p).map((f) => f.message).filter((m) => /talks/.test(m));
    expect(msgs()).toEqual(["M1 talks Modbus RTU; it's on Bus 1, BACnet MS/TP"]);
    updateNetwork(p, net.id, { protocol: "Acme Bus" });
    setPlantDesign(p, meter.id, { protocol: "Acme Bus" });
    expect(msgs()).toEqual([]);
    expect(PROTOCOLS).toEqual(["BACnet/IP", "BACnet MS/TP", "Modbus TCP", "Modbus RTU", "M-Bus", "KNX", "DALI", "LonWorks", "OPC UA", "MQTT"]);
  });
});
