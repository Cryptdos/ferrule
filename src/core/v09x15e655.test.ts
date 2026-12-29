// v0.9 E655 (ruled 28 Dec 2026, 23:58, as on the network board; R59): the network grid holds all a network is, a table
// for each kind of thing: Networks, Devices, Switches and Converters; none for patch points. Each copies out and pastes
// back one for one; a row's right-click takes it off or deletes it, never what the drawing wires, draws or places.
import { describe, expect, test } from "bun:test";
import { newProject, type NetPort, type NetPortKind, type PlantItem, type Project } from "./model";
import { addPlant, addProjectDevice, setDevices, updateProjectDevice } from "./ops";
import { addEquipment, setDevicePorts } from "./equipment";
import { addNetwork, updateNetwork } from "./network";
import { setPlantDesign } from "./design";
import { plugOn } from "./nettopo";
import { equipCell, equipCols, equipEditable, equipMenu, equipRows, networkCell, networkCols, networkEditable, networkMenu, pasteTableRows, setEquipCell, setNetworkCell } from "./nettables";
import { deviceCols, netCell, netEditable, netGroups, plugChoices, setNetCell, ulValue } from "./netgrid";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ports = (...specs: [NetPortKind, string[], Partial<NetPort>?][]): NetPort[] => {
  let k = 0;
  return specs.flatMap(([kind, names, extra]) => names.map((name) => ({ key: `~P${++k}`, kind, name, ...(extra ?? {}) })));
};
const eth = (n: number) => Array.from({ length: n }, (_, i) => `ETH${i + 1}`);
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
  const site = addNetwork(p, "lan", "");
  updateNetwork(p, site.id, { name: "Site LAN", protocol: "", sitsOn: true });
  const floor = equip(p, "switch", "Floor switch", ports(["ethernet", eth(8)]));
  plugOn(p, site.id, floor.id);
  const small = equip(p, "switch", "Plant room switch", ports(["ethernet", eth(5)]));
  plugOn(p, site.id, small.id, floor.id);
  const dsp = comms(p, "DSP-01", "Display", "BACnet/IP", site.id);
  dsp.pluggedInto = small.id;
  const gw = equip(p, "converter", "Gateway", ports(["ethernet", ["ETH1"], { upstream: true }], ["rs485", ["COM A"]]));
  plugOn(p, site.id, gw.id, floor.id);
  const bus = addNetwork(p, "bus", "Modbus RTU");
  updateNetwork(p, bus.id, { name: "Meters", port: { plant: gw.id, group: "COM A" } });
  const em = comms(p, "EM-01", "Energy meter", "Modbus RTU", bus.id);
  const patch = addEquipment(p, "patch");
  patch.description = "Patch point";
  return { p, site, floor, small, dsp, gw, bus, em, patch };
}

describe("v0.9 E655: Networks, a row a network", () => {
  test("its name, kind, protocol, where it leaves from; the site's uplinks and a bus's return where there are any", () => {
    const { p, site, bus } = rig();
    expect(networkCols(p).map((c) => c.label)).toEqual(["Name", "Kind", "Protocol", "Leaves from", "Uplinks", "Return in the panel"]);
    expect(["name", "kind", "protocol", "from", "uplinks", "ret"].map((c) => networkCell(p, bus, c).text)).toEqual(["Meters", "Bus", "Modbus RTU", "Gateway · RS-485", "–", "No"]);
    expect(["kind", "protocol", "from", "uplinks"].map((c) => networkCell(p, site, c).text)).toEqual(["LAN", "plain Ethernet", "the site's", "1"]);
    // No address or setting column (v0.9 E678, R58).
    expect(networkCols(p).some((c) => /address|subnet|baud|by others|used elsewhere|beyond/i.test(c.label))).toBe(false);
  });
  test("edited as its Properties edit it: the site's LAN's kind, protocol and leaving fixed; uplinks only on it", () => {
    const { p, site, bus } = rig();
    expect(["kind", "protocol", "from", "uplinks"].map((c) => networkEditable(p, site, c))).toEqual([false, false, false, true]);
    expect(["name", "kind", "protocol", "from", "uplinks", "ret"].map((c) => networkEditable(p, bus, c))).toEqual([true, true, true, true, false, true]);
    setNetworkCell(p, bus.id, "ret", "Yes");
    expect(bus.returnInPanel).toBe(true);
    setNetworkCell(p, site.id, "uplinks", "2");
    expect(site.uplinks).toBe(2);
    expect(() => setNetworkCell(p, bus.id, "name", "")).toThrow("A network needs a name");
  });
  test("a right-click deletes it, its devices staying on no network", () => {
    const { p, bus, em } = rig();
    const m = networkMenu(bus);
    expect(m.map((x) => x.label)).toEqual(["Delete Meters"]);
    m[0]!.run(p);
    expect(p.networks!.some((n) => n.id === bus.id)).toBe(false);
    expect(p.plant.some((x) => x.id === em.id)).toBe(true);
  });
});

describe("v0.9 E655: Switches and Converters, a row a piece of equipment; no table for patch points", () => {
  test("its rows: on a network or not; a patch point in neither", () => {
    const { p, floor, small, gw, patch } = rig();
    expect(equipRows(p, "switch").map((x) => x.id)).toEqual([floor.id, small.id]);
    expect(equipRows(p, "converter").map((x) => x.id)).toEqual([gw.id]);
    expect([...equipRows(p, "switch"), ...equipRows(p, "converter")].some((x) => x.id === patch.id)).toBe(false);
  });
  test("its columns: a converter's Links up by and Networks off it, a switch's Ports used", () => {
    expect(equipCols("switch").map((c) => c.label)).toEqual(["Name", "Tag", "Device", "Network", "Plugged into", "Interfaces", "Ports used"]);
    expect(equipCols("converter").map((c) => c.label)).toEqual(["Name", "Tag", "Device", "Network", "Plugged into", "Links up by", "Interfaces", "Networks off it"]);
  });
  test("its cells: where it's plugged in, its ports used (short said in red), the networks off it", () => {
    const { p, floor, small, gw } = rig();
    expect(equipCell(p, small, "plug").text).toBe("Floor switch");
    expect(equipCell(p, floor, "plug").text).toBe("straight into the site");
    expect(equipCell(p, small, "use").text).toBe("2 of 5 Ethernet");
    expect(equipCell(p, gw, "off").text).toBe("Meters");
    // Plugged past what it has: said, only what's wrong.
    for (const t of ["A", "B", "C", "D", "E"]) comms(p, `X-${t}`, `Device ${t}`, "BACnet/IP", p.networks![0]!.id).pluggedInto = small.id;
    expect(equipCell(p, small, "use").wrong?.says).toBe("2 Ethernet short");
  });
  test("set as on its card and in its properties; never left with no name; what the drawing wires isn't the grid's", () => {
    const { p, small, floor } = rig();
    expect(() => setEquipCell(p, small.id, "name", " ")).toThrow("It needs a name");
    setEquipCell(p, small.id, "plug", "straight into the site");
    expect(small.pluggedInto).toBeUndefined();
    setEquipCell(p, small.id, "plug", "Floor switch");
    expect(small.pluggedInto).toBe(floor.id);
    expect(["name", "tag", "device", "network", "plug"].every((c) => equipEditable(p, small, c))).toBe(true);
    expect(equipEditable(p, small, "use")).toBe(false);
  });
  test("a right-click: off its network, or deleted where it's on no sheet and in no panel", () => {
    const { p, small } = rig();
    expect(equipMenu(p, small).map((m) => m.label)).toEqual(["Take it off Site LAN", "Delete Plant room switch"]);
  });
});

describe("v0.9 E655: Devices, its own table: Plugged into, a unit load where a bus counts them", () => {
  test("no switch or converter among its rows but where a network leaves from; Plugged into and Unit load columns", () => {
    const { p, small, gw, bus } = rig();
    expect(deviceCols(p).map((c) => c.label)).toEqual(["Network", "From", "Name", "Tag", "Kind", "Plugged into", "Unit load", "Device"]);
    const g = netGroups(p, new Set(), true);
    const ids = g.flatMap((x) => x.rows).map((r) => r.plant);
    expect(ids).not.toContain(small.id);
    // The bus's port's owner stays, its row its port.
    const busRows = g.find((x) => x.net.id === bus.id)!.rows;
    expect(busRows[0]!.plant).toBe(gw.id);
    expect(netCell(p, busRows[0]!, "on").text).toBe("its RS-485");
  });
  test("Plugged into: the box it's plugged into, or straight in, set from what its properties offer", () => {
    const { p, site, dsp, floor, small } = rig();
    const row = netGroups(p, new Set(), true).find((x) => x.net.id === site.id)!.rows.find((r) => r.plant === dsp.id)!;
    expect(netCell(p, row, "on").text).toBe("Plant room switch");
    expect(netEditable(p, row, "on")).toBe(true);
    expect(plugChoices(p, site, dsp.id).map((x) => x.label)).toEqual(["straight into the site", "Floor switch", "Plant room switch"]);
    setNetCell(p, row, "on", "Floor switch");
    expect(dsp.pluggedInto).toBe(floor.id);
    // Never a box under itself.
    expect(plugChoices(p, site, floor.id).map((x) => x.label)).toEqual(["straight into the site"]);
    void small;
  });
  test("a unit load as a data sheet gives it, a whole one unset", () => {
    const { p, bus, em } = rig();
    const row = netGroups(p, new Set(), true).find((x) => x.net.id === bus.id)!.rows.find((r) => r.plant === em.id)!;
    expect(netCell(p, row, "ul").text).toBe("1 UL");
    setNetCell(p, row, "ul", "0.18");
    expect(em.unitLoad).toBe(0.18);
    expect(netCell(p, row, "ul").text).toBe("0.18 UL");
    expect([ulValue("⅛"), ulValue("1/4"), ulValue("0.5 UL"), ulValue("0"), ulValue("x")]).toEqual([0.125, 0.25, 0.5, undefined, undefined]);
    expect(() => setNetCell(p, row, "ul", "none")).toThrow("isn't a unit load");
  });
});

describe("R59: a table out and back one for one", () => {
  test("Networks copied out and pasted back change nothing; a new name adds one, its row setting it", () => {
    const { p } = rig();
    const cols = networkCols(p);
    const out = (p.networks ?? []).map((n) => cols.map((c) => networkCell(p, n, c.key).text).join("\t")).join("\n");
    const before = JSON.stringify(p.networks);
    const back = pasteTableRows(p, "networks", out, cols.map((c) => c.key), 0, cols.map((c) => c.label));
    expect(back.said).toBe("2 set from their rows");
    expect(JSON.stringify(p.networks)).toBe(before);
    const added = pasteTableRows(p, "networks", ["Name\tKind\tProtocol\tLeaves from\tUplinks\tReturn in the panel", "Lighting\tBus\tDALI\t\t\t"].join("\n"), cols.map((c) => c.key), 0, cols.map((c) => c.label));
    expect(added.said).toBe("1 network added");
    const n = p.networks!.find((x) => x.name === "Lighting")!;
    expect([n.kind, n.protocol]).toEqual(["bus", "DALI"]);
  });
  test("Switches pasted back: found by name; one with a new name made as a switch", () => {
    const { p } = rig();
    const cols = equipCols("switch");
    const out = equipRows(p, "switch").map((it) => cols.map((c) => equipCell(p, it, c.key).text).join("\t")).join("\n");
    const back = pasteTableRows(p, "switch", `${out}\nDoor switch\t\t\t\t\t\t`, cols.map((c) => c.key), 0, cols.map((c) => c.label));
    expect(back.said).toBe("1 switch added; 2 set from their rows");
    expect(equipRows(p, "switch").map((x) => x.description)).toEqual(["Floor switch", "Plant room switch", "Door switch"]);
  });
});

describe("v0.9 E655: the grid's window", () => {
  const read = (f: string) => readFileSync(join(import.meta.dir, "../web/components", f), "utf8");
  test("four tabs, each counted: Networks, Devices, Switches, Converters", () => {
    const v = read("NetworkView.svelte");
    expect(v).toContain('{ key: "networks" as const, label: "Networks", n: nets.length },');
    expect(v).toContain('{ key: "switch" as const, label: "Switches", n: equipRows(editor.project, "switch").length },');
    expect(v).toContain("{#key gridTab}<NetTable {editor} table={gridTab} q={gridQ} />{/key}");
  });
  test("a cell that can't be typed in says only what's wrong, in every grid", () => {
    expect(read("DataGrid.svelte")).toContain("{#if canEdit(l, c.key)}<span class=\"kept\">What you typed is kept until it's put right; Check counts it.</span>{/if}");
  });
});
