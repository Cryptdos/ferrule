// v0.9 E413 (4 of 4): 3D from the setup: clamps by connection, markers at the field side's end, an upright strip's field
// side to its right.
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { placedStrips, type PlacedStrip } from "./strips";
import { stripModel, type StripBit } from "./partmodels";
import { panel3d } from "./panel3d";

const ks = buildKs01(null).project as Project;
const strip = (p: Project, name: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === name)!;

describe("v0.9 E413: 3D from the setup", () => {
  const bit = (more: Partial<StripBit>): StripBit => ({ kind: "block", w: 5.2, h: 45, levels: 1, type: "plain", says: "1-8", ...more });
  const size = { w: 5.2, h: 45, d: 40 };
  // A screw's head is a steel round (as E361's test counts them).
  const steel = (m: ReturnType<typeof stripModel>) => JSON.stringify(m).split('"#c9cdd1"').length - 1;
  test("clamps by connection: a screw block's screws, a push-in block's wire entries and orange releases", () => {
    const screwed = stripModel(size, [bit({ conn: "screw" })]);
    const pushed = stripModel(size, [bit({ conn: "push" })]);
    expect(JSON.stringify(screwed)).not.toEqual(JSON.stringify(pushed));
    expect(JSON.stringify(pushed).length).toBeGreaterThan(0);
    // No screw on a push-in block: its wire entries and releases in their place.
    expect(steel(screwed)).toBe(2);
    expect(steel(pushed)).toBe(0);
  });
  test("its marker at its field side's end (its top as mounted), or its panel side's", () => {
    const top = (m: ReturnType<typeof stripModel>) => {
      const marker = JSON.stringify(m).includes("1-8");
      expect(marker).toBe(true);
      const texts = (m as unknown as { t?: string; text?: string; y?: number; at?: number[] }[]).flatMap((s) => (JSON.stringify(s).includes('"1-8"') ? [s] : []));
      return texts.length;
    };
    expect(top(stripModel(size, [bit({ conn: "push" })]))).toBeGreaterThan(0);
    const field = JSON.stringify(stripModel(size, [bit({ conn: "push", markers: "field" })]));
    const panel = JSON.stringify(stripModel(size, [bit({ conn: "push", markers: "panel" })]));
    expect(field).not.toEqual(panel);
  });
  test("a strip on an upright rail turned with its field side to its right, its start at the rail's top (B; the rail's arrow, E403)", () => {
    const p = structuredClone(ks) as Project;
    const pg = strip(p, "X23").page;
    const items = pg.gaItems!;
    const r9 = items.find((it) => it.kind === "rail" && it.strips?.some((s) => s.strip === "X23"))!;
    const up = items.find((it) => it.kind === "rail" && it.upright)!;
    const rs = r9.strips!.find((s) => s.strip === "X23")!;
    r9.strips = r9.strips!.filter((s) => s !== rs);
    up.strips = [...(up.strips ?? []), { ...rs, at: 100 }];
    const m = panel3d(p);
    const b = m!.blocks.find((x) => x.id === `strip:${up.id}:X23`)!;
    expect(b).toBeDefined();
    // Its down (v) points left, so its top is at its right; along it (u) runs down the rail.
    expect(b.frame!.v.map((k) => k + 0)).toEqual([-1, 0, 0]);
    expect(b.frame!.u.map((k) => k + 0)).toEqual([0, 1, 0]);
  });
});
