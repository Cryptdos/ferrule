import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { addController, addModule } from "./controllers";
import { updateChannel } from "./design";
import { FORMAT_VERSION, newProject } from "./model";
import { generatePins, outputLimit } from "./modules";
import { deleteElements, updateProjectDevice } from "./ops";
import * as sim from "./sim";
import { deviceOver, highestPole, supplyLoads } from "./supplyload";
import { parseProject } from "./validate";

const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const rules = readFileSync(new URL("../../docs/rules.md", import.meta.url), "utf8");

describe("E338: a controller's digital outputs, relay or transistor, and what each can switch", () => {
  test("Generate gives every output it makes its kind and most; a power output its most", () => {
    const g = generatePins({ channels: 4, ids: "C NO", first: 1, group: "DO#", form: "contact", outType: "relay", maxA: 2 });
    expect(g.points.every((q) => q.outType === "relay" && q.maxA === 2)).toBe(true);
    const ps = generatePins({ channels: 0, ids: "+V 0V", first: 1, group: "24V out", form: "supply-out", outType: "relay", maxA: 0.2 });
    expect(ps.points[0]).toMatchObject({ form: "supply-out", maxA: 0.2 });
    expect(ps.points[0]!.outType).toBeUndefined();
    // An input made is given neither.
    expect(generatePins({ channels: 2, ids: "I C", first: 1, group: "DI#", form: "dry-in", outType: "relay", maxA: 2 }).points.some((q) => q.maxA || q.outType)).toBe(false);
  });

  test("each output overridden on its own; its device's govern where it holds them (R46), the lines saying it's its device's", () => {
    const p = newProject("t");
    const c = addController(p, "c");
    const m = addModule(p, c.id, { type: "do", channels: 2, pattern: { ids: "C NO", group: "DO#", form: "contact", outType: "relay", maxA: 2 } });
    updateChannel(p, m.id, "DO2", { outType: "transistor", maxA: 0.5 });
    expect(outputLimit(p, m, m.points![1]!)).toMatchObject({ type: "transistor", maxA: 0.5, typeFromDevice: false, maxFromDevice: false });
    p.devices = [{ id: "d", serial: "ABCDEFGH", name: "DO-2", maker: "", part: "", kind: "module", w: 18, h: 90, d: 0 }];
    m.device = "d";
    updateProjectDevice(p, "d", { doMaxA: 3 });
    expect(outputLimit(p, m, m.points![1]!)).toMatchObject({ type: "transistor", maxA: 3, typeFromDevice: false, maxFromDevice: true });
    updateProjectDevice(p, "d", { doType: "relay" });
    expect(outputLimit(p, m, m.points![1]!)).toMatchObject({ type: "relay", typeFromDevice: true });
    expect(() => updateChannel(p, m.id, "DO1", { sensor: "passive" })).toThrow();
    expect(web("ModuleSetUp.svelte")).toContain('off: "Its module\'s device says"');
    expect(web("ModuleSetUp.svelte")).toContain('label: "Max current"');
    expect(web("DeviceProps.svelte")).toContain("24 V out");
  });

  const { project: ks } = buildKs01(null);
  const sheet = ks.pages.find((pg) => pg.title === "Controller outputs")!;
  const ids = new Set(sheet.elements.map((e) => e.id));
  const here = (p = ks) => checkProject(p).filter((f) => !f.key && (f.ids ?? []).some((i) => ids.has(i))).map((f) => f.message);

  test("KS-01 sheet 34: DO2's heater over 2 A, DO3's transistor on AC, the 24 V out over 0.2 A; DO1's interposing relay quiet", () => {
    const m = here();
    expect(m).toHaveLength(3);
    expect(m[0]).toMatch(/^A34-\d+:DO2 switches Panel heater Power \(E34-\d+\): 3\.00 A at most, over its 2 A: switch it through a relay \(an interposing relay's coil on the output, its contact switching the load\)$/);
    expect(m[1]).toMatch(/^A34-\d+:DO3 is a transistor output, which switches DC only; it switches P34-\d+ on AC$/);
    expect(m[2]).toMatch(/^A34-\d+:24V out gives 0\.24 A at most to Transmitter 1 Power .* and Transmitter 4 Power \(B34-\d+\), over its 0\.2 A: feed them from the panel's own 24 V instead$/);
    expect(m.some((x) => x.includes(":DO1 "))).toBe(false);
  });

  test("Simulate: DO2 on, its heater's 3 A is over its 2 A live, as a protective device over its rating is", () => {
    const c = sim.compile(ks);
    const doMod = ks.plant.find((x) => x.module?.type === "do" && (x.points ?? []).length === 4)!;
    let s = sim.initialState(c);
    s = sim.settle(c, { ...s, inputs: { ...s.inputs, [`plant:${doMod.id}:DO2`]: 1 } });
    const L = supplyLoads(ks, c, s);
    const d = L.devices.find((x) => x.id === `plant:${doMod.id}:DO2`)!;
    expect(d.ratedA).toBe(2);
    expect(highestPole(d.poles.live)).toBeCloseTo(3);
    expect(deviceOver(d)).toEqual({ live: true, max: true });
    const one = L.devices.find((x) => x.id === `plant:${doMod.id}:DO1`)!;
    expect(deviceOver(one).max).toBe(false);
  });

  test("a transmitter less: 0.18 A, under; nothing set on any output: nothing worked out, nothing said", () => {
    const q = parseProject(JSON.parse(JSON.stringify(ks)));
    const pg = q.pages.find((x) => x.title === "Controller outputs")!;
    const tx = pg.elements.find((e) => e.symbol === "plant-view" && q.plant.find((x) => x.id === e.params.plant)?.description === "Transmitter 4")!;
    deleteElements(q, pg.id, [tx.id]);
    expect(here(q).some((x) => x.includes("24V out"))).toBe(false);
    for (const it of q.plant) for (const pt of it.points ?? []) {
      delete pt.maxA;
      delete pt.outType;
    }
    expect(here(q)).toEqual([]);
    expect([...(sim.compile(q).poles ?? new Map()).values()].some((x) => x.kind === "output")).toBe(false);
  });

  test("kept in the file; R33 struck through and R50 in its place", () => {
    // Moved on by later steps (v0.9 E1 on).
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(77);
    const q = parseProject(JSON.parse(JSON.stringify(ks)));
    const doMod = q.plant.find((x) => x.module?.type === "do" && (x.points ?? []).length === 4)!;
    expect(doMod.points!.map((x) => [x.outType, x.maxA])).toEqual([["relay", 2], ["relay", 2], ["transistor", 2], ["relay", 2]]);
    expect(rules).toMatch(/~~\*\*R33\. Loads and ratings are Simulate's alone\*\*/);
    expect(rules).toMatch(/\*\*R50\. /);
  });
});
