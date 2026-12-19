/** v0.9.x6 PR 3: a controller's 3D model is made from what's on it (E247). */
import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import type { IoPoint, PlantItem, Project } from "./model";
import { moduleFace, panel3d } from "./panel3d";
import { moduleModel, type ModuleFace } from "./partmodels";
import { bounds, type Solid } from "./solids";

const cp1 = buildCp01(null).project;
const of = (p: Project, type: string) => p.plant.find((x) => x.module?.type === type)!;
const lights = (m: Solid[], key: RegExp) => m.flatMap((s) => ("glow" in s && typeof s.glow === "string" && key.test(s.glow) ? [s.glow] : []));
/** Its terminals' screws, by what's at each: a round on a plug's front. */
const screws = (m: Solid[]) => m.filter((s) => s.t === "turned" && s.c === "#2b3036").length;
const plugs = (m: Solid[], c: string) => m.filter((s) => s.t === "box" && s.c === c).length;
const host = (n: number, points: IoPoint[] = [], more: Partial<PlantItem> = {}): PlantItem => ({ id: "h", tag: "A1", prefix: "A", description: "Host", terminals: Array.from({ length: n }, (_, i) => String(i + 1)), points, module: { controller: "c", type: "host" }, ...more }) as PlantItem;
const size = { w: 90, h: 100, d: 60 };

describe("v0.9 E247: a controller's model from what's on it", () => {
  test("its ports are its own: CP-01's host two Ethernet and two USB, CP-02's two Ethernet and one USB, each with its light; one with none has none", () => {
    expect(moduleFace(of(cp1, "host")).ports).toEqual(["usb-a", "ethernet", "ethernet", "usb-b"]);
    const cp2 = buildCp02(null).project;
    expect(moduleFace(of(cp2, "host")).ports).toEqual(["ethernet", "ethernet", "usb-a"]);
    expect(lights(moduleModel(size, moduleFace(of(cp1, "host"))), /^link/)).toEqual(["link1", "link2", "link3", "link4"]);
    const none = moduleModel(size, moduleFace(host(20)));
    expect([lights(none, /^link/), moduleFace(host(20)).ports]).toEqual([[], []]);
    // A terminal with no number yet isn't a port.
    expect(moduleFace(host(0, [], { terminals: ["~#1", "~#2"] })).ports).toEqual([]);
  });
  test("its terminals are its own: the review's 20 are 20, CP-01's 12; a 16-way's 24, an output module's 24 in two rows", () => {
    expect(screws(moduleModel(size, moduleFace(host(20))))).toBe(20);
    expect(screws(moduleModel(size, moduleFace(of(cp1, "host"))))).toBe(12);
    expect(screws(moduleModel({ w: 72, h: 100, d: 60 }, moduleFace(of(cp1, "di"))))).toBe(24);
    const m = moduleModel({ w: 36, h: 100, d: 60 }, moduleFace(of(cp1, "do")));
    expect(screws(m)).toBe(24);
    // Two rows an edge, at no less than a real pitch, none past its sides.
    const rows = new Set(m.filter((s) => s.t === "box" && s.c === (moduleModel(size, { type: "do", ports: [], plugs: [{ pins: 3, carries: "do" }], channels: [] }).find((x) => x.t === "box" && x.y[1] > 90 && x.c !== "#4d575f") as Extract<Solid, { t: "box" }>).c).map((s) => (s as Extract<Solid, { t: "box" }>).y[0]));
    expect(rows.size).toBe(4);
    const b = bounds(m);
    expect([b.x[0] >= -0.01, b.x[1] <= 36.01]).toEqual([true, true]);
  });
  test("in plugs by channel, each in the colour of what it carries: a host's inputs, relays and analogues apart", () => {
    const points = [
      { name: "DI1", form: "dry-in", pins: ["1", "2"] },
      { name: "DI2", form: "dry-in", pins: ["3", "2"] },
      { name: "DO1", form: "contact", pins: ["4", "5", "6"] },
      { name: "AI1", form: "analogue-in", pins: ["7", "8"] },
      { name: "AO1", form: "analogue-out", pins: ["9", "10"] },
    ] as IoPoint[];
    const f = moduleFace(host(12, points, { pins: { "11": { group: "COM", port: true }, "12": { group: "COM", port: true } } }));
    // Two channels sharing a common are one plug.
    expect(f.plugs).toEqual([{ pins: 3, carries: "di" }, { pins: 3, carries: "do" }, { pins: 2, carries: "ai" }, { pins: 2, carries: "ao" }, { pins: 2, carries: "comms" }]);
    const m = moduleModel(size, f);
    expect(["#2aa17a", "#3f86c6", "#8a63b5", "#c7ccd0"].map((c) => plugs(m, c))).toEqual([1, 1, 1, 1]);
    // A module of one type is in its type's.
    expect(new Set(moduleFace(of(cp1, "uio")).plugs.map((q) => q.carries))).toEqual(new Set(["uio"]));
  });
  test("a light a channel, every one; its power's own", () => {
    const f = (n: number): ModuleFace => ({ type: "di", ports: [], plugs: [], channels: Array.from({ length: n }, (_, i) => i + 1) });
    for (const n of [0, 4, 16, 32]) expect(lights(moduleModel({ w: 90, h: 100, d: 60 }, f(n)), /^io/).length).toBe(n);
    expect(lights(moduleModel(size, moduleFace(of(cp1, "psu"))), /^(power|io)/)).toEqual(["power"]);
  });
  test("never more than its size has room for, nor past its outline, on every example", () => {
    const tiny = moduleModel({ w: 12, h: 90, d: 60 }, moduleFace(host(40)));
    expect(screws(tiny)).toBeLessThanOrEqual(40);
    expect(screws(moduleModel({ w: 12, h: 90, d: 60 }, { type: "di", ports: ["ethernet", "ethernet"], plugs: Array(40).fill({ pins: 1, carries: "di" }), channels: [] }))).toBeLessThanOrEqual(6);
    for (const p of [cp1, buildCp02(null).project, buildBms01(null).project, buildKs01(null).project])
      for (const b of panel3d(p)!.blocks.filter((x) => p.plant.find((i) => i.id === x.plant)?.module && x.model)) {
        const e = bounds(b.model!);
        const [bw, bh] = [b.x[1] - b.x[0], b.y[1] - b.y[0]];
        expect([b.name, e.x[0] >= -0.01, e.x[1] <= bw + 0.01, e.y[0] >= -0.01, e.y[1] <= bh + 0.01]).toEqual([b.name, true, true, true, true]);
      }
  });
});
