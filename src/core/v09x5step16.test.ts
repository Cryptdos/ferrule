/** v0.9.x5 step 16: models for a heater, a filter fan, an exhaust filter, an enclosure light and a thermostat's dial (E195); a door switch (E209). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { MODELS_3D, parseProjectDevices, type Model3d } from "./devices";
import { kindSection } from "./drives";
import { cutoutChecks } from "./checks";
import { panelPlates, throughPage } from "./ga";
import { newProject, type Page, type Project } from "./model";
import { TONE } from "./models3d";
import { addElement, addGaItem, addPlant, addProjectDevice, ensurePanel, setPanelSize, updateProjectDevice } from "./ops";
import { panel3d } from "./panel3d";
import { thermostatDial } from "./partmodels";
import { compile, initialState, toggle } from "./sim";
import { bounds, statesOf, type Solid } from "./solids";
import { stateReader } from "./states3d";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const panel = () => {
  const p = newProject("t");
  ensurePanel(p);
  setPanelSize(p, { w: 800, h: 1000, d: 300 });
  return p;
};
const of = (p: Project, view: string): Page => p.pages.find((x) => x.surface && x.ga?.view === view)!;
/** A plant with a device drawn as one of the five, on a surface. */
function put(p: Project, page: Page, model3d: Model3d | undefined, [w, h, d]: [number, number, number], cutout?: string) {
  const it = addPlant(p, "", "Thing", ["L", "N"], { prefix: "E" });
  it.device = addProjectDevice(p, { name: "Thing", maker: "", part: "", kind: "plant", w, h, d, ...(model3d ? { model3d } : {}), ...(cutout ? { cutout } : {}) }).id;
  const item = addGaItem(p, page.id, { kind: "device", x: 60, y: 80, w, h, refs: [], module: it.id });
  return () => panel3d(p)!.blocks.find((b) => b.id === item.id)!;
}
const flat = (m: readonly Solid[]): Solid[] => m.flatMap((s) => (s.t === "group" ? flat(s.parts) : [s]));

describe("v0.9 E195: what a plant's device is drawn as, where nothing on the drawing says", () => {
  test("six to pick from (a drive since v0.9 E288), on a plant's device alone; kept by a save; not set, as it was", () => {
    expect(MODELS_3D.map(([, n]) => n)).toEqual(["Heater", "Filter fan", "Exhaust filter", "Enclosure light", "Thermostat", "Drive"]);
    const p = panel();
    const d = addProjectDevice(p, { name: "H", maker: "", part: "", kind: "plant", w: 70, h: 150, d: 60, model3d: "heater" });
    expect(parseProjectDevices(JSON.parse(JSON.stringify([d])))[0]!.model3d).toBe("heater");
    expect(parseProjectDevices([{ ...d, model3d: "kettle" }])[0]!.model3d).toBeUndefined();
    expect(kindSection(d)).toContain("3D model");
    updateProjectDevice(p, d.id, { kind: "lamp" });
    expect(d.model3d).toBeUndefined();
    expect(kindSection(d)).not.toContain("3D model");
    expect(read("web/components/DeviceProps.svelte")).toContain("...MODELS_3D.map(([k, name]) => opt(k, name))");
    const q = panel();
    expect(put(q, panelPlates(q)[0]!, undefined, [70, 150, 60])().model).toBeUndefined();
  });
  test("each is made from its device's size, to its depth", () => {
    for (const [m, size] of [["heater", [70, 150, 60]], ["light", [300, 40, 35]], ["light", [40, 300, 35]], ["thermostat", [36, 60, 45]]] as [Model3d, [number, number, number]][]) {
      const p = panel();
      const b = put(p, panelPlates(p)[0]!, m, size)();
      const s = bounds(b.model!);
      expect([m, s.x[0] >= -0.5, s.x[1] <= size[0] + 0.5, s.y[0] >= -0.5, s.y[1] <= size[1] + 0.5, s.z[0] >= -0.1, Math.abs(s.z[1] - size[2]) < 15]).toEqual([m, true, true, true, true, true, true]);
    }
  });
  test("a light's LEDs are lit while it has its supply", () => {
    const p = panel();
    const m = put(p, panelPlates(p)[0]!, "light", [300, 40, 35])().model!;
    expect(statesOf(m)).toEqual(["power"]);
    // Its LEDs and what they're on light; its switch's end doesn't.
    const on = m.filter((s) => s.t === "box" && s.glow === "power") as Extract<Solid, { t: "box" }>[];
    expect(on.length).toBeGreaterThan(20);
    expect(Math.max(...on.map((s) => s.x[1]))).toBeLessThan(300 * 0.75);
  });
  test("a filter fan on a side and on the door: its frame on its gasket outside, its fan and its guard inside, as deep as its device; an exhaust filter the same with no fan", () => {
    for (const view of ["side-left", "door-front"] as const)
      for (const kind of ["fan", "filter"] as const) {
        const p = panel();
        const b = put(p, of(p, view), kind, [150, 150, 70], "124x124")();
        const m = flat(b.model!);
        // Which way is out: a side's model is drawn from inside, a door's from in front of it.
        const out = view === "door-front" ? 1 : -1;
        const z = (s: Solid) => bounds([s]).z.map((k) => k * out).sort((x, y) => x - y) as [number, number];
        const gasket = m.find((s) => s.t === "prism" && s.m === "rubber")!;
        expect(z(gasket)[0]).toBeCloseTo(view === "door-front" ? 0 : 2, 6);
        const guard = m.filter((s) => s.t === "turned" && s.c === TONE.zinc);
        expect([view, kind, guard.length]).toEqual([view, kind, kind === "fan" ? 4 : 0]);
        expect(m.filter((s) => s.t === "prism" && s.m === "gloss").length).toBe(kind === "fan" ? 7 : 0);
        // Everything inside is within its cut-out, as it's put in from outside, and ends at its depth.
        const inside = m.filter((s) => z(s)[1] < -1);
        const bb = bounds(inside);
        expect([bb.x[0] >= 13 - 0.1, bb.x[1] <= 137 + 0.1, bb.y[0] >= 13 - 0.1, bb.y[1] <= 137 + 0.1]).toEqual([true, true, true, true]);
        const deep = Math.min(...inside.map((s) => z(s)[0]));
        expect(deep).toBeCloseTo(view === "door-front" ? -72 : -70, 6);
      }
  });
  test("a thermostat's dial is red where its contact opens as it warms, for heating, and blue where it closes, for cooling, as it's drawn", () => {
    expect([thermostatDial("nc"), thermostatDial("no"), thermostatDial("co")]).toEqual([TONE.red, TONE.blue, "#c9cccd"]);
    const dial = (params: Record<string, string>) => {
      const p = panel();
      const el = addElement(p, p.pages[0]!.id, "contact", [20, 20], { params });
      const it = addGaItem(p, panelPlates(p)[0]!.id, { kind: "device", x: 40, y: 40, w: 36, h: 60, refs: [el.id] });
      return flat(panel3d(p)!.blocks.find((b) => b.id === it.id)!.model!).flatMap((s) => (s.t === "turned" && s.m === "gloss" ? [s.c] : []));
    };
    expect([dial({ operatedBy: "temperature", contact: "nc" }), dial({ operatedBy: "temperature", contact: "no" })]).toEqual([[TONE.red], [TONE.blue]]);
    // One worked by something else says neither.
    expect(dial({ operatedBy: "pressure", contact: "nc" })).toEqual(["#c9cccd"]);
  });
  test("KS-01's filter fan on the panel's right side is drawn as one", () => {
    const b = panel3d(buildKs01(null).project)!.blocks.find((x) => x.name.startsWith("M29-33"))!;
    expect(flat(b.model!).filter((s) => s.t === "turned" && s.c === TONE.zinc).length).toBe(4);
  });
});

describe("v0.9 E209: a door switch, and the light it works", () => {
  /** A position switch, and what it's on: a surface, at a size. */
  const on = (view: string, w: number, h: number) => {
    const p = panel();
    const el = addElement(p, p.pages[0]!.id, "contact", [20, 20], { params: { operatedBy: "position", contact: "nc" } });
    el.device = addProjectDevice(p, { name: "Door switch", maker: "", part: "", kind: "panelSwitch", w, h, d: 30 }).id;
    const pg = view === "backplate" ? panelPlates(p)[0]! : of(p, view);
    const it = addGaItem(p, pg.id, { kind: "device", x: 100, y: 100, w, h, refs: [el.id] });
    return { p, el, it, pg, b: () => panel3d(p)!.blocks.find((x) => x.id === it.id)! };
  };
  const at = (b: ReturnType<ReturnType<typeof on>["b"]>, v: readonly [number, number, number]) => [0, 1, 2].map((i) => b.frame!.o[i]! + b.frame!.u[i]! * v[0] + b.frame!.v[i]! * v[1] + b.frame!.n[i]! * v[2]);
  test("a contact worked by position is one: its plunger faces the door on every surface, within its size, and goes in from it", () => {
    for (const [view, w, h] of [["side-left", 55, 30], ["side-right", 55, 30], ["side-left", 30, 55], ["top", 30, 55], ["bottom", 30, 55], ["backplate", 35, 60]] as const) {
      const t = on(view, w, h);
      const b = t.b();
      const s = bounds(b.model!);
      expect([view, s.x[0] >= -0.01, s.x[1] <= w + 0.01, s.y[0] >= -0.01, s.y[1] <= h + 0.01, s.z[0] >= 0, s.z[1] <= 30 + 1]).toEqual([view, true, true, true, true, true, true]);
      const g = b.model!.find((x) => x.t === "group")! as Extract<Solid, { t: "group" }>;
      expect(g.key).toBe("plunger");
      const z = (q: ReturnType<typeof bounds>) => [q.x, q.y, q.z].reduce<number[][]>((all, r) => all.flatMap((v) => r.map((k) => [...v, k])), [[]]).map((v) => at(b, v as [number, number, number])[2]!);
      // The end of the plunger is the nearest thing to the door, and everything else is behind it.
      const tip = Math.max(...z(bounds(g.parts)));
      const rest = Math.max(...z(bounds(b.model!.filter((x) => x !== g))));
      expect([view, tip > rest + 2, Math.abs(tip - b.z[1]) < 0.01]).toEqual([view, true, true]);
      const move = [0, 1, 2].map((i) => b.frame!.u[i]! * (g.to!.dx ?? 0) + b.frame!.v[i]! * (g.to!.dy ?? 0) + b.frame!.n[i]! * (g.to!.dz ?? 0));
      expect(move[2]!).toBeLessThan(-1.5);
      expect([move[0]! + 0, move[1]! + 0]).toEqual([0, 0]);
    }
  });
  test("one worked by anything else is as it was", () => {
    const t = on("backplate", 35, 60);
    for (const q of ["pressure", "temperature", "level", "flow"]) {
      t.el.params.operatedBy = q;
      expect([q, t.b().model!.some((s) => s.t === "group")]).toEqual([q, false]);
    }
  });
  test("it and an enclosure light stand on a side, with no cut-out asked for; a cut-out set puts them through it, and anything else there still goes through", () => {
    const t = on("side-left", 55, 30);
    expect(throughPage(t.p, t.pg, t.it)).toBe(false);
    expect(cutoutChecks(t.p)).toEqual([]);
    updateProjectDevice(t.p, t.el.device!, { cutout: "20" });
    expect(throughPage(t.p, t.pg, t.it)).toBe(true);
    const p = panel();
    put(p, of(p, "side-right"), "light", [40, 300, 35]);
    expect(cutoutChecks(p)).toEqual([]);
    put(p, of(p, "side-left"), "fan", [150, 150, 70]);
    expect(cutoutChecks(p).length).toBe(1);
  });
  test("KS-01, sheet 17: the light's on with the door open, and out with the switch worked, its plunger in", () => {
    const { project: p, parts, plant } = buildKs01(null);
    const blocks = panel3d(p)!.blocks;
    const of3 = (el?: string, pl?: string) => blocks.find((b) => (el ? b.els?.includes(el) && !b.door : b.plant === pl))!;
    const sw = of3(parts.doorSwitch!.id), light = of3(undefined, plant.doorLight!.id);
    const c = compile(p), read = stateReader(p, c, blocks);
    const rest = initialState(c), shut = toggle(c, rest, parts.doorSwitch!.id);
    const on3 = (s: typeof rest, id: string) => [...(read(s).get(id)?.on ?? [])];
    expect([on3(rest, light.id).includes("power"), on3(rest, sw.id)]).toEqual([true, []]);
    expect([on3(shut, light.id).includes("power"), on3(shut, sw.id)]).toEqual([false, ["plunger"]]);
    // Both on the left side, the switch's plunger at the door.
    expect(sw.z[1]).toBe(250);
    expect(cutoutChecks(p).filter((f) => /Left side/.test(f.message))).toEqual([]);
  });
});
