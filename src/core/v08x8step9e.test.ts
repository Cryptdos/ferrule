/** v0.8.x8 step 9e: a three-line load against what it takes (E165); what a terminal off the lines is on (E170). */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { newProject } from "./model";
import { addElement, addPlant, addProjectDevice, addSupply, conductorsOf, connect, placePlantView } from "./ops";
import { motorPlant } from "./testing";
import { supplyChecks } from "./supplies";

await AvoidLib.load();

/** A plant's Power input on 400 V three-phase rails, its device taking `takes` V AC; `wired` its terminals onto L1, L2, L3, N. */
function rig(pins: string[], roles: Record<string, string>, takes: number | undefined, wired: string[]) {
  const p = newProject("x");
  const pg = p.pages[0]!.id;
  const three = addSupply(p, { name: "Mains", voltage: 400, system: "3ph-n" });
  const rails = conductorsOf(p, three.id).map((d, i) => addElement(p, pg, "rail", [4, 10 + i * 3], { params: { dist: d.id, length: 80 } }));
  const it = addPlant(p, "U1", "Load", pins, { points: [{ name: "Power", form: "supply-in", pins, roles: roles as never }] });
  it.device = addProjectDevice(p, { name: "d", maker: "", part: "", w: 10, h: 10, d: 10, kind: "plant", ...(takes ? { takes: { v: takes, kind: "ac" as const } } : {}) }).id;
  const v = placePlantView(p, pg, it.id, [30, 40]);
  wired.forEach((t, i) => connect(p, pg, [rails[i]!.id, String(26 + i * 3)], [v.id, t]));
  return supplyChecks(p).map((f) => f.message).filter((m) => /takes|line|wired to a supply|is on/.test(m));
}
const HEATER = { pins: ["L1", "L2", "L3", "N"], roles: { L1: "line", L2: "line", L3: "line", N: "neutral" } };
const DRIVE = { pins: ["U", "V", "W", "PE"], roles: { U: "line", V: "line", W: "line", PE: "earth" } };

describe("E165: as ruled, by what it takes and whether its N is wired", () => {
  test("taking 400 V: nothing said, N wired or not", () => {
    expect(rig(HEATER.pins, HEATER.roles, 400, ["L1", "L2", "L3", "N"])).toEqual([]);
    expect(rig(HEATER.pins, HEATER.roles, 400, ["L1", "L2", "L3"])).toEqual([]);
    expect(rig(DRIVE.pins, DRIVE.roles, 400, ["U", "V", "W"])).toEqual([]);
  });
  test("taking 230 V: nothing with its N wired; with none, or no N at all, it's across 400 V", () => {
    expect(rig(HEATER.pins, HEATER.roles, 230, ["L1", "L2", "L3", "N"])).toEqual([]);
    expect(rig(HEATER.pins, HEATER.roles, 230, ["L1", "L2", "L3"])).toEqual(["Load Power (U1) takes 230 V AC; with no neutral it's across 400 V"]);
    expect(rig(DRIVE.pins, DRIVE.roles, 230, ["U", "V", "W"])).toEqual(["Load Power (U1) takes 230 V AC; with no neutral it's across 400 V"]);
  });
  test("taking anything else: the takes finding, once; not set: its device is named as not saying (v0.9 E929)", () => {
    expect(rig(HEATER.pins, HEATER.roles, 110, ["L1", "L2", "L3", "N"])).toEqual(["Load Power (U1) takes 110 V AC; it's fed from Mains, 230 V AC"]);
    expect(rig(HEATER.pins, HEATER.roles, 110, ["L1", "L2", "L3"])).toEqual(["Load Power (U1) takes 110 V AC; it's fed from Mains, 400 V AC"]);
    expect(rig(HEATER.pins, HEATER.roles, undefined, ["L1", "L2", "L3"])).toEqual(["d doesn't say what supply it takes, so what feeds Load Power (U1) can't be checked: say it in Devices…"]);
  });
  test("a motor has no neutral: always between lines", () => {
    const p = newProject("x");
    const pg = p.pages[0]!.id;
    const three = addSupply(p, { name: "Mains", voltage: 400, system: "3ph-n" });
    const rails = conductorsOf(p, three.id).map((d, i) => addElement(p, pg, "rail", [4, 10 + i * 3], { params: { dist: d.id, length: 80 } }));
    const { item, view: m } = motorPlant(p, pg, [40, 34]);
    item.device = addProjectDevice(p, { name: "m", maker: "", part: "", w: 10, h: 10, d: 10, kind: "plant", takes: { v: 230, kind: "ac" } }).id;
    ["U", "V", "W"].forEach((t, i) => connect(p, pg, [rails[i]!.id, String(36 + i * 3)], [m.id, t]));
    expect(supplyChecks(p).map((f) => f.message).filter((x) => /takes/.test(x))).toEqual([expect.stringMatching(/takes 230 V AC; with no neutral it's across 400 V$/)]);
  });
});

describe("E170: what a terminal off the lines is on", () => {
  const motor = (wire: (p: ReturnType<typeof newProject>, pg: string, rails: ReturnType<typeof addElement>[], m: ReturnType<typeof addElement>) => void) => {
    const p = newProject("x");
    const pg = p.pages[0]!.id;
    const three = addSupply(p, { name: "Mains", voltage: 400, system: "3ph-n", conductors: [{ name: "L1" }, { name: "L2" }, { name: "L3" }, { name: "N" }] });
    const rails = conductorsOf(p, three.id).map((d, i) => addElement(p, pg, "rail", [4, 10 + i * 3], { params: { dist: d.id, length: 80 } }));
    const m = motorPlant(p, pg, [40, 34]).view;
    wire(p, pg, rails, m);
    return supplyChecks(p).map((f) => f.message).filter((x) => /^Motor Power \(M/.test(x)).map((x) => x.replace(/^Motor Power \((M[^)]*)\)/, "$1"));
  };
  test("on its supply's neutral; on another supply; on nothing", () => {
    expect(motor((p, pg, r, m) => ["U", "V", "W"].forEach((t, i) => connect(p, pg, [r[[0, 1, 3][i]!]!.id, String(36 + i * 3)], [m.id, t])))).toEqual(["M?: W is on N"]);
    expect(
      motor((p, pg, r, m) => {
        const ctl = addSupply(p, { name: "Controls", voltage: 230, system: "1ph", conductors: [{ name: "L" }, { name: "N" }] });
        const c = addElement(p, pg, "rail", [4, 25], { params: { dist: conductorsOf(p, ctl.id)[0]!.id, length: 80 } });
        connect(p, pg, [r[0]!.id, "36"], [m.id, "U"]);
        connect(p, pg, [r[1]!.id, "39"], [m.id, "V"]);
        connect(p, pg, [c.id, "42"], [m.id, "W"]);
      }),
    ).toEqual(["M?: W is on Controls L, not a line of Mains"]);
    expect(
      motor((p, pg, r, m) => {
        connect(p, pg, [r[0]!.id, "36"], [m.id, "U"]);
        connect(p, pg, [r[1]!.id, "39"], [m.id, "V"]);
      }),
    ).toEqual(["M?: W isn't wired to a supply"]);
  });
  test("each on a line through a contactor, a fuse or link ends: no finding", () => {
    expect(
      motor((p, pg, r, m) => {
        const k = addElement(p, pg, "isolator", [40, 22], { params: { function: "contactor", poles: 3 } });
        ["1", "3", "5"].forEach((t, i) => connect(p, pg, [r[i]!.id, String(36 + i * 3)], [k.id, t]));
        ["2", "4", "6"].forEach((t, i) => connect(p, pg, [k.id, t], [m.id, ["U", "V", "W"][i]!]));
      }),
    ).toEqual([]);
  });
});

describe("E165, E170: KS-01", () => {
  const { project: p } = buildKs01(AvoidLib.getInstance());
  const said = checkProject(p).map((f) => f.message);
  test("the supply fan, a 230 V drive on U, V and W: the warning; the duct heater at 400 V, N wired: nothing", () => {
    expect(said).toContain("Supply fan Power (U1-8) takes 230 V AC; with no neutral it's across 400 V");
    expect(said.filter((m) => /Duct heater/.test(m))).toEqual([]);
  });
  test("TIED's terminals each say what they're on; TWO ON L2 as before", () => {
    expect(said).toContain("TIED Power (M1-25): U isn't wired to a supply; V and W are on Controls 24V");
    expect(said).toContain("TWO ON L2 Power (M6-64): V and W are both on L2");
  });
});
