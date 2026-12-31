// v0.9 E675 (ruled 28 Dec 2026, 22:23, as drafted, a bus's port the drawing's too): a network off a box leaves from the
// box, by its interface's kind; which of the box's ports it uses is the drawing's.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { addNetwork, interfaceName, leavesFromOptions, leavesFromValue, portDrawn, portShown, setLeavesFrom, updateNetwork } from "./network";
import { netCell, netRows } from "./nettable";

describe("v0.9 E675: the box it leaves from, its port the drawing's", () => {
  test("till it's wired, its port by its kind; wired, the port drawn", () => {
    const { project: c } = buildCp02(null);
    const bms = c.networks!.find((n) => n.name === "BMS network")!;
    expect(portDrawn(c, bms)).toBe(false);
    expect(interfaceName(c, bms)).toBe("Plant room controller A15-21 · Ethernet");
    const { project: k } = buildKs01(null);
    const mbus = k.networks!.find((n) => n.name === "M-Bus from the gateway")!;
    expect([portDrawn(k, mbus), portShown(k, mbus)]).toEqual([false, "M-Bus"]);
    const { project: a } = buildCp01(null);
    const fans = a.networks!.find((n) => n.name === "AHU fans bus")!;
    // A bus's port the drawing's too: wired, its port drawn.
    expect([portDrawn(a, fans), portShown(a, fans)]).toEqual([true, "COM A"]);
  });
  test("Leaves from offers the controller and network equipment of its kind, how many free; a box picked takes a free port", () => {
    const { project: c } = buildCp02(null);
    const lan = addNetwork(c, "lan");
    expect(leavesFromOptions(c, lan).map((o) => [o.group, o.label])).toEqual([
      ["Controller", "Plant room controller · 0 of 1 Ethernet free"],
      ["Network equipment", "Network switch, five ports, 24 V AC · 1 of 1 Ethernet free"],
    ]);
    // The controller's one Ethernet is the BMS network's: refused, saying so.
    expect(() => setLeavesFrom(c, lan.id, "ctrl")).toThrow("Plant room controller has no Ethernet interface free");
    const sw = c.plant.find((p) => p.equipment === "switch")!;
    setLeavesFrom(c, lan.id, sw.id);
    expect(lan.port?.plant).toBe(sw.id);
    expect(leavesFromValue(c, lan)).toBe(sw.id);
    // Picked again, its port is kept.
    const was = lan.port!.group;
    setLeavesFrom(c, lan.id, sw.id);
    expect(lan.port!.group).toBe(was);
    setLeavesFrom(c, lan.id, "");
    expect(lan.port).toBeUndefined();
  });
  test("its port wired: read only, moved on the drawing", () => {
    const { project: a } = buildCp01(null);
    const fans = a.networks!.find((n) => n.name === "AHU fans bus")!;
    expect(() => setLeavesFrom(a, fans.id, "")).toThrow("AHU fans bus's port is the drawing's: it's moved on the drawing");
  });
  test("the table's row: off the box · its port, the site's LAN by others", () => {
    const { project: k } = buildKs01(null);
    const mbus = k.networks!.find((n) => n.name === "M-Bus from the gateway")!;
    const says = (id: string) => { const r = netRows(k).find((x) => x.kind === "net" && x.net === id)!; return (["type", "plug", "protocol"] as const).map((c) => netCell(k, r, c).text); };
    expect(says(mbus.id)).toEqual(["Bus", "Gateway, Ethernet to M-Bus · M-Bus", "M-Bus"]);
    const site = k.networks!.find((n) => n.sitsOn)!;
    expect(says(site.id)).toEqual(["Site LAN", "to the site WAN", "Plain Ethernet"]);
    updateNetwork(k, site.id, { sitsOn: false });
    expect(says(site.id)).toEqual(["LAN", "", "Plain Ethernet"]);
  });
});
