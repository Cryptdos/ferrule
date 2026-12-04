/** v0.8.x3 step 1, second PR: a coil flagged by hand in Simulate (E22). */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addElement, addSupply, conductorsOf, connect, linkContact } from "./ops";
import * as sim from "./sim";
import { currentFlow } from "./sim";
import { masterOf } from "./xref";

/** 24 V DC rails, a coil K1 on a switch, its contact lighting a lamp; a timer T1 likewise. */
function bench(timerMode = "on") {
  const p = newProject("T");
  const sup = addSupply(p, { name: "C", voltage: 24, system: "dc" });
  const [v24, v0] = conductorsOf(p, sup.id);
  const pg = p.pages[0]!;
  const add = (sym: string, x: number, y: number, params: Record<string, string | number | boolean> = {}) => addElement(p, pg.id, sym, [x, y], { params });
  const inc = add("supply", 6, 4, { supply: sup.id });
  const r24 = add("rail", 4, 12, { dist: v24!.id, length: 120 });
  const r0 = add("rail", 4, 70, { dist: v0!.id, length: 120 });
  connect(p, pg.id, [inc.id, "+V"], [r24.id, "2"]);
  connect(p, pg.id, [inc.id, "0V"], [r0.id, "4"]);
  const sw = add("contact", 20, 30);
  const k = add("coil", 20, 50);
  connect(p, pg.id, [r24.id, "16"], [sw.id, "13"]);
  connect(p, pg.id, [sw.id, "14"], [k.id, "A1"]);
  connect(p, pg.id, [k.id, "A2"], [r0.id, "16"]);
  const kc = add("contact", 40, 30);
  linkContact(p, kc.id, k.id);
  const lamp = add("lamp", 40, 50);
  connect(p, pg.id, [r24.id, "36"], [kc.id, "13"]);
  connect(p, pg.id, [kc.id, "14"], [lamp.id, "+V"]);
  connect(p, pg.id, [lamp.id, "-V"], [r0.id, "36"]);
  const t = add("coil", 60, 50, { type: "timer", time: "10s", mode: timerMode });
  const tc = add("contact", 80, 30);
  linkContact(p, tc.id, t.id);
  const tl = add("lamp", 80, 50);
  connect(p, pg.id, [r24.id, "76"], [tc.id, "13"]);
  connect(p, pg.id, [tc.id, "14"], [tl.id, "+V"]);
  connect(p, pg.id, [tl.id, "-V"], [r0.id, "76"]);
  return { p, k, lamp, t, tl, sw };
}

describe("v0.8 E22: a coil can be flagged by hand in Simulate", () => {
  test("a coil and a timer can be flagged; nothing else can", () => {
    const { p, k, t, sw } = bench();
    const c = sim.compile(p);
    expect(c.flaggable.has(k.id)).toBe(true);
    expect(c.flaggable.has(t.id)).toBe(true);
    expect(c.flaggable.has(sw.id)).toBe(false);
    const s = sim.initialState(c);
    expect(sim.flag(c, s, sw.id)).toBe(s);
  });

  test("flagged: its contacts go over, the coil isn't energised and carries no current; clicked again, back", () => {
    const { p, k, lamp } = bench();
    const c = sim.compile(p);
    const rest = sim.initialState(c);
    expect(rest.lamps[lamp.id]).toBe(false);
    const f = sim.flag(c, rest, k.id);
    expect(f.flags[k.id]).toBe("run");
    expect(f.lamps[lamp.id]).toBe(true);
    expect(f.energised[k.id]).toBe(false);
    expect(currentFlow(c, f).edges.some((e) => e.el === k.id)).toBe(false);
    const off = sim.flag(c, f, k.id);
    expect(off.flags[k.id]).toBeUndefined();
    expect(off.lamps[lamp.id]).toBe(false);
  });

  test("a flag only holds a coil in: energised and flagged, its contacts are over; the flag cleared, they stay with the circuit", () => {
    const { p, k, lamp, sw } = bench();
    const c = sim.compile(p);
    const on = sim.toggle(c, sim.initialState(c), sw.id);
    expect(on.energised[k.id]).toBe(true);
    const both = sim.flag(c, on, k.id);
    expect(both.energised[k.id]).toBe(true);
    expect(both.lamps[lamp.id]).toBe(true);
    expect(sim.flag(c, both, k.id).lamps[lamp.id]).toBe(true);
  });

  test("a timer flagged runs its time; Shift (now) puts it over at once; Reset clears every flag", () => {
    const { p, t, tl } = bench();
    const c = sim.compile(p);
    const rest = sim.initialState(c);
    const run = sim.flag(c, rest, t.id);
    expect(run.flags[t.id]).toBe("run");
    expect(run.lamps[tl.id]).toBe(false);
    expect(sim.nextTimer(c, run)).toBeCloseTo(10);
    const later = sim.advance(c, run, 10);
    expect(later.lamps[tl.id]).toBe(true);
    const now = sim.flag(c, rest, t.id, true);
    expect(now.flags[t.id]).toBe("now");
    expect(now.lamps[tl.id]).toBe(true);
    expect(now.energised[t.id]).toBe(false);
    // A click on a flagged timer clears it, whichever way it was flagged.
    expect(sim.flag(c, now, t.id, false).flags[t.id]).toBeUndefined();
    expect(sim.flag(c, later, t.id, true).flags[t.id]).toBeUndefined();
    expect(sim.initialState(c).flags).toEqual({});
  });

  test("a coil's flag with Shift is the same flag", () => {
    const { p, k } = bench();
    const c = sim.compile(p);
    expect(sim.flag(c, sim.initialState(c), k.id, true).flags[k.id]).toBe("run");
  });

  test("described for the action log", () => {
    const { p, t } = bench();
    const c = sim.compile(p);
    expect(sim.describeAction(c, { do: "flag", el: t.id, now: true })).toMatch(/^flag .* at once$/);
  });
});

describe("v0.8 E22 on CP-01's fan control sheet", () => {
  test("the run relay flagged with the incomer off: its contacts on other sheets go over, the coil unlit", async () => {
    const { buildCp01 } = await import("../bench/cp01");
    const p = buildCp01(null).project;
    const fan = p.pages.find((x) => x.title === "Fan control")!;
    const k = fan.elements.find((e) => e.symbol === "coil" && /RUN$/.test(e.label))!;
    const q = p.pages.flatMap((x) => x.elements).find((e) => e.symbol === "isolator" && /INCOMER/.test(e.label))!;
    const c = sim.compile(p);
    const off = sim.toggle(c, sim.initialState(c), q.id);
    expect(off.energised[k.id]).toBe(false);
    const contacts = p.pages.flatMap((x) => x.elements.map((e) => ({ e, page: x.number }))).filter(({ e }) => e.symbol === "contact" && masterOf(p, e)?.el.id === k.id);
    expect(contacts.some(({ page }) => page !== fan.number)).toBe(true);
    const flagged = sim.flag(c, off, k.id);
    const ops = sim.operatedNow(c, flagged);
    for (const { e } of contacts) expect(ops[e.id]).toBe(true);
    expect(flagged.energised[k.id]).toBe(false);
  });
});
