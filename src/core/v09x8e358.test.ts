import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { GENERIC_SHAPES, SHAPE_NAMES } from "./model";
import { louvreModel } from "./partmodels";
import { panel3d } from "./panel3d";
import { billOfMaterials } from "./schedules";
import { inventory } from "./inventory";
import { buildPack } from "./buildpack";
import type { Solid } from "./solids";

const { project: p } = buildKs01(null);

describe("v0.9 E358: a louvre, as a generic part", () => {
  test("a Louvre shape for the generic part, with no device", () => {
    expect(GENERIC_SHAPES).toContain("louvre");
    expect(SHAPE_NAMES.louvre).toBe("Louvre");
    const it = p.pages.flatMap((pg) => pg.gaItems ?? []).find((x) => x.shape === "louvre")!;
    expect([it.device, it.refs?.length ?? 0]).toEqual([undefined, 0]);
  });
  test("its louvred frame outside in 3D, a sleeve inside", () => {
    const m = louvreModel({ w: 150, h: 150, d: 20 }, { w: 125, h: 125 }, { in: (k) => k, out: (k) => -1.5 - k, proud: 12 });
    const slats = m.filter((s) => s.t === "box" && s.c === "#4b5157");
    expect(slats.length).toBeGreaterThan(4);
    const it = p.pages.flatMap((pg) => pg.gaItems ?? []).find((x) => x.shape === "louvre")!;
    expect(panel3d(p)!.blocks.find((b) => b.id === it.id)!.model!.some((s: Solid) => s.t === "box" && s.c === "#4b5157")).toBe(true);
  });
  test("one line on the bill and the inventory by its size, counted; its cut-out in the pack", () => {
    expect(billOfMaterials(p).filter((r) => r.item.startsWith("Louvre")).map((r) => [r.item, r.quantity])).toEqual([["Louvre, 150 × 150 × 20", 1]]);
    expect(inventory(p).parts.find((x) => x.what.startsWith("Louvre"))).toMatchObject({ n: "1", what: "Louvre, 150 × 150 × 20" });
    expect(buildPack(p).some((q) => (q.marks ?? []).some((m) => m.of === "Louvre" && m.kind === "rect"))).toBe(true);
  });
});
