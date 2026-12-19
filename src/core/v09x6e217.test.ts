/** v0.9 E217: a commando socket outlet: single phase or three, an isolator or an RCD built in, in the field. */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { deviceRows } from "./devicerows";
import { gaCandidates, sizeKey } from "./ga";
import { newProject, type Element, type Project } from "./model";
import { addElement, addSupply, connect, conductorsOf, deleteSegments, updateElement } from "./ops";
import { compile, initialState, toggle } from "./sim";
import { socketTerminals, socketWords } from "./sockets";
import { supplyLoads } from "./supplyload";
import { localGeometry, partName, requireSymbol, terminalNames } from "./symbols";

await AvoidLib.load();
const ks = buildKs01(AvoidLib.getInstance());

function fed(params: Record<string, string | number>) {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const s = addSupply(p, { name: "Mains", voltage: 400, system: "3ph-n" });
  const inc = addElement(p, pg, "supply", [10, 4], { params: { supply: s.id } });
  const rails = conductorsOf(p, s.id).map((d, i) => addElement(p, pg, "rail", [4, 10 + 2 * i], { params: { dist: d.id, length: 80 } }));
  (["L1", "L2", "L3", "N"] as const).forEach((t, i) => connect(p, pg, [inc.id, t], [rails[i]!.id, String(6 + 3 * i)]));
  const x = addElement(p, pg, "socket", [40, 40], { params: { type: "commando", ...params } });
  const onto = (el: Element, t: string, rail: number) => connect(p, pg, [rails[rail]!.id, String(36 + 3 * terminalNames(el).indexOf(t))], [el.id, t]);
  const wires = terminalNames(x).filter((t) => t !== "E").map((t, i) => onto(x, t, t === "N" ? 3 : i));
  return { p, pg, x, inc, wires };
}
const live = (p: Project, x: Element) => initialState(compile(p)).energised[x.id] === true;

describe("v0.9 E217: the part", () => {
  test("its terminals by its phases, 3 apart; a 13 A one is single whatever it was set to", () => {
    const at = (params: Record<string, string>) => socketTerminals({ params });
    expect(at({ type: "commando", phases: "1" })).toEqual(["L", "N", "E"]);
    expect(at({ type: "commando", phases: "3n" })).toEqual(["L1", "L2", "L3", "N", "E"]);
    expect(at({ type: "commando", phases: "3" })).toEqual(["L1", "L2", "L3", "E"]);
    expect(at({ type: "13", phases: "3n" })).toEqual(["L", "N", "E"]);
    const p = newProject("t");
    const g = localGeometry(addElement(p, p.pages[0]!.id, "socket", [40, 40], { params: { type: "commando", phases: "3n" } }), "");
    expect(g.terminals.map((t) => t.at)).toEqual([[0, -4], [3, -4], [6, -4], [9, -4], [12, -4]]);
  });
  test("made a commando, it starts with nothing built in and its rating allowed for; back to 13 A, its RCD and 13", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const x = addElement(p, pg, "socket", [40, 40]);
    updateElement(p, pg, x.id, { params: { type: "commando" } });
    expect([x.params.built, x.params.allow]).toEqual(["none", 16]);
    updateElement(p, pg, x.id, { params: { amps: "32" } });
    expect(x.params.allow).toBe(32);
    // Typed, it stays.
    updateElement(p, pg, x.id, { params: { allow: 20 } });
    updateElement(p, pg, x.id, { params: { amps: "63" } });
    expect(x.params.allow).toBe(20);
    updateElement(p, pg, x.id, { params: { allow: 63 } });
    updateElement(p, pg, x.id, { params: { type: "13" } });
    expect([x.params.built, x.params.allow]).toEqual(["rcd", 13]);
  });
  test("a 13 A one is offered an RCD or nothing; a commando one an isolator, an RCD or both", () => {
    const built = requireSymbol("socket").params.find((q) => q.key === "built")!;
    const offered = (params: Record<string, string>) => built.optionsFor!({ params } as unknown as Element).map((o) => o.label);
    expect(offered({})).toEqual(["None", "RCD"]);
    expect(offered({ type: "commando" })).toEqual(["None", "Isolator", "RCD", "Isolator and RCD"]);
  });
  test("by name and in words", () => {
    const x = { symbol: "socket", params: { type: "commando", phases: "3n", amps: "32", built: "both" } } as unknown as Element;
    expect(partName(x)).toBe("Commando socket outlet");
    expect(socketWords(x)).toBe("Commando socket outlet, 32 A, 3P+N+E, with isolator and RCD");
  });
  test("changing its phases keeps the wires on the terminals that stay, by name, its one Line as L1", () => {
    const { p, pg, x, wires } = fed({ phases: "1" });
    expect(wires.length).toBe(2);
    updateElement(p, pg, x.id, { params: { phases: "3n" } });
    const on = () => p.pages[0]!.segments.filter((s) => s.to[0] === x.id).map((s) => s.to[1]).sort();
    expect(on()).toEqual(["L1", "N"]);
    // Without its neutral, the neutral's wire is left with a free end, and goes nowhere else.
    updateElement(p, pg, x.id, { params: { phases: "3" } });
    expect(on()).toEqual(["L1"]);
    expect(p.pages[0]!.elements.filter((e) => e.symbol === "link").length).toBe(1);
  });
});

describe("v0.9 E217: in Simulate and Check it's any three-line load", () => {
  test("live with all its lines, dead with one lost; what it allows for on each", () => {
    for (const phases of ["3n", "3"]) {
      const { p, pg, x, inc, wires } = fed({ phases, amps: "32", allow: 32 });
      expect(live(p, x)).toBe(true);
      const c = compile(p);
      const of = supplyLoads(p, c, initialState(c)).supplies.find((s) => s.id === inc.id)!;
      for (const a of of.phases!.live!) expect(a).toBeCloseTo(32, 6);
      deleteSegments(p, pg, [wires[1]!.id]);
      expect(live(p, x)).toBe(false);
      const said = checkProject(p).map((f) => f.message);
      expect(said.some((m) => /isn't wired to a supply/.test(m))).toBe(true);
    }
  });
  test("its isolator or RCD opens all of it", () => {
    for (const built of ["isolator", "rcd", "both"]) {
      const { p, x } = fed({ phases: "3n", built });
      const c = compile(p);
      expect(toggle(c, initialState(c), x.id).energised[x.id]).toBeFalsy();
    }
  });
  test("three phases on two lines: said as any load's", () => {
    const { p, pg, x } = fed({ phases: "3n" });
    const pag = p.pages[0]!;
    pag.segments = pag.segments.filter((s) => !(s.to[0] === x.id && s.to[1] === "L3"));
    const rail = pag.elements.filter((e) => e.symbol === "rail")[1]!;
    connect(p, pg, [rail.id, "60"], [x.id, "L3"]);
    expect(checkProject(p).some((f) => /L2 and L3 are both on /.test(f.message))).toBe(true);
    expect(live(p, x)).toBe(false);
  });
});

describe("v0.9 E217: field equipment", () => {
  test("never on the panel, whichever side of the boundary it's drawn, and never a thing with no device", () => {
    const { p, x } = fed({ phases: "3n" });
    expect(x.zone).toBe("internal");
    expect(sizeKey(p, x)).toBeNull();
    expect(gaCandidates(p, () => "").some((c) => c.refs.includes(x.id))).toBe(false);
    expect(deviceRows(p).some((r) => r.key === `el:${x.id}`)).toBe(false);
  });
  test("KS-01's: five pins below the boundary off a four-pole RCBO through X14, running, and stopped by a line, its RCBO or its isolator", () => {
    const { project: p, parts } = ks;
    const x = parts.commando!;
    expect([x.zone, terminalNames(x).length]).toEqual(["external", 5]);
    const c = compile(p);
    const on = initialState(c);
    expect(on.energised[x.id]).toBe(true);
    expect(toggle(c, on, parts.commandoRcbo!.id).energised[x.id]).toBeFalsy();
    expect(toggle(c, on, x.id).energised[x.id]).toBeFalsy();
    expect(checkProject(p).some((f) => f.ids.includes(x.id))).toBe(false);
    expect(gaCandidates(p, () => "").some((q) => q.refs.includes(x.id))).toBe(false);
  });
});
