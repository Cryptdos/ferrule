// v0.9 E662 (ruled 28 Dec 2026, 16:23 and 23:58, as on the board): network equipment of three kinds, a switch, a
// converter and a patch point, each with its icon; a switch's interfaces Ethernet and fibre only.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject } from "./model";
import { EQUIPMENT_KINDS, addEquipment, addEquipmentPorts, equipmentIcon, equipmentLabel, kindShown, portTerminals, setEquipmentKind } from "./equipment";
import { addNetwork, portKindsFor } from "./network";
import { ICONS } from "../web/icons";

describe("v0.9 E662: three kinds", () => {
  test("a switch, a converter and a patch point; an older kind reads as a converter, kept as it is in the file", () => {
    expect(EQUIPMENT_KINDS.map((k) => [k.value, k.label])).toEqual([["switch", "Switch"], ["converter", "Converter"], ["patch", "Patch point"]]);
    for (const k of ["gateway", "serial", "pulse", "dali", "media", "converter"] as const) expect([kindShown(k), equipmentLabel(k)]).toEqual(["converter", "Converter"]);
    const p = newProject("t");
    const old = addEquipment(p, "gateway");
    expect([old.equipment, old.description]).toEqual(["gateway", "Gateway 1"]);
    expect(addEquipment(p, "converter").description).toBe("Converter 1");
  });
  test("each kind its own icon", () => {
    const icons = EQUIPMENT_KINDS.map((k) => k.icon);
    expect(new Set(icons).size).toBe(3);
    for (const i of icons) expect(ICONS).toHaveProperty(i);
    expect(equipmentIcon("media")).toBe("converter");
  });
  test("a switch's interfaces are Ethernet and fibre alone: another refused; made a switch with one, refused saying which", () => {
    const p = newProject("t");
    const sw = addEquipment(p, "switch");
    addEquipmentPorts(p, sw.id, "ethernet", 4);
    addEquipmentPorts(p, sw.id, "fibre", 1);
    expect(() => addEquipmentPorts(p, sw.id, "rs485", 1)).toThrow("A switch's interfaces are Ethernet and fibre: COM A is RS-485");
    const cv = addEquipment(p, "converter");
    addEquipmentPorts(p, cv.id, "ethernet", 1);
    addEquipmentPorts(p, cv.id, "rs485", 1);
    expect(() => setEquipmentKind(p, cv.id, "switch")).toThrow("A switch's interfaces are Ethernet and fibre: COM A isn't");
    expect(cv.equipment).toBe("converter");
  });
  test("KNX TP an interface of its own, two cores, a KNX line leaving one", () => {
    expect(portTerminals({ key: "~P1", kind: "knx", name: "KNX1" }).map((t) => t.pin.id)).toEqual(["+", "−"]);
    const p = newProject("t");
    expect(portKindsFor(addNetwork(p, "bus", "KNX"))).toEqual(["knx"]);
  });
  test("+ Equipment ▾ offers the three, each with its icon; its card shows its kind's", () => {
    // On *To add* since v0.9 E648; its kind's chips went with its set-up (v0.9 E651): its card's icon says it.
    const add = readFileSync(join(import.meta.dir, "../web/components/NetAddWindow.svelte"), "utf8");
    expect(add).toContain("items={EQUIPMENT_KINDS.map((k) => ({ key: k.value, label: k.label, icon: k.icon }))}");
    const topo = readFileSync(join(import.meta.dir, "../web/components/NetTopo.svelte"), "utf8");
    expect(topo).toContain("<Icon name={equipmentIcon(n.item.equipment)} size={16} />");
    const m = readFileSync(join(import.meta.dir, "../web/components/MenuButton.svelte"), "utf8");
    expect(m).toContain('{#if it.icon}<span class="ico"><Icon name={it.icon} size={16} /></span>{/if}');
  });
});
