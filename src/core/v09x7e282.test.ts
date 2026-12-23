/** v0.9.x7 PR 7: network and bus converters (E282). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { FORMAT_VERSION, newProject, type GaItem, type PlantItem } from "./model";
import { addGaItem, addPlant, addProjectDevice, ensurePanel, updateProjectDevice } from "./ops";
import { parseProjectDevices } from "./devices";
import { panelPlates } from "./ga";
import { converterModel } from "./partmodels";
import { panel3d } from "./panel3d";
import { bounds, type Solid } from "./solids";

const flat = (ss: Solid[]): Solid[] => ss.flatMap((s) => (s.t === "group" ? [s, ...flat(s.parts)] : [s]));
const of = (ss: Solid[], c: string) => flat(ss).filter((s) => "c" in s && s.c === c);
const words = (ss: Solid[]) => flat(ss).flatMap((s) => (s.t === "text" ? [s.s] : []));
const glows = (ss: Solid[]) => flat(ss).flatMap((s) => (s.t !== "group" && s.t !== "text" && s.t !== "paths" && s.glow ? [s.glow] : []));

describe("v0.9 E282: network and bus converters", () => {
  test("Style on network equipment: Switch to start, or Converter", () => {
    const [c, s] = parseProjectDevices([
      { id: "c", name: "C", kind: "netEquipment", w: 70, h: 90, d: 62, style: "converter" },
      { id: "s", name: "S", kind: "relay", w: 16, h: 80, d: 60, style: "converter" },
    ]);
    expect([c!.style, s!.style]).toEqual(["converter", undefined]);
    const dp = readFileSync(new URL("../web/components/DeviceProps.svelte", import.meta.url), "utf8");
    expect(dp).toContain('<option value="">Switch</option><option value="converter">Converter</option>');
  });
  test("a dark module its width: green terminals along its top, its name, what it speaks, PWR and RUN lit, a light a bus, its Ethernet port", () => {
    const m = converterModel({ w: 70, h: 90, d: 62 }, { speaks: "Ethernet  RS-485", buses: 2, eth: true, terminals: 6 });
    expect(words(m)).toEqual(expect.arrayContaining(["Converter", "Ethernet  RS-485", "PWR", "RUN", "BUS 1", "BUS 2", "ETH"]));
    expect(glows(m)).toEqual(["power", "power"]);
    expect(of(m, "#2fa24a").length).toBe(2);
    expect(of(m, "#b9bfc3").length).toBe(1);
    expect(Math.round(bounds(m).x[1])).toBe(70);
  });
  test("narrower than 30 mm, an expansion module: its lights and the socket it clips by, no name and no port", () => {
    const m = converterModel({ w: 18, h: 90, d: 62 }, { speaks: "RS-485", buses: 1, eth: false, terminals: 2 });
    expect(words(m)).toEqual(expect.arrayContaining(["PWR", "RUN", "BUS", "EXP"]));
    expect(words(m)).not.toContain("Converter");
    expect(of(m, "#b9bfc3").length).toBe(0);
  });
  test("the format moves on, once in PR 7: a terminal's colour (E273), a contactor's built-in auxiliaries (E276), this style", () => {
    // Moved on since by later builds (v0.9.x8: 123 by E377, 124 by E345).
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(122);
  });
  test("in a panel: network equipment by its device's Style, its buses and what it speaks from its ports", () => {
    const p = newProject("t");
    ensurePanel(p);
    const plate = panelPlates(p)[0]!;
    const pl: PlantItem = addPlant(p, "GW1", "Gateway", ["1", "2", "~P1", "~P2+", "~P2-"], { pins: { "~P1": { shownAs: "ethernet" }, "~P2+": { id: "+", group: "COM A", port: true }, "~P2-": { id: "-", group: "COM A", port: true } } });
    pl.equipment = "converter";
    pl.ports = [{ key: "~P1", kind: "ethernet", name: "ETH1" }, { key: "~P2", kind: "rs485", name: "COM A" }];
    const d = addProjectDevice(p, { name: "Gateway", maker: "", part: "", kind: "netEquipment", w: 70, h: 90, d: 62 });
    pl.device = d.id;
    const it: GaItem = addGaItem(p, plate.id, { kind: "device", x: 50, y: 50, w: 70, h: 90, refs: [], module: pl.id });
    const switchLook = panel3d(p)!.blocks.find((b) => b.id === it.id)!.model!;
    expect(words(switchLook)).toContain("Industrial switch");
    updateProjectDevice(p, d.id, { style: "converter" });
    const m = panel3d(p)!.blocks.find((b) => b.id === it.id)!.model!;
    expect(words(m)).toEqual(expect.arrayContaining(["Converter", "Ethernet  RS-485", "BUS", "ETH"]));
  });
});
