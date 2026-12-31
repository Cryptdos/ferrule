/**
 * v0.8.x14 step 1: the Network view (E326, E327, E328). What can go on a network and the diagram's marking are pure and
 * run here; the fold and the highlight live in components that can't be run under `bun test`, so this reads their source.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildKs01 } from "../bench/ks01";
import { newProject, plantLabel } from "../core/model";
import { addNetwork, networkData, networkDiagram, offeredFor, putOnNetwork } from "../core/network";
import { addPlant } from "../core/ops";
import { setPlantDesign } from "../core/design";
import { addEquipment, addEquipmentPorts } from "../core/equipment";

const src = (f: string) => readFileSync(join(import.meta.dir, f), "utf8");

describe("E326: the picked network stands out", () => {
  test("every prim of a network's drawing says which it is; the controller's box is none's", () => {
    const { project: p } = buildKs01(null);
    const { prims } = networkDiagram(networkData(p));
    const ids = new Set(p.networks!.map((n) => n.id));
    for (const n of p.networks!) expect(prims.some((x) => x.net === n.id)).toBe(true);
    expect(prims.every((x) => x.net === undefined || ids.has(x.net))).toBe(true);
    // The controller's box and words are of no network.
    expect(prims.some((x) => x.t === "text" && x.net === undefined)).toBe(true);
    // A network's heading is its own.
    const mbus = p.networks!.find((n) => n.name === "M-Bus from the gateway")!;
    expect(prims.some((x) => x.t === "text" && x.net === mbus.id && x.text.includes("M-Bus from the gateway"))).toBe(true);
  });
  test("the view passes the picked network; the sheet and the PDF never do", () => {
    const view = src("components/NetworkView.svelte");
    // The Draft read only since v0.9 E666 (E69 and E70's picks turned round): a network clicked on it is lit, clicked again
    // unlit; nothing's picked and no properties open. The sheet and the PDF draw it unlit.
    expect(view).toContain("<Prims prims={diagram.prims} pick={lit ?? undefined} onpick={(q) => (lit = q.net && q.net !== lit ? q.net : null)} canPick={(q) => !!q.net} />");
    // The picked card on the concept (the list's row before v0.9 E648): an accent edge, ringed.
    expect(src("components/NetTopo.svelte")).toMatch(/\.card\.on \{\s*border-color: var\(--accent\);\s*box-shadow: 0 0 0 2px var\(--picked\);/);
    const prims = src("components/Prims.svelte");
    expect(prims).toMatch(/\.hl \{\s*--prim-ink: var\(--accent\);/);
    // Nothing else draws with a pick.
    for (const f of ["components/Sheet.svelte", "components/ElementView.svelte"]) {
      try {
        expect(src(f)).not.toContain("pick={");
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
      }
    }
  });
});

describe("E327, turned round by E348: a network's devices are a card under the picture", () => {
  const view = src("components/NetworkView.svelte");
  test("no Devices on it under the picture (v0.9 E650): what's on a network is on the concept", () => {
    expect(view).not.toContain("devOpen");
    expect(view).not.toContain('class="dfoot"');
    expect(view).not.toContain("<strong>Devices on it</strong>");
    expect(view).not.toContain('<table class="addr">');
  });
  test("a set added from a network's + or dragged from To add, picked to set it up (v0.9 E648; *+ Set* went with the card, v0.9 E650)", () => {
    const topo = src("components/NetTopo.svelte");
    expect(topo).toContain('{ label: "A set", hint: "many of one kind, counted", run: () => act((p) => ({ set: addNetSet(p, n.net.id).id, net: n.net.id })) },');
    expect(topo).toContain("if (on) onpick({ set: made, net: on.id });");
    expect(src("components/NetAddWindow.svelte")).toContain('ondragstart={(e) => start(e, { kind: "newset" })}');
  });
});

describe("E328: Put a device on it lists only what can go on that network", () => {
  test("KS-01: M-Bus from the gateway offers nothing, Bus with sets only equipment with a free RS-485 port; a LAN offers its Ethernet plant, the switch and a patch point", () => {
    const { project: p } = buildKs01(null);
    const offered = (name: string) => offeredFor(p, p.networks!.find((n) => n.name === name)!).map(plantLabel);
    // The network concept's M-Bus meters (KS-01's since v0.9.x15 PR 10), on its M-Bus, speak M-Bus: offered, to move.
    expect(offered("M-Bus from the gateway")).toEqual(["HM-01", "HM-02", "WM-01"]);
    // Bus with sets: of equipment, only that with a free RS-485 port (sheet 26's pulse converter, v0.8 E330, and the
    // concept's on Modbus RTU 1); the concept's Modbus RTU devices besides.
    const bus = p.networks!.find((n) => n.name === "Bus with sets")!;
    expect(offeredFor(p, bus).filter((x) => x.equipment).map((x) => x.description)).toEqual(["Pulse converter, four inputs", "Pulse converter 1"]);
    const lan = p.networks!.find((n) => n.name === "LAN with a set")!;
    const items = offeredFor(p, lan);
    // No hardwired plant, no module; the gateway's one Ethernet port is taken by the LAN it's on. A patch point since
    // v0.9 E764: it has two ports, one each side of its cable.
    expect(items.every((it) => !it.module && (it.equipment || it.connects))).toBe(true);
    expect(items.some((it) => it.equipment === "patch")).toBe(true);
    expect(items.some((it) => it.equipment === "gateway")).toBe(false);
    expect(items.some((it) => it.equipment === "switch")).toBe(true);
  });
  test("by device, by protocol, by the plant's own ports", () => {
    const p = newProject("t");
    const lan = addNetwork(p, "lan", "BACnet/IP");
    const bus = addNetwork(p, "bus", "Modbus RTU");
    const mbus = addNetwork(p, "bus", "M-Bus");
    const hard = addPlant(p, "", "Pump", ["1", "2"]);
    const loose = addPlant(p, "", "Comms, no ports drawn", []);
    setPlantDesign(p, loose.id, { connects: "comms" });
    const rtu = addPlant(p, "", "Meter", ["~+", "~-"], { pins: { "~+": { id: "+", group: "COM", port: true }, "~-": { id: "-", group: "COM", port: true } } });
    setPlantDesign(p, rtu.id, { connects: "comms", protocol: "Modbus RTU" });
    const names = (n: typeof lan) => offeredFor(p, n).map((x) => x.description);
    expect(names(lan)).toEqual(["Comms, no ports drawn"]);
    expect(names(bus)).toEqual(["Comms, no ports drawn", "Meter"]);
    expect(names(mbus)).toEqual(["Comms, no ports drawn"]);
    expect(names(lan)).not.toContain(hard.description);
    // A device that says what it speaks governs.
    p.devices = [{ id: "d1", name: "Thing", maker: "", part: "", kind: "plant", w: 0, h: 0, d: 0, comms: { serial: ["M-Bus"] } } as never];
    hard.device = "d1";
    expect(names(mbus)).toContain("Pump");
    expect(names(bus)).not.toContain("Pump");
    expect(names(lan)).not.toContain("Pump");
    // Equipment: a free port of the network's kind; one on it already never.
    const sw = addEquipment(p, "switch");
    expect(names(lan)).not.toContain(sw.description);
    addEquipmentPorts(p, sw.id, "ethernet", 2);
    expect(names(lan)).toContain(sw.description);
    expect(names(bus)).not.toContain(sw.description);
    // A patch point's two ports are its own (v0.9 E764), Ethernet: on a LAN, never a bus.
    const pp = addEquipment(p, "patch");
    expect(names(lan)).toContain(pp.description);
    expect(names(bus)).not.toContain(pp.description);
    putOnNetwork(p, [loose.id], lan.id);
    expect(names(lan)).not.toContain("Comms, no ports drawn");
  });
  test("the concept offers only these, and no box with none; no (hardwired now)", () => {
    // A network's + since v0.9 E648 (*Put a device on it…* went with its card, v0.9 E650): offered only where there's one.
    const topo = src("components/NetTopo.svelte");
    expect(topo).toContain("return offeredFor(editor.project, net).filter((x) => !on.has(x.id) && !x.equipment);");
    expect(topo).toContain('...(candidates(n.net.id).length ? [{ label: "A device on it…", hint: "from the plant that can go on it", devices: n.net.id }] : []),');
    for (const f of ["components/NetworkView.svelte", "components/NetTopo.svelte"]) expect(src(f)).not.toContain("hardwired now");
  });
});
