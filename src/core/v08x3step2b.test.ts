/** v0.8.x3 step 2, second PR: a fused or switched terminal opened in Simulate (E80). */
import { describe, expect, test } from "bun:test";
/** Building CP-02 takes longer than bun's 5 s default on a slow machine (v0.8.x3 step 0). */
const CP02_TIMEOUT = 30_000;
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { checkProject } from "./checks";
import { refreshConductors } from "./conductors";
import { flowOnPage } from "./flow";
import type { Project } from "./model";
import { pointRef } from "./points";
import * as sim from "./sim";
import { displayTag } from "./tags";

/**
 * A copy with every openable terminal made a plain one: what Simulate drew before E80. Its conductors are
 * read again: a plain terminal is one wire, where a fused one on a supply is two (v0.8 E219).
 */
function plain(p: Project): Project {
  const q = structuredClone(p);
  for (const pg of q.pages) for (const e of pg.elements) if (sim.isOpenableTerminal(e)) e.params.function = "plain";
  refreshConductors(q);
  return q;
}

/** Every wire's current on every sheet, by its place in the sheet's list. */
function drawn(p: Project, act?: (c: sim.Circuit, s: sim.SimState) => sim.SimState) {
  const c = sim.compile(p);
  let s = sim.initialState(c);
  if (act) s = act(c, s);
  return p.pages.map((pg) => {
    const f = flowOnPage(pg, c, s);
    return pg.segments.map((x) => f.get(x.id) ?? 0);
  });
}

const tagged = (p: Project, tag: string) => p.pages.flatMap((pg) => pg.elements).find((e) => displayTag(e, p) === tag)!;

describe("v0.8 E80: a fused or switched terminal can be opened in Simulate", () => {
  for (const [name, build] of [
    ["CP-01", buildCp01],
    ["CP-02", buildCp02],
  ] as const) {
    test(`${name}, every terminal closed: Simulate draws exactly as with plain terminals, and Check's findings don't change`, () => {
      const p = build(null).project;
      const q = plain(p);
      expect(p.pages.some((pg) => pg.elements.some(sim.isOpenableTerminal))).toBe(true);
      expect(drawn(p)).toEqual(drawn(q));
      // With things operated too: every input worked in turn but the terminals themselves.
      const c = sim.compile(q);
      for (const i of c.inputs.slice(0, 40)) {
        const pick = (cc: sim.Circuit) => cc.inputs.find((x) => cc.names.get(x.el) === c.names.get(i.el) && x.label === i.label && x.kind === i.kind);
        const act = (cc: sim.Circuit, s: sim.SimState) => {
          const x = pick(cc);
          return x ? (x.kind === "press" ? sim.hold(cc, s, x.el, true) : sim.toggle(cc, s, x.el)) : s;
        };
        expect(drawn(p, act)).toEqual(drawn(q, act));
      }
      // Its numbers do: a fused or switched terminal on a supply starts a new one (v0.8 E219), tested in v08x9step1a.
      // Made plain, a terminal's fused or disconnect device no longer suits it (v0.8 E316, CK-96), and its strip's block
      // is still built fused or switched (v0.9 E411, CK-145): both the copy's.
      // And a plain one has no fuse to rate (v0.9 E924).
      const strip = (fs: ReturnType<typeof checkProject>) => fs.filter((f) => f.key !== "no-rating" && !/give it one that suits it|the panel would be built/.test(f.message)).map((f) => `${f.level}: ${f.message}`);
      expect(strip(checkProject(p))).toEqual(strip(checkProject(q)));
    }, CP02_TIMEOUT);
  }

  test("each openable terminal is an input, closed at the start, labelled to be clicked open; a plain or earth terminal isn't", () => {
    const p = buildCp01(null).project;
    const c = sim.compile(p);
    const terms = p.pages.flatMap((pg) => pg.elements).filter((e) => e.symbol === "terminal");
    for (const t of terms) {
      const input = c.inputs.find((i) => i.el === t.id);
      if (sim.isOpenableTerminal(t)) {
        expect(input?.initial).toBe(1);
        expect(input?.label).toBe(t.label || "Terminal (click to open)");
      } else expect(input).toBeUndefined();
    }
  });

  test("CP-01: the supply fan's enable runs through its knife terminal; opened, the enable drops", () => {
    const p = buildCp01(null).project;
    const c = sim.compile(p);
    const fan = p.plant.find((x) => x.description.startsWith("Supply air fan"))!;
    const run = p.pages.find((x) => x.title === "Fan control")!.elements.find((e) => e.symbol === "coil" && /RUN$/.test(e.label))!;
    const on = sim.flag(c, sim.initialState(c), run.id);
    const enable = pointRef(fan.id, "Enable");
    expect(c.states.get(enable)!(on)).toBe(true);
    const knife = tagged(p, "12-21");
    expect(knife.params.function).toBe("disconnect");
    const open = sim.toggle(c, on, knife.id);
    expect(c.states.get(enable)!(open)).toBe(false);
    expect(sim.operatedNow(c, open)[knife.id]).toBe(true);
    expect(c.states.get(enable)!(sim.toggle(c, open, knife.id))).toBe(true);
  });

  test("CP-02 sh. 29: a valve's fused terminal opened, its 24 V goes", () => {
    const p = buildCp02(null).project;
    const c = sim.compile(p);
    const rest = sim.initialState(c);
    const page = p.pages.find((x) => x.number === 29)!;
    const fused = page.elements.find((e) => e.symbol === "terminal" && e.params.function === "fuse")!;
    const past = page.segments.filter((x) => (x.from[0] === fused.id && x.from[1] === "2") || (x.to[0] === fused.id && x.to[1] === "2"));
    expect(past.length).toBeGreaterThan(0);
    const live = (s: sim.SimState) => past.some((x) => s.live.includes(c.wireNode.get(x.id)!));
    expect(live(rest)).toBe(true);
    const open = sim.toggle(c, rest, fused.id);
    expect(live(open)).toBe(false);
    for (const x of past) expect(flowOnPage(page, c, open).has(x.id)).toBe(false);
  }, CP02_TIMEOUT);
});
