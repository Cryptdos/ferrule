// v0.9 E641 and E647 (ruled 28 Dec 2026, as on the board): a + makes new things only, each with the interface it needs
// (E641); a card dragged where it goes is a move, its refusal said at the pointer, and a network's head dragged along its
// row puts it in another order (E647). `nettopo.ts` (`addNetworkOff`, `addSiteNetwork`, `addEquipmentOn`, `dropRefusal`,
// `dropOn`, `moveNetBefore`), ported from the board.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject, type NetPort, type NetPortKind, type PlantItem, type Project } from "./model";
import { addPlant, addProjectDevice, setDevices, updateProjectDevice } from "./ops";
import { addEquipment, setDevicePorts } from "./equipment";
import { addNetwork, updateNetwork } from "./network";
import { setPlantDesign } from "./design";
import { addEquipmentOn, addNetworkOff, addSiteNetwork, dropOn, dropRefusal, lanTree, moveNetBefore, netSiblings, plugOn } from "./nettopo";

const ports = (...specs: [NetPortKind, string[], Partial<NetPort>?][]): NetPort[] => {
  let k = 0;
  return specs.flatMap(([kind, names, extra]) => names.map((name) => ({ key: `~P${++k}`, kind, name, ...(extra ?? {}) })));
};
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
function rig() {
  const p = newProject("t");
  const site = addSiteNetwork(p);
  const floor = equip(p, "switch", "Floor switch", ports(["ethernet", ["ETH1", "ETH2", "ETH3", "ETH4"]]));
  plugOn(p, site.id, floor.id);
  const gw = equip(p, "converter", "BACnet router", ports(["ethernet", ["ETH1"], { upstream: true }], ["ethernet", ["ETH2"]], ["rs485", ["COM A", "COM B"]]));
  plugOn(p, site.id, gw.id, floor.id);
  return { p, site, floor, gw };
}

describe("v0.9 E641: a + makes new things, each with the interface it needs", () => {
  test("the site's network once: plain Ethernet, the controller sitting on it", () => {
    const p = newProject("t");
    const n = addSiteNetwork(p);
    expect(n).toMatchObject({ name: "Site LAN", kind: "lan", sitsOn: true });
    expect(n.protocol ?? "").toBe("");
    expect(() => addSiteNetwork(p)).toThrow("The controller sits on a network already");
  });
  test("a network off a box takes a free interface of its kind; equipment with none is given one", () => {
    const { p, gw } = rig();
    const bus = addNetworkOff(p, gw.id, "bus");
    expect(bus.port).toEqual({ plant: gw.id, group: "COM A" });
    expect(addNetworkOff(p, gw.id, "bus").port).toEqual({ plant: gw.id, group: "COM B" });
    // A third: it has none left, so one is added for it.
    const third = addNetworkOff(p, gw.id, "bus");
    expect(third.port?.plant).toBe(gw.id);
    expect((gw.ports ?? []).filter((x) => x.kind === "rs485").length).toBe(3);
  });
  test("equipment put on a network comes with the interface it needs to be on it", () => {
    const { p, site } = rig();
    const bus = addNetwork(p, "bus", "Modbus RTU");
    const sw = addEquipmentOn(p, site.id, "switch");
    expect(sw.network).toBe(site.id);
    expect((sw.ports ?? []).map((x) => x.kind)).toEqual(["ethernet"]);
    const cv = addEquipmentOn(p, bus.id, "converter");
    expect((cv.ports ?? []).map((x) => x.kind)).toEqual(["rs485"]);
  });
});

describe("v0.9 E647: dragged where it goes, a move; its refusal said", () => {
  test("a device dropped on a box on a LAN is plugged into it; on itself, or into what's plugged into it, refused", () => {
    const { p, site, floor } = rig();
    const sw = equip(p, "switch", "Small switch", ports(["ethernet", ["ETH1", "ETH2", "ETH3"]]));
    plugOn(p, site.id, sw.id, floor.id);
    const d = comms(p, "DSP-01", "Display", "BACnet/IP");
    expect(dropRefusal(p, { kind: "item", id: d.id }, { kind: "equip", id: sw.id })).toBe("");
    dropOn(p, { kind: "item", id: d.id }, { kind: "equip", id: sw.id });
    expect(d).toMatchObject({ network: site.id, pluggedInto: sw.id });
    expect(dropRefusal(p, { kind: "item", id: sw.id }, { kind: "equip", id: sw.id })).toBe("That's itself");
    expect(dropRefusal(p, { kind: "item", id: floor.id }, { kind: "equip", id: sw.id })).toBe("Small switch is plugged into Floor switch");
    expect(dropRefusal(p, { kind: "item", id: d.id }, { kind: "equip", id: sw.id })).toBe("It's plugged in there already");
  });
  test("a converter sits on a network by its upstream interface alone (v0.9 E663): never its bus", () => {
    const { p, gw } = rig();
    const bus = addNetwork(p, "bus", "BACnet MS/TP");
    expect(dropRefusal(p, { kind: "item", id: gw.id }, { kind: "net", id: bus.id })).toBe(`BACnet router sits on a network by its upstream interface, ETH1: not ${bus.name}`);
  });
  test("a device that speaks another protocol is refused, saying what it speaks", () => {
    const { p, gw } = rig();
    const bus = addNetworkOff(p, gw.id, "bus");
    updateNetwork(p, bus.id, { protocol: "BACnet MS/TP" });
    const vsd = comms(p, "VSD-02", "Drive, extract fan", "Modbus RTU");
    expect(dropRefusal(p, { kind: "item", id: vsd.id }, { kind: "net", id: bus.id })).toBe("Drive, extract fan speaks Modbus RTU, not BACnet MS/TP");
  });
  test("taken off its network, what was plugged into it is plugged into what it was", () => {
    const { p, site, floor } = rig();
    const sw = equip(p, "switch", "Small switch", ports(["ethernet", ["ETH1", "ETH2", "ETH3"]]));
    plugOn(p, site.id, sw.id, floor.id);
    const d = comms(p, "DSP-01", "Display", "BACnet/IP", site.id);
    d.pluggedInto = sw.id;
    dropOn(p, { kind: "item", id: sw.id }, { kind: "loose" });
    expect(sw.network).toBeUndefined();
    expect(d.pluggedInto).toBe(floor.id);
  });
  test("a switch dropped at the root of a LAN off a box takes its one port's place, what was straight in plugged into it", () => {
    const { p, gw } = rig();
    const lan = addNetworkOff(p, gw.id, "lan");
    const a = comms(p, "DSP-02", "Display, reception", "BACnet/IP", lan.id);
    const b = comms(p, "LGT-01", "Lighting server", "BACnet/IP", lan.id);
    expect(lanTree(p, lan)).toMatchObject({ links: 2, uplinks: 1 });
    const sw = addEquipment(p, "switch");
    sw.description = "Switch, LAN 1";
    expect(dropRefusal(p, { kind: "item", id: sw.id }, { kind: "site", id: lan.id })).toBe("");
    dropOn(p, { kind: "item", id: sw.id }, { kind: "site", id: lan.id });
    expect((sw.ports ?? []).map((x) => x.kind)).toEqual(["ethernet"]);
    expect([a.pluggedInto, b.pluggedInto]).toEqual([sw.id, sw.id]);
  });
  test("networks off the same box put in another order along their row; never the site's", () => {
    const { p, site, gw } = rig();
    const ms = ["MS/TP 1", "MS/TP 2"].map((name) => {
      const n = addNetworkOff(p, gw.id, "bus");
      updateNetwork(p, n.id, { name });
      return n;
    });
    const lan = addNetworkOff(p, gw.id, "lan");
    updateNetwork(p, lan.id, { name: "LAN 1" });
    expect(netSiblings(p, ms[0]!.id).length).toBe(3);
    moveNetBefore(p, lan.id, ms[0]!.id);
    expect(netSiblings(p, lan.id).map((id) => p.networks!.find((n) => n.id === id)!.name)).toEqual(["LAN 1", "MS/TP 1", "MS/TP 2"]);
    moveNetBefore(p, lan.id, null);
    expect(netSiblings(p, lan.id).map((id) => p.networks!.find((n) => n.id === id)!.name)).toEqual(["MS/TP 1", "MS/TP 2", "LAN 1"]);
    expect(dropRefusal(p, { kind: "net", id: site.id }, { kind: "net", id: lan.id })).toBe("The network the controller sits on comes in from the site: plug things into it");
  });
  test("a bus never leaves a switch, nor a network what's on it", () => {
    const { p, site, floor, gw } = rig();
    const bus = addNetwork(p, "bus", "Modbus RTU");
    expect(dropRefusal(p, { kind: "net", id: bus.id }, { kind: "equip", id: floor.id })).toBe("A bus leaves a serial interface: a gateway's, or the controller's");
    const lan = addNetworkOff(p, gw.id, "lan");
    const sw = addEquipmentOn(p, lan.id, "switch");
    sw.description = "Switch, LAN 1";
    expect(dropRefusal(p, { kind: "net", id: lan.id }, { kind: "equip", id: sw.id })).toBe(`Switch, LAN 1 is on ${lan.name}: a network can't leave from what's on it`);
    void site;
  });
});

describe("v0.9 E641, E647: the concept's view", () => {
  const view = readFileSync(join(import.meta.dir, "../web/components/NetTopo.svelte"), "utf8");
  test("the + menus offer new things only: a network off a box, equipment on a network, a device on it", () => {
    expect(view).toContain("A device on it…");
    expect(view).toContain("addNetworkOff(");
    expect(view).toContain("addEquipmentOn(");
  });
  test("a drop's refusal is said at the pointer, and a network's head is dragged along its row", () => {
    expect(view).toContain("dropRefusal(");
    expect(view).toContain("moveNetBefore(");
  });
});

