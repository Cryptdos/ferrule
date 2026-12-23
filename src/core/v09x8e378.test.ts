import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { camSize, camStages, depthOf, doorDeviceSize } from "./ga";
import { camModel } from "./models3d";
import type { Solid } from "./solids";

const flat = (ss: Solid[]): Solid[] => ss.flatMap((s) => (s.t === "group" ? flat(s.parts) : [s]));

describe("v0.9 E378: a cam switch's body and stages to the 48 mm size", () => {
  test("two contacts a stage: 1 to 4 poles take 1 or 2", () => {
    expect([1, 2, 3, 4].map(camStages)).toEqual([1, 1, 2, 2]);
  });
  test("with no W, H or D typed: a 48 mm front, a 43 × 43 body, 33.5 deep and 9.5 more a stage", () => {
    const { project: p } = buildKs01(null);
    const it = p.pages.flatMap((pg) => pg.gaItems ?? []).find((x) => camSize(p, x))!;
    const dev = p.devices!.find((d) => d.style === "cam")!;
    Object.assign(dev, { w: 0, h: 0, d: 0, handleW: undefined, handleH: undefined });
    const z = camSize(p, it)!;
    expect([z.w, z.h]).toEqual([43, 43]);
    expect(z.d).toBe(33.5 + 9.5 * (z.stages - 1));
    expect(depthOf(p, it)).toBe(z.d);
    expect(doorDeviceSize(p, it)).toMatchObject({ w: 48, h: 48 });
    // Typed: its own, its stages filling its D.
    Object.assign(dev, { w: 50, h: 50, d: 70 });
    expect(camSize(p, it)).toMatchObject({ w: 50, h: 50, d: 70 });
  });
  test("its body square behind the door, its stages filling its depth, no fixing screws", () => {
    const fit = { w: 48, h: 48, cut: 22.3, d: 43, proud: 20, gap: 2 };
    const m = flat(camModel(fit, 0, ["0", "1"], [0, 90], 4, { w: 43, h: 43 }));
    const behind = m.filter((s) => s.t === "box" && s.z[1] <= -fit.gap) as Extract<Solid, { t: "box" }>[];
    expect(Math.max(...behind.map((b) => b.x[1] - b.x[0]))).toBeCloseTo(43, 5);
    // To its depth, its cap's hub the last 0.6.
    expect(Math.min(...behind.map((b) => b.z[0]))).toBeCloseTo(-fit.gap - fit.d + 0.6, 5);
    // No steel screw heads on its front behind the door: the terminals' screws only, four a stage.
    expect(m.filter((s) => s.t === "turned" && s.c === "#c9cdd1").length).toBe(8);
  });
});
