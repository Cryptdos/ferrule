// v0.9 E663 (ruled 28 Dec 2026, 23:58, as on the board): a converter's upstream interface is the one it sits on a network
// by; networks leave from its others. Marked where the product fixes it (a gateway's Ethernet), on its device where it has
// one; a two-way product's left unmarked, each use saying which interface it links up by (`upFrom`), else worked out.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject, netPortsOf, type NetPort } from "./model";
import { parseProject } from "./validate";
import { addProjectDevice, setDevices } from "./ops";
import { addEquipment, addEquipmentPorts, asksUpFrom, portsPatched, setDevicePorts, setUpFrom, updateEquipmentPort, upstreamOf } from "./equipment";
import { addNetwork, freePortOn, leavesFromOptions, offeredFor, putOnNetwork, setLeavesFrom } from "./network";

function rig() {
  const p = newProject("t");
  const gw = addEquipment(p, "converter");
  gw.description = "Gateway, Modbus TCP to RTU";
  addEquipmentPorts(p, gw.id, "ethernet", 2);
  addEquipmentPorts(p, gw.id, "rs485", 1);
  const lan = addNetwork(p, "lan");
  const bus = addNetwork(p, "bus");
  return { p, gw, lan, bus };
}

describe("v0.9 E663: an upstream interface", () => {
  test("one at most: ticking another unticks the first; a file keeps the first marked", () => {
    const ports: NetPort[] = [
      { key: "~P1", kind: "ethernet", name: "ETH1" },
      { key: "~P2", kind: "fibre", name: "SFP1" },
    ];
    const one = portsPatched(ports, "~P1", { upstream: true });
    expect(portsPatched(one, "~P2", { upstream: true }).map((q) => !!q.upstream)).toEqual([false, true]);
    expect(netPortsOf([{ ...ports[0], upstream: true }, { ...ports[1], upstream: true }]).map((q) => !!q.upstream)).toEqual([true, false]);
  });
  test("a converter sits on a network by it alone: a gateway's Ethernet on a LAN, never its bus", () => {
    const { p, gw, lan, bus } = rig();
    updateEquipmentPort(p, gw.id, "~P1", { upstream: true });
    expect(upstreamOf(gw)?.name).toBe("ETH1");
    expect(offeredFor(p, lan).map((x) => x.id)).toContain(gw.id);
    expect(offeredFor(p, bus).map((x) => x.id)).not.toContain(gw.id);
    expect(() => putOnNetwork(p, [gw.id], bus.id)).toThrow(`Gateway, Modbus TCP to RTU sits on a network by its upstream interface, ETH1: not ${bus.name}`);
    putOnNetwork(p, [gw.id], lan.id);
    expect(gw.network).toBe(lan.id);
  });
  test("networks leave from its others, never the upstream one", () => {
    const { p, gw } = rig();
    // Its RS-485 marked: no bus leaves from it.
    updateEquipmentPort(p, gw.id, "~P3", { upstream: true });
    expect(freePortOn(p, gw, "bus")).toBeUndefined();
    const bus2 = addNetwork(p, "bus");
    expect(leavesFromOptions(p, bus2).find((o) => o.value === gw.id)?.label).toBe("Gateway, Modbus TCP to RTU · 0 of 1 serial free");
    expect(() => setLeavesFrom(p, bus2.id, gw.id)).toThrow("Gateway, Modbus TCP to RTU has no serial interface free");
    // Its Ethernet marked, one of two: a LAN still leaves by the other, the drawing picking which.
    updateEquipmentPort(p, gw.id, "~P1", { upstream: true });
    expect(freePortOn(p, gw, "bus")).toBe("COM A");
    const lan2 = addNetwork(p, "lan");
    setLeavesFrom(p, lan2.id, gw.id);
    expect(lan2.port).toEqual({ plant: gw.id, group: "Ethernet" });
    setLeavesFrom(p, bus2.id, gw.id);
    // Marking the one a network leaves from refused, saying which.
    expect(() => updateEquipmentPort(p, gw.id, "~P3", { upstream: true })).toThrow(`${bus2.name} leaves from COM A: networks leave from Gateway, Modbus TCP to RTU's other interfaces, the one it sits on a network by never`);
  });
  test("one Ethernet port alone, marked upstream: no LAN leaves from it", () => {
    const p = newProject("t");
    const gw = addEquipment(p, "converter");
    gw.description = "Gateway 1";
    addEquipmentPorts(p, gw.id, "ethernet", 1);
    addEquipmentPorts(p, gw.id, "rs485", 1);
    const lan = addNetwork(p, "lan");
    setLeavesFrom(p, lan.id, gw.id);
    expect(() => updateEquipmentPort(p, gw.id, "~P1", { upstream: true })).toThrow(`${lan.name} leaves from ETH1`);
    setLeavesFrom(p, lan.id, "");
    updateEquipmentPort(p, gw.id, "~P1", { upstream: true });
    expect(freePortOn(p, gw, "lan")).toBeUndefined();
  });
  test("on a bus already, its Ethernet can't be marked its upstream", () => {
    const { p, gw, bus } = rig();
    putOnNetwork(p, [gw.id], bus.id);
    expect(() => updateEquipmentPort(p, gw.id, "~P1", { upstream: true })).toThrow(`sits on a network by its upstream interface, ETH1: not ${bus.name}`);
  });
  test("a switch and a patch point aren't asked: any of a switch's ports is its upstream", () => {
    const p = newProject("t");
    const sw = addEquipment(p, "switch");
    addEquipmentPorts(p, sw.id, "ethernet", 4);
    updateEquipmentPort(p, sw.id, "~P1", { upstream: true });
    expect(upstreamOf(sw)).toBeUndefined();
    expect(freePortOn(p, sw, "lan")).toBe("Ethernet");
  });
});

describe("v0.9 E663: what a two-way converter links up by", () => {
  function media() {
    const p = newProject("t");
    const mc = addEquipment(p, "converter");
    mc.description = "Media converter A";
    addEquipmentPorts(p, mc.id, "ethernet", 1);
    addEquipmentPorts(p, mc.id, "fibre", 1);
    return { p, mc };
  }
  test("picked for this use, its fibre: a LAN off it leaves by its Ethernet", () => {
    const { p, mc } = media();
    expect(asksUpFrom(mc)).toBe(true);
    expect(upstreamOf(mc)).toBeUndefined();
    setUpFrom(p, mc.id, "SFP1");
    expect(upstreamOf(mc)?.name).toBe("SFP1");
    expect(freePortOn(p, mc, "lan")).toBe("Ethernet");
    // Its Ethernet picked instead: a LAN off it leaves by its fibre.
    setUpFrom(p, mc.id, "ETH1");
    expect(freePortOn(p, mc, "lan")).toBe("Fibre");
    setUpFrom(p, mc.id, "");
    expect(mc.upFrom).toBeUndefined();
  });
  test("refused where one's marked upstream, or for an interface it hasn't", () => {
    const { p, mc } = media();
    expect(() => setUpFrom(p, mc.id, "ETH9")).toThrow("Media converter A has no interface ETH9 to link up by");
    updateEquipmentPort(p, mc.id, "~P1", { upstream: true });
    expect(asksUpFrom(mc)).toBe(false);
    expect(() => setUpFrom(p, mc.id, "SFP1")).toThrow("Media converter A links up by ETH1, marked upstream");
  });
  test("an interface gone, what it linked up by goes with it", () => {
    const { p, mc } = media();
    setUpFrom(p, mc.id, "SFP1");
    updateEquipmentPort(p, mc.id, "~P2", { name: "FX9" });
    expect(mc.upFrom).toBeUndefined();
  });
  test("the file keeps both; one naming no interface of its own dropped", () => {
    const { p, mc } = media();
    setUpFrom(p, mc.id, "SFP1");
    const gw = addEquipment(p, "converter");
    addEquipmentPorts(p, gw.id, "ethernet", 1);
    addEquipmentPorts(p, gw.id, "rs485", 1);
    updateEquipmentPort(p, gw.id, "~P1", { upstream: true });
    const file = JSON.parse(JSON.stringify(p));
    const back = parseProject(file);
    expect(back.plant.find((x) => x.id === mc.id)!.upFrom).toBe("SFP1");
    expect(back.plant.find((x) => x.id === gw.id)!.ports![0]!.upstream).toBe(true);
    file.plant.find((x: { id: string }) => x.id === mc.id).upFrom = "ETH7";
    expect(parseProject(file).plant.find((x) => x.id === mc.id)!.upFrom).toBeUndefined();
  });
  test("a device's mark goes with its interfaces to equipment given it (v0.9 E669)", () => {
    const p = newProject("t");
    const dev = addProjectDevice(p, { name: "Gateway", maker: "", part: "", kind: "netEquipment", w: 36, h: 90, d: 60 });
    setDevicePorts(p, dev.id, [
      { key: "~P1", kind: "ethernet", name: "ETH1", upstream: true },
      { key: "~P2", kind: "rs485", name: "COM A" },
    ]);
    const gw = addEquipment(p, "converter");
    setDevices(p, [`plant:${gw.id}`], dev.id);
    expect(upstreamOf(gw)?.name).toBe("ETH1");
  });
});

describe("v0.9 E663: where it's set", () => {
  const read = (f: string) => readFileSync(join(import.meta.dir, "../web/components", f), "utf8");
  test("a device's Upstream in Devices, a converter's", () => {
    expect(read("DeviceInterfaces.svelte")).toContain('<input type="checkbox" aria-label="Upstream" checked={port.upstream === true}');
    expect(read("DeviceProps.svelte")).toContain('upstream={deviceKind(dev) === "converter"}');
  });
  test("the equipment's own in its Interfaces window, and what it links up by in its Properties", () => {
    // Its Upstream column only where it asks (v0.9 E653); *Links up by* a row (v0.9 E652).
    expect(read("IfaceGrid.svelte")).toContain("const upCol = $derived(!!item && asksUpstream(item));");
    const props = read("NetProps.svelte");
    expect(props).toContain('label: "Links up by", value: it.upFrom ?? "", editor: { kind: "select", options: [{ value: "", label: `Worked out${worked ? `: ${kindLabel(worked)}` : ""}` }');
  });
});
