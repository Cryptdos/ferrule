/** v0.8.x5 step 2: supplies' figures. E102 AC control; E100, E103, E101 below. */
import { describe, expect, test } from "bun:test";
import { checkProject } from "./checks";

import { FORMAT_VERSION, newProject, systemOf, voltageBand, ROLE_NAMES, type Project, type SupplySystem } from "./model";
import { addElement, addProjectDevice, addSupply, conductorsOf, connect, updateProjectDevice, updateSupply } from "./ops";

function panel(system: SupplySystem) {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const controls = addSupply(p, { name: "Controls", voltage: 24, system });
  const [a, b] = conductorsOf(p, controls.id);
  const rail = (dist: string, y: number) => addElement(p, pg, "rail", [0, y], { params: { dist, length: 140 } });
  return { p, pg, controls, r: { V: rail(a!.id, 14), O: rail(b!.id, 78) } };
}
const device = (p: Project, d: Parameters<typeof updateProjectDevice>[2]) => {
  const dev = addProjectDevice(p, { name: "Device", maker: "", part: "", kind: "", w: 10, h: 10, d: 10 });
  updateProjectDevice(p, dev.id, d);
  return dev;
};
const takes = (p: Project) => checkProject(p).filter((f) => /takes/.test(f.message)).map((f) => f.message);

describe("v0.8 E102: a supply can be AC control, +V and 0V", () => {
  test("its conductors are +V and 0V, a feed and a return; it's AC, and 24 V of it is extra-low", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(37);
    const sys = systemOf("ac-control");
    expect(sys.label).toBe("AC control");
    expect(sys.ac).toBe(true);
    expect(sys.roles.map((r) => ROLE_NAMES[r])).toEqual(["+V", "0V"]);
    expect(voltageBand({ voltage: 24, system: "ac-control" })).toBe("elv");
    const { p, controls } = panel("ac-control");
    expect(conductorsOf(p, controls.id).map((c) => c!.name)).toEqual(["+V", "0V"]);
  });

  test("a 24 V AC lamp on it isn't flagged; on DC it is; Either suits both", () => {
    for (const [system, kind, flagged] of [
      ["ac-control", "ac", false],
      ["dc", "ac", true],
      ["ac-control", "both", false],
      ["ac-control", "dc", true],
    ] as const) {
      const { p, pg, r } = panel(system);
      const lamp = addElement(p, pg, "lamp", [20, 40]);
      connect(p, pg, [r.V.id, "20"], [lamp.id, "+V"]);
      connect(p, pg, [lamp.id, "-V"], [r.O.id, "20"]);
      lamp.device = device(p, { takes: { v: 24, kind } }).id;
      expect(takes(p).length > 0).toBe(flagged);
    }
  });

  test("changing a supply to it keeps its conductors, as any change of system does", () => {
    const { p, controls } = panel("1ph");
    const before = conductorsOf(p, controls.id).map((c) => [c!.id, c!.name, c!.tag]);
    updateSupply(p, controls.id, { system: "ac-control" });
    expect(conductorsOf(p, controls.id).map((c) => [c!.id, c!.name, c!.tag])).toEqual(before);
    expect(conductorsOf(p, controls.id).map((c) => c!.role)).toEqual(["dc+", "dc0"]);
  });
});

import { compile, initialState } from "./sim";
import { loadText, phaseText, supplyFigureLines, supplyLoads, vaText } from "./supplyload";

/** Mains through an Incoming supply onto L and N rails, a transformer off them onto an AC control supply's rails, lamps on those. */
function txPanel() {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const mains = addSupply(p, { name: "Mains", voltage: 230, system: "1ph" });
  const controls = addSupply(p, { name: "Controls", voltage: 24, system: "ac-control" });
  const [L, N] = conductorsOf(p, mains.id);
  const [V, O] = conductorsOf(p, controls.id);
  const rail = (dist: string, x: number, y: number) => addElement(p, pg, "rail", [x, y], { params: { dist, length: 60 } });
  const rL = rail(L!.id, 10, 20);
  const rN = rail(N!.id, 10, 24);
  const rV = rail(V!.id, 10, 50);
  const rO = rail(O!.id, 10, 70);
  const inc = addElement(p, pg, "supply", [12, 6], { params: { supply: mains.id } });
  connect(p, pg, [inc.id, "L"], [rL.id, "2"]);
  connect(p, pg, [inc.id, "N"], [rN.id, "5"]);
  const tx = addElement(p, pg, "transformer", [30, 34]);
  connect(p, pg, [rL.id, "14"], [tx.id, "P1"]);
  connect(p, pg, [tx.id, "P2"], [rN.id, "16"]);
  connect(p, pg, [tx.id, "S1"], [rV.id, "20"]);
  connect(p, pg, [tx.id, "S2"], [rO.id, "20"]);
  const lamp = (x: number, va: number) => {
    const l = addElement(p, pg, "lamp", [x, 60]);
    connect(p, pg, [rV.id, String(x - 10)], [l.id, "+V"]);
    connect(p, pg, [l.id, "-V"], [rO.id, String(x - 10)]);
    l.device = device(p, { takes: { v: 24, kind: "ac" }, va }).id;
    return l;
  };
  return { p, pg, inc, tx, lamp };
}

describe("v0.8 E100: a transformer's load passes up to what feeds it", () => {
  test("the Incoming supply carries its transformer's figures, divided by its device's efficiency (100% with none)", () => {
    const { p, inc, tx, lamp } = txPanel();
    lamp(40, 30);
    lamp(50, 40);
    const c = compile(p);
    const { supplies } = supplyLoads(p, c, initialState(c));
    const by = (id: string) => supplies.find((x) => x.id === id)!;
    expect(by(tx.id).worstVa).toBeCloseTo(70, 6);
    expect(by(inc.id).worstVa).toBeCloseTo(70, 6);
    expect(by(inc.id).liveVa).toBeCloseTo(70, 6);
    tx.device = device(p, { gives: { v: 24, ac: true }, ratingVa: 100, efficiency: 0.875 }).id;
    const again = supplyLoads(p, compile(p)).supplies.find((x) => x.id === inc.id)!;
    expect(again.worstVa).toBeCloseTo(80, 6);
  });
});

describe("v0.8 E103: what a supply's figures are, in amps or VA", () => {
  test("a transformer with no device: amps at its supply's 24 V; switched to VA, its VA", () => {
    const { p, tx, lamp } = txPanel();
    lamp(40, 30);
    lamp(50, 40);
    const c = compile(p);
    const x = supplyLoads(p, c, initialState(c)).supplies.find((s) => s.id === tx.id)!;
    expect(x.volts).toBe(24);
    expect(supplyFigureLines(x, "A")).toEqual(["Live 2.92 A · max 2.92 A"]);
    expect(supplyFigureLines(x, "VA")).toEqual(["Live 70 VA · max 70 VA"]);
    tx.device = device(p, { gives: { v: 24, ac: true }, ratingVa: 100 }).id;
    const y = supplyLoads(p, compile(p), initialState(compile(p))).supplies.find((s) => s.id === tx.id)!;
    expect(supplyFigureLines(y, "VA")).toEqual(["Live 70 VA · max 70 VA of 100 VA"]);
    expect(supplyFigureLines(y, "A")).toEqual(["Live 2.92 A · max 2.92 A of 4.17 A"]);
  });

  test("no voltage: -- A, and VA still shows it; from 1000 VA, kVA", () => {
    expect(loadText(48, "A")).toBe("-- A");
    expect(loadText(48, "VA")).toBe("48 VA");
    expect(vaText(1234)).toBe("1.2 kVA");
    expect(vaText(25_000)).toBe("25 kVA");
    expect(vaText(8333)).toBe("8.3 kVA");
  });
});

describe("v0.8 E101: a three-phase supply's total, and what each line carries", () => {
  test("three 5 VA lamps, one a phase to neutral: 15 VA in all, about 0.02 A on each line", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const three = addSupply(p, { name: "Three phase", voltage: 400, system: "3ph-n" });
    const inc = addElement(p, pg, "supply", [10, 6], { params: { supply: three.id } });
    const lamps = ["L1", "L2", "L3"].map((ln, i) => {
      const l = addElement(p, pg, "lamp", [10 + i * 12, 40]);
      connect(p, pg, [inc.id, ln], [l.id, "+V"]);
      connect(p, pg, [l.id, "-V"], [inc.id, "N"]);
      l.device = device(p, { takes: { v: 230, kind: "ac" }, va: 5 }).id;
      return l;
    });
    expect(lamps.length).toBe(3);
    const c = compile(p);
    const x = supplyLoads(p, c, initialState(c)).supplies.find((s) => s.id === inc.id)!;
    expect(x.worstVa).toBeCloseTo(15, 6);
    expect(x.phases!.worst.map((a) => +a.toFixed(4))).toEqual(Array(3).fill(+(5 / (400 / Math.sqrt(3))).toFixed(4)));
    expect(phaseText(x.phases!.worst[0]!, "VA", x.volts)).toBe("5 VA");
    expect(phaseText(x.phases!.worst[0]!, "A", x.volts)).toBe("0.02 A");
    expect(supplyFigureLines(x, "VA")).toEqual(["Live 15 VA · max 15 VA", "A phase: live 5 VA · max 5 VA"]);
  });

  test("a load between two lines counts on both at the line voltage", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const three = addSupply(p, { name: "Three phase", voltage: 400, system: "3ph" });
    const inc = addElement(p, pg, "supply", [10, 6], { params: { supply: three.id } });
    const l = addElement(p, pg, "lamp", [20, 40]);
    connect(p, pg, [inc.id, "L1"], [l.id, "+V"]);
    connect(p, pg, [l.id, "-V"], [inc.id, "L2"]);
    l.device = device(p, { takes: { v: 400, kind: "ac" }, va: 400 }).id;
    const c = compile(p);
    const x = supplyLoads(p, c, initialState(c)).supplies.find((s) => s.id === inc.id)!;
    expect(x.phases!.worst.map((a) => +a.toFixed(3))).toEqual([1, 1, 0]);
  });
});
