/** v0.8 E52, E53, E54, E71: current is drawn only on a loop it runs round, and the right way along it. */
import { describe, expect, test } from "bun:test";
/** Building CP-02 takes longer than bun\'s 5 s default on a slow machine (v0.8.x3 step 0). */
const CP02_TIMEOUT = 30_000;
import { buildCp02 } from "../bench/cp02";
import { newProject, type Page, type Project } from "./model";
import { addElement, addPage, addPlant, connect, placePlantView, setBoundary } from "./ops";
import { controlBusbars } from "./testing";
import * as sim from "./sim";
import { flowOnPage } from "./flow";
import { pointRef } from "./points";
import { checkProject } from "./checks";
import { buildCp01 } from "../bench/cp01";
import { buildDb01 } from "../bench/db01";
import { buildBms01 } from "../bench/bms01";

/** 1: current runs a -> b on the wire between them; -1: b -> a; undefined: none shown. */
function direction(page: Page, f: Map<string, 1 | -1>, a: string, b: string, pa?: string, pb?: string) {
  const x = page.segments.find(
    (x) =>
      (x.from[0] === a && x.to[0] === b && (pa === undefined || x.from[1] === pa) && (pb === undefined || x.to[1] === pb)) ||
      (x.from[0] === b && x.to[0] === a && (pb === undefined || x.from[1] === pb) && (pa === undefined || x.to[1] === pa)),
  );
  if (!x) throw new Error("no wire");
  const v = f.get(x.id);
  return v === undefined ? undefined : x.from[0] === a ? v : -v;
}

function cp02Sheet(p: Project, n: number) {
  return p.pages.find((q) => q.number === n)!;
}

describe("v0.8 E52: a transformer's return shows no current while its secondary is isolated", () => {
  test("CP-02 sh. 2: with F2-14A open, nothing runs on S1 or S2", () => {
    const p = buildCp02(null).project;
    const page = cp02Sheet(p, 2);
    const tx = page.elements.find((e) => e.tag === "TX-2-14")!;
    const iso = page.elements.find((e) => e.tag === "F2-14A")!;
    const c = sim.compile(p);
    const rest = sim.initialState(c);
    const on = flowOnPage(page, c, rest);
    const txWires = page.segments.filter((x) => x.from[0] === tx.id || x.to[0] === tx.id).filter((x) => ["S1", "S2"].includes(x.from[0] === tx.id ? x.from[1] : x.to[1]));
    expect(txWires.length).toBeGreaterThan(0);
    // At rest the secondary feeds the control rails.
    expect(txWires.some((x) => on.has(x.id))).toBe(true);
    const off = flowOnPage(page, c, sim.toggle(c, rest, iso.id));
    for (const x of txWires) expect(off.has(x.id)).toBe(false);
  }, CP02_TIMEOUT);
});

describe("v0.8 E53: current runs from a rail whichever way its wire was drawn", () => {
  for (const drawnFromLamp of [true, false]) {
    test(`three lamps fed from a rail, their feeds drawn ${drawnFromLamp ? "from the lamp" : "from the rail"}`, () => {
      const p = buildCp02(null).project;
      const pg = addPage(p, "Test");
      const d = (n: string) => p.distributions.find((x) => x.name === n)!.id;
      const cct = addElement(p, pg.id, "rail", [4, 4], { params: { dist: d("CCT"), length: 60 } });
      const ov = addElement(p, pg.id, "rail", [4, 44], { params: { dist: d("0V"), length: 60 } });
      const lamps = [20, 32, 44].map((x) => addElement(p, pg.id, "lamp", [x, 24]));
      lamps.forEach((l, i) => (drawnFromLamp ? connect(p, pg.id, [l.id, "+V"], [cct.id, String(16 + 12 * i)]) : connect(p, pg.id, [cct.id, String(16 + 12 * i)], [l.id, "+V"])));
      lamps.forEach((l, i) => connect(p, pg.id, [l.id, "-V"], [ov.id, String(16 + 12 * i)]));
      const page = p.pages.find((x) => x.id === pg.id)!;
      const c = sim.compile(p);
      const f = flowOnPage(page, c, sim.initialState(c));
      for (const l of lamps) {
        expect(direction(page, f, cct.id, l.id)).toBe(1);
        expect(direction(page, f, l.id, ov.id)).toBe(1);
      }
    }, CP02_TIMEOUT);
  }
});

describe("v0.8 E54: current through a lamp's test terminal", () => {
  test("a lamp lit through LT carries current from LT to -V", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const { cct, ov } = controlBusbars(p, pg);
    const lamp = addElement(p, pg, "lamp", [30, 40], { params: { testPin: true } });
    const pb = addElement(p, pg, "pushbutton", [30, 20]);
    connect(p, pg, [cct.id, "30"], [pb.id, "13"]);
    connect(p, pg, [pb.id, "14"], [lamp.id, "LT"]);
    connect(p, pg, [lamp.id, "-V"], [ov.id, "30"]);
    const page = p.pages[0]!;
    const c = sim.compile(p);
    const s = sim.hold(c, sim.initialState(c), pb.id, true);
    expect(s.lamps[lamp.id]).toBe(true);
    const f = flowOnPage(page, c, s);
    expect(direction(page, f, pb.id, lamp.id)).toBe(1);
    expect(direction(page, f, lamp.id, ov.id)).toBe(1);
  });
});

describe("v0.8 E71: current runs only to a plant's terminals that carry it", () => {
  // A plant with two volt-free contacts, both fed from one terminal linked on to a second; each returns through a terminal to a coil.
  function build() {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const { cct, ov } = controlBusbars(p, pg);
    setBoundary(p, pg, 50);
    const plant = addPlant(p, "L1", "Lift", ["1", "2", "3", "4"], {
      points: [
        { name: "A", form: "contact", pins: ["1", "2"], roles: { "1": "common", "2": "no" } },
        { name: "B", form: "contact", pins: ["3", "4"], roles: { "3": "common", "4": "no" } },
      ],
    });
    const v = placePlantView(p, pg, plant.id, [30, 70]);
    const [xa, xb, xc, xd] = [30, 33, 36, 39].map((x) => addElement(p, pg, "terminal", [x, 50]));
    const k1 = addElement(p, pg, "coil", [33, 30]);
    const k2 = addElement(p, pg, "coil", [39, 30]);
    connect(p, pg, [cct.id, "30"], [xa!.id, "1"]);
    connect(p, pg, [xa!.id, "1"], [xc!.id, "1"]);
    connect(p, pg, [xa!.id, "2"], [v.id, "1"]);
    connect(p, pg, [xc!.id, "2"], [v.id, "3"]);
    connect(p, pg, [v.id, "2"], [xb!.id, "2"]);
    connect(p, pg, [v.id, "4"], [xd!.id, "2"]);
    connect(p, pg, [xb!.id, "1"], [k1.id, "A1"]);
    connect(p, pg, [xd!.id, "1"], [k2.id, "A1"]);
    connect(p, pg, [k1.id, "A2"], [ov.id, "33"]);
    connect(p, pg, [k2.id, "A2"], [ov.id, "39"]);
    const page = p.pages[0]!;
    const c = sim.compile(p);
    const run = (made: string[]) => {
      let s = sim.initialState(c);
      for (const m of made) s = sim.toggle(c, s, pointRef(plant.id, m));
      return { s, f: flowOnPage(page, c, s) };
    };
    return { page, run, v, xa: xa!, xb: xb!, xc: xc!, xd: xd!, k1, k2 };
  }

  test("A made: only A's feed and return run; the link on to B's terminal shows none", () => {
    const { page, run, v, xa, xb, xc, xd, k1, k2 } = build();
    const { s, f } = run(["A"]);
    expect(s.energised[k1.id]).toBe(true);
    expect(s.energised[k2.id]).toBeFalsy();
    expect(direction(page, f, xa.id, v.id)).toBe(1);
    expect(direction(page, f, v.id, xb.id)).toBe(1);
    expect(direction(page, f, xa.id, xc.id)).toBeUndefined();
    expect(direction(page, f, xc.id, v.id)).toBeUndefined();
    expect(direction(page, f, v.id, xd.id)).toBeUndefined();
  });

  test("B made: B's feed runs through the link; A's shows none", () => {
    const { page, run, v, xa, xb, xc, xd } = build();
    const { f } = run(["B"]);
    expect(direction(page, f, xa.id, xc.id)).toBe(1);
    expect(direction(page, f, xc.id, v.id)).toBe(1);
    expect(direction(page, f, v.id, xd.id)).toBe(1);
    expect(direction(page, f, xa.id, v.id)).toBeUndefined();
    expect(direction(page, f, v.id, xb.id)).toBeUndefined();
  });

  test("both made: both run", () => {
    const { page, run, v, xa, xb, xc, xd } = build();
    const { f } = run(["A", "B"]);
    for (const [a, b] of [[xa, v], [v, xb], [xa, xc], [xc, v], [v, xd]] as const) expect(direction(page, f, a.id, b.id)).toBe(1);
  });

  test("CP-02 sh. 29 at rest: a valve's 24 V runs to its power terminal, not to its open end switch", () => {
    const p = buildCp02(null).project;
    const page = cp02Sheet(p, 29);
    const c = sim.compile(p);
    const f = flowOnPage(page, c, sim.initialState(c));
    const views = page.elements.filter((e) => e.symbol === "plant-view" && e.params.pmark === "valve");
    expect(views.length).toBeGreaterThan(0);
    let checked = 0;
    for (const v of views) {
      const s1 = page.segments.find((x) => x.to[0] === v.id && x.to[1] === "4");
      const power = page.segments.find((x) => s1 && x.to[0] === v.id && x.conductor === s1.conductor && x.id !== s1.id);
      if (!s1 || !power) continue;
      checked++;
      expect(f.has(s1.id)).toBe(false);
      expect(f.has(power.id)).toBe(true);
    }
    expect(checked).toBe(4);
  }, CP02_TIMEOUT);
});

describe("v0.8 E55: nothing is live unless a drawn source feeds it", () => {
  test("rails and a lamp with no source: nothing lit, Simulate says so, Check says nothing supplies it; an Incoming supply drawn lights it", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const { cct, ov } = controlBusbars(p, pg, 10, 80, 140, true);
    const lamp = addElement(p, pg, "lamp", [40, 40]);
    connect(p, pg, [cct.id, "40"], [lamp.id, "+V"]);
    connect(p, pg, [lamp.id, "-V"], [ov.id, "40"]);
    let c = sim.compile(p);
    expect(sim.initialState(c).lamps[lamp.id]).toBeFalsy();
    expect(sim.initialState(c).live.length).toBe(0);
    expect(sim.unsupplied(c)).toBe(true);
    expect(checkProject(p).some((f) => /nothing supplies it/.test(f.message))).toBe(true);
    const supply = p.supplies.find((x) => x.name === "Controls")!;
    const inc = addElement(p, pg, "supply", [144, 45], { params: { supply: supply.id } });
    connect(p, pg, [inc.id, "+V"], [cct.id, "140"]);
    connect(p, pg, [inc.id, "0V"], [ov.id, "140"]);
    c = sim.compile(p);
    expect(sim.initialState(c).lamps[lamp.id]).toBe(true);
    expect(sim.unsupplied(c)).toBe(false);
    expect(checkProject(p).some((f) => /nothing supplies it/.test(f.message))).toBe(false);
  });

  test("a transformer alone isn't a source: with nothing on its primary, Simulate still says nothing supplies the project", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const { cct, ov } = controlBusbars(p, pg, 10, 80, 140, true);
    const t = addElement(p, pg, "transformer", [10, 40]);
    connect(p, pg, [t.id, "S1"], [cct.id, "10"]);
    connect(p, pg, [t.id, "S2"], [ov.id, "13"]);
    const lamp = addElement(p, pg, "lamp", [40, 40]);
    connect(p, pg, [cct.id, "40"], [lamp.id, "+V"]);
    connect(p, pg, [lamp.id, "-V"], [ov.id, "40"]);
    const c = sim.compile(p);
    expect(sim.unsupplied(c)).toBe(true);
    expect(sim.initialState(c).lamps[lamp.id]).toBeFalsy();
  });

  test("the four examples each draw their own supply", () => {
    for (const b of [buildCp01, buildDb01, buildCp02, buildBms01]) {
      const p = (b as (x: null) => { project: Project })(null).project;
      expect(sim.unsupplied(sim.compile(p))).toBe(false);
    }
  }, CP02_TIMEOUT);
});
