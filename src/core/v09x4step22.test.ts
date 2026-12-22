/** v0.9.x4 step 22: E154 a, the door's parts and the enclosure modelled; E128, with E94, E151 and E157 in 3D. */
import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { fitLook, startLook } from "../web/scene3d";
import { handleAngles, selectorAngles } from "./ga";
import * as models from "./models3d";
import { newProject, type Element, type Project } from "./model";
import { addElement, addGaItem, addProjectDevice, ensurePanel, setPanelSize, updateProjectDevice } from "./ops";
import { panel3d, type Block3d, type Panel3d } from "./panel3d";
import { bounds, statesOf, type Solid } from "./solids";

const ks = buildKs01(null);
const v = panel3d(ks.project)!;
const block = (m: Panel3d, id: string): Block3d => m.blocks.find((b) => b.id === id)!;
const texts = (s: readonly Solid[]): string[] => s.flatMap((x) => (x.t === "text" ? [x.s] : x.t === "group" ? texts(x.parts) : []));
const groups = (s: readonly Solid[]) => s.filter((x): x is Extract<Solid, { t: "group" }> => x.t === "group");
const colours = (s: readonly Solid[]): string[] => s.flatMap((x) => (x.t === "group" ? colours(x.parts) : [x.c]));

/** A panel with one part on its door, given its device. */
function one(symbol: string, params: Record<string, string | number | boolean>, dev: Parameters<typeof addProjectDevice>[1], part?: "handle") {
  const p: Project = newProject("x");
  ensurePanel(p);
  setPanelSize(p, { w: 600, h: 800, d: 250 });
  const door = p.pages.find((x) => x.ga?.view === "door-front")!;
  const d = addProjectDevice(p, dev);
  const el: Element = addElement(p, p.pages[0]!.id, symbol, [20, 20], { params });
  el.device = d.id;
  const it = addGaItem(p, door.id, { kind: "device", x: 200, y: 200, w: part ? 60 : dev.w, h: part ? 60 : dev.h, refs: [el.id], ...(part ? { part } : {}) });
  return { p, d, el, it, at: () => block(panel3d(p)!, it.id) };
}
const base = { maker: "", part: "" };

describe("E154: every part on a door is modelled", () => {
  test("KS-01, CP-01 and CP-02: nothing on a door's front is left a box, with its legend plate a plate of its own", () => {
    for (const p of [ks.project, buildCp01(null).project, buildCp02(null).project]) {
      const m = panel3d(p)!;
      const front = m.blocks.filter((b) => b.door && b.z[1] > m.d + m.door!.t);
      expect(front.length).toBeGreaterThan(0);
      for (const b of front) expect([b.name, !!b.model]).toEqual([b.name, true]);
    }
    expect(v.blocks.some((b) => b.id.endsWith("#legend"))).toBe(true);
  }, 60_000);
  test("each is made from its device's size: its front within its face, and as far out as it stands proud", () => {
    // What's on the door's front: inside it (KS-01's drawing pocket, v0.9 E285) nothing stands proud.
    for (const b of v.blocks.filter((x) => x.door && x.model && x.kind === "device" && x.z[1] > v.d)) {
      const s = bounds(b.model!);
      const [w, h] = [b.x[1] - b.x[0], b.y[1] - b.y[0]];
      // Behind the door its nut and its collar are wider than its hole, as they hold it there (v0.9 E193).
      for (const [q, over] of [[bounds(b.model!.filter((m) => bounds([m]).z[1] > 0)), 0.6], [s, Math.min(w, h) * 0.15]] as const) {
        expect(q.x[0]).toBeGreaterThanOrEqual(-over);
        expect(q.x[1]).toBeLessThanOrEqual(w + over);
        expect(q.y[0]).toBeGreaterThanOrEqual(-over);
        expect(q.y[1]).toBeLessThanOrEqual(h + over);
      }
      const out = b.z[1] - b.frame!.o[2];
      expect(Math.abs(s.z[1] - out)).toBeLessThan(2);
      // Behind the door, to its device's depth.
      expect(Math.abs(b.frame!.o[2] + s.z[0] - b.z[0])).toBeLessThan(1);
    }
  });
  test("a lamp its colour, lit a brighter one; a push button's cap sits in, lit where its device is", () => {
    const lamp = one("lamp", { colour: "Gn" }, { ...base, name: "L", kind: "lamp", w: 22, h: 22, d: 50 });
    expect(statesOf(lamp.at().model!)).toEqual(["lamp"]);
    expect(colours(lamp.at().model!)).toContain(models.LENS.Gn![0]);
    const pb = one("pushbutton", {}, { ...base, name: "B", kind: "pushbutton", w: 22, h: 22, d: 50, colour: "Rd" });
    expect(statesOf(pb.at().model!)).toEqual(["press"]);
    expect(colours(pb.at().model!)).toContain(models.CAP.Rd!);
    updateProjectDevice(pb.p, pb.d.id, { illuminated: true });
    expect(statesOf(pb.at().model!).sort()).toEqual(["lamp", "press"]);
    const es = one("pushbutton", { head: "estop" }, { ...base, name: "E", kind: "pushbutton", w: 40, h: 40, d: 50 });
    expect(statesOf(es.at().model!)).toEqual(["press"]);
    expect(colours(es.at().model!)).toEqual(expect.arrayContaining([models.TONE.red, models.TONE.yellow]));
    expect(es.at().z[1] - es.at().frame!.o[2]).toBe(40);
  });
});

describe("E94, E128: an isolator's handle in 3D", () => {
  const iso = { ...base, name: "Q", kind: "isolator", w: 50, h: 80, d: 60 };
  test("a rotary grip on its collar, 0 OFF and I ON at its device's angles, red on yellow or black and grey", () => {
    const q = one("isolator", { poles: 3, operator: "door" }, iso, "handle");
    const m = q.at().model!;
    expect(texts(m)).toEqual(["0 OFF", "I ON"]);
    expect(groups(m).map((g) => [g.key, g.turn])).toEqual([["turn", handleAngles(q.p, q.el)[0]]]);
    expect(colours(m)).toEqual(expect.arrayContaining([models.TONE.yellow, models.TONE.red]));
    updateProjectDevice(q.p, q.d.id, { handleColours: "black-grey", angles: [-45, 45] });
    expect(groups(q.at().model!)[0]!.turn).toBe(-45);
    expect(colours(q.at().model!)).not.toContain(models.TONE.yellow);
  });
  test("a lever reaches its length from its shaft, where it points as it's drawn; KS-01's shaft is round, back to its switch", () => {
    const q = one("isolator", { poles: 3, operator: "door" }, iso, "handle");
    updateProjectDevice(q.p, q.d.id, { handle: "lever", leverLength: 95 });
    const s = bounds(groups(q.at().model!)[0]!.parts);
    expect(q.it.h / 2 - s.y[0]).toBeCloseTo(95, 6);
    const shaft = v.blocks.find((b) => b.kind === "shaft")!;
    expect(shaft.model!.map((x) => x.t)).toEqual(["turned"]);
    expect(bounds(shaft.model!).z).toEqual([0, shaft.z[1] - shaft.z[0]]);
  });
});

describe("E151: a selector in 3D by its device's style", () => {
  const sel = { ...base, name: "S", kind: "selector", w: 30, h: 30, d: 60 };
  test("22 mm: a bezel and a knob with a bar grip, at its first position, its words on its legend plate above", () => {
    const s = one("selector", { positions: "3", pos0: "OFF", pos1: "HAND", pos2: "AUTO" }, sel);
    const m = s.at().model!;
    expect(groups(m)[0]).toMatchObject({ key: "turn", turn: 0 });
    expect(texts(m)).toEqual([]);
    const plate = panel3d(s.p)!.blocks.find((b) => b.id === `${s.it.id}#legend`)!;
    expect(texts(plate.model!)).toEqual(expect.arrayContaining(["HAND", "OFF", "AUTO"]));
    // The selector stands on its plate, which it goes through.
    expect(s.at().frame!.o[2]).toBe(plate.z[1]);
  });
  test("a cam switch: a square front plate, its positions round it", () => {
    const s = one("selector", { positions: "3", pos0: "OFF", pos1: "HAND", pos2: "AUTO" }, sel);
    updateProjectDevice(s.p, s.d.id, { style: "cam", handleW: 64, handleH: 64 });
    expect(texts(s.at().model!)).toEqual(["HAND", "OFF", "AUTO"]);
    expect(selectorAngles(s.p, s.el)).toEqual([-45, 0, 45]);
  });
});

describe("E157 and the screen: their displays dark until they're on", () => {
  test("KS-01's door meter has a display and four buttons, its figures only while it's powered", () => {
    const m = v.blocks.find((b) => b.door && b.plant && b.kind === "device")!;
    expect(statesOf(m.model!)).toEqual(["power"]);
    expect(m.model!.filter((s) => s.t === "turned").length).toBe(4);
    expect(m.model!.filter((s) => s.t === "text").every((s) => s.t === "text" && s.when === "power")).toBe(true);
  });
  test("CP-01's touchscreen is a screen, with no one's words on it", () => {
    const m = panel3d(buildCp01(null).project)!.blocks.find((b) => b.door && b.plant)!;
    expect(statesOf(m.model!).sort()).toEqual(["power", "screen"]);
    // Its back's since v0.9 E274: its labels, its terminal's, its light's, its ports' and what it takes, no maker's.
    expect(texts(m.model!).filter((s) => !/^(WARNING|Operator screen|\+ 24V - {2}FE|STATUS|SD|(USB|ETH|COM)\d+|\d+ V (AC|DC)( +\d+ VA)?)$/.test(s))).toEqual([]);
  });
});

describe("E126, E154: plates, the enclosure's door and its glands", () => {
  test("a label plate is its own colour, its words as they're engraved, its symbol on it", () => {
    const door = ks.project.pages.find((x) => x.surface && x.ga?.view === "door-front")!;
    const it = door.gaItems!.find((x) => x.kind === "label" && x.symbol === "electricity")!;
    const m = block(v, it.id).model!;
    expect(m.some((s) => s.t === "paths")).toBe(true);
    expect(bounds(m).x).toEqual([0, it.w]);
    expect(colours(m)).toContain("#f5c400");
    expect(texts(m).length).toBeGreaterThan(0);
  });
  test("each door hangs on its own hinge, with its hinges outside it and a lock by its other edge", () => {
    expect(v.leaves.length).toBe(1);
    const l = v.leaves[0]!;
    const s = bounds(l.furniture);
    expect(l.hinge === "left" ? s.x[0] < 0 : s.x[1] > l.w).toBe(true);
    expect(v.blocks.filter((b) => b.door).every((b) => v.leaves[b.leaf ?? 0] !== undefined)).toBe(true);
  });
  test("the gland plate's glands: a locknut inside, the gland out through the bottom; a grommet in the wall", () => {
    const g = v.blocks.filter((b) => b.name.includes("gland"));
    expect(g.length).toBe(3);
    for (const b of g) {
      expect(b.frame!.n).toEqual([0, -1, 0]);
      expect(bounds(b.model!).z[0]).toBeLessThan(-20);
      expect(bounds(b.model!).z[1]).toBeGreaterThan(0);
    }
    expect(v.blocks.find((b) => b.name.includes("Grommet"))!.model).toBeDefined();
  });
  test("no model is mirrored, whichever surface it's on", () => {
    for (const b of v.blocks.filter((x) => x.frame)) {
      const { u, v: d, n } = b.frame!;
      // Its right is its down by its front: in the enclosure's mm, y down.
      expect([d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]].map((k) => k + 0)).toEqual(u.map((k) => k + 0));
    }
  });
});

describe("the view fits the panel", () => {
  test("every corner is in the picture, at any shape of it", () => {
    for (const aspect of [0.5, 1, 1.8])
      for (const way of [[0, 0, 1], [0.42, 0.24, 1]] as const) {
        const m = { w: 900, h: 1040, d: 250 };
        const l = fitLook(m, way, aspect);
        const far = Math.hypot(...l.from);
        const n = l.from.map((k) => k / far);
        const r0 = Math.hypot(n[0]!, n[2]!);
        const right = [n[2]! / r0, 0, -n[0]! / r0];
        const t = Math.tan((35 * Math.PI) / 360);
        for (const x of [-450, 450]) for (const y of [-520, 520]) for (const z of [-125, 125]) expect(Math.abs(right[0]! * x + right[2]! * z) / (far - (n[0]! * x + n[1]! * y + n[2]! * z))).toBeLessThan(t * aspect);
      }
    expect(startLook({ w: 900, h: 1040, d: 250 }, 1).from[2]).toBeGreaterThan(1000);
  });
});
