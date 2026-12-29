// v0.9 E677 B (ruled 29 Dec 2026, 01:01, as on the board): which of a device's Ethernet ports can be bridged into one LAN
// (a built-in switch) and which stand alone, said with its interfaces; Check's two findings (things plugged straight into
// ports that can't be bridged, where a switch is wanted; a LAN of its own off a port that's bridged); devices daisy-chained
// through bridged ports, closed into a ring by RSTP, counted against the mosts their devices say; a set wired as a chain or
// a ring. Its A, a port's role in words against each interface, is the property window's (PR 11).
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject, type NetPort, type NetPortKind, type PinInfo, type PlantItem, type Project } from "./model";
import { addPlant, addProjectDevice, setDevices, updateProjectDevice } from "./ops";
import { addEquipment, setDevicePorts } from "./equipment";
import { updateNetwork } from "./network";
import { addNetSet } from "./runs";
import { setPlantDesign } from "./design";
import { checkProject } from "./checks";
import { deviceLinkNames } from "./devices";
import { parseProject } from "./validate";
import { addNetworkOff, addSiteNetwork, bridgeable, dropOn, dropRefusal, kindCounts, lanTree, plugNodeOf, plugOn, setPorts, type PlugNode } from "./nettopo";

const ports = (...specs: [NetPortKind, string[], Partial<NetPort>?][]): NetPort[] => {
  let k = 0;
  return specs.flatMap(([kind, names, extra]) => names.map((name) => ({ key: `~P${++k}`, kind, name, ...(extra ?? {}) })));
};
function equip(p: Project, kind: "switch" | "converter", name: string, list: NetPort[], more: Record<string, unknown> = {}): PlantItem {
  const it = addEquipment(p, kind);
  it.description = name;
  const d = addProjectDevice(p, { name, maker: "", part: "", w: 36, h: 90, d: 0, kind: "netEquipment" });
  setDevicePorts(p, d.id, list);
  updateProjectDevice(p, d.id, { equipKind: kind, ...more });
  setDevices(p, [`plant:${it.id}`], d.id);
  return it;
}
/** A device with Ethernet ports of its own, ETH 1 and on. */
function ipDevice(p: Project, tag: string, description: string, n: number, net?: string): PlantItem {
  const terminals = Array.from({ length: n }, (_, i) => `~ETH${i + 1}`);
  const pins: Record<string, PinInfo> = Object.fromEntries(terminals.map((t, i) => [t, { id: `ETH ${i + 1}`, group: `ETH ${i + 1}`, shownAs: "ethernet" as const }]));
  const it = addPlant(p, tag, description, terminals, { pins });
  setPlantDesign(p, it.id, { connects: "comms", protocol: "BACnet/IP", ...(net ? { network: net } : {}) });
  return it;
}
function rig() {
  const p = newProject("t");
  const site = addSiteNetwork(p);
  const floor = equip(p, "switch", "Floor switch", ports(["ethernet", Array.from({ length: 16 }, (_, i) => `ETH${i + 1}`)]), { ringMost: 50 });
  plugOn(p, site.id, floor.id);
  const egw = equip(p, "converter", "Energy gateway, four Ethernet", ports(["ethernet", ["ETH1", "ETH2", "ETH3", "ETH4"]]), { bridges: ["ETH2", "ETH3", "ETH4"] });
  plugOn(p, site.id, egw.id, floor.id);
  const md = ipDevice(p, "MD-01", "Meter display", 1, site.id);
  md.pluggedInto = egw.id;
  const meters = addNetworkOff(p, egw.id, "lan");
  updateNetwork(p, meters.id, { name: "Meter LAN", protocol: "Modbus TCP" });
  const rcDev = addProjectDevice(p, { name: "Room controller, IP, two Ethernet", maker: "", part: "", w: 90, h: 90, d: 0, kind: "plant" });
  updateProjectDevice(p, rcDev.id, { chainMost: 20 });
  const rcs = ["RC-01", "RC-02", "RC-03"].map((t, i) => ipDevice(p, t, `Room controller, level ${i + 1}`, 2, site.id));
  rcs[0]!.pluggedInto = floor.id;
  rcs[1]!.pluggedInto = rcs[0]!.id;
  rcs[2]!.pluggedInto = rcs[1]!.id;
  rcs[0]!.ringBack = true;
  setDevices(p, rcs.map((r) => `plant:${r.id}`), rcDev.id);
  return { p, site, floor, egw, md, meters, rcs, rcDev };
}
const boxOf = (ks: PlugNode[], id: string): (PlugNode & { kind: "box" }) | undefined => {
  for (const k of ks) {
    if (k.kind !== "box") continue;
    if (k.item.id === id) return k;
    const f = boxOf(k.kids, id);
    if (f) return f;
  }
  return undefined;
};

describe("v0.9 E677 B: which ports can be bridged", () => {
  test("its device's word, else its own; none said, all; a switch's always all", () => {
    const { p, floor, egw, md } = rig();
    expect(bridgeable(p, egw)).toEqual(["ETH2", "ETH3", "ETH4"]);
    expect(bridgeable(p, floor).length).toBe(16);
    md.bridges = [];
    expect(bridgeable(p, md)).toEqual([]);
    delete md.bridges;
    expect(bridgeable(p, md)).toEqual(["ETH 1"]);
  });
  test("the gateway as it's used: its link up and a display on bridged ports, Meter LAN off ETH1 alone; nothing said", () => {
    const { p, site, egw } = rig();
    const lt = lanTree(p, site);
    expect(kindCounts(p, egw, boxOf(lt.top, egw.id)).map((c) => `${c.used} of ${c.total} ${c.label}`)).toEqual(["3 of 4 Ethernet"]);
    expect(lt.bridging).toEqual([]);
  });
  test("its ETH3 and ETH4 unticked: one plugged straight in and its link up on ETH2 alone, a switch is wanted", () => {
    const { p, site, egw } = rig();
    updateProjectDevice(p, egw.device!, { bridges: ["ETH2"] });
    expect(lanTree(p, site).bridging.map((b) => b.message)).toEqual(["Energy gateway, four Ethernet: 1 plugged straight in, its ports bridged only ETH2: a switch is wanted"]);
  });
  test("a second LAN of its own off it leaves a port that's bridged: they'd be one LAN; Check says both", () => {
    const { p, site, egw } = rig();
    const lan2 = addNetworkOff(p, egw.id, "lan");
    updateNetwork(p, lan2.id, { name: "LAN 2" });
    const said = "Energy gateway, four Ethernet: LAN 2 leaves a port that's bridged into Site LAN: they'd be one LAN";
    expect(lanTree(p, site).bridging.map((b) => b.message)).toEqual([said]);
    expect(checkProject(p).filter((f) => f.message === said).map((f) => f.level)).toEqual(["warning"]);
  });
  test("a device's Ethernet ports by name, to tick: its interfaces, or its terminals shown as Ethernet", () => {
    const p = newProject("t");
    const d = addProjectDevice(p, { name: "Gateway", maker: "", part: "", w: 36, h: 90, d: 0, kind: "netEquipment" });
    setDevicePorts(p, d.id, ports(["ethernet", ["ETH1", "ETH2"]], ["rs485", ["COM A"]]));
    expect(deviceLinkNames(p.devices![0]!)).toEqual(["ETH1", "ETH2"]);
    expect(deviceLinkNames({ kind: "plant", terminals: [{ n: "", id: "ETH 1", group: "ETH 1", shownAs: "ethernet" }, { n: "1" }, { n: "", id: "ETH 2", group: "ETH 2", shownAs: "ethernet" }] })).toEqual(["ETH 1", "ETH 2"]);
  });
});

describe("v0.9 E677 B: chains and rings", () => {
  test("three plugged one into the next, a chain of 3, closed back by RSTP: a ring of 4 of the switch's 50", () => {
    const { p, site, floor, rcs } = rig();
    const n = plugNodeOf(p, site, rcs[0]!.id)!;
    expect(n.chain).toBe(3);
    expect(n.chainMost).toBe(20);
    expect(n.ring).toMatchObject({ n: 4, most: 50 });
    // The ring's head takes a second port: the floor switch's link up, the gateway, RC-01 and the ring back.
    const lt = lanTree(p, site);
    expect(kindCounts(p, floor, boxOf(lt.top, floor.id))[0]!.used).toBe(4);
  });
  test("RC-04 dropped on RC-03: a chain of 4, a ring of 5; a one-port device refuses a drop", () => {
    const { p, site, rcs, md, rcDev } = rig();
    const rc4 = ipDevice(p, "RC-04", "Room controller, level 4", 2);
    setDevices(p, [`plant:${rc4.id}`], rcDev.id);
    expect(dropRefusal(p, { kind: "item", id: rc4.id }, { kind: "equip", id: rcs[2]!.id })).toBe("");
    dropOn(p, { kind: "item", id: rc4.id }, { kind: "equip", id: rcs[2]!.id });
    expect(plugNodeOf(p, site, rcs[0]!.id)).toMatchObject({ chain: 4, ring: { n: 5, most: 50 } });
    expect(dropRefusal(p, { kind: "item", id: rc4.id }, { kind: "equip", id: md.id })).toBe("Meter display has one Ethernet interface: its own link");
  });
  test("one in the ring with a port that can't be bridged can't pass it on; past the head's most, said why", () => {
    const { p, site, floor, rcs } = rig();
    rcs[1]!.bridges = ["ETH 1"];
    setDevices(p, [`plant:${rcs[1]!.id}`], "");
    expect(lanTree(p, site).said).toContain("RC-02 can't pass the ring on: it hasn't two ports that can be bridged");
    updateProjectDevice(p, floor.device!, { ringMost: 3 });
    expect(lanTree(p, site).said).toContain("RC-01's ring: 4 in it, 3 the most it takes");
  });
  test("a chain past the least its devices say is said why", () => {
    const { p, site, rcs, rcDev } = rig();
    delete rcs[0]!.ringBack;
    updateProjectDevice(p, rcDev.id, { chainMost: 2 });
    expect(lanTree(p, site).said).toContain("RC-01's chain: 3 in it, 2 the most its devices are recommended in one");
  });
  test("a set wired as a daisy chain takes one port, as a ring two, each plugged in one each", () => {
    const { p, site, floor } = rig();
    const st = addNetSet(p, site.id, { device: "Room controller, IP, two Ethernet", count: 6, tagFrom: "RC-11", description: "Room controller, level 5" });
    st.pluggedInto = floor.id;
    expect(setPorts(st)).toBe(6);
    st.wiredAs = "chain";
    expect(setPorts(st)).toBe(1);
    let k = boxOf(lanTree(p, site).top, floor.id)!.kids.find((x) => x.kind === "set")!;
    expect([k.chain, k.chainMost]).toEqual([6, 20]);
    st.wiredAs = "ring";
    expect(setPorts(st)).toBe(2);
    k = boxOf(lanTree(p, site).top, floor.id)!.kids.find((x) => x.kind === "set")!;
    expect(k.ring).toMatchObject({ n: 7, most: 50 });
  });
});

describe("v0.9 E677 B: held on a device, and in the file", () => {
  test("a device's bridged ports and mosts are kept; a ring or a chain of fewer than two refused", () => {
    const { p, egw, rcDev } = rig();
    expect(() => updateProjectDevice(p, rcDev.id, { chainMost: 1 })).toThrow("A chain takes 2 or more");
    expect(() => updateProjectDevice(p, rcDev.id, { ringMost: 1 })).toThrow("A ring takes 2 or more");
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.devices!.find((d) => d.id === egw.device)).toMatchObject({ bridges: ["ETH2", "ETH3", "ETH4"] });
    expect(back.devices!.find((d) => d.id === rcDev.id)!.chainMost).toBe(20);
    expect(back.plant.find((x) => x.tag === "RC-01")!.ringBack).toBe(true);
  });
  test("Devices: *Its Ethernet ports*, each *can be bridged*, *Most in an RSTP ring* and *Most in a daisy chain*", () => {
    const view = readFileSync(join(import.meta.dir, "../web/components/DeviceProps.svelte"), "utf8");
    expect(view).toContain('c = "Its Ethernet ports";');
    expect(view).toContain("label: `${nm} can be bridged`");
    expect(view).toContain('label: "Most in an RSTP ring"');
    expect(view).toContain('label: "Most in a daisy chain"');
  });
  test("the concept: a chain's count and a ring's, RSTP, over it", () => {
    const view = readFileSync(join(import.meta.dir, "../web/components/NetTopo.svelte"), "utf8");
    expect(view).toContain("RSTP ring");
    expect(view).toMatch(/chain/);
  });
});
