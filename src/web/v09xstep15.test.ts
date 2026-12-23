import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject } from "../core/model";
import * as net from "../core/network";

const view = readFileSync(join(import.meta.dir, "components/NetworkView.svelte"), "utf8");

describe("v0.9 E51: Devices on it fits its rows", () => {
  test("the card is sized by its rows, with a least height, not stretched to fill", () => {
    expect(view).toContain('<div class="pt-card fits">');
    expect(view).toMatch(/\.pt-card\.fits \{[^}]*flex: none;[^}]*min-height: 96px;/);
  });
});

describe("v0.9 E52: + Add equipment at the list's head", () => {
  test("beside + Network in the list's head, not at its foot", () => {
    const head = view.indexOf('<div class="acts">');
    // + Equipment ▾, a menu button since v0.9 E324.
    const add = view.indexOf('label="+ Equipment ▾"');
    expect(head).toBeGreaterThan(0);
    expect(add).toBeGreaterThan(head);
    // Its heading folds since v0.9 E307, its arrow a mark of its own.
    expect(add).toBeLessThan(view.indexOf(" Networks · {nets.length}"));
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

  test("Kind offers both, asked first since v0.9 E309; the protocols are narrowed to it", () => {
    expect(view).not.toContain('auto: kindsFor(net.protocol).length === 1');
    expect(view).toContain('<button class="pt-chip" class:on={net.kind === "lan"}');
    expect(view).toContain('<button class="pt-chip" class:on={net.kind === "bus"}');
    expect(view).toContain("only={protocolsFor(net.kind)}");
  });
});

describe("v0.9 E54: network equipment's ports edited in place (R49 turned round in part)", () => {
  test("a Ports card under the diagram, its rows edited there: kind, name, Powers it, ✕ and Add", () => {
    const card = view.indexOf('<div class="pt-card ports">');
    expect(card).toBeGreaterThan(view.indexOf('<div class="picture">'));
    const body = view.slice(card, view.indexOf("{#if net && !eqPick}", card));
    for (const s of ['class="portrow"', "updateEquipmentPort(", "Powers it", "removeEquipmentPort(", "addEquipmentPorts(", "moveEquipmentPort("]) expect(body).toContain(s);
    expect(view).not.toContain('<table class="plain">');
  });

  test("no fly-out for them: the equipment's Set up holds its kind, device and description", () => {
    const fly = view.slice(view.indexOf("{#if setUp && eqPick}"), view.indexOf("{:else if setUp && net}"));
    // As steps since v0.9 E333: Kind, Device and Description, their bodies a snippet of their own.
    const body = view.slice(view.indexOf("{#snippet eqBody"), view.indexOf("{#snippet netBody"));
    expect(fly).toContain("<Steps steps={eqSteps} bind:open={eqOpen} body={eqBody} />");
    for (const s of ["setEquipmentKind(", "setDevices(", 'aria-label="Description"']) expect(body).toContain(s);
    for (const s of ['class="portrow"', "addEquipmentPorts(", "removeEquipmentPort("]) expect(fly + body).not.toContain(s);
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
