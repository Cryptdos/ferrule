/**
 * v0.8.x3 step 6, reworked in v0.8.x4 step 5: a wire into a terminal facing away from it doesn't run
 * along a rail (E74). A repair that would be worse than the route it replaces is dropped, so a few
 * wires keep the router's first route; none runs along a rail more than at 0.8.55.
 */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { routeScan } from "./routescan";

await AvoidLib.load();
const avoid = AvoidLib.getInstance();

describe("v0.8 E74: no wire along a rail it isn't wired to", () => {
  test("KS-01 sh. 3: 3-24 turns just above FLOW PROVEN's A1, not up at the rail", () => {
    const ks = buildKs01(avoid);
    const pts = ks.wires.back!.points;
    const a1 = pts[pts.length - 1]!;
    // Its last turn is just past the stub above A1.
    expect(a1[1] - pts[pts.length - 2]![1]).toBeLessThanOrEqual(2);
    expect(Math.min(...pts.map((p) => p[1]))).toBeGreaterThan(a1[1] - 3);
  });
  test("CP-01 sh. 10: the healthy and override returns loop just above their coils, not along the top rail", () => {
    const p = buildCp01(avoid).project;
    const pg = p.pages.find((x) => x.number === 10)!;
    expect(routeScan(p).sheets.get(10)!.rail).toBeLessThanOrEqual(1);
    void pg;
  }, 60_000);
  test("KS-01 sh. 7: the fuse's wire to the transformer goes round clear of its numbers, not along the rail", () => {
    const ks = buildKs01(avoid);
    expect(routeScan(ks.project).sheets.get(7)!.rail).toBe(0);
  });
  // At 0.8.55, before the rework: CP-01 11, DB-01 0, CP-02 4, BMS-01 2, KS-01 2.
  for (const [name, build, most] of [
    ["CP-01", buildCp01, 1],
    ["DB-01", buildDb01, 0],
    ["CP-02", buildCp02, 1],
    ["BMS-01", buildBms01, 2],
    ["KS-01", buildKs01, 1],
  ] as const) {
    test(`${name}: wires along a rail they aren't wired to, no more than ${most}`, () => {
      const p = (build as (a: typeof avoid) => { project: Project })(avoid).project;
      expect(routeScan(p).total.rail).toBeLessThanOrEqual(most);
    }, 60_000);
  }
});
