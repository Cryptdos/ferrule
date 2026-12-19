/** v0.9 E225: a device made from the part as it's drawn. */
import { describe, expect, test } from "bun:test";
import { deviceFrom, makeDeviceFor, ratingOf } from "./devicefrom";
import { deviceRows } from "./devicerows";
import { partDiffers, partDriven } from "./drives";
import { newProject } from "./model";
import { addElement, addPage, addPlant, linkContact, placePlantView, plantDiffersFromDevice, setDevices, updatePlant } from "./ops";
import { parseProject } from "./validate";

const rig = () => {
  const p = newProject("t");
  const pg = p.pages[0]!;
  const add = (symbol: string, x: number, params: Record<string, string | number | boolean> = {}) => addElement(p, pg.id, symbol, [x, 30], { params });
  const dev = (id: string) => p.devices!.find((d) => d.id === id)!;
  return { p, pg, add, dev };
};

describe("v0.9 E225: New… from the part as it's drawn", () => {
  test("a breaker drawn C20A, three-pole: its device has both, and a second breaker is given the same one", () => {
    const { p, add, dev } = rig();
    const q = add("isolator", 20, { function: "breaker", poles: 3, rating: "C20A", aux: 1 });
    const { id } = makeDeviceFor(p, [`el:${q.id}`]);
    expect(dev(id)).toMatchObject({ name: "New device", kind: "mcb", poles: 3, aux: 1, ratedA: 20, prints: "type C", maker: "", part: "" });
    expect([q.device, partDiffers(p, q)]).toEqual([id, []]);
    const two = add("isolator", 50, { function: "breaker", poles: 3 });
    setDevices(p, [`el:${two.id}`], id);
    expect(two.device).toBe(id);
  });

  test("a rating as it's typed: the amps, and the rest in Prints", () => {
    expect(["C20A", "20A type C", "6 A", "16 A 30 mA", "b10a", "250VA", "1.5 kVA", "as drawn", ""].map(ratingOf)).toEqual([
      { ratedA: 20, prints: "type C" },
      { ratedA: 20, prints: "type C" },
      { ratedA: 6 },
      { ratedA: 16, prints: "30 mA" },
      { ratedA: 10, prints: "type B" },
      { ratingVa: 250 },
      { ratingVa: 1500 },
      {},
      {},
    ]);
  });

  test("a timer's timing and code, a lamp's colour and test terminal, a selector's positions, a contactor's main contacts", () => {
    const { p, add } = rig();
    const t = add("coil", 20, { type: "timer", mode: "off", code: "E" });
    expect(deviceFrom(p, `el:${t.id}`)).toMatchObject({ kind: "timer", timing: "off", code: "E" });
    const l = add("lamp", 40, { colour: "Rd", testPin: true });
    expect(deviceFrom(p, `el:${l.id}`)).toMatchObject({ kind: "lamp", colour: "Rd", testPin: true });
    const s = add("selector", 60, { positions: "3" });
    expect(deviceFrom(p, `el:${s.id}`)).toMatchObject({ kind: "selector", positions: 3, poles: 1 });
    const k = add("coil", 80, { type: "contactor" });
    const km = add("isolator", 100, { function: "contactor", poles: 4, mainNc: 2 });
    linkContact(p, km.id, k.id);
    expect(deviceFrom(p, `el:${k.id}`)).toMatchObject({ kind: "contactor", mainNc: 2 });
    for (const el of [t, l, s, k]) {
      makeDeviceFor(p, [`el:${el.id}`]);
      expect(partDiffers(p, el)).toEqual([]);
      expect(partDriven(p, el).every((x) => String(x.value) === String(x.own))).toBe(true);
    }
    // Main contacts worked by a coil have the coil's: they're on no list of what takes a device.
    expect(deviceRows(p).some((r) => r.key === `el:${km.id}`)).toBe(false);
  });

  test("a plant with nine terminals: its device has the nine, and they don't differ", () => {
    const { p, pg, dev } = rig();
    const it = addPlant(p, "AHU-01", "Air handling unit", ["L", "N", "1", "2", "3", "4", "5", "6", "7"], { pins: { L: { group: "SUPPLY" }, N: { group: "SUPPLY" } } });
    placePlantView(p, pg.id, it.id, [40, 60]);
    const { id, took } = makeDeviceFor(p, [`plant:${it.id}`]);
    expect([dev(id).kind, dev(id).terminals!.length, it.terminals.length]).toEqual(["plant", 9, 9]);
    expect([plantDiffersFromDevice(it, dev(id)), took[0]?.removed]).toEqual([false, 0]);
    expect(parseProject(JSON.parse(JSON.stringify(p))).devices![0]!.terminals!.length).toBe(9);
  });

  test("with a device already it's a copy of that one, the part's own terminals over it, its name to change", () => {
    const { p, dev } = rig();
    addPage(p, "Two");
    const it = addPlant(p, "AHU-01", "Air handling unit", ["1", "2", "3", "4"]);
    const { id } = makeDeviceFor(p, [`plant:${it.id}`]);
    Object.assign(dev(id), { name: "AHU generic", maker: "Maker A", w: 400, va: 250 });
    const serial = dev(id).serial;
    // Speed control added to this one.
    updatePlant(p, it.id, { terminals: ["1", "2", "3", "4", "5", "6"] });
    const made = makeDeviceFor(p, [`plant:${it.id}`]).id;
    expect(dev(made)).toMatchObject({ maker: "Maker A", w: 400, va: 250 });
    expect([dev(made).terminals!.map((t) => t.n), dev(id).terminals!.length]).toEqual([["1", "2", "3", "4", "5", "6"], 4]);
    expect([dev(made).name === "AHU generic", dev(made).serial === serial, it.device]).toEqual([false, false, made]);
  });

  test("a breaker drawn with fewer poles than its device: the copy has the breaker's", () => {
    const { p, add, dev } = rig();
    const q = add("isolator", 20, { function: "breaker", poles: 3, rating: "C20A" });
    const { id } = makeDeviceFor(p, [`el:${q.id}`]);
    q.params.poles = 2;
    q.params.rating = "";
    const made = makeDeviceFor(p, [`el:${q.id}`]).id;
    expect([dev(made).poles, dev(made).ratedA, dev(id).poles]).toEqual([2, 20, 3]);
  });

  test("with no part picked, a plain one", () => {
    const { p } = rig();
    expect(deviceFrom(p, undefined)).toEqual({ name: "New device", maker: "", part: "", d: 0, kind: "", w: 20, h: 40 });
  });
});
