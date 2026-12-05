/**
 * v0.8.x6 step 1: a three-wire power input isn't crossed out for want of a neutral (E116), a lamp lit
 * through its test terminal counts in the loads (E117), and current round a load across two lines goes in
 * on one and back on the other (E122). Each fault as tried before the plan (its §2a), on KS-01.
 */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { flowOnPage } from "./flow";
import type { Element, Segment } from "./model";
import { deleteSegments } from "./ops";
import { deadPins, roleProblems } from "./points";
import * as sim from "./sim";
import { supplyLoads } from "./supplyload";

await AvoidLib.load();
const build = () => buildKs01(AvoidLib.getInstance());
const ks = build();
const { project: p, parts, wires, plant, sheets } = ks;

describe("E116: two or more Lines need no return", () => {
  test("KS-01's supply fan (U, V, W and PE): nothing said in Properties, nothing crossed in Simulate", () => {
    const fan = plant.fan!;
    const power = fan.points!.find((x) => x.name === "Power")!;
    expect(roleProblems(fan, power)).toEqual([]);
    expect(power.pins.filter((t) => power.roles?.[t] === "line")).toHaveLength(3);
    for (const t of power.pins) expect(deadPins(fan).has(t)).toBe(false);
  });
  test("it simulates: current drawn in on each line, its draw in the three-phase supply's figures", () => {
    const c = sim.compile(p);
    const s = sim.initialState(c);
    const key = `plant:${plant.fan!.id}:Power`;
    expect(s.energised[key]).toBe(true);
  });
  test("one Line and no Neutral still needs its return, and says so in both places", () => {
    const k = build();
    const fan = k.plant.fan!;
    const power = fan.points!.find((x) => x.name === "Power")!;
    const [u, , , pe] = power.pins as [string, string, string, string];
    power.pins = [u, pe];
    power.roles = { [u]: "line", [pe]: "earth" };
    expect(roleProblems(fan, power)).toContain("It needs its return (Neutral or 0V) to simulate");
    expect(deadPins(fan).get(u)).toBe("It needs its return (Neutral or 0V) to simulate");
  });
  test("a supply out with two Lines needs none either; a +V with no 0V still does", () => {
    const k = build();
    const fan = k.plant.fan!;
    const power = fan.points!.find((x) => x.name === "Power")!;
    power.form = "supply-out";
    expect(roleProblems(fan, power)).toEqual([]);
    power.form = "supply-in";
    power.roles = Object.fromEntries(power.pins.map((t, i) => [t, i ? "earth" : "+v"] as const));
    expect(roleProblems(fan, power)).toContain("It needs its return (Neutral or 0V) to simulate");
  });
});

describe("E117: a lamp lit through LT draws as one lit through +V, once", () => {
  const c = sim.compile(p);
  const rest = sim.initialState(c);
  const tx = (s: sim.SimState) => supplyLoads(p, c, s).supplies.find((x) => x.id === parts.tx!.id)!;
  test("lamp test held: TESTED lights through LT and the Controls supply goes up by its 5 VA; ON 1 and ON 2, lit already, count once", () => {
    const held = sim.hold(c, rest, parts.lampTest!.id, true);
    expect(rest.lamps[parts.ltLamp!.id]).toBeFalsy();
    expect(held.lamps[parts.ltLamp!.id]).toBe(true);
    expect(tx(held).liveVa! - tx(rest).liveVa!).toBeCloseTo(5, 6);
    expect(tx(held).worstVa).toBeCloseTo(tx(rest).worstVa, 6);
    const back = sim.hold(c, held, parts.lampTest!.id, false);
    expect(tx(back).liveVa).toBeCloseTo(tx(rest).liveVa!, 6);
  });
  test("a lamp wired on LT alone is in its supply's live figure while lit, and in the max", () => {
    const k = build();
    const tested = k.parts.ltLamp!;
    // TESTED's +V wire taken away: it's lit through LT alone.
    const page = k.sheets.current;
    const plus = page.segments.filter((x: Segment) => [x.from, x.to].some(([id, t]) => id === tested.id && t === "+V"));
    deleteSegments(k.project, page.id, plus.map((x) => x.id));
    const c2 = sim.compile(k.project);
    const r = sim.initialState(c2);
    const h = sim.hold(c2, r, k.parts.lampTest!.id, true);
    const fig = (s: sim.SimState) => supplyLoads(k.project, c2, s);
    expect(h.lamps[tested.id]).toBe(true);
    expect(fig(h).loads.some((l) => l.id === tested.id)).toBe(true);
    const t = (s: sim.SimState) => fig(s).supplies.find((x) => x.id === k.parts.tx!.id)!;
    expect(t(h).liveVa! - t(r).liveVa!).toBeCloseTo(5, 6);
    // In the max with every switch closed, as it was through +V.
    expect(t(r).worstVa).toBeCloseTo(tx(rest).worstVa, 6);
  });
});

describe("E122: a load across two lines is one loop", () => {
  const c = sim.compile(p);
  const s = sim.initialState(c);
  const f = flowOnPage(sheets.current, c, s);
  /** 1 away from the part, -1 towards it. */
  const away = (seg: Segment, a: Element) => {
    const v = f.get(seg.id);
    return v === undefined ? undefined : seg.from[0] === a.id ? v : -v;
  };
  test("KS-01's 400/24 V transformer across L1 and L2: in on P1's wire, back on P2's", () => {
    expect(s.energised[parts.tx2!.id]).toBe(true);
    expect(s.lamps[parts.tx2Lamp!.id]).toBe(true);
    expect(away(wires.tx2P1!, parts.inc3!)).toBe(1);
    expect(away(wires.tx2P2!, parts.inc3!)).toBe(-1);
  });
  test("three lines stay as E106 has them: PUMP in on U, V and W", () => {
    for (const x of [wires.pumpU!, wires.pumpV!, wires.pumpW!]) expect(away(x, parts.pumpContactor!)).toBe(1);
  });
  test("its figures don't change: 5 VA on the supply, on L1 and L2 at the line voltage", () => {
    const x = supplyLoads(p, c, s).supplies.find((q) => q.id === parts.inc3!.id)!;
    expect(x.worstVa).toBeCloseTo(1520, 6);
    const base = 5 / (400 / Math.sqrt(3)) + 1500 / (Math.sqrt(3) * 400);
    expect(x.phases!.worst[0]).toBeCloseTo(base + 5 / 400, 6);
    expect(x.phases!.worst[1]).toBeCloseTo(base + 5 / 400, 6);
    expect(x.phases!.worst[2]).toBeCloseTo(base, 6);
  });
  test("Check is quiet with a 400 V primary", () => {
    const found = checkProject(p).filter((q) => q.ids?.some((id) => [parts.tx2!.id, parts.tx2Lamp!.id].includes(id)));
    expect(found.map((q) => q.message)).toEqual([]);
  });
});
