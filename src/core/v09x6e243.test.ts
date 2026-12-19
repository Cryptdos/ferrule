/** v0.9.x6 PR 3: an RCBO's neutral goes through it (E243). */
import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { newProject, type Element, type Project } from "./model";
import { addElement, addPage, addProjectDevice, addSupply, conductorsOf, connect } from "./ops";
import { breakerModel } from "./partmodels";
import type { Solid } from "./solids";
import { displayTag } from "./tags";
import { renumber } from "./renumber";

/** The review's circuit: a supply's rails, an RCBO off them and a socket under it. */
function setUp(poles: number, opts: { fn?: string; rating?: string } = {}) {
  const p: Project = newProject("t");
  const sheet = addPage(p, "Power");
  const s = addSupply(p, { name: "Mains", voltage: 400, system: "3ph-n", conductors: [{ name: "L1" }, { name: "L2" }, { name: "L3" }, { name: "N" }] });
  const rails = conductorsOf(p, s.id).map((d, i) => addElement(p, sheet.id, "rail", [4, 10 + 3 * i], { params: { dist: d.id, length: 130 } }));
  let x = 10;
  const draw = (symbol: string, params = {}, y = 40): Element => addElement(p, sheet.id, symbol, [(x += 14), y], { params });
  const rcbo = draw("isolator", { function: opts.fn ?? "rcd", poles, rating: opts.rating ?? "C32A 30mA" });
  const wire = (a: Element, t: string, b: Element, u: string) => connect(p, sheet.id, [a.id, t], [b.id, u]);
  let at = 20;
  const off = (rail: number, b: Element, u: string) => wire(rails[rail]!, String((at += 3)), b, u);
  const tag = (e: Element) => displayTag(e, p);
  const said = () => (renumber(p), checkProject(p)).filter((f) => /come[s]? through it/.test(f.message)).map((f) => [f.level, f.message]);
  return { p, sheet, rcbo, draw, wire, off, said, tag };
}

describe("v0.9 E243: an RCBO's neutral goes through it", () => {
  test("the review's as it was: one pole, its socket's neutral straight off the rail; said", () => {
    const { rcbo, draw, wire, off, said, tag } = setUp(1);
    const socket = draw("socket", {}, 60);
    off(0, rcbo, "1");
    wire(rcbo, "2", socket, "L");
    off(3, socket, "N");
    expect(said()).toEqual([["error", `${tag(rcbo)} is an RCBO, and ${tag(socket)}'s neutral doesn't come through it: it would trip as soon as it's loaded`]]);
  });
  test("with two poles, its neutral through it, nothing; through the wrong one of two, each says so", () => {
    const { rcbo, draw, wire, off, said } = setUp(2);
    const socket = draw("socket", {}, 60);
    off(0, rcbo, "1");
    off(3, rcbo, "3");
    wire(rcbo, "2", socket, "L");
    wire(rcbo, "4", socket, "N");
    expect(said()).toEqual([]);
    const two = setUp(2);
    const other = two.draw("isolator", { function: "rcd", poles: 2, rating: "63A 30mA" });
    const s1 = two.draw("socket", {}, 60);
    for (const b of [two.rcbo, other]) {
      two.off(0, b, "1");
      two.off(3, b, "3");
    }
    two.wire(two.rcbo, "2", s1, "L");
    two.wire(other, "4", s1, "N");
    expect(two.said().map((m) => m[1])).toEqual([
      `${two.tag(two.rcbo)} is an RCBO, and ${two.tag(s1)}'s neutral doesn't come through it: it would trip as soon as it's loaded`,
      `${two.tag(other)} is an RCD or RCBO, and ${two.tag(s1)}'s neutral comes through it but its line doesn't: it would trip as soon as it's loaded`,
    ]);
  });
  test("followed through what's between: a terminal, an isolator, a contactor", () => {
    for (const round of [true, false]) {
      const { rcbo, draw, wire, off, said } = setUp(2);
      const t = draw("terminal", {}, 50);
      const iso = draw("isolator", { function: "isolator", poles: 2 }, 55);
      const lamp = draw("lamp", {}, 70);
      off(0, rcbo, "1");
      off(3, rcbo, "3");
      wire(rcbo, "2", t, "1");
      wire(t, "2", iso, "1");
      if (round) off(3, iso, "3");
      else wire(rcbo, "4", iso, "3");
      wire(iso, "2", lamp, "+V");
      wire(iso, "4", lamp, "-V");
      expect(said().length).toBe(round ? 1 : 0);
    }
  });
  test("what has no neutral isn't touched: a transformer between two lines; nor anything fed past it, nor a plain breaker's", () => {
    const { rcbo, draw, wire, off, said } = setUp(2);
    const tx = draw("transformer", { rating: "400/24V" }, 60);
    off(0, rcbo, "1");
    off(1, rcbo, "3");
    wire(rcbo, "2", tx, "P1");
    wire(rcbo, "4", tx, "P2");
    const past = draw("lamp", {}, 60);
    off(0, past, "+V");
    off(3, past, "-V");
    expect(said()).toEqual([]);
    const b = setUp(1, { fn: "breaker" });
    const lamp = b.draw("lamp", {}, 60);
    b.off(0, b.rcbo, "1");
    b.wire(b.rcbo, "2", lamp, "+V");
    b.off(3, lamp, "-V");
    expect(b.said()).toEqual([]);
  });
  test("several said together; an RCBO known by its device's curve", () => {
    const { p, rcbo, draw, wire, off, said, tag } = setUp(1, { rating: "" });
    rcbo.device = addProjectDevice(p, { name: "RCBO", maker: "", part: "", kind: "mcb", w: 18, h: 90, d: 70, ratedA: 16, prints: "type C 30mA" }).id;
    off(0, rcbo, "1");
    const lamps = Array.from({ length: 4 }, () => draw("lamp", {}, 70));
    for (const l of lamps) {
      wire(rcbo, "2", l, "+V");
      off(3, l, "-V");
    }
    expect(said()).toEqual([["error", `${tag(rcbo)} is an RCBO, and the neutrals of ${tag(lamps[0]!)}, ${tag(lamps[1]!)} and 2 more don't come through it: it would trip as soon as one's loaded`]]);
  });
  test("the examples' two-pole ones have nothing said; KS-01's case does", () => {
    for (const b of [buildCp01, buildCp02, buildDb01, buildBms01]) expect(checkProject(b(null).project).filter((f) => /come[s]? through it/.test(f.message))).toEqual([]);
    const { project: p, parts } = buildKs01(null);
    expect(checkProject(p).filter((f) => /come[s]? through it/.test(f.message)).map((f) => f.ids)).toEqual([[parts.roundRcbo!.id, parts.roundSocket!.id]]);
  }, 120_000);
  test("in 3D, two poles 18 mm wide are one module: one toggle, no link, its test button; 36 mm wide, two", () => {
    const toggles = (w: number, poles: number) => (breakerModel({ w, h: 90, d: 70 }, poles, "rcd", "C32").find((s) => s.t === "group") as Extract<Solid, { t: "group" }>).parts.length;
    expect([toggles(18, 2), toggles(36, 2), toggles(18, 1), toggles(54, 3)]).toEqual([1, 3, 1, 4]);
    expect(breakerModel({ w: 18, h: 90, d: 70 }, 2, "rcd", "C32").filter((s) => s.t === "text").map((s) => (s as { s?: string; text?: string }).s ?? (s as { text?: string }).text)).toContain("T");
  });
});
