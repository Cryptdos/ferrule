// v0.9 E669 (ruled 28 Dec 2026, 23:58, as on the board): network equipment takes its interfaces from its device. A
// device holds them and says its kind; equipment given it takes them, edited in Devices alone, and is offered its own
// kind's devices. Equipment with no device keeps its own.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject, type NetPort } from "./model";
import { parseProject } from "./validate";
import { parseDeviceEntry, parseProjectDevices } from "./devices";
import { addProjectDevice, setDevices, syncFromLibrary, updateProjectDevice } from "./ops";
import { addDevicePorts, addEquipment, addEquipmentPorts, deviceFits, deviceKind, deviceOfItem, removeDevicePort, setDevicePorts, takesDevicePorts, updateDevicePort } from "./equipment";

const eth = (n: number): NetPort[] => Array.from({ length: n }, (_, i) => ({ key: `~P${i + 1}`, kind: "ethernet" as const, name: `ETH${i + 1}` }));
function rig() {
  const p = newProject("t");
  const sw = addEquipment(p, "switch");
  const dev = addProjectDevice(p, { name: "Network switch, eight ports", maker: "", part: "", kind: "netEquipment", w: 60, h: 90, d: 60 });
  return { p, sw, dev };
}

describe("v0.9 E669: a device holds its interfaces and its kind", () => {
  test("read from a file with network equipment's; another kind's dropped", () => {
    const ports = [...eth(2), { key: "~P3", kind: "fibre", name: "FX1", connector: "lc" }, { key: "~P4", kind: "rs485", name: "COM A" }];
    const [d] = parseProjectDevices([{ id: "d1", name: "Gateway", kind: "netEquipment", ports, equipKind: "converter" }]);
    expect(d!.ports!.map((x) => x.name)).toEqual(["ETH1", "ETH2", "FX1", "COM A"]);
    expect(d!.ports![2]!.connector).toBe("lc");
    expect(d!.equipKind).toBe("converter");
    const [r] = parseProjectDevices([{ id: "d2", name: "Relay", kind: "relay", ports, equipKind: "switch" }]);
    expect([r!.ports, r!.equipKind]).toEqual([undefined, undefined]);
    // The library's too: a library device is read as a project's is.
    expect(parseDeviceEntry({ name: "Switch", kind: "netEquipment", ports: eth(8), equipKind: "switch" }).ports).toHaveLength(8);
  });
  test("its kind as it says, else as its interfaces say; none, none known", () => {
    expect(deviceKind({ equipKind: "patch", ports: eth(8) })).toBe("patch");
    expect(deviceKind({ ports: eth(3) })).toBe("switch");
    expect(deviceKind({ ports: eth(2) })).toBe("converter");
    expect(deviceKind({ ports: [...eth(4), { key: "~P9", kind: "rs485", name: "COM A" }] })).toBe("converter");
    expect(deviceKind({})).toBeUndefined();
  });
  test("equipment is offered its own kind's devices, and one whose kind isn't known", () => {
    expect(deviceFits({ ports: eth(8) }, "switch")).toBe(true);
    expect(deviceFits({ ports: eth(8) }, "converter")).toBe(false);
    expect(deviceFits({ equipKind: "converter" }, "gateway")).toBe(true);
    expect(deviceFits({}, "patch")).toBe(true);
  });
  test("the file keeps them", () => {
    const { p, dev } = rig();
    setDevicePorts(p, dev.id, eth(8));
    updateProjectDevice(p, dev.id, { equipKind: "switch" });
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    const d = back.devices!.find((x) => x.id === dev.id)!;
    expect([d.ports!.length, d.equipKind]).toEqual([8, "switch"]);
  });
});

describe("v0.9 E669: equipment given it takes them", () => {
  test("given the device, it takes its interfaces, its terminals with them, what it had giving way", () => {
    const { p, sw, dev } = rig();
    addEquipmentPorts(p, sw.id, "ethernet", 5);
    setDevicePorts(p, dev.id, eth(8));
    setDevices(p, [`plant:${sw.id}`], dev.id);
    expect(sw.ports!.map((x) => x.name)).toEqual(["ETH1", "ETH2", "ETH3", "ETH4", "ETH5", "ETH6", "ETH7", "ETH8"]);
    expect(sw.terminals).toEqual(["1", "2", ...eth(8).map((x) => x.key)]);
    expect(takesDevicePorts(p, sw)).toBe(true);
    expect(deviceOfItem(p, sw)?.id).toBe(dev.id);
  });
  test("a change to the device's goes to everything given it; its kind's refused as a switch's", () => {
    const { p, sw, dev } = rig();
    const sw2 = addEquipment(p, "switch");
    setDevicePorts(p, dev.id, eth(4));
    setDevices(p, [`plant:${sw.id}`, `plant:${sw2.id}`], dev.id);
    addDevicePorts(p, dev.id, "fibre", 1);
    updateDevicePort(p, dev.id, "~P1", { powers: true });
    for (const it of [sw, sw2]) {
      expect(it.ports!.map((x) => x.name)).toEqual(["ETH1", "ETH2", "ETH3", "ETH4", "SFP1"]);
      // Powered over ETH1 (PoE): no + and − of its own.
      expect(it.terminals).not.toContain("1");
    }
    expect(() => addDevicePorts(p, dev.id, "rs485", 1)).toThrow("A switch's interfaces are Ethernet and fibre: COM A is RS-485, and Switch 1 is given it");
    removeDevicePort(p, dev.id, "~P5");
    expect(sw2.ports).toHaveLength(4);
  });
  test("a switch isn't given a device holding interfaces a switch hasn't", () => {
    const { p, sw, dev } = rig();
    setDevicePorts(p, dev.id, [...eth(1), { key: "~P2", kind: "rs485", name: "COM A" }]);
    expect(() => setDevices(p, [`plant:${sw.id}`], dev.id)).toThrow("Network switch, eight ports has COM A, RS-485: a switch's interfaces are Ethernet and fibre");
    expect(sw.device).toBeUndefined();
    // A converter takes them.
    const cv = addEquipment(p, "converter");
    setDevices(p, [`plant:${cv.id}`], dev.id);
    expect(cv.ports!.map((x) => x.kind)).toEqual(["ethernet", "rs485"]);
  });
  test("with no device, or one holding none, it keeps its own; cleared on the device, it keeps what it took", () => {
    const { p, sw, dev } = rig();
    addEquipmentPorts(p, sw.id, "ethernet", 5);
    setDevices(p, [`plant:${sw.id}`], dev.id);
    expect(sw.ports).toHaveLength(5);
    expect(takesDevicePorts(p, sw)).toBe(false);
    setDevicePorts(p, dev.id, eth(8));
    expect(sw.ports).toHaveLength(8);
    updateProjectDevice(p, dev.id, { ports: undefined });
    expect([dev.ports, sw.ports?.length]).toEqual([undefined, 8]);
  });
  test("a sync from the library brings its interfaces, and equipment given it takes them", () => {
    const { p, sw, dev } = rig();
    setDevices(p, [`plant:${sw.id}`], dev.id);
    syncFromLibrary(p, { ...parseDeviceEntry({ name: dev.name, kind: "netEquipment", ports: eth(6) }), id: "lib1", serial: dev.serial }, ["ports"]);
    expect([dev.ports?.length, sw.ports?.length]).toEqual([6, 6]);
  });
  test("made another kind of device, it holds none", () => {
    const { p, dev } = rig();
    setDevicePorts(p, dev.id, eth(2));
    updateProjectDevice(p, dev.id, { equipKind: "patch" });
    updateProjectDevice(p, dev.id, { kind: "plant" });
    expect([dev.ports, dev.equipKind]).toEqual([undefined, undefined]);
  });
});

describe("v0.9 E669: where it's seen", () => {
  const read = (f: string) => readFileSync(join(import.meta.dir, "../web/components", f), "utf8");
  test("Devices: a network equipment device's Kind and its interfaces, edited there", () => {
    const src = read("DeviceProps.svelte");
    expect(src).toMatch(/id: "equipKind",\s+category: c,\s+label: "Kind",/);
    expect(src).toContain('{ id: "ports", category: c, label: "Its interfaces"');
    expect(src).toContain("<DeviceInterfaces ports={dev.ports ?? []}");
  });
  test("the network side: its device's read only, with Open in Devices; its own kind's devices offered", () => {
    // In its Interfaces window (v0.9 E653), its device on its card (v0.9 E651) and in its Properties (v0.9 E652).
    const grid = read("IfaceGrid.svelte");
    expect(grid).toContain(">Open in Devices</button>");
    expect(grid).toContain("{#if !(item && deviceOfItem(editor.project, item)?.ports?.length)}");
    expect(read("NetProps.svelte")).toContain('shown: `${portsText(it) || "none yet"}${takesDevicePorts(project, it) ? " · its device\'s" : ""}`');
    expect(read("NetTopo.svelte")).toContain("eqDevices.filter((d) => d.id === n.item.device || deviceFits(d, n.item.equipment))");
  });
});
