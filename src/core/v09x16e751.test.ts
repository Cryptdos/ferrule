/** v0.9 E751 and E752 (ruled 30 Dec 2026, 14:20 to 14:22): what a host has, set as counts; its ports; nothing spare on power; modules one height. */
import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { addController, addModule, addModuleFromDevice, saveModuleDevice } from "./controllers";
import { newProject, type PlantItem, type Project } from "./model";
import { addNetwork, leavesFromOptions, setLeavesFrom, updateNetwork } from "./network";
import { addPage, addPlant, placePlantView, terminalsLine, updatePlant, updatePoint } from "./ops";
import { deleteTerms, setTerm } from "./devicestand";
import { deleteTerminals, nameAfter, namePorts, namedAsPorts, nameTerminal, plainPorts, portsOf, powerText, setModulePower, setPortTerms, setPorts, setSockets } from "./moduleports";
import { localGeometry, viewLayout } from "./symbols";
import { elementTexts } from "./tags";
import { parseProject } from "./validate";

const names = (it: PlantItem) => it.terminals.map((t) => it.pins?.[t]?.id ?? t).join(" ");
const points = (it: PlantItem) => (it.points ?? []).map((q) => `${q.name}:${q.pins.length}`).join(" ");
function host(): { p: Project; h: PlantItem } {
  const p = newProject("t");
  const c = addController(p, "Panel controller");
  return { p, h: addModule(p, c.id, { type: "host" }) };
}
/** One typed a terminal at a time, as it was: its Ethernet ports terminals, two of them on no point. */
function typed(): { p: Project; h: PlantItem } {
  const { p, h } = host();
  const ids = ["=/~", "0v", "⊥", "A-", "B+", "GND", "A-", "B+", "GND", "A-", "B+", "GND", "eth0", "eth1", "eth2"];
  const t = ids.map((_, i) => String(i + 1));
  const on = (name: string, form: never, from: number, n: number, roles?: Record<string, never>) => ({ name, form, pins: t.slice(from, from + n), ...(roles ? { roles } : {}) });
  updatePlant(p, h.id, {
    terminals: t, pins: Object.fromEntries(ids.map((id, i) => [t[i]!, { id }])),
    points: [on("Power", "supply-in" as never, 0, 3, { 1: "+v", 2: "0v", 3: "earth" } as never), on("RS485 1", "comms" as never, 3, 3), on("RS485 2", "comms" as never, 6, 3), on("RS485 3", "comms" as never, 9, 3), on("Ethernet", "comms" as never, 12, 1)],
  });
  return { p, h };
}

describe("what a host has, as counts", () => {
  test("three Ethernet, three RS-485 and its power, from nothing", () => {
    const { p, h } = host();
    setModulePower(p, h.id, "in", "=/~ 0v ⊥");
    setPorts(p, h.id, "rs485", 3);
    setPorts(p, h.id, "ethernet", 3);
    expect(names(h)).toBe("=/~ 0v ⊥ A- B+ GND A- B+ GND A- B+ GND eth0 eth1 eth2");
    expect(points(h)).toBe("Power:3 RS485 1:3 RS485 2:3 RS485 3:3 eth0:1 eth1:1 eth2:1");
    expect(Object.values(h.points![0]!.roles!)).toEqual(["+v", "0v", "earth"]);
    expect(h.terminals.slice(12)).toEqual(["~eth0", "~eth1", "~eth2"]);
    expect(h.pins!["~eth1"]).toEqual({ id: "eth1", group: "eth1", shownAs: "ethernet" });
    expect(powerText(h, "in")).toBe("=/~ 0v ⊥");
  });
  test("fewer takes the last off, more goes after its own kind", () => {
    const { p, h } = host();
    setPorts(p, h.id, "rs485", 2);
    setPorts(p, h.id, "usb", 1);
    setPorts(p, h.id, "rs485", 3);
    expect(points(h)).toBe("RS485 1:3 RS485 2:3 RS485 3:3 USB1:1");
    expect(names(h)).toBe("A- B+ GND A- B+ GND A- B+ GND USB1");
    setPorts(p, h.id, "rs485", 1);
    expect(points(h)).toBe("RS485 1:3 USB1:1");
    expect(h.terminals).toEqual(["1", "2", "3", "~USB1"]);
  });
  test("the first's name is counted on from; each one's terminals set at once", () => {
    const { p, h } = host();
    setPorts(p, h.id, "ethernet", 2, { first: "LAN1" });
    expect(points(h)).toBe("LAN1:1 LAN2:1");
    namePorts(p, h.id, "ethernet", "eth0");
    expect([points(h), h.terminals.join(" ")]).toEqual(["eth0:1 eth1:1", "~eth0 ~eth1"]);
    setPorts(p, h.id, "rs485", 2, { first: "COM A", terms: "A- B+" });
    expect(points(h)).toBe("eth0:1 eth1:1 COM A:2 COM B:2");
    setPortTerms(p, h.id, "rs485", "A- B+ 0V SCN");
    expect(names(h)).toBe("eth0 eth1 A- B+ 0V SCN A- B+ 0V SCN");
    expect(["eth9", "RS485 1", "COM A", "PRIMARY", "P01"].map(nameAfter)).toEqual(["eth10", "RS485 2", "COM B", "PRIMARY 2", "P02"]);
    setPorts(p, h.id, "usb", 1);
    setSockets(p, h.id, "usb", "usb-c");
    expect(h.pins!["~USB1"]!.shownAs).toBe("usb-c");
  });
  test("the power taken off, and a set picked over one typed keeps the terminals it has", () => {
    const { p, h } = host();
    setModulePower(p, h.id, "in", "+V 0V");
    setModulePower(p, h.id, "in", "G G0 ⏚");
    expect([names(h), h.terminals.join(), JSON.stringify(h.points![0]!.roles)]).toEqual(["G G0 ⏚", "1,2,3", '{"1":"line","2":"neutral","3":"earth"}']);
    setModulePower(p, h.id, "in", "");
    expect([h.terminals.length, h.points?.length ?? 0]).toEqual([0, 0]);
  });
});

describe("one typed a terminal at a time", () => {
  test("those named as ports are said, and made ports: each a point of its own, its wires with it", () => {
    const { p, h } = typed();
    expect(namedAsPorts(h).map((x) => x.name)).toEqual(["eth0", "eth1", "eth2"]);
    expect(portsOf(h).map((x) => x.sort)).toEqual(["rs485", "rs485", "rs485", "ethernet", "ethernet", "ethernet"]);
    const pg = addPage(p, "A");
    const v = placePlantView(p, pg.id, h.id, [10, 30]);
    plainPorts(p, h.id);
    expect(points(h)).toBe("Power:3 RS485 1:3 RS485 2:3 RS485 3:3 eth0:1 eth1:1 eth2:1");
    expect(namedAsPorts(h)).toEqual([]);
    expect(String(v.params.show).split(",").slice(-3)).toEqual(["~eth0", "~eth1", "~eth2"]);
    // Headed once by what they are.
    expect(viewLayout(v).groups.map((g) => g.name)).toEqual(["POWER", "RS485 1", "RS485 2", "RS485 3", "ETHERNET"]);
  });
  test("a terminal named as a port is one at once; renamed, its point goes with it", () => {
    const { p, h } = host();
    setPorts(p, h.id, "rs485", 1);
    updatePlant(p, h.id, { terminals: [...h.terminals, "4"] });
    const k = nameTerminal(p, h.id, "4", "eth0");
    expect([k, points(h), h.pins![k]!.shownAs]).toEqual(["~eth0", "RS485 1:3 eth0:1", "ethernet"]);
    expect(setTerm(p, k, "name", "LAN 1", h.id)).toBe("~LAN1");
    expect(points(h)).toBe("RS485 1:3 LAN 1:1");
  });
  test("shown as a terminal again it's one, by hand, and stays so", () => {
    const { p, h } = host();
    setPorts(p, h.id, "ethernet", 1);
    const k = setTerm(p, "~eth0", "shown", "Terminal", h.id);
    expect([h.terminals.join(), h.pins![k]!.shownAs]).toEqual(["1", undefined]);
    const again = parseProject(JSON.parse(JSON.stringify(p)));
    expect(again.plant.find((x) => x.id === h.id)!.pins!["1"]!.shownAs).toBeUndefined();
  });
  test("rows deleted in its grid go, a point with none left too", () => {
    const { p, h } = typed();
    deleteTerms(p, ["10", "11", "12"], h.id);
    expect(points(h)).toBe("Power:3 RS485 1:3 RS485 2:3 Ethernet:1");
    expect(h.terminals.length).toBe(12);
  });
});

describe("a module's comms point is a port", () => {
  test("a bus and a LAN can leave it with nothing ticked, counted as they are", () => {
    const { p, h } = host();
    setPorts(p, h.id, "rs485", 3);
    setPorts(p, h.id, "ethernet", 3);
    const bus = addNetwork(p, "bus");
    const lan = addNetwork(p, "lan");
    expect(leavesFromOptions(p, bus)[0]!.label).toContain("3 of 3 serial free");
    expect(leavesFromOptions(p, lan)[0]!.label).toContain("3 of 3 Ethernet free");
    setLeavesFrom(p, bus.id, "ctrl");
    expect(bus.port).toEqual({ plant: h.id, group: "RS485 1" });
    expect(() => setPorts(p, h.id, "rs485", 0)).toThrow("Bus 1 leaves RS485 1");
    expect(() => deleteTerminals(p, h.id, ["1", "2", "3"])).toThrow("Bus 1 leaves RS485 1");
    updatePoint(p, h.id, "RS485 1", { name: "COM A" });
    expect([bus.port, h.pins!["1"]!.group]).toEqual([{ plant: h.id, group: "COM A" }, "COM A"]);
  });
  test("a file that had none marked has them on opening", () => {
    const { p, h } = typed();
    const raw = JSON.parse(JSON.stringify(p)) as Project;
    for (const x of Object.values(raw.plant.find((y) => y.id === h.id)!.pins!)) (delete x.port, delete x.group);
    const again = parseProject(raw).plant.find((x) => x.id === h.id)!;
    expect(again.pins!["4"]).toEqual({ id: "A-", group: "RS485 1", port: true });
  });
});

describe("what's under a module's terminals", () => {
  test("power is never spare; a port is till a network leaves it, then says which", () => {
    const { p, h } = host();
    setModulePower(p, h.id, "in", "+V 0V ⏚");
    setPorts(p, h.id, "rs485", 2);
    setPorts(p, h.id, "ethernet", 2);
    const pg = addPage(p, "A");
    const v = placePlantView(p, pg.id, h.id, [10, 30]);
    const under = () => localGeometry(v, elementTexts(v, p)).prims.flatMap((x) => (x.t === "text" && x.vertical ? [x.text] : []));
    expect(elementTexts(v, p).spare).toEqual(["RS485 1", "RS485 2", "eth0", "eth1"]);
    expect(under()).toEqual(["SPARE", "SPARE", "SPARE", "SPARE"]);
    const bus = addNetwork(p, "bus");
    updateNetwork(p, bus.id, { name: "Meters", port: { plant: h.id, group: "RS485 2" } });
    updatePlant(p, h.id, {});
    expect(under().sort()).toEqual(["METERS", "SPARE", "SPARE", "SPARE"]);
  });
});

describe("a controller's modules are one height", () => {
  test("a host with its numbers hidden as tall as an IO module, its terminals where they were", () => {
    const { p, h } = host();
    const c = p.controllers![0]!;
    const di = addModule(p, c.id, { type: "di", channels: 16 });
    setModulePower(p, h.id, "in", "+V 0V ⏚");
    setPorts(p, h.id, "rs485", 3);
    setPorts(p, h.id, "ethernet", 3);
    updatePlant(p, h.id, { hideNumbers: true });
    const pg = addPage(p, "A");
    const a = placePlantView(p, pg.id, h.id, [10, 30]);
    const alone = viewLayout(a);
    const b = placePlantView(p, addPage(p, "B").id, di.id, [10, 30]);
    const [x, y] = [viewLayout(a), viewLayout(b)];
    expect(x.h).toBe(y.h);
    expect(x.h).toBeGreaterThan(alone.h);
    expect([x.bottom, x.terms.map((t) => t.at)]).toEqual([alone.bottom, alone.terms.map((t) => t.at)]);
    // The tallest gone, they're as tall as they need to be again.
    updatePlant(p, h.id, { hideNumbers: false });
    expect(viewLayout(a).h).toBe(viewLayout(b).h);
  });
});

describe("E751: a module kept as a device keeps what it has", () => {
  test("its sockets, serial ports and commons read again from the file, so it stands as its device and one added from it has them all", () => {
    const { project } = buildCp01(null);
    const h = project.plant.find((x) => x.module?.type === "host")!;
    h.pins![h.terminals[0]!]!.common = true;
    const kept = saveModuleDevice(project, h.id);
    const p = parseProject(JSON.parse(JSON.stringify(project)));
    const dev = p.devices!.find((d) => d.id === kept.id)!;
    expect(dev.module!.pins).toEqual(h.pins!);
    expect(terminalsLine(p, p.plant.find((x) => x.id === h.id)!)).toEqual({ said: `${h.terminals.length} · the same as its device's` });
    const added = addModuleFromDevice(p, p.controllers![0]!.id, dev);
    const has = (it: PlantItem) => portsOf(it).map((q) => [q.sort, q.name]);
    expect(has(h).length).toBeGreaterThan(2);
    expect(has(added)).toEqual(has(h));
  });
});
