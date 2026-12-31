/** v0.8.x14 step 2: network equipment: more kinds, pulse and DALI ports, PoE, a fibre port's connector (E330). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { EQUIPMENT_KINDS, NET_PORT_KINDS, addEquipment, addEquipmentPorts, netPortsOf, portTerminals, setEquipmentKind, updateEquipmentPort } from "./equipment";
import { PROTOCOLS, newProject } from "./model";
import { addNetwork, offeredFor, portKindsFor } from "./network";
import { parseProject } from "./validate";
import { parsePlantPins, portPrims } from "./symbols";
import { plantPinsParam } from "./ops";

describe("E330: kinds", () => {
  // Three kinds since v0.9 E662: the gateway and the converters a converter, said by its description.
  test("in the ruled order; a kind starts with a description of its own to change, numbered (v0.9 E290)", () => {
    expect(EQUIPMENT_KINDS.map((k) => k.label)).toEqual(["Switch", "Converter", "Patch point"]);
    const p = newProject("t");
    for (const k of EQUIPMENT_KINDS) {
      const it = addEquipment(p, k.value);
      // A patch point's two ports are its own from the start (v0.9 E764).
      expect(it.ports?.length).toBe(k.value === "patch" ? 2 : undefined);
      expect(it.description).toBe(`${k.label} 1`);
      expect(it.terminals).toEqual(k.value === "patch" ? ["~P1", "~P2"] : ["1", "2"]);
    }
  });
});

describe("E330: pulse and DALI ports", () => {
  test("a pulse input: two terminals, grouped as its port, not a network's port", () => {
    const t = portTerminals({ key: "~P1", kind: "pulse", name: "DI1" });
    expect(t.map((x) => x.pin)).toEqual([{ id: "+", group: "DI1" }, { id: "−", group: "DI1" }]);
    expect(NET_PORT_KINDS.find((k) => k.value === "pulse")!.label).toBe("Pulse / digital input");
  });
  test("a DALI port: DA+ and DA−, a bus's port; DALI a protocol a bus can be", () => {
    const t = portTerminals({ key: "~P1", kind: "dali", name: "DALI1" });
    expect(t.map((x) => x.pin)).toEqual([{ id: "DA+", group: "DALI1", port: true }, { id: "DA−", group: "DALI1", port: true }]);
    expect(PROTOCOLS).toContain("DALI");
    const p = newProject("t");
    const loop = addNetwork(p, "bus", "DALI");
    expect(portKindsFor(loop)).toEqual(["dali"]);
    const dc = addEquipment(p, "dali");
    addEquipmentPorts(p, dc.id, "rs485");
    expect(offeredFor(p, loop)).toEqual([]);
    addEquipmentPorts(p, dc.id, "dali");
    expect(offeredFor(p, loop).map((x) => x.id)).toEqual([dc.id]);
  });
  test("named on: DI1, DI2; DALI1", () => {
    const p = newProject("t");
    const it = addEquipment(p, "pulse");
    expect(addEquipmentPorts(p, it.id, "pulse", 2).map((x) => x.name)).toEqual(["DI1", "DI2"]);
    expect(addEquipmentPorts(p, it.id, "dali").map((x) => x.name)).toEqual(["DALI1"]);
  });
});

describe("E330: PoE", () => {
  test("Powers it takes the item's + and − away; unticked they come back; one port at most", () => {
    const p = newProject("t");
    const it = addEquipment(p, "media");
    const [a, b] = addEquipmentPorts(p, it.id, "ethernet", 2);
    updateEquipmentPort(p, it.id, a!.key, { powers: true });
    expect(it.terminals).toEqual([a!.key, b!.key]);
    expect(it.pins?.["1"]).toBeUndefined();
    updateEquipmentPort(p, it.id, b!.key, { powers: true });
    expect(it.ports!.filter((x) => x.powers).map((x) => x.key)).toEqual([b!.key]);
    updateEquipmentPort(p, it.id, b!.key, { powers: false });
    expect(it.terminals).toEqual(["1", "2", a!.key, b!.key]);
    expect(it.pins?.["1"]).toEqual({ id: "+" });
  });
  test("made a patch point, Powers it goes with its power; made something else, + and − come back", () => {
    const p = newProject("t");
    const it = addEquipment(p, "switch");
    const [a] = addEquipmentPorts(p, it.id, "ethernet", 1);
    updateEquipmentPort(p, it.id, a!.key, { powers: true });
    setEquipmentKind(p, it.id, "patch");
    expect(it.ports![0]!.powers).toBeUndefined();
    // Its two ports, one each side of its cable (v0.9 E764).
    expect(it.ports).toHaveLength(2);
    expect(it.terminals[0]).toBe(a!.key);
    setEquipmentKind(p, it.id, "switch");
    expect(it.terminals.slice(0, 3)).toEqual(["1", "2", a!.key]);
  });
});

describe("E330: a fibre port's connector", () => {
  test("SFP to start, named SFP1; SC or LC duplex named FX1; changing it renames a name that's its own", () => {
    const p = newProject("t");
    const it = addEquipment(p, "switch");
    const [f] = addEquipmentPorts(p, it.id, "fibre");
    expect(f).toEqual({ key: f!.key, kind: "fibre", name: "SFP1" });
    updateEquipmentPort(p, it.id, f!.key, { connector: "sc" });
    expect(it.ports![0]).toEqual({ key: f!.key, kind: "fibre", name: "FX1", connector: "sc" });
    updateEquipmentPort(p, it.id, f!.key, { connector: "lc" });
    expect(it.ports![0]!.name).toBe("FX1");
    updateEquipmentPort(p, it.id, f!.key, { name: "UPLINK" });
    updateEquipmentPort(p, it.id, f!.key, { connector: "sfp" });
    expect(it.ports![0]).toEqual({ key: f!.key, kind: "fibre", name: "UPLINK" });
    expect(addEquipmentPorts(p, it.id, "fibre", 1, "lc")[0]!.name).toBe("FX1");
  });
  test("written by it: SFP under Fibre, a duplex under Fibre SC or Fibre LC; drawn by it", () => {
    expect(portTerminals({ key: "~F1", kind: "fibre", name: "SFP1" })[0]!.pin).toEqual({ id: "SFP1", group: "Fibre", shownAs: "fibre" });
    expect(portTerminals({ key: "~F2", kind: "fibre", name: "FX1", connector: "sc" })[0]!.pin).toEqual({ id: "FX1", group: "Fibre SC", shownAs: "fibre", connector: "sc" });
    const sfp = portPrims("fibre", [0, 0], "down");
    const sc = portPrims("fibre", [0, 0], "down", "sc");
    const lc = portPrims("fibre", [0, 0], "down", "lc");
    expect(lc.filter((x) => x.t === "circle").length).toBe(2);
    expect(JSON.stringify(sfp)).not.toBe(JSON.stringify(sc));
    expect(JSON.stringify(sc)).not.toBe(JSON.stringify(lc));
  });
  test("still one terminal and one lead: nothing else changes", () => {
    for (const c of ["sfp", "sc", "lc"] as const) expect(portTerminals({ key: "~F", kind: "fibre", name: "X", connector: c }).length).toBe(1);
  });
});

describe("E330: the file", () => {
  test("a port's connector and Powers it are read back; ST and Powers it on fibre aren't", () => {
    expect(netPortsOf([{ key: "a", kind: "fibre", name: "FX1", connector: "sc" }, { key: "b", kind: "fibre", name: "S", connector: "st" }, { key: "c", kind: "ethernet", name: "E", powers: true }, { key: "d", kind: "fibre", name: "F", powers: true }, { key: "e", kind: "pulse", name: "DI1" }])).toEqual([
      { key: "a", kind: "fibre", name: "FX1", connector: "sc" },
      { key: "b", kind: "fibre", name: "S" },
      { key: "c", kind: "ethernet", name: "E", powers: true },
      { key: "d", kind: "fibre", name: "F" },
      { key: "e", kind: "pulse", name: "DI1" },
    ]);
  });
  test("KS-01 round-trips through the file", () => {
    const { project: p } = buildKs01(null);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    const mcv = back.plant.find((x) => x.equipment === "media")!;
    expect(mcv.ports!.map((x) => [x.kind, x.name, x.connector ?? "", x.powers ?? false])).toEqual([["ethernet", "ETH1", "", true], ["fibre", "FX1", "lc", false]]);
    expect(mcv.terminals.includes("1")).toBe(false);
    const sw = back.plant.find((x) => x.equipment === "switch")!;
    expect(sw.pins?.["~F2"]).toEqual({ id: "FX1", group: "Fibre SC", shownAs: "fibre", connector: "sc" });
  });
});

describe("E330: KS-01", () => {
  test("a pulse converter and a media converter on a sheet of their own; the switch's fibre SFP and SC duplex", () => {
    const { project: p, plant, sheets } = buildKs01(null);
    expect(plant.pulseConverter!.ports!.map((x) => x.name)).toEqual(["DI1", "DI2", "COM A"]);
    expect(plant.pulseConverter!.terminals.slice(0, 2)).toEqual(["1", "2"]);
    expect(plant.mediaConverter!.terminals.some((t) => t === "1" || t === "2")).toBe(false);
    expect(plant.netSwitch!.ports!.filter((x) => x.kind === "fibre").map((x) => [x.name, x.connector ?? "sfp"])).toEqual([["SFP1", "sfp"], ["FX1", "sc"]]);
    const views = sheets.netEquipment.elements.filter((e) => e.symbol === "plant-view").map((e) => e.params.plant);
    expect(views).toEqual([plant.pulseConverter!.id, plant.mediaConverter!.id]);
    // The pin param carries the connector to the drawing.
    const pins = parsePlantPins(plantPinsParam(plant.netSwitch!, p));
    expect(pins.find((x) => x.pin === "~F2")!.connector).toBe("sc");
    expect(pins.find((x) => x.pin === "~F1")!.connector).toBeUndefined();
  });
});
