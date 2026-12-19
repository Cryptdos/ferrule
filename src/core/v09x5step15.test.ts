/** v0.9.x5 step 15: the socket outlet's model, and its device's *Gangs* and *RCD* (E194). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { parseProjectDevices } from "./devices";
import { kindSection } from "./drives";
import { newProject } from "./model";
import { TONE } from "./models3d";
import { addProjectDevice, updateProjectDevice } from "./ops";
import { panel3d } from "./panel3d";
import { socketModel } from "./partmodels";
import { bounds, type Solid } from "./solids";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
type Face = { x0: number; x1: number; y0: number; y1: number };
const faceOf = (s: Solid): Face => {
  const b = bounds([s]);
  return { x0: b.x[0], x1: b.x[1], y0: b.y[0], y1: b.y[1] };
};
const meet = (a: Face, b: Face) => a.x0 < b.x1 - 0.05 && b.x0 < a.x1 - 0.05 && a.y0 < b.y1 - 0.05 && b.y0 < a.y1 - 0.05;
/** What's on a plate: its white inserts (a socket's, 44 × 42 at 1, and its RCD's), its switches' frames, its screws. */
const on = (m: readonly Solid[]) => ({
  white: m.filter((s) => s.t === "prism" && s.c === TONE.white && !s.axis).map(faceOf),
  switches: m.filter((s) => s.t === "prism" && s.c === "#dcdcd6").map(faceOf),
  screws: m.filter((s) => s.t === "turned" && s.c === TONE.black).map(faceOf),
  flash: m.filter((s) => s.t === "prism" && s.glow === "power").length,
  reset: m.filter((s) => s.t === "prism" && s.c === "#2a9a4b").map(faceOf),
  test: m.filter((s) => s.t === "prism" && s.c === TONE.blue).map(faceOf),
  flag: m.filter((s) => s.t === "box" && s.glow === "power").map(faceOf),
});
const SIZES = [[146, 86], [86, 86], [86, 146], [45, 90], [146, 146], [215, 138]] as const;

describe("v0.9 E194: a socket outlet, *Single* or *Double*, with an RCD or without", () => {
  test("a gang is a white insert and a switch with its red flash; an RCD its reset, its flag and its test, from the top", () => {
    for (const [w, h] of SIZES)
      for (const gangs of [1, 2] as const)
        for (const rcd of [true, false]) {
          const p = on(socketModel({ w, h, d: 55 }, gangs, rcd));
          expect([p.white.length, p.switches.length, p.flash, p.reset.length, p.test.length, p.flag.length]).toEqual([gangs + (rcd ? 1 : 0), gangs, gangs, rcd ? 1 : 0, rcd ? 1 : 0, rcd ? 1 : 0]);
          if (rcd) expect(p.reset[0]!.y1 < p.flag[0]!.y0 && p.flag[0]!.y1 < p.test[0]!.y0).toBe(true);
        }
  });
  test("nothing on its plate is over anything else: its fixing screws clear of its sockets, all of it on the plate", () => {
    for (const [w, h] of SIZES)
      for (const gangs of [1, 2] as const)
        for (const rcd of [true, false]) {
          const m = socketModel({ w, h, d: 55 }, gangs, rcd);
          const p = on(m);
          expect(p.screws.length).toBeGreaterThan(0);
          const all = [...p.white, ...p.switches, ...p.screws];
          for (const [i, a] of all.entries()) {
            for (const b of all.slice(i + 1)) expect([w, h, gangs, rcd, meet(a, b)]).toEqual([w, h, gangs, rcd, false]);
            expect(a.x0 >= -0.01 && a.x1 <= w + 0.01 && a.y0 >= -0.01 && a.y1 <= h + 0.01).toBe(true);
          }
          const b = bounds(m);
          expect([b.x, b.y, b.z[0]]).toEqual([[0, w], [0, h], 0]);
          expect(b.z[1]).toBeLessThanOrEqual(55.2);
        }
  });
  test("not said, by its shape, with an RCD, as it was", () => {
    const n = (w: number, h: number) => JSON.stringify(socketModel({ w, h, d: 55 }));
    expect(n(146, 86)).toBe(JSON.stringify(socketModel({ w: 146, h: 86, d: 55 }, 2, true)));
    for (const [w, h] of [[86, 86], [45, 90], [146, 146]] as const) expect(n(w, h)).toBe(JSON.stringify(socketModel({ w, h, d: 55 }, 1, true)));
  });
  test("on a socket's device and no other's; set, not set again, and kept by a save", () => {
    const p = newProject("t");
    const d = addProjectDevice(p, { name: "S", maker: "", part: "", kind: "socket", w: 146, h: 86, d: 40, gangs: 2, rcd: false });
    expect([d.gangs, d.rcd]).toEqual([2, false]);
    const [back] = parseProjectDevices(JSON.parse(JSON.stringify([d])));
    expect([back!.gangs, back!.rcd]).toEqual([2, false]);
    expect(parseProjectDevices([{ ...d, gangs: 3, rcd: "yes" }]).map((x) => [x.gangs, x.rcd])).toEqual([[undefined, undefined]]);
    updateProjectDevice(p, d.id, { gangs: undefined, rcd: undefined });
    expect("gangs" in d || "rcd" in d).toBe(false);
    updateProjectDevice(p, d.id, { gangs: 1, rcd: true });
    expect(kindSection(d)).toEqual(expect.arrayContaining(["Gangs", "RCD"]));
    updateProjectDevice(p, d.id, { kind: "lamp" });
    expect("gangs" in d || "rcd" in d).toBe(false);
    const page = read("web/components/DeviceProps.svelte");
    expect(page).toContain('<option value="2">Double</option>');
    expect(page).toContain('<option value="yes">Built in</option>');
  });
  test("KS-01's is a double one with its RCD, on the internal wall", () => {
    const { project: p, parts } = buildKs01(null);
    const b = panel3d(p)!.blocks.find((x) => x.els?.includes(parts.serviceSocket!.id))!;
    expect(b.x[1]).toBe(500);
    const f = on(b.model!);
    expect([f.switches.length, f.reset.length]).toEqual([2, 1]);
  });
});
