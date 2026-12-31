/** v0.9 E762 and E764 (ruled 30 Dec 2026, 15:59 and 16:01): equipment hung off a controller on no LAN; a patch point's two ports. */
import { describe, expect, test } from "bun:test";
import { addController, addModule } from "./controllers";
import { addEquipment, addEquipmentPorts, removeEquipmentPort, setEquipmentKind, updateEquipmentPort } from "./equipment";
import { portsOf, setPorts } from "./moduleports";
import { newProject, type PlantItem, type Project } from "./model";
import { addNetwork, updateNetwork } from "./network";
import { addSiteNetwork, dropOn, dropRefusal, lanTree } from "./nettopo";
import { placePlantView, setGroupSide, setViewSide, addPlant } from "./ops";
import { setPlantDesign } from "./design";
import { viewLayout } from "./symbols";

function rig(eth = 2, rs = 1) {
  const p = newProject("t");
  const c = addController(p, "Plant room controller");
  const host = addModule(p, c.id, { type: "host" }) as PlantItem;
  if (eth) setPorts(p, host.id, "ethernet", eth);
  if (rs) setPorts(p, host.id, "rs485", rs);
  return { p, host: () => p.plant.find((x) => x.id === host.id)! };
}
const ctrl = { kind: "controller" } as const;
const item = (it: PlantItem) => ({ kind: "item", id: it.id }) as const;
const at = (p: Project, id: string) => p.plant.find((x) => x.id === id)!;

describe("v0.9 E762: equipment hung off the controller", () => {
  test("on no LAN: one made for it, off its first free Ethernet port; the next thing goes on the same one", () => {
    const { p, host } = rig();
    const patch = addEquipment(p, "patch");
    expect(dropRefusal(p, item(patch), ctrl)).toBe("");
    dropOn(p, item(patch), ctrl);
    expect(p.networks).toHaveLength(1);
    const lan = p.networks![0]!;
    expect([lan.kind, lan.sitsOn, lan.port]).toEqual(["lan", undefined, { plant: host().id, group: "eth0" }]);
    expect([at(p, patch.id).network, at(p, patch.id).pluggedInto]).toEqual([lan.id, undefined]);
    expect(lanTree(p, lan).top.map((k) => (k.kind === "set" ? "" : k.item.id))).toEqual([patch.id]);
    const sw = addEquipment(p, "switch");
    expect(dropRefusal(p, item(sw), ctrl)).toBe("");
    dropOn(p, item(sw), ctrl);
    expect([p.networks!.length, at(p, sw.id).network]).toEqual([1, lan.id]);
  });
  test("sitting on a LAN, it's plugged into it on that, as before", () => {
    const { p, host } = rig();
    const site = addSiteNetwork(p);
    const sw = addEquipment(p, "switch");
    dropOn(p, item(sw), ctrl);
    expect([p.networks!.length, at(p, sw.id).network, at(p, sw.id).pluggedInto]).toEqual([1, site.id, host().id]);
  });
  test("a host with no Ethernet yet is given its first; with every one in use, it's said", () => {
    const { p, host } = rig(0, 0);
    const patch = addEquipment(p, "patch");
    expect(dropRefusal(p, item(patch), ctrl)).toBe("");
    dropOn(p, item(patch), ctrl);
    expect(portsOf(host()).map((q) => q.name)).toEqual(["eth0"]);
    expect(p.networks![0]!.port).toEqual({ plant: host().id, group: "eth0" });
  });
  test("what talks on a bus alone goes on the bus that leaves it, or on one made off a free port", () => {
    const { p, host } = rig(1, 2);
    const vsd = addPlant(p, "VSD-01", "Drive", [], {});
    setPlantDesign(p, vsd.id, { connects: "comms", protocol: "Modbus RTU" });
    expect(dropRefusal(p, item(vsd), ctrl)).toBe("");
    dropOn(p, item(vsd), ctrl);
    const bus = p.networks![0]!;
    expect([p.networks!.length, bus.kind, bus.protocol, bus.port]).toEqual([1, "bus", "Modbus RTU", { plant: host().id, group: "RS485 1" }]);
    expect(at(p, vsd.id).network).toBe(bus.id);
    const other = addNetwork(p, "bus", "Modbus RTU");
    updateNetwork(p, other.id, { port: { plant: host().id, group: "RS485 2" } });
    const two = addPlant(p, "VSD-02", "Drive", [], {});
    setPlantDesign(p, two.id, { connects: "comms", protocol: "Modbus RTU" });
    expect(dropRefusal(p, item(two), ctrl)).toBe("The controller has 2 buses it can go on: drop it on the one it's to");
  });
});
describe("v0.9 E764: a patch point has two ports", () => {
  test("it comes with them, and has no more and no fewer", () => {
    const p = newProject("t");
    const x = addEquipment(p, "patch");
    expect(x.ports!.map((q) => [q.kind, q.name])).toEqual([["ethernet", "ETH1"], ["ethernet", "ETH2"]]);
    expect(() => addEquipmentPorts(p, x.id, "ethernet", 1)).toThrow("A patch point has two ports, one each side of its cable: add another patch point for another cable");
    expect(() => removeEquipmentPort(p, x.id, x.ports![0]!.key)).toThrow("A patch point has two ports");
    // Both of a kind, whichever's changed; a name of its own kept.
    updateEquipmentPort(p, x.id, x.ports![0]!.key, { name: "Panel" });
    updateEquipmentPort(p, x.id, at(p, x.id).ports![1]!.key, { kind: "fibre", connector: "sc" });
    expect(at(p, x.id).ports!.map((q) => [q.kind, q.connector])).toEqual([["fibre", "sc"], ["fibre", "sc"]]);
    expect(at(p, x.id).terminals).toHaveLength(2);
  });
  test("a switch made a patch point keeps its first two", () => {
    const p = newProject("t");
    const x = addEquipment(p, "switch");
    addEquipmentPorts(p, x.id, "ethernet", 5);
    setEquipmentKind(p, x.id, "patch");
    expect(at(p, x.id).ports!.map((q) => q.name)).toEqual(["ETH1", "ETH2"]);
  });
  test("placed, one port's on top and the other below; each faces the side it's given", () => {
    const p = newProject("t");
    const x = addEquipment(p, "patch");
    const pg = p.pages[0]!;
    const el = placePlantView(p, pg.id, x.id, [40, 30]);
    const sides = () => Object.fromEntries(viewLayout(el).terms.map((t) => [t.pinId, t.side]));
    expect(sides()).toEqual({ ETH1: "top", ETH2: "bottom" });
    const [a, b] = x.ports!.map((q) => `@${q.key}`);
    setGroupSide(p, pg.id, el.id, b!, "left");
    expect(sides()).toEqual({ ETH1: "top", ETH2: "left" });
    // Both together again, then the view turned over: a port's own side is its own still.
    setGroupSide(p, pg.id, el.id, b!, "top");
    expect(sides()).toEqual({ ETH1: "top", ETH2: "top" });
    expect(el.params.sides).toBeUndefined();
    setGroupSide(p, pg.id, el.id, a!, "bottom");
    setViewSide(p, pg.id, el.id, "bottom");
    expect(sides()).toEqual({ ETH1: "bottom", ETH2: "bottom" });
    setGroupSide(p, pg.id, el.id, "Ethernet", "top");
    expect(sides()).toEqual({ ETH1: "bottom", ETH2: "top" });
  });
});
