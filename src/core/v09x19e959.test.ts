/** v0.9 E959: *no draw set* counts only what can be given one, and a finished example says nothing amber in Simulate. */
import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { newDeviceFor } from "./devicerows";
import type { Project } from "./model";
import { addProjectDevice, setDevices, updateProjectDevice } from "./ops";
import { compile, initialState } from "./sim";
import { deviceOver, loadFigureLines, NO_DRAW, noDrawLoads, overRating, supplyLoads, usesLoads, type LoadFigure } from "./supplyload";

const loadsOf = (p: Project) => ((c) => supplyLoads(p, c, initialState(c)))(compile(p));
/** What Simulate's amber lines say, over its tabs: what's over its rating, and what has no draw. */
const amber = (p: Project): string[] => {
  if (!usesLoads(p)) return [];
  const L = loadsOf(p);
  const over = (o: { live: boolean; max: boolean }) => o.live || o.max;
  return [...L.supplies.filter((x) => over(overRating(x))), ...L.devices.filter((d) => over(deviceOver(d))), ...L.loads.filter((l) => l.unset)].map((x) => x.name);
};
const unset = (p: Project) => loadsOf(p).loads.filter((l) => l.unset);
const named = (ls: readonly LoadFigure[], re: RegExp) => ls.filter((l) => re.test(l.name));
const device = (p: Project, name: string) => p.devices!.find((d) => d.name === name)!;
const FLOW = "Flow meter 4–20 mA, 24 V DC";

describe("v0.9 E959: a finished example in Simulate", () => {
  for (const [name, build] of [["CP-01", buildCp01], ["CP-02", buildCp02], ["DB-01", buildDb01], ["BMS-01", buildBms01]] as const) test(`${name} says nothing amber`, () => expect(amber(build(null).project)).toEqual([]));

  test("CP-02's supplies carry what its parts draw, and its laptop socket is within its breaker", () => {
    const { project: p } = buildCp02(null);
    const L = loadsOf(p);
    const tx = L.supplies.filter((x) => x.name.startsWith("TX-"));
    // On one, 52 relays at 1.2 VA and 49 lamps at 0.5; on the other the controller, 20, the network switch, 5, four valves at
    // 5, their four relays, and four pressure sensors at 1.
    expect(tx.map((x) => Math.round(x.worstVa * 10) / 10)).toEqual([86.9, 53.8]);
    for (const x of tx) expect(x.worstVa).toBeLessThan(x.ratingVa!);
    const sock = L.loads.find((l) => l.name.startsWith("SKT-"))!;
    expect(loadFigureLines(sock, "A")).toEqual(["3.00 A"]);
  });
});

describe("v0.9 E959: what the amber line counts", () => {
  test("whatever it counts goes once it's given a draw, on every example", () => {
    for (const build of [buildCp01, buildCp02, buildDb01, buildBms01, buildKs01]) {
      const p = build(null).project;
      for (const d of p.devices ?? []) delete d.va;
      const { devices, bare } = noDrawLoads(p, loadsOf(p).loads);
      expect(devices.length + bare.length).toBeGreaterThan(0);
      for (const id of devices) updateProjectDevice(p, id, { va: 2 });
      // Those with no device are given one.
      const keys = [...new Set(bare.map((l) => (l.id.startsWith("plant:") ? l.id.split(":").slice(0, 2).join(":") : `el:${l.id}`)))];
      for (const key of keys) setDevices(p, [key], addProjectDevice(p, { name: `Part ${key}`, maker: "", part: "", d: 0, ...newDeviceFor(p, key), takes: { v: 24, kind: "ac" }, va: 2 }).id);
      expect(unset(p).map((l) => l.name)).toEqual([]);
    }
  });

  test("not a valve's second input, an analogue input or a controller's channel: each says nothing of a draw", () => {
    const { project: p } = buildCp02(null);
    for (const d of p.devices!) delete d.va;
    const L = loadsOf(p);
    const not = [...named(L.loads, /Drive open/), ...named(L.loads, /^A1[68]-7:IO/), ...named(L.loads, /Speed/)];
    expect(not.length).toBe(29);
    for (const l of not) {
      expect([l.name, l.drawn, l.unset]).toEqual([l.name, false, undefined]);
      expect(loadFigureLines(l, "A")).toEqual([]);
    }
    // The valve's draw is at its power, once.
    expect(named(unset(p), /^Heat pump 2 heating flow isolation valve/).map((l) => l.name)).toEqual(["Heat pump 2 heating flow isolation valve Power (HP-02-MV-01)"]);
  });

  test("a powered sensor is, its signal out being no supply of power; a power supply isn't, as it draws what it gives", () => {
    const { project: p } = buildCp02(null);
    expect(unset(p)).toEqual([]);
    delete device(p, FLOW).va;
    const L = loadsOf(p);
    expect(L.loads.filter((l) => l.unset).map((l) => l.name.replace(/ Power.*/, ""))).toEqual(["Heat pump 1 chilled water flow meter", "Heat pump 1 heating water flow meter", "Heat pump 2 chilled water flow meter", "Heat pump 2 heating water flow meter"]);
    expect(loadFigureLines(L.loads.find((l) => l.unset)!, "A")).toEqual([NO_DRAW]);
    expect(L.undrawn).toBe(4);
    const psu = named(L.loads, /power supply Mains/)[0]!;
    expect([psu.drawn, psu.unset]).toEqual([true, undefined]);
  });

  test("nor what its device says draws nothing, or what every plant that's it has by others", () => {
    const { project: p } = buildCp02(null);
    const sw = device(p, "Network switch, five ports, 24 V AC");
    delete sw.va;
    expect(unset(p).length).toBe(1);
    sw.has = { power: "none" };
    expect(unset(p)).toEqual([]);
    // A valve by others, worked from here: its power isn't on these drawings, and its device isn't asked what it draws.
    const mv = p.plant.find((x) => x.tag === "HP-02-MV-01")!;
    mv.points = mv.points!.filter((q) => q.form !== "supply-in");
    const own = addProjectDevice(p, { name: "Valve by others", maker: "", part: "", kind: "plant", w: 50, h: 90, d: 0 });
    setDevices(p, [`plant:${mv.id}`], own.id);
    mv.power = "panel";
    updateProjectDevice(p, own.id, { takes: { v: 24, kind: "ac" } });
    expect(unset(p).map((l) => l.name)).toEqual(["Heat pump 2 heating flow isolation valve Drive open (HP-02-MV-01)"]);
    mv.power = "others";
    expect(unset(p)).toEqual([]);
  });
});
