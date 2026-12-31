/** v0.9 E892: no two faces of a part's model that are seen lie in the same plane in different colours: they'd show through each other. */
import { describe, expect, test } from "bun:test";
import { batteryModel, blockModel } from "./partmodels";
import { bounds, type Solid } from "./solids";

const boxes = (m: readonly Solid[]) => m.filter((s): s is Extract<Solid, { t: "box" }> => s.t === "box");

describe("faces in the same plane (v0.9 E892)", () => {
  test("a distribution block's slot stands out from its front, its screw on it", () => {
    for (const s of [{ w: 22, h: 48, d: 38 }, { w: 36, h: 70, d: 60 }]) {
      const m = blockModel(s, 5, "#7a4a24", "L1");
      const [body] = boxes(m);
      const slot = boxes(m).find((b) => b.c === "#141618")!;
      expect(slot.z[1]).toBeGreaterThan(body!.z[1] + 0.2);
      expect(Math.max(...m.flatMap((q) => (q.t === "turned" ? q.prof.map((p) => p[1]) : [])))).toBeGreaterThan(slot.z[1]);
    }
  });
  test("a battery's lid sits over its case all round, and within its size but a hair", () => {
    const m = batteryModel({ w: 50, h: 90, d: 65 }, "12 V");
    const [body, lid] = boxes(m);
    expect(lid!.y[0]).toBeLessThan(body!.y[0] - 0.3);
    expect(lid!.x[0]).toBeLessThan(body!.x[0]);
    expect(bounds(m).y[0]).toBeGreaterThanOrEqual(0);
  });
});
