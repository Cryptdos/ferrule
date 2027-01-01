/** v0.9 E901: while Simulate runs, *Logic* draws another supply's way in to a rail too, as it's wired. */
import { expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { asks, type Logic } from "../core/logic";
import { compile, hold, initialState, inputValue, toggle, type Circuit, type SimState } from "../core/sim";
import { liveOf, type Hands } from "./logiclive";
import { pieceAt } from "./logiclayout";
import { listLogic, pictureOf } from "./logicrows";

const { project: p, parts } = buildKs01(null);
const sheets = p.pages;
const v = listLogic(p);
const two = v.rows.find((r) => v.speak.out(r.l.out).main === "TWO")!.l;
const mains = (x: Logic) => asks(x).map((t) => v.speak.chip(t).main);

/** Simulate's hands, as the app's own has them. */
class Bench implements Hands {
  readonly circuit: Circuit = compile(p);
  state: SimState = initialState(this.circuit);
  isInput(id: string) { return this.circuit.inputs.some((i) => i.el === id); }
  isPress(id: string) { return this.circuit.inputs.find((i) => i.el === id)?.kind === "press"; }
  isOn(id: string) { return this.circuit.states.get(id)?.(this.state) ?? false; }
  value(id: string) { return inputValue(this.circuit, this.state, id); }
  flagOf(id: string) { return this.state.flags[id]; }
  operate(id: string, back = false) { this.state = toggle(this.circuit, this.state, id, back); }
  hold(id: string, down: boolean) { this.state = hold(this.circuit, this.state, id, down); }
  flag() {}
}

test("the two ways in to KS-01's TWO are drawn with Simulate off and on, and marked only with it off", () => {
  const off = pictureOf(v, two, false);
  const on = pictureOf(v, two, false, true);
  expect(mains(off)).toEqual(["Mains L", "DL", "Test"]);
  expect(mains(on)).toEqual(mains(off));
  expect(asks(off).map((t) => !!t.stray)).toEqual([false, true, true]);
  expect(asks(on).some((t) => t.stray || t.missing)).toBe(false);
});

test("with its own fuse out and Test held, it's on, and the way that feeds it is the one lit", () => {
  const b = new Bench();
  const x = pictureOf(v, two, false, true);
  const way = (live: ReturnType<typeof liveOf>) => [mains(pieceAt(x, "0.1")!), live.so(x)("0.1")];
  b.operate(sheets.find((s) => s.elements.some((e) => e.id === parts.logicTest!.id))!.elements.find((e) => e.symbol === "fuse")!.id);
  expect([liveOf(v, b).on(two.out), way(liveOf(v, b))]).toEqual([false, [["DL", "Test"], false]]);
  b.hold(parts.logicTest!.id, true);
  const live = liveOf(v, b);
  expect(live.on(two.out)).toBe(true);
  expect(way(live)).toEqual([["DL", "Test"], true]);
  // Let go, what's off in it is ringed as any other is, and a press on it works it.
  b.hold(parts.logicTest!.id, false);
  const test_ = asks(x).find((t) => v.speak.chip(t).main === "Test")!;
  expect(liveOf(v, b).press(test_)).toBe(true);
  expect(liveOf(v, b).on(two.out)).toBe(true);
});

test("what's asked for and isn't wired has no block while it runs: there's nothing there to work", () => {
  const pump = v.rows.find((r) => v.speak.out(r.l.out).main === "R49-66")!.l;
  expect(asks(pictureOf(v, pump, false)).some((t) => t.missing)).toBe(true);
  expect(asks(pictureOf(v, pump, false, true)).some((t) => t.missing)).toBe(false);
});
