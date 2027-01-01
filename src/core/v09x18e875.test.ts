/** v0.9 E875: a rail joined straight to another is an error, and so is a second supply on one; a back-feed is a warning. */
import { describe, expect, test } from "bun:test";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { addElement, addSupply, addSwitchedLine, connect, linkContact } from "./ops";
import type { Element, Project } from "./model";
import { logicPanel, topToFoot } from "./testing";

const said = (p: Project, of = /straight|another supply|back-feed|joined/) => checkProject(p).filter((f) => of.test(f.message)).map((f) => `${f.group} ${f.level}: ${f.message}`);

describe("v0.9 E875: a rail joined to the one it's made from", () => {
  const by = (...els: [string, Record<string, string | number>][]) => {
    const x = logicPanel();
    x.chain([x.cct.id, "10"], els.map(([s, params]) => x.put(s, 10, 13, { params })), [x.rail.id, "4"]);
    return said(x.p);
  };
  test("by wire alone, or a terminal, it's an error; through a fuse, a breaker or an isolator nothing's said", () => {
    const wrong = ["Wiring error: Sheet 1: Controls FCCT is wired straight to CCT: nothing switches it"];
    expect(by()).toEqual(wrong);
    expect(by(["terminal", {}])).toEqual(wrong);
    expect(by(["fuse", { rating: "2A" }])).toEqual([]);
    expect(by(["isolator", { poles: 1 }])).toEqual([]);
    expect(by(["isolator", { poles: 1, function: "overload" }])).toEqual([]);
    expect(by(["contact", {}])).toEqual([]);
  });
  test("a wire past the fuse is by wire", () => {
    const x = logicPanel();
    x.chain([x.cct.id, "10"], [x.put("fuse", 10, 13, { params: { rating: "2A" } })], [x.rail.id, "4"]);
    x.w([x.cct.id, "40"], [x.rail.id, "34"]);
    expect(said(x.p)).toEqual(["Wiring error: Sheet 1: Controls FCCT is wired straight to CCT: nothing switches it"]);
  });
  test("CP-02's CCT wired to PCCT by one wire", () => {
    const p = buildCp02(null).project;
    expect(said(p)).toEqual([]);
    const pg = p.pages.find((q) => q.number === 5)!;
    const rail = (name: string) => pg.elements.find((e) => e.symbol === "rail" && p.distributions.find((d) => d.id === e.params.dist)?.name === name)!;
    connect(p, pg.id, [rail("CCT").id, "60"], [rail("PCCT").id, "60"]);
    expect(said(p)).toEqual(["Wiring error: Sheet 5: Controls PCCT is wired straight to CCT: nothing switches it"]);
  }, 60000);
});

describe("v0.9 E875: a second supply on one", () => {
  /** A second supply's rail, and FCCT made through whatever it is. */
  function two(through: Element[] | ((x: ReturnType<typeof logicPanel>) => Element[])) {
    const x = logicPanel();
    x.chain([x.cct.id, "10"], typeof through === "function" ? through(x) : through, [x.rail.id, "4"]);
    const other = addSupply(x.p, { name: "Other", voltage: 24, system: "dc", conductors: [{ name: "X24" }, { name: "X0" }] });
    const d = (n: string) => x.p.distributions.find((q) => q.supply === other.id && q.name === n)!.id;
    const second = x.put("rail", 6, 2, { params: { dist: d("X24"), length: 120 } });
    return { ...x, second, d };
  }
  test("through a contact, an error whether it's been looked at or not, at the rail where it's made; whatever the rail's through itself", () => {
    for (const own of [(x: ReturnType<typeof logicPanel>) => [x.put("pushbutton", 10, 13, { label: "STOP", params: { contact: "nc" } })], (x: ReturnType<typeof logicPanel>) => [x.put("fuse", 10, 13, { params: { rating: "2A" } })]]) {
      const x = two(own);
      expect(said(x.p)).toEqual([]);
      const t = x.put("pushbutton", 56, 12, { label: "TEST" });
      x.chain([x.second.id, "50"], [t], [x.rail.id, "50"]);
      expect(said(x.p)).toEqual(["Logic error: Sheet 1: FCCT is fed from another supply too, from X24 with Test pressed"]);
      const f = checkProject(x.p).find((q) => q.group === "Logic")!;
      expect([f.logic, f.ids]).toEqual([x.fcct.id, [x.rail.id]]);
    }
  });
  test("of two with a fuse between, it's the one it lands on", () => {
    const x = two((q) => [q.put("pushbutton", 10, 13, { label: "STOP", params: { contact: "nc" } })]);
    const sub = addSwitchedLine(x.p, x.fcct.id, { name: "SUB" });
    const rail = x.put("rail", 6, 34, { params: { dist: sub.id, length: 120 } });
    x.chain([x.rail.id, "10"], [x.put("fuse", 16, 27, { params: { rating: "2A" } })], [rail.id, "10"]);
    x.chain([x.second.id, "50"], [x.put("pushbutton", 56, 12, { label: "TEST" })], [rail.id, "50"]);
    expect(said(x.p)).toEqual(["Logic error: Sheet 1: SUB is fed from another supply too, from X24 with Test pressed"]);
  });
  test("a changeover, never both at once, is as it's meant; the same two with nothing to keep them apart isn't", () => {
    for (const apart of [true, false]) {
      const con = (q: Pick<ReturnType<typeof logicPanel>, "p" | "put">, k: Element, at: number, y: number, contact = "no") => { const c = q.put("contact", at, y, { params: { contact } }); linkContact(q.p, c.id, k.id); return c; };
      // FCCT through the one relay, the other supply through the other.
      let a!: Element;
      const x = two((q) => [con(q, (a = q.put("coil", 30, 66)), 10, 13)]);
      const b = x.put("coil", 60, 66);
      x.chain([x.second.id, "50"], [con(x, b, 56, 12)], [x.rail.id, "50"]);
      x.chain([x.cct.id, "30"], [x.put("pushbutton", 30, 34, { label: "ONE" }), ...(apart ? [con(x, b, 30, 48, "nc")] : [])], [a.id, "A1"]);
      x.chain([x.cct.id, "60"], [x.put("pushbutton", 60, 34, { label: "TWO" }), ...(apart ? [con(x, a, 60, 48, "nc")] : [])], [b.id, "A1"]);
      for (const k of [a, b]) x.w([k.id, "A2"], [x.ov.id, String(k.pos[0])]);
      expect(said(x.p).length).toBe(apart ? 0 : 1);
    }
  });
  test("two returns joined is bonding, and says nothing", () => {
    const x = two((q) => [q.put("fuse", 10, 13, { params: { rating: "2A" } })]);
    const back = x.put("rail", 6, 74, { params: { dist: x.d("X0"), length: 120 } });
    const c = x.put("contact", 100, 77);
    x.w([back.id, "94"], [c.id, topToFoot(c)[0]]);
    x.w([c.id, topToFoot(c)[1]], [x.ov.id, "100"]);
    expect(said(x.p)).toEqual([]);
  });
});

describe("v0.9 E875: a back-feed is a warning, saying where a contact stops it", () => {
  test("the kitchen sink's heat pump, heating and cooling; put where it says, it's gone", () => {
    const { project: p, parts, plant } = buildKs01(null);
    const ask = () => said(p, /back-feed/);
    expect(ask().map((m) => m.replace(/R48-\d+/g, "R"))).toEqual([
      "Logic warning: Sheet 48: R Heating comes on by a back-feed too, with Heat pump in Hand, Heat pump mode in Cooling, BMS DO2 on and BMS DO1 on: an NC contact of R in the wire after BMS DO1 stops it",
      "Logic warning: Sheet 48: R Cooling comes on by a back-feed too, with Heat pump in Hand, Heat pump mode in Heating, BMS DO1 on and BMS DO2 on: an NC contact of R in the wire after BMS DO2 stops it",
    ]);
    const [heat, cool] = [parts.relayHeat!, parts.relayCool!];
    const pg = p.pages.find((q) => q.elements.includes(heat))!;
    const view = pg.elements.find((e) => e.symbol === "plant-view" && e.params.plant === plant.backfeed!.id)!;
    // Each output's wire back to its relay, the other's closed contact put in it.
    for (const [k, other, x] of [[heat, cool, 8], [cool, heat, 42]] as const) {
      const seg = pg.segments.find((s) => [s.from, s.to].some((r) => r[0] === k.id && r[1] === "A1") && [s.from, s.to].some((r) => r[0] === view.id))!;
      const from = seg.from[0] === view.id ? seg.from : seg.to;
      pg.segments = pg.segments.filter((s) => s !== seg);
      const c = addElement(p, pg.id, "contact", [x, 40], { params: { contact: "nc" } });
      linkContact(p, c.id, other.id);
      connect(p, pg.id, from, [c.id, topToFoot(c)[0]]);
      connect(p, pg.id, [c.id, topToFoot(c)[1]], [k.id, "A1"]);
    }
    expect(ask()).toEqual([]);
  }, 60000);
});
