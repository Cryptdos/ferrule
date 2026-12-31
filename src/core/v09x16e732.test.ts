import { describe, expect, test } from "bun:test";
import { addDesignPlant, addDesignPoint, allocate, commsPoint, protocolOf } from "./design";
import { addController, addModule } from "./controllers";
import { newProject, type IoPoint } from "./model";
import { addElement, addProjectDevice, connect, deviceDiffs, heldByDevice, heldCol, placePlantView, setDevices, updatePlant, updateProjectDevice } from "./ops";
import { cellOf, protocolsBy, setCell, termSetsOf, type PCol } from "./plantgrid";
import { portNamed } from "./points";
import { parseProject } from "./validate";

const POINTS: IoPoint[] = [
  { name: "Power", form: "supply-in", pins: ["1", "2"], roles: { "1": "line", "2": "neutral" } },
  { name: "Position", form: "analogue-in", signal: "0–10 V", pins: ["3", "2"], roles: { "3": "signal", "2": "return" } },
];
const made = () => {
  const p = newProject("t");
  const d = addProjectDevice(p, { name: "Valve actuator", maker: "", part: "", kind: "plant", w: 1, h: 1, d: 0, terminals: [{ n: "1", id: "G" }, { n: "2", id: "G0" }, { n: "3", id: "Y" }], points: POINTS } as never);
  const plant = ["CV-01", "CV-02"].map((tag) => {
    const it = addDesignPlant(p, "");
    updatePlant(p, it.id, { tag });
    setDevices(p, [`plant:${it.id}`], d.id);
    return it;
  });
  return { p, d, plant };
};
const at = (plant: string, point: string) => ({ id: "", plant, point, first: false });

describe("v0.9 E732: a device's plant follows it, its points and terminals the device's to change", () => {
  test("what's its device's: IO type, signal and terminals; a point's name, channel and network its own", () => {
    const { p, plant } = made();
    const h = heldByDevice(p, plant[0]);
    expect(h).toMatchObject({ points: true });
    expect((["type", "signal", "terminals"] as PCol[]).map((c) => heldCol(h, c))).toEqual([true, true, true]);
    expect((["point", "channel", "network", "tag", "device"] as PCol[]).map((c) => heldCol(h, c))).toEqual([false, false, false, false, false]);
    // Dropped, it keeps what it had, its own to change.
    setDevices(p, [`plant:${plant[0]!.id}`], null);
    expect(heldByDevice(p, plant[0])).toBeUndefined();
    expect(plant[0]!.points!.map((q) => q.name)).toEqual(["Power", "Position"]);
  });
  test("a terminal renamed, a role and a signal changed on the device are its plant's at once", () => {
    const { p, d, plant } = made();
    updateProjectDevice(p, d.id, { terminals: [{ n: "1", id: "24V" }, { n: "2", id: "0V" }, { n: "3", id: "Y" }], points: [POINTS[0]!, { ...POINTS[1]!, signal: "Current" }] });
    for (const it of plant) {
      expect(it.pins).toMatchObject({ "1": { id: "24V" }, "2": { id: "0V" } });
      expect(it.points![1]!.signal).toBe("Current");
    }
  });
  test("a point renamed keeps the plant's own name for it; one with the device's takes the new", () => {
    const { p, d, plant } = made();
    setCell(p, at(plant[0]!.id, "Position"), "point", "Valve position");
    updateProjectDevice(p, d.id, { points: [POINTS[0]!, { ...POINTS[1]!, name: "Drive" }] }, { from: "Position", to: "Drive" });
    expect(plant[0]!.points![1]).toMatchObject({ name: "Valve position", of: "Drive" });
    expect(plant[1]!.points![1]!.name).toBe("Drive");
  });
  test("a point taken off the device comes off its plant, its channel free again; one added goes on plant that had them all", () => {
    const { p, d, plant } = made();
    const c = addController(p, "Panel controller");
    const m = addModule(p, c.id, { type: "uio", channels: 4 } as never);
    allocate(p, plant[0]!.id, "Position", { module: m.id, point: m.points![0]!.name });
    const did = updateProjectDevice(p, d.id, { terminals: d.terminals!.slice(0, 2), points: [POINTS[0]!] });
    expect(did).toEqual({ plant: 2, gone: ["Position"], freed: 1 });
    expect(plant.map((x) => x.points!.map((q) => q.name))).toEqual([["Power"], ["Power"]]);
    updateProjectDevice(p, d.id, { points: [POINTS[0]!, { name: "Comms", form: "comms", pins: [] }] });
    expect(plant.map((x) => x.points!.map((q) => q.name))).toEqual([["Power", "Comms"], ["Power", "Comms"]]);
  });
  test("a terminal that's wired is never taken away: it says where, and nothing changes", () => {
    const { p, d, plant } = made();
    const page = p.pages[0]!;
    const el = placePlantView(p, page.id, plant[0]!.id, [20, 40]);
    const t = addElement(p, page.id, "terminal", [24, 20]);
    connect(p, page.id, [el.id, "3"] as never, [t.id, "2"] as never);
    const was = JSON.stringify(plant.map((x) => [x.terminals, x.points]));
    expect(() => updateProjectDevice(p, d.id, { terminals: d.terminals!.slice(0, 2), points: [POINTS[0]!] })).toThrow(/^CV-01's Y is wired on sheet 1: /);
    expect(JSON.stringify(plant.map((x) => [x.terminals, x.points]))).toBe(was);
  });
  test("a point it's named otherwise is still its device's; one the device hasn't got isn't made on it", () => {
    const { p, plant } = made();
    const it = plant[0]!;
    setCell(p, at(it.id, "Position"), "point", "Valve position");
    expect(it.points![1]!.of).toBe("Position");
    setCell(p, at(it.id, "Valve position"), "point", "Position");
    expect(it.points![1]!.of).toBeUndefined();
    const name = addDesignPoint(p, it.id).name;
    expect(() => setCell(p, at(it.id, name), "point", "Fault")).toThrow("Valve actuator has no Fault: add it to the device, or drop the device here");
    expect(() => setCell(p, at(it.id, name), "type", "DI")).toThrow("Its points are Valve actuator's");
  });
});

describe("v0.9 E733: a comms point's terminals by what it speaks", () => {
  const one = () => {
    const p = newProject("t");
    const it = addDesignPlant(p, "");
    updatePlant(p, it.id, { tag: "MB-01" });
    addDesignPoint(p, it.id, { name: "Comms" });
    setCell(p, at(it.id, "Comms"), "type", "COMMS");
    return { p, it, q: () => it.points!.find((x) => x.form === "comms")!, set: (v: string) => setCell(p, at(it.id, "Comms"), "signal", v), terms: () => cellOf(p, at(it.id, "Comms"), "terminals").text };
  };
  test("listed a LAN's first, then a bus's, then a lead's", () => {
    const l = protocolsBy();
    expect(l.slice(0, 4).sort()).toEqual(["BACnet/IP", "MQTT", "Modbus TCP", "OPC UA"].sort());
    expect(l[l.length - 1]).toBe("USB");
  });
  test("a LAN's is given an Ethernet port, drawn as one; changed to a bus, it goes, and RS-485's sets are offered", () => {
    const { p, it, q, set, terms } = one();
    set("BACnet/IP");
    expect(terms()).toBe("ETH");
    expect(it.pins![q().pins[0]!]!.shownAs).toBe("ethernet");
    expect(termSetsOf(p, it, q()).map((x) => x.text)).toEqual(["ETH", "ETH1 ETH2"]);
    set("BACnet MS/TP");
    expect(terms()).toBe("");
    expect(termSetsOf(p, it, q()).map((x) => x.text)).toEqual(["A- B+", "A- B+ 0V", "A- B+ 0V SCN"]);
    setCell(p, at(it.id, "Comms"), "terminals", "A- B+ 0V SCN");
    set("Modbus RTU");
    expect(terms()).toBe("A- B+ 0V SCN");
    set("USB");
    expect(terms()).toBe("");
    setCell(p, at(it.id, "Comms"), "terminals", "USB-B");
    set("Modbus RTU");
    expect(terms()).toBe("");
    setCell(p, at(it.id, "Comms"), "terminals", "A- B+");
    // Back on a LAN, the usual set gives way to the port; terminals named by hand don't.
    set("Modbus TCP");
    expect(terms()).toBe("ETH");
    set("Modbus RTU");
    setCell(p, at(it.id, "Comms"), "terminals", "D0 D1");
    set("Modbus TCP");
    expect(terms()).toBe("D0 D1");
  });
  test("USB is a lead: its ports to pick from, on no network, beside an IP point on the same plant", () => {
    const { p, it, set } = one();
    set("BACnet/IP");
    addDesignPoint(p, it.id, { name: "Set-up" });
    setCell(p, at(it.id, "Set-up"), "type", "COMMS");
    setCell(p, at(it.id, "Set-up"), "signal", "USB");
    const usb = it.points!.find((x) => x.name === "Set-up")!;
    expect(termSetsOf(p, it, usb).map((x) => x.text)).toEqual(["USB-A", "USB-B", "USB-MICRO-B", "USB-C"]);
    setCell(p, at(it.id, "Set-up"), "terminals", "USB-C");
    expect(it.pins![it.points!.find((x) => x.name === "Set-up")!.pins[0]!]!.shownAs).toBe("usb-c");
    expect(it.points!.map((x) => protocolOf(it, x))).toEqual(["BACnet/IP", "USB"]);
    expect([commsPoint(it)?.name, it.protocol]).toEqual(["Comms", "BACnet/IP"]);
    // Kept in a file, each as it is: the plant's own in the one place.
    const back = parseProject(JSON.parse(JSON.stringify(p))).plant.find((x) => x.id === it.id)!;
    expect(back.points!.map((x) => protocolOf(back, x))).toEqual(["BACnet/IP", "USB"]);
    expect(back.points!.map((x) => x.signal)).toEqual([undefined, "USB"]);
    // The IP one gone, it's on no network by its USB.
    set("USB");
    expect([commsPoint(it), it.protocol, it.connects]).toEqual([undefined, undefined, undefined]);
  });
  test("a device's says what it speaks where it does: its plant takes it, and it's the device's to change; left open, the plant's own", () => {
    const p = newProject("t");
    const d = addProjectDevice(p, { name: "Meter", maker: "", part: "", kind: "plant", w: 1, h: 1, d: 0, terminals: [{ n: "1", id: "A-" }, { n: "2", id: "B+" }], points: [{ name: "Comms", form: "comms", signal: "Modbus RTU", pins: ["1", "2"] }] } as never);
    const it = addDesignPlant(p, "");
    setDevices(p, [`plant:${it.id}`], d.id);
    expect([it.protocol, it.points![0]!.signal]).toEqual(["Modbus RTU", undefined]);
    expect(heldCol(heldByDevice(p, it), "signal", it.points![0])).toBe(true);
    expect(deviceDiffs(it, d)).toEqual([]);
    updateProjectDevice(p, d.id, { points: [{ name: "Comms", form: "comms", pins: ["1", "2"] }] });
    expect(heldCol(heldByDevice(p, it), "signal", it.points![0])).toBe(false);
    setCell(p, at(it.id, "Comms"), "signal", "BACnet MS/TP");
    expect([it.protocol, deviceDiffs(it, d)]).toEqual(["BACnet MS/TP", []]);
  });
  test("a port by its name", () => {
    expect(["ETH", "eth2", "RJ45", "USB-A", "USB MICRO-B 1", "USB", "A-", "ETHOS"].map(portNamed)).toEqual(["ethernet", "ethernet", "ethernet", "usb-a", "usb-micro-b", undefined, undefined, undefined]);
  });
});
