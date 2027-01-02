/**
 * v0.9 E797 (ruled 30 Dec 2026, 19:30 to 19:52): *What kind* and *Signal* are one column, *Signal*: how a point's carried,
 * by its IO type. The ranges and curves went; what's typed is read for what it is.
 */
import { matchFile, signalAsRead } from "./importmatch";
import { describe, expect, test } from "bun:test";
import { addController, addModule } from "./controllers";
import { addDesignPlant, addDesignPoint, channelRefuses, goesTo, signalSaid, updateDesignPoint } from "./design";
import { layoutOf, linesOfMatched, reviewSheet } from "./gridsheet";
import { analogueSignal, heldSignal, readSignal, SIGNALS } from "./iotype";
import { newProject, type IoPoint, type Project } from "./model";
import { updatePlant, updatePoint } from "./ops";
import { PLANT_COLS, cellOf, optionsOf, setCell, type PCol, type PRow } from "./plantgrid";
import { pointsSchedule } from "./schedules";
import { parseProject } from "./validate";

function one(type: string) {
  const p: Project = newProject("t");
  const it = addDesignPlant(p, "");
  updatePlant(p, it.id, { tag: "TT-01" });
  const name = addDesignPoint(p, it.id).name;
  const row: PRow = { id: "", plant: it.id, point: name, first: true };
  const set = (c: PCol, v: string) => setCell(p, row, c, v);
  const q = () => p.plant.find((x) => x.id === it.id)!.points![0]!;
  const said = () => cellOf(p, row, "signal");
  set("type", type);
  return { p, it, row, set, q, said, opts: () => optionsOf(p, row, "signal") };
}

describe("v0.9 E797: one column, Signal", () => {
  test("no *What kind*; each IO type's own few, a digital output's Relay by itself", () => {
    expect(PLANT_COLS.map((c) => c.label)).not.toContain("What kind");
    expect(one("AI").opts()).toEqual(["Voltage", "Current", "Resistance"]);
    expect(one("AO").opts()).toEqual(["Voltage", "Current"]);
    // A low voltage of the plant's own, said so, since v0.9 E952.
    expect(one("DI").opts()).toEqual(["Volt-free", "Voltage", "Voltage, 230 V AC", "Pulse"]);
    const x = one("DO");
    expect(x.opts()).toEqual(["Relay", "Relay, 230 V AC"]);
    expect(x.said().text).toBe("Relay");
    expect(one("DI").said().text).toBe("Volt-free");
    expect(one("PWR").opts()).toEqual(expect.arrayContaining(["24 V AC in", "24 V AC out", "230 V AC in", "Through"]));
  });
  test("typed as anyone writes it, read for what it is; only what says nothing is flagged, and kept", () => {
    const ai = one("AI");
    for (const [typed, is] of [["10K3A1", "Resistance"], ["NTC 10k", "Resistance"], ["PT1000", "Resistance"], ["0-10V", "Voltage"], ["4–20 mA", "Current"], ["current", "Current"]] as const) {
      ai.set("signal", typed);
      expect(ai.said()).toMatchObject({ text: is });
      expect(ai.said().wrong).toBeUndefined();
    }
    ai.set("signal", "blue");
    expect(ai.said().text).toBe("blue");
    expect(ai.said().wrong?.says).toContain("blue isn't a signal for an AI");
    const di = one("DI");
    di.set("signal", "24 V AC");
    expect([di.q().form, di.said().text]).toEqual(["powered-out", "Voltage"]);
    di.set("signal", "VFC");
    expect([di.q().form, di.said().text]).toEqual(["contact", "Volt-free"]);
    const pw = one("PWR");
    pw.set("signal", "230vac out");
    expect([pw.q().form, pw.q().signal, pw.said().text]).toEqual(["supply-out", "230 V AC", "230 V AC out"]);
  });
  test("a digital output's terminals say which way it is, the others' roles with the one that's set", () => {
    const x = one("DO");
    x.set("terminals", "1=Input 2=Common");
    expect(x.q().form).toBe("dry-in");
    x.set("terminals", "A1=Signal A2=Return");
    expect([x.q().form, Object.values(x.q().roles ?? {}).join()]).toEqual(["powered-in", "signal,return"]);
    expect(x.said().text).toBe("Relay");
    updatePoint(x.p, x.it.id, x.q().name, { roles: { [x.q().pins[0]!]: "input" } });
    expect([x.q().form, Object.values(x.q().roles ?? {}).join()]).toEqual(["dry-in", "input,common"]);
  });
  test("an analogue point always goes straight to its channel", () => {
    const x = one("AI");
    updateDesignPoint(x.p, x.it.id, x.q().name, { goesTo: "relay" });
    expect(goesTo(x.q())).toBe("channel");
    const d = one("DI");
    updateDesignPoint(d.p, d.it.id, d.q().name, { goesTo: "relay" });
    expect(goesTo(d.q())).toBe("relay");
  });
  test("a channel that reads only voltages refuses a current, in those words", () => {
    const x = one("AI");
    x.set("signal", "4-20mA");
    const c = addController(x.p, "BMS");
    const m = addModule(x.p, c.id, { type: "uio", channels: 4 } as never);
    x.p.devices = [{ id: "d", name: "UIO", kind: "module", channelCaps: { all: { di: true, do: true, ai: ["Voltage"], ao: ["Voltage"], loop: false } } } as never];
    m.device = "d";
    expect(channelRefuses(x.p, m, m.points!.find((q) => q.universal ?? true)!, x.q())?.says).toMatch(/current/i);
  });
  test("a file holds the words themselves: a range or a curve, as an older one had, is nothing (R42)", () => {
    expect(heldSignal("analogue-out", "Resistance")).toBe("Resistance");
    expect([heldSignal("analogue-out", "10K3A1"), heldSignal("analogue-in", "0–10 V")]).toEqual(["", ""]);
    expect(heldSignal("contact", "Volt-free")).toBe("");
    expect(heldSignal("supply-in", "24 V AC")).toBe("24 V AC");
    expect(heldSignal("comms", "KNX")).toBe("KNX");
    const x = one("AI");
    Object.assign(x.q(), { signal: "NTC 10k", measures: "Temperature", sensorType: "10K3A1" });
    const back = parseProject(JSON.parse(JSON.stringify(x.p))).plant[0]!.points![0]! as IoPoint & Record<string, unknown>;
    expect([back.signal, back.measures, back.sensorType]).toEqual([undefined, undefined, undefined]);
  });
  test("every word offered is read as itself", () => {
    for (const [t, l] of Object.entries(SIGNALS)) for (const s of l) if (t !== "DO") expect(readSignal(t as "AI", s.value)).toMatchObject(t === "DI" ? { form: s.form, ...(s.value === "Pulse" ? { signal: "Pulse" } : {}) } : { signal: s.value });
    expect(analogueSignal("PWM", true)).toBeUndefined();
  });
  test("a pulse is a digital input's (ruled 21:50): a contact, counted, held so and let go", () => {
    const x = one("DI");
    x.set("signal", "pulse");
    expect([x.q().form, x.q().signal, x.said().text]).toEqual(["contact", "Pulse", "Pulse"]);
    expect(parseProject(JSON.parse(JSON.stringify(x.p))).plant[0]!.points![0]!.signal).toBe("Pulse");
    x.set("signal", "Volt-free");
    expect([x.q().form, x.q().signal, x.said().text]).toEqual(["contact", undefined, "Volt-free"]);
  });
  test("a pulse only ever goes straight to its channel (ruled 21:59); a contact and a voltage either way", () => {
    const x = one("DI");
    const via = () => (updateDesignPoint(x.p, x.it.id, x.q().name, { goesTo: "relay" }), goesTo(x.q()));
    expect(via()).toBe("relay");
    x.set("signal", "Voltage");
    expect(goesTo(x.q())).toBe("relay");
    x.set("signal", "Pulse");
    expect([goesTo(x.q()), x.q().goesTo, via(), x.q().goesTo]).toEqual(["channel", undefined, "channel", undefined]);
  });
});

describe("v0.9 E797: out to a sheet and back, and in the schedule", () => {
  test("an older sheet's two columns are read as the one; its own words come back the same", () => {
    const x = one("AI");
    x.set("signal", "Resistance");
    x.set("terminals", "T1=Signal T2=Return");
    const lay = layoutOf([["Tag", "Point", "IO type", "What kind", "Signal"], ["TT-01", x.q().name, "AI", "Resistance", "NTC 10k"], ["AHU-01", "Supply", "PWR", "Power input", "24 V AC"], ["EF-01", "Enable", "DO", "Volt-free", "Volt-free"]]);
    if (lay.kind !== "grid") throw new Error(lay.kind);
    expect(lay.lines.map((l) => l.cells.signal)).toEqual(["Resistance", "24 V AC in", "Volt-free"]);
    const r = reviewSheet(x.p, lay.lines).rows;
    expect(r.map((y) => [y.cells.tag, y.kind, y.cells.signal])).toEqual([["TT-01", "same", "Resistance"], ["AHU-01", "add", "24 V AC in"], ["EF-01", "add", "Relay"]]);
    expect(linesOfMatched([{ line: 2, cells: { tag: "A", type: "AI", signal: "0–10 V", point: "" } }])[0]!.cells).toEqual({ tag: "A", type: "AI", signal: "0–10 V" });
  });
  test("a list laid out its own way: its heading known, its words shown as they'll be read, one it can't read asked", () => {
    const m = matchFile(newProject("t"), "Ref,Point name,Type,Sensor / signal\nTT-9,Value,AI,10K3A1\nPT-9,Value,AI,wibble\nEF-9,Enable,DO,VFC\n");
    expect(m.cols.map((c) => c.field)).toEqual(["tag", "point", "type", "signal"]);
    expect(m.values.map((v) => [v.text, v.signal ?? "", !!v.ask])).toEqual([["10K3A1", "Resistance", false], ["wibble", "", true], ["VFC", "Relay", false]]);
    expect(signalAsRead(m, { type: "AI", signal: "10K3A1" })).toBe("Resistance");
  });
  test("the points schedule: IO type and Signal, no Form, Measures or Sensor type", () => {
    const x = one("AI");
    x.set("signal", "PT1000");
    const r = pointsSchedule(x.p)[0]!;
    expect([r.type, r.signal]).toEqual(["AI", "Resistance"]);
    expect(Object.keys(r)).not.toEqual(expect.arrayContaining(["measures"]));
    expect(signalSaid(x.p, x.p.plant[0]!, x.q())).toBe("Resistance");
  });
});
