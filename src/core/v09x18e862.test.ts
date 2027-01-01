/** v0.9 E862: the drawing's logic, read off its wiring: held against Simulate itself, state by state, then case by case. */
import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { all, any, backOf, deadLines, holds, isNow, logicOf, type Line, type Logic, type Out, type Term } from "./logic";
import { speaker } from "./logicsaid";
import { type Element, type Project, clone, newProject } from "./model";
import { addElement, addSupply, addSwitchedLine, connect, deleteSegments, linkContact } from "./ops";
import { circuitOf, initialState, settle, type SimState } from "./sim";
import { localGeometry } from "./symbols";
import { controlBusbars } from "./testing";

const built: [string, Project][] = [
  ["CP-01", buildCp01(null).project],
  ["CP-02", buildCp02(null).project],
  ["DB-01", buildDb01(null).project],
  ["BMS-01", buildBms01(null).project],
  ["KS-01", buildKs01(null).project],
];
const of = (name: string) => built.find(([n]) => n === name)![1];

/** Every line of a project's logic asked against what its thing does in Simulate, each switch, button, plant's output and channel put at random: how many were asked, and which weren't so. */
function against(p: Project, states: number): { asked: number; wrong: string[] } {
  const logic = logicOf(p);
  const c = circuitOf(p);
  const s0 = initialState(c);
  const els = new Map(p.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const byId = new Map(logic.lines.map((l) => [l.id, l]));
  const wrong = new Set<string>();
  let asked = 0;
  for (let i = 0; i < states; i++) {
    const start: SimState = { ...s0, inputs: { ...s0.inputs } };
    for (const x of c.inputs) {
      // Breakers, fuses and knife terminals are taken as made.
      const e = els.get(x.el);
      if (e && ["isolator", "fuse", "terminal"].includes(e.symbol)) continue;
      start.inputs[x.el] = x.positions ? Math.floor(rnd() * x.positions.length) : rnd() < 0.5 ? 1 : 0;
    }
    const s = settle(c, start);
    if (s.short || s.unstable) continue;
    // A rail as its own line has it, so the line's held too.
    const railOn = (ref: string, seen: readonly string[] = []): boolean => {
      const l = byId.get(ref);
      return !l || (!seen.includes(ref) && holds(l.when, (t) => (t.kind === "rail" ? railOn(t.ref, [...seen, ref]) === t.on : isNow(c, s, t))));
    };
    const is = (t: Term) => (t.kind === "rail" ? railOn(t.ref) === t.on : isNow(c, s, t));
    const does = (o: Out) => (o.kind === "lamp" ? !!s.lamps[o.ref] : !!s.energised[o.ref]);
    const ask = (o: Out, when: Logic, want = true) => {
      asked++;
      if ((holds(when, is) === want || !!(o.test && holds(o.test, is))) !== does(o)) wrong.add(`${o.kind} ${o.ref}`);
    };
    for (const l of logic.lines) {
      if (l.out.kind !== "rail") ask(l.out, l.when);
      for (const w of l.works) ask(w.out, { op: "is", kind: l.out.kind === "rail" ? "rail" : l.out.kind === "timer" ? "timer" : "relay", ref: l.out.ref, on: true, by: [] }, w.on);
    }
    for (const t of logic.through) for (const w of t.effects) ask(w.out, t.cause, w.on);
    for (const o of logic.never) ask(o, { op: "never" });
  }
  return { asked, wrong: [...wrong] };
}

describe("v0.9 E862: read off the wiring", () => {
  for (const [name, p] of built)
    test(`${name}: every line does as Simulate does, in states put at random`, () => {
      const r = against(p, 60);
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

/** Something with a top and a foot, its two ends' names. */
const ends = (el: Element): [string, string] => { const [a, b] = [...localGeometry(el, "").terminals].sort((x, y) => x.at[1] - y.at[1]); return [a!.name, b!.name]; };

describe("v0.9 E862: case by case", () => {
  /** 24 V and 0 V rails, and a second rail, *FCCT*, made from the first by whatever `by` puts between them. */
  function panel() {
    const p = newProject("t");
    const pg = p.pages[0]!;
    const w = (a: [string, string], b: [string, string]) => connect(p, pg.id, a, b);
    const { cct, ov } = controlBusbars(p, pg.id, 6, 80, 140);
    const fcct = addSwitchedLine(p, String(cct.params.dist), { name: "FCCT" });
    const rail = addElement(p, pg.id, "rail", [6, 20], { params: { dist: fcct.id, length: 120 } });
    const put = (symbol: string, x: number, y: number, more: Parameters<typeof addElement>[4] = {}) => addElement(p, pg.id, symbol, [x, y], more);
    /** Between two places, each thing wired to the next. */
    const chain = (from: [string, string], els: readonly Element[], to: [string, string]) => {
      let at = from;
      for (const e of els) (w(at, [e.id, ends(e)[0]]), (at = [e.id, ends(e)[1]]));
      w(at, to);
    };
    const line = (e: Element | string) => logicOf(p).lines.find((l) => l.id === (typeof e === "string" ? e : e.id));
    const said = (e: Element | string) => { const l = line(e); return l && speaker(p, logicOf(p)).say(l.when); };
    return { p, pg, w, put, chain, line, said, cct, ov, rail, fcct };
  }

  test("a rail made from another: through a contact, what closes it; by wire alone, straight; through a fuse, through that; joined to nothing, no line", () => {
    const made = (els: (x: ReturnType<typeof panel>) => Element[], join = true) => {
      const x = panel();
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

  test("another supply that comes to a rail is said apart, and nothing on the rail is read as worked by it", () => {
    const x = panel();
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
    const x = panel();
    const k = x.put("coil", 20, 60, { label: "RUN" });
    const [stop, start, own] = [x.put("pushbutton", 20, 30, { label: "STOP", params: { contact: "nc" } }), x.put("pushbutton", 20, 42, { label: "START" }), x.put("contact", 30, 42)];
    linkContact(x.p, own.id, k.id);
    x.chain([x.cct.id, "20"], [stop, start], [k.id, "A1"]);
    x.chain([stop.id, ends(stop)[1]], [own], [k.id, "A1"]);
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
    x.chain([gap.id, ends(gap)[1]], [lost], [x.ov.id, "90"]);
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
        connect(p, pg.id, other, [c.id, ends(c)[0]]);
      }
      connect(p, pg.id, [c.id, ends(c)[1]], [k, "A1"]);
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
    expect(against(p, 40).wrong).toEqual([]);
  });
  test("CP-02's has none", () => {
    expect(logicOf(of("CP-02")).lines.filter((l) => l.back)).toEqual([]);
  });
});
