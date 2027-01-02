/**
 * v0.8.x6 step 3: a contactor pushed in by hand at its poles (E119), and Check on a three-phase load's lines,
 * with Simulate running it only on three different live lines (E124).
 */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { deleteSegments } from "./ops";
import { pointRef } from "./points";
import * as sim from "./sim";

await AvoidLib.load();
const build = () => buildKs01(AvoidLib.getInstance());
const ks = build();
const { project: p, parts, plant } = ks;

describe("E119: a contactor pushed in at its poles", () => {
  const c = sim.compile(p);
  const rest = sim.initialState(c);
  const km = parts.pumpContactor!.id;
  const run = parts.runCoil!.id;
  const pump = pointRef(plant.pumpMotor!.id, "Power");
  // RUN's coil dead: SECONDARY opened, so 24V is off and PUMP stops.
  const dead = sim.toggle(c, rest, parts.secondary!.id);
  test("PUMP's contactor is pushable, its coil RUN; a relay's contacts aren't", () => {
    expect(c.pushable?.get(km)).toBe(run);
    expect(c.pushable?.has(parts.k1!.id)).toBe(false);
    expect([...(c.pushable?.keys() ?? [])].every((id) => p.pages.some((pg) => pg.elements.some((e) => e.id === id && e.symbol === "isolator" && e.params.function === "contactor")))).toBe(true);
  });
  test("with RUN dead, held in: PUMP runs; let go: it stops", () => {
    expect(dead.energised[run]).toBeFalsy();
    expect(dead.energised[pump]).toBeFalsy();
    const held = sim.push(c, dead, km, true);
    expect(held.energised[pump]).toBe(true);
    // It's RUN's flag: one state, which the panel's coil row reads as Flagged.
    expect(held.flags[run]).toBe("run");
    const out = sim.push(c, held, km, false);
    expect(out.energised[pump]).toBeFalsy();
    expect(out.flags[run]).toBeUndefined();
  });
  test("left in (RUN's flag, Shift+click): it stays until clicked again; unflagging RUN lets it out", () => {
    const left = sim.flag(c, dead, run);
    expect(left.energised[pump]).toBe(true);
    expect(sim.push(c, left, km, true)).toBe(left);
    expect(sim.flag(c, left, run).energised[pump]).toBeFalsy();
  });
  test("with RUN energised, a press does nothing: it's in already", () => {
    expect(rest.energised[run]).toBe(true);
    expect(sim.push(c, rest, km, true)).toBe(rest);
  });
});

describe("E124: a three-phase load on three different lines", () => {
  // Not *a power rail is on no supply* (KS-01 sheet 30's local rails, v0.8.x16): that's another finding.
  // A load's lines; not an analogue sensor's Supply or channel (v0.8 E341, KS-01 sheet 33), nor an output's contact with
  // one wire (v0.9 E249, sheet 40), nor a point on the wrong channel (v0.9 E927, sheet 49).
  const findings = checkProject(p).filter((f) => / isn't wired to a supply| aren't wired to a supply| (is|are) on | are (both|all) on /.test(f.message) && !/is on no supply/.test(f.message) && !/ sensor; |, which doesn't (take|read|give) |'s contact, | on no block /.test(f.message) && !f.put);
  test("KS-01's TWO ON L2: one warning, V and W both on L2; in Simulate it doesn't run", () => {
    expect(findings.filter((f) => /^TWO ON L2 Power/.test(f.message)).map((f) => [f.level, f.message.replace(/^[^:]+: /, "")])).toEqual([["warning", "V and W are both on L2"]]);
    const s = sim.initialState(sim.compile(p));
    expect(s.energised[pointRef(plant.twoOnL2!.id, "Power")]).toBeFalsy();
  });
  test("TIED, its V and W on 24V and U on nothing: each says what it's on (E170)", () => {
    expect(findings.filter((f) => /^TIED Power/.test(f.message)).map((f) => f.message.replace(/^[^:]+: /, ""))).toEqual(["U isn't wired to a supply; V and W are on Controls 24V"]);
  });
  test("PUMP, the supply fan and the duct heater, each on L1, L2 and L3: no finding; which way round isn't checked", () => {
    expect(findings.some((f) => /^PUMP/.test(f.message))).toBe(false);
    expect(findings).toHaveLength(2);
  });
  test("sheet 1's PUMP with one line lost (W's wire gone): it stops", () => {
    const k = build();
    const page = k.sheets.current;
    expect(sim.initialState(sim.compile(k.project)).energised[pointRef(k.plant.pumpMotor!.id, "Power")]).toBe(true);
    deleteSegments(k.project, page.id, [k.wires.pumpW!.id]);
    expect(sim.initialState(sim.compile(k.project)).energised[pointRef(k.plant.pumpMotor!.id, "Power")]).toBeFalsy();
  });
  test("a plant's three-line Power input the same: the supply fan with W's feed gone stops, and Check says so", () => {
    const k = build();
    const key = `plant:${k.plant.fan!.id}:Power`;
    expect(sim.initialState(sim.compile(k.project)).energised[key]).toBe(true);
    deleteSegments(k.project, k.sheets.current.id, [k.wires.fanFeedW!.id]);
    expect(sim.initialState(sim.compile(k.project)).energised[key]).toBeFalsy();
    expect(checkProject(k.project).some((f) => /Supply fan.*: W isn't wired to a supply/.test(f.message))).toBe(true);
  });
  void plant;
});
