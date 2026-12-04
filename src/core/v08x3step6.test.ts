/** v0.8.x3 step 6: a wire into a terminal facing away from it doesn't run along a rail (E74). */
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
  for (const [name, build] of [
    ["CP-01", buildCp01],
    ["DB-01", buildDb01],
    ["CP-02", buildCp02],
    ["BMS-01", buildBms01],
    ["KS-01", buildKs01],
  ] as const) {
    test(`${name}: the route scan finds no wire along or turning on a rail it isn't wired to`, () => {
      const p = (build as (a: typeof avoid) => { project: Project })(avoid).project;
      expect(routeScan(p).total.rail).toBe(0);
    }, 60_000);
  }
});
