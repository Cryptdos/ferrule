// v0.9 E661, E665, E667 (with E664), E668 and E635 (ruled 28 Dec 2026, as on the board): the network concept. Networks
// hold what's on them, the controller, a switch and a converter boxes with interfaces (E661); a LAN is everything switched
// together at layer 2, one bucket, a second LAN only where something separates it (E665, E667, turning E664 round); what's
// plugged into what, each box's ports counted by kind and short where they are, a bus's load against its kind's most
// (E668); the site comes into the panel by its switch, its uplinks set on it (E635). `nettopo.ts`, ported from the board.
import { describe, expect, test } from "bun:test";
import { newProject, type NetPort, type NetPortKind, type PlantItem, type Project } from "./model";
import { parseProject } from "./validate";
import { addPlant, addProjectDevice, setDevices, updateProjectDevice } from "./ops";
import { addEquipment, setDevicePorts } from "./equipment";
import { addNetwork, putOnNetwork, updateNetwork } from "./network";
import { addNetSet } from "./runs";
import { setPlantDesign } from "./design";
import { busCounts, busLoads, figure, kindCounts, lanTree, plugOn, topology, type PlugNode } from "./nettopo";

/** Interfaces, numbered in order. */
const ports = (...specs: [NetPortKind, string[], Partial<NetPort>?][]): NetPort[] => {
  let k = 0;
  return specs.flatMap(([kind, names, extra]) => names.map((name) => ({ key: `~P${++k}`, kind, name, ...(extra ?? {}) })));
};
const eth = (n: number) => Array.from({ length: n }, (_, i) => `ETH${i + 1}`);

/** Equipment with its device holding its interfaces (v0.9 E669). */
function equip(p: Project, kind: "switch" | "converter", name: string, list: NetPort[]): PlantItem {
  const it = addEquipment(p, kind);
  it.description = name;
  const d = addProjectDevice(p, { name, maker: "", part: "", w: 36, h: 90, d: 0, kind: "netEquipment" });
  setDevicePorts(p, d.id, list);
  updateProjectDevice(p, d.id, { equipKind: kind });
  setDevices(p, [`plant:${it.id}`], d.id);
  return it;
}
const comms = (p: Project, tag: string, description: string, protocol: string, net?: string) => {
  const it = addPlant(p, tag, description, [], {});
  setPlantDesign(p, it.id, { connects: "comms", protocol, ...(net ? { network: net } : {}) });
  return it;
};
/** A site LAN, a floor switch, a five-port switch under it with six things plugged in, a gateway with a bus off it. */
function rig() {
  const p = newProject("t");
  const site = addNetwork(p, "lan", "");
  updateNetwork(p, site.id, { name: "Site LAN", protocol: "", sitsOn: true });
  const floor = equip(p, "switch", "Floor switch", ports(["ethernet", eth(16)], ["fibre", ["SFP1", "SFP2"]]));
  plugOn(p, site.id, floor.id);
  const small = equip(p, "switch", "Plant room switch", ports(["ethernet", eth(5)]));
  plugOn(p, site.id, small.id, floor.id);
  const devs = ["CH-01", "EM-10", "DSP-01", "DSP-02"].map((t) => comms(p, t, `Device ${t}`, "BACnet/IP", site.id));
  for (const d of devs) d.pluggedInto = small.id;
  const gw = equip(p, "converter", "BACnet router", ports(["ethernet", ["ETH1"], { upstream: true }], ["rs485", ["COM A"]]));
  plugOn(p, site.id, gw.id, floor.id);
  const bus = addNetwork(p, "bus", "BACnet MS/TP");
  updateNetwork(p, bus.id, { name: "MS/TP 1", port: { plant: gw.id, group: "COM A" } });
  return { p, site, floor, small, devs, gw, bus };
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

describe("v0.9 E661: networks hold what's on them; the controller, switches and converters are boxes", () => {
  test("the site's network at the top, the controller and the equipment on it; networks hang off the box they leave", () => {
    const { p, site, floor, small, gw, bus } = rig();
    const t = topology(p);
    expect(t.site?.net.id).toBe(site.id);
    expect(t.site?.kids[0]?.kind).toBe("controller");
    const boxes = t.site!.kids.filter((k) => k.kind === "equip").map((k) => (k as { item: PlantItem }).item.id);
    expect(boxes).toEqual([floor.id, small.id, gw.id]);
    const gwNode = t.site!.kids.find((k) => k.kind === "equip" && k.item.id === gw.id) as { kids: { kind: string; net?: { id: string } }[] };
    expect(gwNode.kids.map((k) => k.net?.id)).toEqual([bus.id]);
  });
  test("equipment on no network is loose, with the networks leaving it", () => {
    const { p } = rig();
    const sw = addEquipment(p, "switch");
    sw.description = "Switch, to place";
    expect(topology(p).loose.map((k) => (k as { item: PlantItem }).item.id)).toEqual([sw.id]);
  });
});

describe("v0.9 E665, E667: a LAN is one bucket, what's in it plugged into its switches, its ports counted, not mapped", () => {
  test("the plug tree: the floor switch at its root, the small switch and the router plugged into it, four into the small one", () => {
    const { p, site, floor, small, gw } = rig();
    const lt = lanTree(p, site);
    const f = boxOf(lt.top, floor.id)!;
    expect(f.kids.map((k) => (k.kind === "set" ? "" : k.item.id))).toEqual([small.id, gw.id]);
    expect(boxOf(lt.top, small.id)!.kids.length).toBe(4);
  });
  test("ports counted by kind: the floor switch's link up and the two plugged into it, of sixteen Ethernet and two fibre", () => {
    const { p, site, floor } = rig();
    const lt = lanTree(p, site);
    expect(kindCounts(p, floor, boxOf(lt.top, floor.id)).map((c) => `${c.used} of ${c.total} ${c.label}`)).toEqual(["3 of 16 Ethernet", "0 of 2 Fibre"]);
  });
  test("one LAN at layer 2 (E667): what's plugged into a switch under another is on the same LAN, no second one made", () => {
    const { p, site, devs } = rig();
    expect(devs.every((d) => d.network === site.id)).toBe(true);
    expect((p.networks ?? []).filter((n) => n.kind === "lan").length).toBe(1);
  });
});

describe("v0.9 E668: what's plugged into what, short where it is; a bus's load", () => {
  test("a box with more plugged in than it has ports is short, by kind (*1 Ethernet short*)", () => {
    const { p, site, small } = rig();
    comms(p, "DSP-03", "Device DSP-03", "BACnet/IP", site.id).pluggedInto = small.id;
    const lt = lanTree(p, site);
    expect(lt.short.map((s) => `${s.item.description}: ${s.by} ${s.kind}`)).toEqual(["Plant room switch: 1 Ethernet"]);
  });
  test("the site's uplinks set on it (E635): a lone thing straight in takes them all; two things straight in, one each", () => {
    const { p, site, floor } = rig();
    updateNetwork(p, site.id, { name: "Site LAN" });
    site.uplinks = 2;
    let lt = lanTree(p, site);
    expect([lt.links, lt.uplinks]).toEqual([2, 2]);
    expect(kindCounts(p, floor, boxOf(lt.top, floor.id))[0]!.used).toBe(4);
    const other = equip(p, "switch", "Second switch", ports(["ethernet", eth(8)]));
    plugOn(p, site.id, other.id);
    lt = lanTree(p, site);
    expect([lt.links, lt.uplinks]).toEqual([2, 2]);
    expect(kindCounts(p, floor, boxOf(lt.top, floor.id))[0]!.used).toBe(3);
  });
  test("RS-485's thirty-two unit loads, its master among them; a device's unit load its device's, else its own, as a decimal", () => {
    const { p, bus } = rig();
    const a = comms(p, "VAV-01", "VAV 1", "BACnet MS/TP", bus.id);
    comms(p, "VAV-02", "VAV 2", "BACnet MS/TP", bus.id);
    a.unitLoad = 0.5;
    const set = addNetSet(p, bus.id, { device: "VAV box", count: 15, tagFrom: "VAV-N-001", description: "VAV box" });
    set.unitLoad = 0.5;
    expect(busCounts(p, bus)).toBe("rs485");
    expect(busLoads(p, bus)?.said).toBe("10 of 32 UL");
    const d = addProjectDevice(p, { name: "VAV controller", maker: "", part: "", w: 36, h: 90, d: 0, kind: "plant" });
    updateProjectDevice(p, d.id, { unitLoad: 0.125 });
    setDevices(p, [`plant:${a.id}`], d.id);
    expect(busLoads(p, bus)?.said).toBe("9.625 of 32 UL");
    expect(figure(0.125)).toBe("0.125");
  });
  test("past its most it's over: KNX TP's sixty-four devices a segment, DALI's sixty-four addresses", () => {
    const p = newProject("t");
    const knx = addNetwork(p, "bus", "KNX");
    addNetSet(p, knx.id, { device: "Actuator", count: 66, tagFrom: "KA-01", description: "Actuator" });
    expect(busLoads(p, knx)).toMatchObject({ said: "66 of 64 devices", over: true });
    const dali = addNetwork(p, "bus", "DALI");
    addNetSet(p, dali.id, { device: "Driver", count: 24, tagFrom: "L-001", description: "Driver" });
    expect(busLoads(p, dali)).toMatchObject({ said: "24 of 64 addresses", over: false });
  });
  test("a unit load on a device is a figure over 0, as its data sheet gives it; else refused, saying why", () => {
    const p = newProject("t");
    const d = addProjectDevice(p, { name: "Meter", maker: "", part: "", w: 36, h: 90, d: 0, kind: "plant" });
    expect(() => updateProjectDevice(p, d.id, { unitLoad: 0 })).toThrow("A unit load is a number over 0, as its data sheet gives it: 0.125, 0.5, 1");
    updateProjectDevice(p, d.id, { unitLoad: 2 });
    expect(p.devices![0]!.unitLoad).toBe(2);
  });
});

describe("v0.9 E661 to E668: the file", () => {
  test("what's plugged into what, the uplinks, unit loads and a set's ports are kept; a name that isn't there dropped", () => {
    const { p, site, small, devs, bus } = rig();
    site.uplinks = 2;
    devs[0]!.unitLoad = 0.5;
    const set = addNetSet(p, bus.id, { device: "VAV box", count: 4, tagFrom: "VAV-01", description: "VAV box" });
    set.unitLoad = 0.25;
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.networks!.find((n) => n.id === site.id)!.uplinks).toBe(2);
    expect(back.plant.find((x) => x.id === devs[0]!.id)).toMatchObject({ pluggedInto: small.id, unitLoad: 0.5 });
    expect(back.networks!.find((n) => n.id === bus.id)!.sets![0]!.unitLoad).toBe(0.25);
    const odd = JSON.parse(JSON.stringify(p));
    odd.plant.find((x: PlantItem) => x.id === devs[1]!.id).pluggedInto = "nothing";
    expect(parseProject(odd).plant.find((x) => x.id === devs[1]!.id)!.pluggedInto).toBeUndefined();
  });
  test("putting a device on a network with nothing to plug into leaves it straight on the network", () => {
    const { p, site } = rig();
    const x = comms(p, "X-01", "Device X", "BACnet/IP");
    putOnNetwork(p, [x.id], site.id);
    expect(x.pluggedInto).toBeUndefined();
    expect(lanTree(p, site).top.some((k) => k.kind !== "set" && k.item.id === x.id)).toBe(true);
  });
});
