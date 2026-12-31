/** v0.9 E801: Simulate shows a volt-free input's own loop, live and carrying current once its contact's made. */
import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { flowOnPage } from "./flow";
import { clone } from "./model";
import { compile, currentFlow, initialState, ownLive, toggle } from "./sim";

const cp = buildCp01(null).project;
const c = compile(cp);
const s0 = initialState(c);
const dry = c.loads.filter((l) => l.kind === "dry");
/** A plant's volt-free contact that makes a module's input, and the state with it made. */
const made = c.inputs.map((i) => ({ i, s: toggle(c, s0, i.el) })).find(({ s }) => dry.filter((l) => s.energised[l.el]).length === 1)!;
const input = dry.find((l) => made.s.energised[l.el])!;
const wires = (s: typeof s0, circuit = c, p = cp) => new Map(p.pages.filter((pg) => !pg.ga).flatMap((pg) => [...flowOnPage(pg, circuit, s)]));

describe("v0.9 E801: a volt-free input's own loop", () => {
  test("live both sides while its module's powered, its contact made or not", () => {
    for (const s of [s0, made.s]) {
      const live = ownLive(c, s);
      expect(live.has(input.a)).toBe(true);
      expect(live.has(input.b)).toBe(true);
    }
  });
  test("carries no current with its contact open; made, out of its Input and back at its Common", () => {
    expect(wires(s0).size).toBeLessThan(wires(made.s).size);
    const flow = currentFlow(c, made.s, true);
    expect(flow.edges.some((e) => e.virtual && e.el === input.el && e.a === input.a && e.b === input.b)).toBe(true);
    expect(flow.dist.get(input.a)).toBe(0);
    // Every wire carrying it that wasn't before joins two things on the drawing.
    const more = [...wires(made.s).keys()].filter((id) => !wires(s0).has(id));
    expect(more.length).toBeGreaterThanOrEqual(4);
  });
  test("its module dead, so is the loop", () => {
    const p = clone(cp);
    // Its isolator open: the panel's supply off.
    const d = compile(p);
    const main = d.inputs.filter((i) => i.initial === 1).map((i) => toggle(d, initialState(d), i.el)).find((s) => !(input.wetBy ?? []).some((id) => s.energised[id]))!;
    expect(main).toBeDefined();
    expect(ownLive(d, main).has(input.a)).toBe(false);
  });
  test("only drawn: it's no short, no supply, and nothing that reads the panel's current sees it", () => {
    expect(made.s.short).toBe(false);
    const plain = currentFlow(c, made.s);
    expect(plain.edges.some((e) => e.el === input.el)).toBe(false);
    expect(c.supplies.some((x) => x.el === input.el)).toBe(false);
  });
});
