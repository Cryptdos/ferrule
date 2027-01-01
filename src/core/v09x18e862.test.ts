/** v0.9 E862: the drawing's logic, read off its wiring: held against Simulate itself, state by state, then case by case. */
import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { all, any, backOf, deadLines, holds, isNow, logicOf, type Line, type Logic, type Term } from "./logic";
import { speaker } from "./logicsaid";
import { type Element, type Project, clone, newProject } from "./model";
import { addElement, addSupply, addSwitchedLine, connect, deleteSegments, linkContact } from "./ops";
import { circuitOf, initialState, settle } from "./sim";
import { asSimulated, logicPanel, topToFoot } from "./testing";

const built: [string, Project][] = [
  ["CP-01", buildCp01(null).project],
  ["CP-02", buildCp02(null).project],
  ["DB-01", buildDb01(null).project],
  ["BMS-01", buildBms01(null).project],
  ["KS-01", buildKs01(null).project],
];
const of = (name: string) => built.find(([n]) => n === name)![1];

describe("v0.9 E862: read off the wiring", () => {
  for (const [name, p] of built)
    test(`${name}: every line does as Simulate does, in states put at random`, () => {
      const r = asSimulated(p, 60);
      expect(r.wrong).toEqual([]);
      expect(r.asked).toBeGreaterThan(name === "DB-01" ? 0 : 500);
    }, 120000);
});

/** A line by the tag, the rail or the point it's for, and its logic in words. */
function lines(p: Project) {
  const logic = logicOf(p);
  const s = speaker(p, logic);
  const named = (l: Line) => s.out(l.out).main;
  const line = (name: string): Line => logic.lines.find((l) => named(l) === name) ?? deadLines(logic).find((l) => named(l) === name)!;
  return { logic, s, line, says: (name: string) => s.say(line(name).when) };
}

describe("v0.9 E862: CP-02's, as it reads", () => {
  const { logic, s, line, says } = lines(of("CP-02"));
  test("a rail made from another is a line of its own, and what's on it asks only for it live", () => {
    expect(says("FCCT")).toBe("FAI-01 healthy and Emergency stop not pressed");
    expect(says("PCCT")).toBe("FCCT live and PU-01 healthy and PU-02 healthy");
    expect(says("LT")).toBe("Lamp test pressed");
    expect(says("R7-18")).toBe("PCCT live and (HP-01 in Hand or (HP-01 in Auto and HP-01 Enable on))");
  });
  test("a relay that stands for one thing is said as it, through the relay: a fault, its relay, its lamp and the BMS are one", () => {
    expect(says("R11-16")).toBe("FCCT live and SEF-01 not running and (EF-01 in Hand or (EF-01 in Auto and EF-01 Enable on))");
    const asked = (line("R11-16").when as { of: Logic[] }).of.find((x): x is Term => x.op === "is" && x.kind === "point")!;
    expect(asked.via!.map((v) => s.thing(v)!.tag)).toEqual(["R3-50"]);
    const fault = logic.through.find((t) => s.say(t.cause) === "HP-01 fault")!;
    expect(fault.effects.map((e) => [s.out(e.out).main, e.on])).toEqual([["R7-29", true], ["HP-01 fault", true], ["HP-01 Fault", true]]);
    const fire = logic.through.find((t) => s.say(t.cause) === "FAI-01 healthy")!;
    expect(fire.effects.map((e) => [s.out(e.out).main, e.on])).toEqual([["R2-37", true], ["Fire alarm activated", false], ["FAI-01 Healthy", true]]);
  });
  test("what a relay's for: its coil's label, or what its contacts work; a lamp beside it goes with it", () => {
    expect(s.out(line("R7-18").out)).toEqual({ main: "R7-18", sub: "for HP-01 Enable" });
    expect(line("R7-18").works.map((w) => s.out(w.out).main)).toEqual(["HP-01 enabled"]);
  });
  test("contacts one after another in the order the current passes them", () => {
    expect(says("HP-01 Enable")).toBe("HP-01-DPS-02 proven and HP-01-DPS-01 proven and R7-18 in");
  });
});

describe("v0.9 E862: joined up", () => {
  const t = (ref: string, on = true): Term => ({ op: "is", kind: "input", ref, on, by: [ref] });
  const at = (ref: string, ...v: number[]): Term => ({ op: "is", kind: "switch", ref, on: true, at: v, by: [ref] });
  const three = () => 3;
  test("the same twice is once; on and off is never together and always either way", () => {
    expect(all([t("a"), t("a")])).toEqual(t("a"));
    expect(all([t("a"), t("a", false)]).op).toBe("never");
    expect(any([t("a"), t("a", false)]).op).toBe("always");
    expect(any([t("a"), all([t("a"), t("b")])])).toEqual(t("a"));
  });
  test("a selector by its positions: two it shares are one, none is never, all of them always", () => {
    expect(all([at("s", 0, 1), at("s", 1, 2)])).toMatchObject({ at: [1] });
    expect(all([at("s", 0), at("s", 1)]).op).toBe("never");
    expect(any([at("s", 0), at("s", 1)], three)).toMatchObject({ at: [0, 1] });
    expect(any([at("s", 0, 1), at("s", 2)], three).op).toBe("always");
  });
});

describe("v0.9 E862: case by case", () => {
  test("a rail made from another: through a contact, what closes it; by wire alone, straight; through a fuse, through that; joined to nothing, no line", () => {
    const made = (els: (x: ReturnType<typeof logicPanel>) => Element[], join = true) => {
      const x = logicPanel();
      const list = els(x);
      if (join) x.chain([x.cct.id, "10"], list, [x.rail.id, "4"]);
      return { line: x.line(x.fcct.id), said: x.said(x.fcct.id), ids: list.map((e) => e.id) };
    };
    const stop = made((x) => [x.put("pushbutton", 10, 13, { label: "STOP", params: { contact: "nc" } })]);
    expect(stop.said).toBe("Stop not pressed");
    expect([stop.line!.straight, stop.line!.fused]).toEqual([undefined, undefined]);
    const bare = made(() => []);
    expect([bare.line!.straight, bare.line!.fused]).toEqual([true, undefined]);
    const fuse = made((x) => [x.put("fuse", 10, 13, { params: { rating: "6A" } })]);
    expect([fuse.line!.straight, fuse.line!.fused]).toEqual([undefined, fuse.ids]);
    expect(made(() => [], false).line).toBeUndefined();
  });

  test("a rail through a contact, and one from that through a fuse: each its own line, and what's on either asks for the first live", () => {
    const x = logicPanel();
    x.chain([x.cct.id, "10"], [x.put("pushbutton", 10, 13, { label: "STOP", params: { contact: "nc" } })], [x.rail.id, "4"]);
    const sub = addSwitchedLine(x.p, x.fcct.id, { name: "SUB" });
    const last = addSwitchedLine(x.p, sub.id, { name: "LAST" });
    const [r2, r3] = [sub, last].map((d, i) => x.put("rail", 6, 34 + 14 * i, { params: { dist: d.id, length: 120 } }));
    const fuse = x.put("fuse", 16, 27, { params: { rating: "2A" } });
    x.chain([x.rail.id, "10"], [fuse], [r2!.id, "10"]);
    x.chain([r2!.id, "20"], [x.put("pushbutton", 26, 41, { label: "TEST" })], [r3!.id, "20"]);
    for (const [i, r] of [x.rail, r2!, r3!].entries()) x.chain([r.id, String(40 + 10 * i)], [x.put("lamp", 46 + 10 * i, 70, { label: `ON ${i + 1}` })], [x.ov.id, String(46 + 10 * i)]);
    const lines = logicOf(x.p).lines;
    const s = speaker(x.p, logicOf(x.p));
    expect(lines.map((l) => [s.out(l.out).main, s.say(l.when), l.fused ?? null, l.works.map((w) => s.out(w.out).main).join()])).toEqual([
      ["FCCT", "Stop not pressed", null, "On 1,On 2"],
      ["LAST", "FCCT live and Test pressed", null, "On 3"],
      ["SUB", "FCCT live", [fuse.id], ""],
    ]);
    expect(asSimulated(x.p, 40).wrong).toEqual([]);
  });

  /** A load rail made from the mains, which a generator comes to as well, each through its own contactor; the neutral switched with them, or the mains' own. */
  function changeover(neutral: boolean, interlocked = true) {
    const x = logicPanel();
    const supply = (name: string, a: string, b: string) => addSupply(x.p, { name, voltage: 230, system: "1ph", conductors: [{ name: a }, { name: b }] });
    const of = (s: string, n: string) => x.p.distributions.find((d) => d.supply === s && d.name === n)!.id;
    const [mains, gen] = [supply("Mains", "L", "N"), supply("Generator", "GL", "GN")];
    const rail = (dist: string, at: number, y: number, length = 24) => x.put("rail", at, y, { params: { dist, length } });
    const pair = (s: string, a: string, b: string, at: number) => {
      const two = [rail(of(s, a), at, 24), rail(of(s, b), at, 28)] as const;
      const inc = x.put("supply", at - 4, 40, { params: { supply: s } });
      const [t, f] = topToFoot(inc);
      x.w([inc.id, t], [two[0].id, "1"]), x.w([inc.id, f], [two[1].id, "2"]);
      return two;
    };
    const [[l, n], [gl, gn]] = [pair(mains.id, "L", "N", 70), pair(gen.id, "GL", "GN", 104)];
    const load = addSwitchedLine(x.p, of(mains.id, "L"), { name: "LOAD L" });
    const back = neutral ? addSwitchedLine(x.p, of(mains.id, "N"), { name: "LOAD N" }) : undefined;
    const [k1, k2] = [x.put("coil", 20, 60), x.put("coil", 40, 60)];
    const con = (k: Element, at: number, y: number, contact = "no") => { const c = x.put("contact", at, y, { params: { contact } }); linkContact(x.p, c.id, k.id); return c; };
    const [run1, run2] = [x.put("pushbutton", 20, 30, { label: "MAINS" }), x.put("pushbutton", 40, 30, { label: "GENERATOR" })];
    x.chain([x.cct.id, "20"], [run1, ...(interlocked ? [con(k2, 20, 44, "nc")] : [])], [k1.id, "A1"]);
    x.chain([x.cct.id, "40"], [run2, ...(interlocked ? [con(k1, 40, 44, "nc")] : [])], [k2.id, "A1"]);
    x.w([k1.id, "A2"], [x.ov.id, "20"]), x.w([k2.id, "A2"], [x.ov.id, "40"]);
    const ll = rail(load.id, 70, 56, 60);
    const ln = back ? rail(back.id, 70, 66, 60) : n;
    x.chain([l.id, "4"], [con(k1, 74, 42)], [ll.id, "4"]), x.chain([gl.id, "4"], [con(k2, 108, 42)], [ll.id, "38"]);
    if (back) x.chain([n.id, "12"], [con(k1, 82, 42)], [ln.id, "12"]), x.chain([gn.id, "12"], [con(k2, 116, 42)], [ln.id, "46"]);
    const lamp = x.put("lamp", 90, 61, { label: "ON" });
    x.w([ll.id, "20"], [lamp.id, topToFoot(lamp)[0]]), x.w([lamp.id, topToFoot(lamp)[1]], [ln.id, "20"]);
    return { ...x, k1, k2, load, back, lamp };
  }
  test("a changeover: the second supply's said, and that they're never both at once; a switched neutral is a rail as any other", () => {
    const own = changeover(false);
    expect([own.line(own.load.id)!.over, !!own.line(own.load.id)!.other]).toEqual([true, true]);
    const x = changeover(true);
    const s = speaker(x.p, logicOf(x.p));
    expect(s.say(x.line(x.load.id)!.when)).toMatch(/^R\? in$/);
    expect([s.say(x.line(x.back!.id)!.when), x.line(x.back!.id)!.over]).toEqual(["R? in", true]);
    expect(logicOf(x.p).never).toEqual([]);
    for (const p of [own.p, x.p]) expect(asSimulated(p, 60).wrong).toEqual([]);
    // With nothing to keep them apart, they can be.
    const loose = changeover(true, false);
    expect([!!loose.line(loose.load.id)!.other, loose.line(loose.load.id)!.over]).toEqual([true, undefined]);
  });

  test("another supply that comes to a rail is said apart, and nothing on the rail is read as worked by it", () => {
    const x = logicPanel();
    x.chain([x.cct.id, "10"], [x.put("pushbutton", 10, 13, { label: "STOP", params: { contact: "nc" } })], [x.rail.id, "4"]);
    expect(x.line(x.fcct.id)!.other).toBeUndefined();
    const other = addSupply(x.p, { name: "Other", voltage: 24, system: "dc" });
    const plus = x.p.distributions.find((d) => d.supply === other.id && d.role === "dc+")!;
    const second = x.put("rail", 6, 2, { params: { dist: plus.id, length: 120 } });
    x.chain([second.id, "50"], [x.put("pushbutton", 56, 12, { label: "TEST" })], [x.rail.id, "50"]);
    const l = x.line(x.fcct.id)!;
    expect(speaker(x.p, logicOf(x.p)).say(l.other!)).toMatch(/live and Test pressed$/);
    expect(x.said(x.fcct.id)).toBe("Stop not pressed");
  });

  test("a relay that holds itself in, one that could only be in already, and one with no way to it", () => {
    const x = logicPanel();
    const k = x.put("coil", 20, 60, { label: "RUN" });
    const [stop, start, own] = [x.put("pushbutton", 20, 30, { label: "STOP", params: { contact: "nc" } }), x.put("pushbutton", 20, 42, { label: "START" }), x.put("contact", 30, 42)];
    linkContact(x.p, own.id, k.id);
    x.chain([x.cct.id, "20"], [stop, start], [k.id, "A1"]);
    x.chain([stop.id, topToFoot(stop)[1]], [own], [k.id, "A1"]);
    x.w([k.id, "A2"], [x.ov.id, "20"]);
    expect(x.line(k)!.holds).toBe(true);
    expect(x.said(k)).toMatch(/^Stop not pressed and \(Start pressed or R\? in\)$/);
    // Its own contact alone; and one nothing comes to.
    const only = x.put("coil", 60, 60);
    const mine = x.put("contact", 60, 42);
    linkContact(x.p, mine.id, only.id);
    x.chain([x.cct.id, "60"], [mine], [only.id, "A1"]);
    x.w([only.id, "A2"], [x.ov.id, "60"]);
    const lost = x.put("lamp", 90, 60);
    const gap = x.put("contact", 90, 42);
    linkContact(x.p, gap.id, k.id);
    x.chain([gap.id, topToFoot(gap)[1]], [lost], [x.ov.id, "90"]);
    expect(logicOf(x.p).never.map((o) => o.ref).sort()).toEqual([only.id, lost.id].sort());
    // A lamp with nothing on its wires is spare, and says nothing.
    const spare = x.put("lamp", 110, 60);
    expect(logicOf(x.p).never.some((o) => o.ref === spare.id)).toBe(false);
  });
});

describe("v0.9 E862: a feed that comes back round", () => {
  const ks = of("KS-01");
  const { parts, plant } = buildKs01(null);
  const [heat, cool] = [parts.relayHeat!.id, parts.relayCool!.id];
  const at = (p: Project, id: string) => logicOf(p).lines.find((l) => l.id === id)!;
  const words = (p: Project, x: Logic) => speaker(p, logicOf(p)).say(x);
  /** The kitchen sink's heat pump with each relay's closed contact put in: before the other's coil, or in the wire back from its output. */
  function interlocked(where: "coil" | "output"): Project {
    const p = clone(ks);
    const pg = p.pages.find((q) => q.elements.some((e) => e.id === heat))!;
    const view = pg.elements.find((e) => e.symbol === "plant-view" && e.params.plant === plant.backfeed!.id)!;
    for (const [k, by, x] of [[heat, cool, 8], [cool, heat, 42]] as const) {
      const c = addElement(p, pg.id, "contact", [x, 40], { params: { contact: "nc" } });
      linkContact(p, c.id, by);
      const mine = pg.segments.filter((s) => [s.from, s.to].some((r) => r[0] === k && r[1] === "A1"));
      for (const s of mine) {
        const other = s.from[0] === k ? s.to : s.from;
        if (where === "output" && other[0] !== view.id) continue;
        deleteSegments(p, pg.id, [s.id]);
        connect(p, pg.id, other, [c.id, topToFoot(c)[0]]);
      }
      connect(p, pg.id, [c.id, topToFoot(c)[1]], [k, "A1"]);
    }
    return p;
  }

  test("as it was: by hand, the other relay comes in through both outputs, and that way's the one said", () => {
    for (const [id, mode] of [[heat, "Cooling"], [cool, "Heating"]] as const) {
      const l = at(ks, id);
      expect(l.back).toBe(true);
      expect(words(ks, backOf(l.when)!)).toMatch(new RegExp(`^\\(?Heat pump in Hand and Heat pump mode in ${mode} and `));
    }
  });
  test("each other's contact before the coil still lets the one that's in hold itself by it; after the outputs, it's gone, and read as no way in", () => {
    for (const id of [heat, cool]) expect(at(interlocked("coil"), id).back).toBe(true);
    const p = interlocked("output");
    for (const id of [heat, cool]) expect([at(p, id).back, backOf(at(p, id).when)]).toEqual([undefined, undefined]);
    expect(words(p, at(p, heat).when)).toMatch(/^\(Heat pump in Hand and Heat pump mode in Heating\) or \(Heat pump in Auto and BMS DO1 on and R48-\d+ out\)$/);
    expect(asSimulated(p, 40).wrong).toEqual([]);
  });
  test("CP-02's has none", () => {
    expect(logicOf(of("CP-02")).lines.filter((l) => l.back)).toEqual([]);
  });
});
