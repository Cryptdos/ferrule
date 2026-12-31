/** v0.8.x13 step 15: network equipment made and kept in the Network view, its device and ports (E324a). */
import { describe, expect, test } from "bun:test";
import { buildCp02 } from "../bench/cp02";
import { FORMAT_VERSION, newProject } from "./model";
import { SUITS } from "./ga";
import { addEquipment, addEquipmentPorts, equipmentOf, moveEquipmentPort, portsText, removeEquipmentPort, setEquipmentKind, updateEquipmentPort } from "./equipment";
import { systemGroups } from "./design";
import { deviceKeySuits, ethernetGroups, portGroups } from "./ops";
import { isNetSwitch } from "./network";
import { parseProject } from "./validate";
import { portsMate } from "./model";

describe("E324a: network equipment", () => {
  test("the format moves on; Network equipment is a thing a device suits", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(69);
    expect(SUITS.some((s) => s.key === "netEquipment" && s.label === "Network equipment")).toBe(true);
  });
  test("added in the Network view: in the panel, + and − (but a patch point), not plant in Equipment", () => {
    const p = newProject("t");
    const sw = addEquipment(p, "switch");
    const pp = addEquipment(p, "patch");
    // A generic description to change, numbered (v0.9 E290): network equipment always has one.
    expect([sw.inPanel, sw.terminals, sw.description]).toEqual([true, ["1", "2"], "Switch 1"]);
    // A patch point is drawn as a box with its two sockets since v0.9 E764: their terminals are its ports'.
    expect(pp.terminals).toEqual(["~P1", "~P2"]);
    expect(equipmentOf(p).length).toBe(2);
    expect(systemGroups(p).flatMap((g) => g.plant).length).toBe(0);
    expect(deviceKeySuits(p, `plant:${sw.id}`)).toEqual(["netEquipment"]);
    expect(isNetSwitch(p, sw)).toBe(true);
  });
  test("ports a row each, added several at once, named on; serial ports' cores grouped as their port", () => {
    const p = newProject("t");
    const gw = addEquipment(p, "gateway");
    addEquipmentPorts(p, gw.id, "ethernet", 2);
    addEquipmentPorts(p, gw.id, "fibre", 1);
    addEquipmentPorts(p, gw.id, "mbus", 1);
    addEquipmentPorts(p, gw.id, "rs485", 1);
    expect(gw.ports!.map((x) => x.name)).toEqual(["ETH1", "ETH2", "SFP1", "MBUS1", "COM A"]);
    expect(portsText(gw)).toBe("2 × Ethernet, 1 × Fibre, 1 × M-Bus, 1 × RS-485");
    expect(ethernetGroups(gw)).toEqual(["Ethernet", "Fibre"]);
    expect(portGroups(gw)).toEqual(["MBUS1", "COM A"]);
    expect(gw.terminals.slice(0, 2)).toEqual(["1", "2"]);
    expect(gw.terminals.length).toBe(2 + 2 + 1 + 2 + 3);
    // Renamed, moved and removed: the power terminals stay first.
    updateEquipmentPort(p, gw.id, gw.ports![0]!.key, { name: "LAN" });
    moveEquipmentPort(p, gw.id, gw.ports![4]!.key, 0);
    expect(gw.ports!.map((x) => x.name)).toEqual(["COM A", "LAN", "ETH2", "SFP1", "MBUS1"]);
    removeEquipmentPort(p, gw.id, gw.ports![1]!.key);
    expect(gw.ports!.length).toBe(4);
    expect(() => updateEquipmentPort(p, gw.id, gw.ports![1]!.key, { name: "COM A" })).toThrow(/Two ports/);
    // Kept in the file.
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.plant[0]!.ports).toEqual(gw.ports);
    expect(back.plant[0]!.equipment).toBe("gateway");
  });
  test("made a patch point its power goes; fibre mates only fibre", () => {
    const p = newProject("t");
    const q = addEquipment(p, "switch");
    setEquipmentKind(p, q.id, "patch");
    expect(q.terminals).toEqual(["~P1", "~P2"]);
    setEquipmentKind(p, q.id, "converter");
    expect(q.terminals.slice(0, 2)).toEqual(["1", "2"]);
    expect(portsMate("fibre", "fibre")).toBe(true);
    expect(portsMate("fibre", "ethernet")).toBe(false);
  });
  test("CP-02's switch is network equipment, its ports as they were drawn", () => {
    const { project: p } = buildCp02(null);
    const sw = equipmentOf(p);
    expect(sw.map((x) => [x.equipment, portsText(x)])).toEqual([["switch", "5 × Ethernet"]]);
  }, 30000);
});
