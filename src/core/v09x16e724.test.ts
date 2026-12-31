import { describe, expect, test } from "bun:test";
import { addDesignPlant, addDesignPoint, deleteDesignPoint, setPlantDesign, updateDesignPoint } from "./design";
import { choiceSays } from "./choicesays";
import { newProject } from "./model";
import { addNetwork, putOnNetwork } from "./network";
import { deviceDiffs, updatePlant } from "./ops";
import { cellOf, optionsOf, rowsOfPlant, setCell, termSetsOf, type PRow } from "./plantgrid";
import { offPoint, pointTerm, setPointRole, theirs } from "./devicestand";
import { pointsSchedule } from "./schedules";

const made = () => {
  const p = newProject("t");
  const it = addDesignPlant(p, "");
  updatePlant(p, it.id, { tag: "EF-01" });
  return { p, it };
};
const row = (it: { id: string }, point?: string): PRow => ({ id: "", plant: it.id, ...(point ? { point } : {}), first: true });

describe("v0.9 E724: comms is an IO type, and how plant connects is what its points are", () => {
  test("a point set to COMMS is named for it, and puts its plant on comms", () => {
    const { p, it } = made();
    setCell(p, row(it), "type", "COMMS");
    expect(it.points!.map((q) => [q.name, q.form])).toEqual([["Comms", "comms"]]);
    expect(it.connects).toBe("comms");
    addDesignPoint(p, it.id, { name: "Enable", form: "dry-in" });
    expect(it.connects).toBe("both");
    updateDesignPoint(p, it.id, "Comms", { form: "contact" });
    expect(it.connects).toBeUndefined();
  });
  test("its signal is what it speaks and its network its own; an IO point's channel and network are the other way about", () => {
    const { p, it } = made();
    const lan = addNetwork(p, "lan", "BACnet/IP");
    addDesignPoint(p, it.id, { name: "Enable", form: "dry-in" });
    addDesignPoint(p, it.id, { name: "Comms", form: "comms" });
    setCell(p, row(it, "Comms"), "network", lan.name);
    expect([it.network, it.protocol]).toEqual([lan.id, "BACnet/IP"]);
    expect(cellOf(p, row(it, "Comms"), "signal").text).toBe("BACnet/IP");
    expect(cellOf(p, row(it, "Enable"), "network").text).toBe("");
    expect(optionsOf(p, row(it, "Enable"), "network")).toEqual([]);
    expect(optionsOf(p, row(it, "Comms"), "channel")).toEqual([]);
    setCell(p, row(it, "Enable"), "network", lan.name);
    expect(cellOf(p, row(it, "Enable"), "network").wrong?.says).toBe("only a comms point has a network");
  });
  test("taken off, its network goes with it", () => {
    const { p, it } = made();
    const lan = addNetwork(p, "lan", "BACnet/IP");
    putOnNetwork(p, [it.id], lan.id);
    expect(it.points!.map((q) => q.name)).toEqual(["Comms"]);
    deleteDesignPoint(p, it.id, "Comms");
    expect([it.connects, it.network, it.protocol]).toEqual([undefined, undefined, undefined]);
  });
  test("put on comms another way, it gets its point: the blank one it has, or one more", () => {
    const { p, it } = made();
    addDesignPoint(p, it.id);
    setPlantDesign(p, it.id, { connects: "comms", protocol: "Modbus RTU" });
    expect(it.points!.map((q) => [q.name, q.form])).toEqual([["Comms", "comms"]]);
    const b = addDesignPlant(p, "");
    addDesignPoint(p, b.id, { name: "Run", form: "contact" });
    setPlantDesign(p, b.id, { connects: "both" });
    expect(b.points!.map((q) => q.name)).toEqual(["Run", "Comms"]);
    expect(rowsOfPlant(b).length).toBe(2);
  });
  test("the points schedule has it as a point, with what it speaks", () => {
    const { p, it } = made();
    setCell(p, row(it), "type", "COMMS");
    setCell(p, row(it, "Comms"), "signal", "Modbus RTU");
    const r = pointsSchedule(p).find((x) => x.tag === "EF-01")!;
    expect([r.point, r.type, r.signal]).toEqual(["Comms", "COMMS", "Modbus RTU"]);
  });
});

describe("30 Dec 2026, 12:00: what differs from a device, in words", () => {
  test("each by the column it's in", () => {
    const { p, it } = made();
    updatePlant(p, it.id, { terminals: ["1", "2"], pins: { "1": { id: "T1" }, "2": { id: "T2" } }, points: [{ name: "Temp", form: "analogue-out", signal: "PT1000", pins: ["1", "2"], roles: { "1": "signal", "2": "return" } }] });
    const dev = { name: "Duct sensor", terminals: [{ n: "1", id: "T1" }, { n: "2", id: "T2" }, { n: "3", id: "FE" }], points: [{ name: "Temp", form: "analogue-out" as const, signal: "10K3A1", pins: ["1", "2", "3"], roles: { "1": "signal" as const, "2": "return" as const, "3": "fe" as const } }] };
    expect(deviceDiffs(it, dev)).toEqual([
      { col: "signal", point: "Temp", says: "Temp's signal: PT1000 here, 10K3A1 on Duct sensor" },
      { col: "terminals", point: "Temp", says: "Temp's terminals: T1=Signal T2=Return here, T1=Signal T2=Return FE=FE on Duct sensor" },
    ]);
  });
  test("a terminal on no point, by its place", () => {
    const { p, it } = made();
    updatePlant(p, it.id, { terminals: ["1", "2"], pins: { "1": { id: "A" }, "2": { id: "B" } } });
    expect(deviceDiffs(it, { name: "Box", terminals: [{ n: "1", id: "A" }, { n: "2", id: "C" }] })).toEqual([{ col: "terminals", says: "Terminal 2: 2 B here, 2 C on Box" }]);
    expect(deviceDiffs(it, { name: "Box", terminals: [{ n: "1", id: "A" }, { n: "2", id: "B" }] })).toEqual([]);
  });
});

describe("30 Dec 2026, 12:03: what each choice means", () => {
  test("an IO type, a signal, a protocol", () => {
    const { p } = made();
    expect(choiceSays(p, "type", "DI")).toBe("tells the controller on or off: running, a fault");
    expect(choiceSays(p, "signal", "Volt-free", { type: "DI" })).toBe("a contact, at the controller's own voltage");
    expect(choiceSays(p, "signal", "Modbus RTU", { type: "COMMS" })).toBe("RS-485");
    expect(choiceSays(p, "signal", "Volt-free")).toBeUndefined();
  });
});

describe("30 Dec 2026, 12:18: a common shared by its name, and each point's terminals kept together", () => {
  const valve = () => {
    const { p, it } = made();
    const r = (point?: string) => row(it, point);
    setCell(p, r(), "type", "PWR");
    setCell(p, r("Point 1"), "point", "Power");
    setCell(p, r("Power"), "signal", "24 V AC/DC");
    setCell(p, r("Power"), "terminals", "G=Line G0=Neutral");
    addDesignPoint(p, it.id, { name: "Position", form: "analogue-in", signal: "0–10 V" });
    addDesignPoint(p, it.id, { name: "Feedback", form: "analogue-out", signal: "0–10 V" });
    return { p, it, r };
  };
  const names = (it: { terminals: string[]; pins?: Record<string, { id?: string }> }) => it.terminals.map((t) => it.pins?.[t]?.id ?? t).join(" ");
  test("typed as another point's common, it's that one; G, G0, Y, X on its box", () => {
    const { p, it, r } = valve();
    expect(termSetsOf(p, it, it.points![1]!)[0]).toEqual({ text: "Sig=Signal G0=Return", says: "Power's G0, shared" });
    setCell(p, r("Position"), "terminals", "Y=Signal G0=Return");
    setCell(p, r("Feedback"), "terminals", "X=Signal G0");
    expect(names(it)).toBe("G G0 Y X");
    expect(it.points!.map((q) => q.pins.join())).toEqual(["1,2", "3,2", "4,2"]);
    // Its role not written: what a common is there.
    expect(it.points![2]!.roles).toEqual({ "4": "signal", "2": "return" });
  });
  test("one added to a point later goes by its others", () => {
    const { p, it, r } = valve();
    setCell(p, r("Position"), "terminals", "Y=Signal G0=Return");
    pointTerm(p, it.id, "Power", "E");
    expect(names(it)).toBe("G G0 E Y");
  });
  test("a volt-free contact's C is its own unless it's picked; taken off a point, a shared one stays on the other", () => {
    const { p, it } = made();
    addDesignPoint(p, it.id, { name: "Run", form: "contact" });
    addDesignPoint(p, it.id, { name: "Fault", form: "contact" });
    setCell(p, row(it, "Run"), "terminals", "C=Common NO=NO");
    setCell(p, row(it, "Fault"), "terminals", "C=Common NO=NO");
    expect(it.terminals.length).toBe(4);
    offPoint(p, it.id, "Fault", "3");
    expect(it.terminals.length).toBe(3);
    expect(pointTerm(p, it.id, "Fault", theirs("C", "Run"))).toBe("1");
    expect(it.points![1]!.roles?.["1"]).toBe("common");
    offPoint(p, it.id, "Fault", "1");
    expect([it.terminals.includes("1"), it.points![0]!.pins.includes("1")]).toEqual([true, true]);
  });
  test("a role at its most is moved, never on two", () => {
    const { p, it, r } = valve();
    setPointRole(p, it.id, "Power", "2", "Neutral");
    setCell(p, r("Position"), "terminals", "Y=Signal M=Return");
    setPointRole(p, it.id, "Position", it.points![1]!.pins[1]!, "Signal");
    expect(Object.values(it.points![1]!.roles ?? {})).toEqual(["signal"]);
  });
});
