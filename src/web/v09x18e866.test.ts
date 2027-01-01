/** v0.9 E866: the *Logic* window while Simulate runs: each block as its own contact is, what one that's off waits on, and a press working it. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { happened, neverSaid } from "../core/logicask";
import { asks, type Line, type Term } from "../core/logic";
import { askNever } from "../core/logicops";
import { partsFor } from "../core/logicwires";
import type { Element, Project } from "../core/model";
import { linkContact } from "../core/ops";
import { advance, compile, flag, hold, initialState, inputValue, toggle, type Circuit, type SimState } from "../core/sim";
import { panelRows } from "../core/simpanel";
import { logicPanel } from "../core/testing";
import { liveOf, stillOf, type Hands } from "./logiclive";
import { listLogic, pictureOf } from "./logicrows";

const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

/** Simulate's hands, as the app's own has them. `went`: each position a switch has been in. */
class Bench implements Hands {
  readonly circuit: Circuit;
  state: SimState;
  went: number[] = [];
  constructor(readonly p: Project) {
    this.circuit = compile(p);
    this.state = initialState(this.circuit);
  }
  isInput(id: string) { return this.circuit.inputs.some((i) => i.el === id); }
  isPress(id: string) { return this.circuit.inputs.find((i) => i.el === id)?.kind === "press"; }
  isOn(id: string) { return this.circuit.states.get(id)?.(this.state) ?? false; }
  value(id: string) { return inputValue(this.circuit, this.state, id); }
  flagOf(id: string) { return this.state.flags[id]; }
  operate(id: string, back = false) { this.state = toggle(this.circuit, this.state, id, back); this.went.push(this.value(id)); }
  hold(id: string, down: boolean) { this.state = hold(this.circuit, this.state, id, down); }
  flag(id: string) { this.state = flag(this.circuit, this.state, id); }
  wait(s: number) { this.state = advance(this.circuit, this.state, s); }
}

describe("v0.9 E866: CP-02's logic while it runs", () => {
  const p = buildCp02(null).project;
  const v = listLogic(p);
  const line = (main: string) => v.rows.find((r) => v.speak.out(r.l.out).main === main)!.l;
  const term = (l: Line, main: string): Term => asks(l.when).find((t) => v.speak.chip(t).main === main)!;
  const start = () => { const b = new Bench(p); return { b, live: () => liveOf(v, b) }; };

  test("a rail that's dead says what it's waiting on, down to what's worked by hand, and a press does it", () => {
    const { b, live } = start();
    const pcct = line("PCCT");
    // At rest the fire alarm isn't healthy, nor are the pressurisation units, so there's no FCCT for PCCT.
    const fcct = term(pcct, "FCCT");
    expect(live().is(fcct)).toBe(false);
    expect(live().on(line("FCCT").out)).toBe(false);
    expect(live().wants(fcct)).toMatch(/^wants FAI-01 healthy/);
    expect(live().press(fcct)).toBe(true);
    expect([live().is(fcct), live().on(line("FCCT").out), live().wants(fcct)]).toEqual([true, true, ""]);
    // What's holding it off is the two units, each by its place; each pressed, it's on.
    const x = pictureOf(v, pcct, false, true);
    for (const main of ["PU-01", "PU-02"]) if (!live().is(term(pcct, main))) live().press(term(pcct, main));
    expect([...live().holding(x)]).toEqual([]);
    expect([live().on(pcct.out), live().so(x)("0")]).toEqual([true, true]);
    b.hold("nothing", false);
  });
  test("a relay's asked for down through what brings it in: pressed, its switch is turned and its rail's made live", () => {
    const { live } = start();
    const enable = line("HP-01 Enable");
    const relay = asks(enable.when).find((t) => t.kind === "relay")!;
    expect(live().wants(relay)).toContain("HP-01 in Hand");
    live().press(relay);
    expect(live().is(relay)).toBe(true);
  });
  test("a switch goes the short way along its face, Auto from Off never through Hand; pressed again, back to where it's drawn", () => {
    const { b, live } = start();
    const l = v.rows.find((r) => r.l.out.kind === "relay" && asks(r.l.when).some((t) => t.kind === "switch" && v.speak.chip(t).main === "Auto"))!.l;
    const auto = term(l, "Auto");
    live().press(auto);
    expect(b.went).toEqual([2]);
    expect(live().is(auto)).toBe(true);
    live().press(auto);
    expect([b.went, live().is(auto)]).toEqual([[2, 0], false]);
    // From Hand it has Off to pass.
    live().press(term(l, "Hand"));
    live().press(auto);
    expect(b.went.slice(2)).toEqual([1, 0, 2]);
  });
  test("everything it asks for so and still off, it says what's open; closed, it's on", () => {
    const { b, live } = start();
    const fcct = line("FCCT");
    for (const t of asks(fcct.when)) if (!live().is(t)) live().press(t);
    expect([live().on(fcct.out), live().open(fcct)]).toEqual([true, []]);
    // A breaker between the transformer and the rails: open, CCT's dead, so it isn't what's asked for that's wrong but what feeds it.
    const was = b.state;
    const breakers = b.circuit.inputs.filter((i) => i.kind === "toggle" && i.initial === 1 && p.pages.some((pg) => pg.elements.some((e) => e.id === i.el && e.symbol === "isolator")));
    const feeds = breakers.filter((i) => { b.state = was; b.operate(i.el); return !live().on(fcct.out); });
    expect(feeds.length).toBeGreaterThan(0);
    for (const i of feeds) {
      b.state = was;
      b.operate(i.el);
      // The alarm's healthy and its relay's out, with nothing to feed it: what wants closing is said there, and a press closes it.
      const t = asks(fcct.when).find((q) => !live().is(q));
      if (t) expect([live().wants(t), live().press(t)]).toEqual([`wants ${v.speak.thing(i.el)!.tag} closed`, true]);
      else {
        expect(live().open(fcct)).toEqual([{ id: i.el, tag: v.speak.thing(i.el)!.tag! }]);
        b.operate(i.el);
      }
      expect(live().on(fcct.out)).toBe(true);
    }
  });
  test("a relay flagged by hand is seen on every block it works, whatever it stands for's doing, and a press lets the flag go", () => {
    const { b, live } = start();
    // PU-01 healthy is by its relay: flagged, its contact's over though the unit isn't healthy.
    const t = asks(line("PCCT").when).find((q) => v.speak.chip(q).main === "PU-01")!;
    const relay = t.via![0]!;
    expect(live().is(t)).toBe(false);
    b.flag(relay);
    expect([live().is(t), live().wants(t)]).toEqual([true, `${v.speak.thing(relay)!.tag} flagged`]);
    live().press(t);
    expect([!!b.flagOf(relay), live().is(t)]).toEqual([false, false]);
  });
  test("its clock alone is no change to it", () => {
    const { b } = start();
    expect(stillOf({ ...b.state, t: 12.3 })).toBe(stillOf(b.state));
    const was = stillOf(b.state);
    b.operate(b.circuit.inputs.find((i) => i.positions)!.el);
    expect(stillOf(b.state)).not.toBe(was);
  });
});

/** Two relays, each by a switch of its own; `held`, one's closed contact in the other's wiring. */
function two(held: boolean) {
  const x = logicPanel();
  const [a, b] = [x.put("coil", 20, 66, { label: "A" }), x.put("coil", 50, 66, { label: "B" })];
  const [sa, sb] = [x.put("selector", 20, 30), x.put("selector", 50, 30)];
  const nc = x.put("contact", 20, 50, { params: { contact: "nc" } });
  linkContact(x.p, nc.id, b.id);
  x.chain([x.cct.id, "20"], [sa, ...(held ? [nc] : [])], [a.id, "A1"]);
  x.chain([x.cct.id, "50"], [sb], [b.id, "A1"]);
  for (const e of [a, b]) x.w([e.id, "A2"], [x.ov.id, String(e.pos[0])]);
  const src_ = x.put("supply", 144, 45, { params: { supply: x.p.supplies[0]!.id } });
  x.w([src_.id, "+V"], [x.cct.id, "140"]);
  x.w([src_.id, "0V"], [x.ov.id, "140"]);
  return { ...x, a, b, sa, sb };
}
describe("v0.9 E866: what's never to be, and is", () => {
  const says = (p: Project, s: Bench) => happened(p, s.circuit, s.state).map((n) => neverSaid(p, n));
  test("one that comes true is told, and who it's about ringed; one its wiring holds never does", () => {
    const x = two(false);
    askNever(x.p, x.a.id, [{ ref: x.b.id, on: true }]);
    const s = new Bench(x.p);
    expect(says(x.p, s)).toEqual([]);
    s.operate(x.sa.id);
    s.operate(x.sb.id);
    expect(says(x.p, s)).toEqual(["R? never on while R? is in"]);
    expect(partsFor(x.p, x.a.id)).toEqual([x.a.id]);
    s.operate(x.sb.id);
    expect(says(x.p, s)).toEqual([]);
    const y = two(true);
    askNever(y.p, y.a.id, [{ ref: y.b.id, on: true }]);
    const t = new Bench(y.p);
    t.operate(y.sa.id);
    t.operate(y.sb.id);
    expect([says(y.p, t), t.isOn(y.a.id)]).toEqual([[], false]);
  });
  test("always on while is judged once nothing's part-way through timing", () => {
    const x = logicPanel();
    const [k, t, sw] = [x.put("coil", 20, 66, { label: "RUN" }), x.put("coil", 50, 66, { label: "DELAY", params: { type: "timer", function: "on", time: "5s" } }), x.put("selector", 50, 30)];
    const c = x.put("contact", 20, 40);
    linkContact(x.p, c.id, t.id);
    x.chain([x.cct.id, "50"], [sw], [t.id, "A1"]);
    x.chain([x.cct.id, "20"], [c], [k.id, "A1"]);
    for (const e of [k, t]) x.w([e.id, "A2"], [x.ov.id, String(e.pos[0])]);
    const from = x.put("supply", 144, 45, { params: { supply: x.p.supplies[0]!.id } });
    x.w([from.id, "+V"], [x.cct.id, "140"]);
    x.w([from.id, "0V"], [x.ov.id, "140"]);
    askNever(x.p, k.id, [{ ref: sw.id, on: true, at: [1] }], { always: true });
    const s = new Bench(x.p);
    s.operate(sw.id);
    // Timing: it isn't on yet, and nothing's said.
    expect([s.isOn(k.id), says(x.p, s)]).toEqual([false, []]);
    s.wait(6);
    expect([s.isOn(k.id), says(x.p, s)]).toEqual([true, []]);
    // With the timer's contact open again and nothing timing, the switch still on: told.
    s.state = { ...s.state, energised: { ...s.state.energised, [k.id]: false } };
    expect(says(x.p, s)).toEqual(["R? always on while S? is in I"]);
  });
  test("a point's box is blue while it's on and has no other colour; the panel has no *Expectations*, and *Logic* from its head", () => {
    const canvas = src("./components/Canvas.svelte");
    const panel = src("./components/SimPanel.svelte");
    const has = (s: string, x: string) => [x, s.includes(x)];
    expect([has(canvas, '<rect class="sim-pin" class:on={b.on} x={b.x}'), has(canvas, "happened(editor.project, sim.circuit, sim.state)"), has(panel, ">Logic ↗</button>"), has(panel, "it's happened.")].every((x) => x[1])).toBe(true);
    expect([has(canvas, "sim-pin.ok"), has(canvas, "sim-pin.bad"), has(canvas, "inputColour"), has(panel, "expect")].filter((x) => x[1])).toEqual([]);
    const p = two(false).p;
    expect(new Set(panelRows(p, compile(p)).map((r) => r.tab))).toEqual(new Set(["operate", "watch"]));
  });
  test("the window works by these hands alone, and leaves the sheet where it is", () => {
    const w = src("./components/LogicWindow.svelte");
    expect(w.includes("if (t) live?.press(t);\n    light(l, [path]);") && w.includes("if (still?.key !== key) still = { key, state: sim.state };")).toBe(true);
  });
});
