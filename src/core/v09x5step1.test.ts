/** v0.9.x5 step 1: Simulate as a layer over the workbenches (v0.9 E204), and the panel live on the panel alone (E205). */
import { beforeAll, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { loadServerAvoid } from "../server/avoid";
import type { Project } from "./model";
import { advance, carryState, compile, flag, initialState, inputValue, toggle, type SimState } from "./sim";
import { supplyLoads } from "./supplyload";

const src = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");
let ks: Project;
beforeAll(async () => {
  ks = buildKs01(await loadServerAvoid()).project;
});
const copy = () => structuredClone(ks);
const shown = (s: SimState) => [s.energised, s.lamps, s.timed, s.flags].map((r) => Object.keys(r).filter((k) => r[k]).sort());
/** KS-01 worked: every fourth switch over, two coils flagged, three seconds on. */
function worked() {
  const c = compile(ks);
  let s = initialState(c);
  c.inputs.filter((i) => i.kind !== "press").forEach((i, k) => {
    if (k % 4 === 1) s = toggle(c, s, i.el);
  });
  for (const id of [...c.flaggable].slice(0, 2)) s = flag(c, s, id);
  return { c, s: advance(c, s, 3) };
}

describe("v0.9 E204: a simulation carried on through a change to the project", () => {
  test("a project that's the same gives the same: nothing moves, the clock and the timers kept", () => {
    const { s } = worked();
    const on = carryState(compile(copy()), s);
    expect(shown(on)).toEqual(shown(s));
    expect([...on.live].sort()).toEqual([...s.live].sort());
    expect(on.t).toBe(s.t);
    expect(on.since).toEqual(s.since);
  });
  test("a timer's timing changed on its device is followed, which wasn't until Simulate was started again", () => {
    const dev = ks.devices!.find((d) => d.kind === "timer" && d.timing === "off")!;
    const el = ks.pages.flatMap((p) => p.elements).find((e) => e.device === dev.id)!;
    const p = copy();
    p.devices!.find((d) => d.id === dev.id)!.timing = "on";
    const { c, s } = worked();
    expect(c.timers.get(el.id)!.mode).toBe("off");
    const next = compile(p);
    expect(next.timers.get(el.id)!.mode).toBe("on");
    expect(carryState(next, s).t).toBe(s.t);
  });
  test("what's gone is dropped, what's left stands as it was", () => {
    const { c, s } = worked();
    const p = copy();
    const gone = p.plant.find((x) => !x.module && x.points?.some((q) => c.inputs.some((i) => i.el.includes(x.id) && i.el.endsWith(q.name))))!;
    gone.points = [];
    const next = compile(p);
    const on = carryState(next, s);
    const has = new Set(next.inputs.map((i) => i.el));
    expect(next.inputs.length).toBeLessThan(c.inputs.length);
    expect(Object.keys(on.inputs).every((k) => has.has(k))).toBe(true);
    for (const i of next.inputs) expect(inputValue(next, on, i.el)).toBe(inputValue(c, s, i.el));
    expect(Object.keys(on.energised).some((k) => k.includes(gone.id))).toBe(false);
  });
  test("a selector given fewer positions goes to one it has", () => {
    const p = copy();
    const sel = p.pages.flatMap((x) => x.elements).find((e) => e.symbol === "selector" && e.params.positions === "3")!;
    const c = compile(ks);
    let s = initialState(c);
    s = { ...s, inputs: { ...s.inputs, [sel.id]: 2 } };
    sel.params.positions = "2";
    const next = compile(p);
    expect([0, 1]).toContain(inputValue(next, carryState(next, s), sel.id));
  });
  test("a rating put right clears its load's warning, with the same state throughout", () => {
    const { c, s } = worked();
    const over = (p: Project, id: string) => {
      const d = supplyLoads(p, compile(p), s).devices.find((x) => x.id === id)!;
      return Math.max(...d.poles.worst.filter((x) => !Number.isNaN(x))) > d.ratedA!;
    };
    const d = supplyLoads(ks, c, s).devices.find((x) => x.ratedA && Math.max(...x.poles.worst) > 1)!;
    const dev = ks.pages.flatMap((x) => x.elements).find((e) => e.id === d.id)!.device;
    const rated = (a: number) => {
      const p = copy();
      p.devices!.find((x) => x.id === dev)!.ratedA = a;
      return p;
    };
    expect([over(rated(0.5), d.id), over(rated(100), d.id)]).toEqual([true, false]);
  });
});

describe("v0.9 E204: on or off over Design, Draft and Panel", () => {
  test("SOURCE: changing workbench or going to something leaves it running; only its own button stops it", () => {
    const ev = src("components/EditorView.svelte");
    const set = ev.slice(ev.indexOf("function setMode("), ev.indexOf("function toggleSimulate("));
    expect(set).not.toContain("stop()");
    expect(ev).toContain("untrack(() => sim!.projectChanged(now))");
    expect(ev).toContain("onclick={toggleSimulate}");
    const ed = src("editor.svelte.ts");
    expect(ed).toContain("simulating = $state(false);");
    expect(ed).toContain('return this.simulating && this.mode !== "design";');
  });
  test("SOURCE: nothing is placed on a sheet while it's on, and To draw says so", () => {
    // A view, a run's block and the site's LAN's (v0.9 E771, E772).
    expect(src("placing.ts").match(/heldBySimulate\(editor\)/g)!.length).toBe(3);
    expect(src("components/ToDrawView.svelte")).toContain("disabled={editor.simulating}");
  });
});

describe("v0.9 E205: the panel is live on the panel alone", () => {
  test("SOURCE: a Layout sheet has no simulation drawn on it, and a door seen through a frame isn't worked", () => {
    const c = src("components/Canvas.svelte");
    expect(c).toContain("const sim = $derived(shown.ga && !shown.surface ? null : running);");
    const inputs = c.slice(c.indexOf("const doorInputs"), c.indexOf("const shownOn"));
    expect(inputs).not.toContain("frameViews");
    // With one running, a Layout sheet is moved about and nothing on it edited.
    expect(c).toContain("if (live) {\n      gesture = { kind: \"pan\"");
  });
});
