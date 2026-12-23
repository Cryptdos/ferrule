/** v0.9.x4 step 26: E154 c, the 3D view's parts doing what Simulate has them do. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { handlePoints, selectorAngle, selectorAngles } from "./ga";
import type { Element, Project } from "./model";
import { panel3d, type Block3d } from "./panel3d";
import { pointRef } from "./points";
import * as sim from "./sim";
import { statesOf, type Solid } from "./solids";
import { stateReader, type PartState } from "./states3d";
import { lampIn } from "./xref";

const ks = buildKs01(null);
const cp = buildCp01(null).project;
const run = (p: Project) => {
  const c = sim.compile(p);
  const blocks = panel3d(p)!.blocks;
  return { p, c, blocks, read: stateReader(p, c, blocks), els: new Map(p.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const))) };
};
const K = run(ks.project);
const C = run(cp);
type Run = typeof K;
/** Blocks whose first part is one of these, with that part. */
const of = (r: Run, f: (e: Element, b: Block3d) => boolean) => r.blocks.flatMap((b) => (b.model && b.els?.length && r.els.has(b.els[0]!) && f(r.els.get(b.els[0]!)!, b) ? [[b, r.els.get(b.els[0]!)!] as const] : []));
const at = (r: Run, s: sim.SimState, b: Block3d): PartState => r.read(s).get(b.id) ?? { on: new Set() };

describe("E154: each part reads the simulation as the sheets do", () => {
  test("a lamp is lit as its lamp is, and an illuminated button by the lamp in it", () => {
    const rest = sim.initialState(K.c);
    const lamps = of(K, (e) => e.symbol === "lamp");
    expect(lamps.length).toBeGreaterThan(5);
    for (const [b, e] of lamps) expect(at(K, rest, b).on.has("lamp")).toBe(!!rest.lamps[e.id]);
    const lit = of(K, (e) => e.symbol === "pushbutton" && !!lampIn(ks.project, e));
    expect(lit.length).toBe(1);
    const lamp = lampIn(ks.project, lit[0]![1])!.el.id;
    for (const on of [true, false]) expect(at(K, { ...rest, lamps: { ...rest.lamps, [lamp]: on } }, lit[0]![0]).on.has("lamp")).toBe(on);
  });
  test("a button sits in while it's held; an emergency stop latches in; a key turns", () => {
    const rest = sim.initialState(K.c);
    let seen = 0;
    for (const [b, e] of of(K, (x) => x.symbol === "pushbutton")) {
      const down = { ...rest, inputs: { ...rest.inputs, [e.id]: 1 } };
      if (e.params.head === "key") expect([at(K, rest, b).turn, at(K, down, b).turn]).toEqual([0, 45]);
      else expect([at(K, rest, b).on.has("press"), at(K, down, b).on.has("press")]).toEqual([false, true]);
      seen++;
    }
    expect(seen).toBeGreaterThanOrEqual(3);
  });
  test("a selector's knob and a handle's grip stand where the panel's canvas has them", () => {
    const rest = sim.initialState(K.c);
    const sel = of(K, (e) => e.symbol === "selector");
    expect(sel.length).toBeGreaterThan(1);
    for (const [b, e] of sel)
      for (const v of [0, 1]) {
        const s = { ...rest, inputs: { ...rest.inputs, [e.id]: v } };
        expect(at(K, s, b).turn).toBe(selectorAngle(e, v, ks.project));
        expect(selectorAngles(ks.project, e)).toContain(at(K, s, b).turn!);
      }
    const handles = of(K, (_, b) => b.kind === "handle");
    expect(handles.length).toBeGreaterThan(0);
    for (const [b, e] of handles) {
      const on = K.c.states.get(e.id)!(rest);
      const [off, i] = handlePoints(ks.project, e);
      expect(at(K, rest, b).turn).toBe(on ? i : off);
      const s = sim.toggle(K.c, rest, e.id);
      expect(at(K, s, b).turn).toBe(on ? off : i);
    }
  });
  test("a breaker's and a switch's toggle is up while it's on, a fuse's window red when it's open", () => {
    const rest = sim.initialState(K.c);
    const q = of(K, (e, b) => e.symbol === "isolator" && b.kind === "device" && e.params.function !== "contactor");
    expect(q.length).toBeGreaterThan(4);
    for (const [b, e] of q) {
      for (const s of [rest, sim.toggle(K.c, rest, e.id)]) {
        const on = K.c.states.get(e.id)?.(s) ?? false;
        expect([at(K, s, b).on.has("closed"), at(K, s, b).on.has("toggle")]).toEqual([on, on]);
      }
    }
    let fused = 0;
    for (const r of [K, C]) {
      const r0 = sim.initialState(r.c);
      const passes = (id: string, s: sim.SimState) => r.c.links.filter((l) => l.el === id).every((l) => l.closed(s));
      for (const [b, e] of of(r, (x) => x.symbol === "fuse"))
        for (const s of [r0, sim.toggle(r.c, r0, e.id)]) expect(at(r, s, b).on.has("blown")).toBe(!passes(e.id, s));
      // A fused terminal in a strip, its own window and no other's.
      for (const [b] of of(r, (x) => x.symbol === "terminal"))
        for (const [i, id] of b.els!.entries()) {
          if (r.els.get(id)!.params.function !== "fuse") continue;
          expect(at(r, r0, b).on.has(`blown${i + 1}`)).toBe(!passes(id, r0));
          const out = sim.toggle(r.c, r0, id);
          expect([...at(r, out, b).on]).toContain(`blown${i + 1}`);
          expect(passes(id, out)).toBe(false);
          fused++;
        }
    }
    expect(fused).toBeGreaterThan(0);
  });
  test("a coil's light and a contactor's plunger follow its coil, flagged by hand too; a timer's second light its time", () => {
    let seen = 0;
    for (const r of [K, C]) {
      const rest = sim.initialState(r.c);
      for (const [b, e] of of(r, (x) => x.symbol === "coil").slice(0, 12)) {
        // Lit only while energised (v0.9 E349): flagged by hand, its lever's over and its light dark.
        expect(at(r, rest, b).on.has("coil")).toBe(!!rest.energised[e.id]);
        expect(at(r, { ...rest, energised: { ...rest.energised, [e.id]: true } }, b).on.has("plunger")).toBe(true);
        expect(at(r, { ...rest, energised: {}, flags: { [e.id]: "run" } }, b).on.has("coil")).toBe(false);
        expect(at(r, { ...rest, energised: {}, flags: { [e.id]: "run" } }, b).on.has("lever")).toBe(true);
        expect(at(r, { ...rest, timed: { [e.id]: true } }, b).on.has("timed")).toBe(true);
        seen++;
      }
    }
    expect(seen).toBeGreaterThan(8);
  });
  test("CP-01: its controller, screen, power supplies and socket are on with their supply, and dark with it off", () => {
    const rest = sim.initialState(C.c);
    const plant = (f: (q: Project["plant"][number]) => boolean) => C.blocks.filter((b) => b.model && b.plant && f(cp.plant.find((x) => x.id === b.plant)!));
    const modules = plant((q) => !!q.module);
    expect(modules.length).toBeGreaterThan(5);
    for (const b of modules) expect(at(C, rest, b).on.has("power")).toBe(true);
    const socket = of(C, (e) => e.symbol === "socket");
    expect(socket.length).toBe(1);
    expect(at(C, rest, socket[0]![0]).on.has("power")).toBe(true);
    // Every supply, every way in, open.
    const dead = C.c.inputs.filter((i) => C.els.get(i.el)?.symbol === "isolator" || C.els.get(i.el)?.symbol === "fuse").reduce((s, i) => (C.c.states.get(i.el)!(s) ? sim.toggle(C.c, s, i.el) : s), rest);
    expect(at(C, dead, socket[0]![0]).on.has("power")).toBe(false);
  });
  test("a module's channel light is its point's", () => {
    const rest = sim.initialState(C.c);
    const b = C.blocks.find((x) => x.plant && cp.plant.find((q) => q.id === x.plant)?.module?.type === "do")!;
    const item = cp.plant.find((q) => q.id === b.plant)!;
    const point = item.points!.findIndex((q) => C.c.states.has(pointRef(item.id, q.name)));
    expect(point).toBeGreaterThanOrEqual(0);
    const on = at(C, rest, b).on;
    item.points!.forEach((q, i) => expect(on.has(`io${i + 1}`)).toBe(C.c.states.get(pointRef(item.id, q.name))?.(rest) ?? false));
  });
  test("every state a model names is one that's read: nothing that can light is never lit", () => {
    const known = /^(lamp|press|turn|toggle|lever|closed|coil|plunger|timed|blown\d*|power|pulse|screen|link\d+|io\d+)$/;
    const named = new Set([K, C].flatMap((r) => r.blocks.flatMap((b) => (b.model ? statesOf(b.model) : []))));
    for (const k of named) expect(k).toMatch(known);
    for (const k of ["lamp", "press", "turn", "toggle", "closed", "coil", "timed", "power", "screen"]) expect([...named]).toContain(k);
    // What a module shows: its own light and one a channel.
    const di = C.blocks.find((x) => x.plant && cp.plant.find((q) => q.id === x.plant)?.module?.type === "di")!;
    const n = cp.plant.find((q) => q.id === di.plant)!.module!.channels!;
    expect(statesOf(di.model!).filter((k) => k.startsWith("io")).length).toBe(Math.max(4, Math.min(16, n)));
  });
  test("what moves says where it goes: in, or up, and not through its part", () => {
    const groups = (list: readonly Solid[]): Extract<Solid, { t: "group" }>[] => list.flatMap((s) => (s.t === "group" ? [s, ...groups(s.parts)] : []));
    const all = [K, C].flatMap((r) => r.blocks.flatMap((b) => (b.model ? groups(b.model).map((g) => [b, g] as const) : [])));
    for (const [b, g] of all) {
      if (g.key === "turn") continue;
      expect(g.to).toBeDefined();
      // A breaker's toggle, and a relay's lever over to manual (v0.9 E349), go up.
      if (g.key === "toggle" || g.key === "lever") expect(g.to!.dy!).toBeLessThan(g.dy!);
      // A door switch's plunger on a wall goes along it, away from the door (v0.9 E209).
      else if (g.to!.dz === undefined) expect((b.frame!.u[2] * (g.to!.dx ?? 0)) + (b.frame!.v[2] * (g.to!.dy ?? 0))).toBeLessThan(0);
      else expect(g.to!.dz!).toBeLessThan(0);
      expect(Math.abs(g.to!.dz ?? 0)).toBeLessThan(b.z[1] - b.z[0] + b.x[1] - b.x[0]);
    }
  });
});

test("the scene shows a state without drawing the panel again; the window's in Simulate too", () => {
  const s = readFileSync("src/web/scene3d.ts", "utf8");
  const show = s.slice(s.indexOf("  show(states:"), s.indexOf("  setWalls("));
  expect(show).not.toContain("this.build(");
  expect(show).not.toContain("this.part(");
  expect(show).toContain('if ((this.shown.get(id) ?? "") === key) continue;');
  expect(readFileSync("src/web/components/Panel3dWindow.svelte", "utf8")).toContain("scene?.show(reader && sim ? reader(sim.state) : null)");
  const e = readFileSync("src/web/components/EditorView.svelte", "utf8");
  expect(e).toContain("<Panel3dWindow {editor} {sim} on");
  const bar = e.slice(e.indexOf('class="simnote"'), e.indexOf('{:else if bench === "draft"}', e.indexOf('class="simnote"')));
  expect(bar).toContain("{@render button3d()}");
  // The panel's canvas had a fuse the wrong way round: *on*, to the simulation, is one that's open.
  expect(readFileSync("src/web/components/Canvas.svelte", "utf8")).toContain('el.symbol === "fuse" ? sim.value(r) !== 0 : sim.isOn(r)');
});
