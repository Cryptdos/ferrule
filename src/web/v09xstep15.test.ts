import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject } from "../core/model";
import * as net from "../core/network";

const view = readFileSync(join(import.meta.dir, "components/NetworkView.svelte"), "utf8");

describe("v0.9 E51: Devices on it fits its rows", () => {
  test("no Devices on it card (v0.9 E650): the picture takes the page's whole height", () => {
    expect(view).not.toContain('<div class="pt-card fits">');
    expect(view).toMatch(/\.picture \{\s*flex: 1 1 auto;\s*min-height: 0;/);
  });
});

describe("v0.9 E52: + Add equipment at the list's head", () => {
  test("on To add, under its search (v0.9 E648: the list's head went with the list), not at a foot", () => {
    const add = readFileSync(join(import.meta.dir, "components/NetAddWindow.svelte"), "utf8");
    expect(add.indexOf('type="search"')).toBeGreaterThan(0);
    expect(add.indexOf('label="+ Equipment ▾"')).toBeGreaterThan(add.indexOf('type="search"'));
    expect(view).not.toContain('<div class="acts">');
    expect(view).not.toContain("+ Add equipment…");
  });
});

describe("v0.9 E53: a network's kind offered by its protocol", () => {
  test("an Ethernet protocol a LAN, a serial one a bus, KNX or one typed either", () => {
    const kinds = (net as unknown as { kindsFor: (p: string) => string[] }).kindsFor;
    expect(typeof kinds).toBe("function");
    expect(kinds("BACnet/IP")).toEqual(["lan"]);
    expect(kinds("Modbus TCP")).toEqual(["lan"]);
    expect(kinds("M-Bus")).toEqual(["bus"]);
    expect(kinds("Modbus RTU")).toEqual(["bus"]);
    expect(kinds("BACnet MS/TP")).toEqual(["bus"]);
    expect(kinds("KNX")).toEqual(["lan", "bus"]);
    expect(kinds("Our own")).toEqual(["lan", "bus"]);
  });

  test("M-Bus can't be a LAN: given together, refused, and nothing changes", () => {
    const p = newProject("t");
    const n = net.addNetwork(p, "bus", "M-Bus");
    // The kind alone clears the protocol since v0.9 E309 (the kind asked first); with the protocol given too, refused.
    expect(() => net.updateNetwork(p, n.id, { kind: "lan", protocol: "M-Bus", name: "Meters" })).toThrow("M-Bus can't be a LAN");
    expect(n.kind).toBe("bus");
    expect(n.name).not.toBe("Meters");
  });

  test("a protocol with one kind sets it; added with a kind it can't be, it takes its protocol's", () => {
    const p = newProject("t");
    const n = net.addNetwork(p, "lan", "BACnet/IP");
    net.updateNetwork(p, n.id, { protocol: "Modbus RTU" });
    expect(n.kind).toBe("bus");
    net.updateNetwork(p, n.id, { protocol: "BACnet/IP" });
    expect(n.kind).toBe("lan");
    net.updateNetwork(p, n.id, { protocol: "KNX" });
    expect(n.kind).toBe("lan");
    expect(net.addNetwork(p, "lan", "M-Bus").kind).toBe("bus");
  });

  test("its kind the one it's made as, off its box (a bus off serial, a LAN off Ethernet); the protocols are narrowed to it (v0.9 E652)", () => {
    expect(view).not.toContain('auto: kindsFor(net.protocol).length === 1');
    const topo = readFileSync(join(import.meta.dir, "components/NetTopo.svelte"), "utf8");
    expect(topo).toContain('{ label: "A bus off it", hint: `from a serial interface it has free (${r.serial})`');
    const props = readFileSync(join(import.meta.dir, "components/NetProps.svelte"), "utf8");
    expect(props).toContain("...PROTOCOLS.filter((p) => protocolsFor(net.kind).includes(p) || p === net.protocol)");
  });
});

describe("v0.9 E54: network equipment's ports edited in place (R49 turned round in part)", () => {
  test("its interfaces in a window from its card (v0.9 E653), a data grid: kind, name, connector, Powers it, added at its foot", () => {
    // The Ports card under the diagram went with v0.9 E650 and E653.
    expect(view).not.toContain('<div class="pt-card ports">');
    expect(view).toContain('<Modal title="Interfaces · {named(q)}" store="network-interfaces" width={720}');
    const grid = readFileSync(join(import.meta.dir, "components/IfaceGrid.svelte"), "utf8");
    for (const s of ["<DataGrid", "updateEquipmentPort(", '"Powers it"', "removeEquipmentPort(", "addEquipmentPorts(", "moveEquipmentPort("]) expect(grid).toContain(s);
    expect(view).not.toContain('<table class="plain">');
  });

  test("no fly-out and no set-up of its own (v0.9 E651): its description and device on its card, the rest in its Properties", () => {
    expect(view).not.toContain("{#if setUp && eqPick}");
    expect(view).not.toContain("<Steps ");
    const topo = readFileSync(join(import.meta.dir, "components/NetTopo.svelte"), "utf8");
    for (const s of ["setDevices(", 'aria-label="Its description"']) expect(topo).toContain(s);
    for (const s of ['class="portrow"', "addEquipmentPorts(", "removeEquipmentPort("]) expect(view + topo).not.toContain(s);
  });
});

describe("v0.9 E54: R49 reworded", () => {
  test("rules.md says equipment's ports are edited in place, not in its fly-out", () => {
    const rules = readFileSync(join(import.meta.dir, "../../docs/rules.md"), "utf8");
    const r49 = rules.split("\n").filter((l) => l.startsWith("- **R49.")).at(-1)!;
    expect(r49).toContain("E54");
    expect(r49).toMatch(/ports/);
  });
});
