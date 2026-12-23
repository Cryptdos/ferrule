import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { inventory } from "./inventory";
import { addGaItem, ensurePanel } from "./ops";
import { panelPlates } from "./ga";

describe("v0.9 E279, ruled 22 Dec 2026: every cut-out marked, and a grommet for each by its size", () => {
  test("a round and a square one on a backplate are marked; each a grommet line, counted, the square's with its length", () => {
    const { project: p } = buildKs01(null);
    ensurePanel(p);
    const plate = panelPlates(p)[1]!;
    addGaItem(p, plate.id, { kind: "device", x: 190, y: 800, w: 40, h: 40, text: "Hole A", cutout: "25" });
    addGaItem(p, plate.id, { kind: "device", x: 240, y: 800, w: 40, h: 40, text: "Hole B", cutout: "25" });
    addGaItem(p, plate.id, { kind: "device", x: 295, y: 790, w: 92, h: 92, text: "Window", cutout: "92 x 92" });
    const lines = inventory(p).parts.filter((x) => x.what.startsWith("Grommet"));
    expect(lines.find((x) => x.what === "Grommet, Ø25")).toMatchObject({ n: "2" });
    expect(lines.find((x) => x.what === "Grommet, 92 × 92, 0.37 m")).toMatchObject({ n: "1", tags: "Window" });
    const marks = buildPack(p).flatMap((q) => q.marks ?? []);
    // On the marking out and its drill step alike: each a hole, both there.
    const holes = marks.filter((m) => m.of === "Hole A" || m.of === "Hole B");
    expect([...new Set(holes.map((m) => m.kind))]).toEqual(["hole"]);
    expect([...new Set(holes.map((m) => m.of))].sort()).toEqual(["Hole A", "Hole B"]);
    expect(marks.find((m) => m.of === "Window")?.kind).toBe("rect");
  });
  test("a gland's hole in the bottom has none: it's a cable gland's", () => {
    const { project: p } = buildKs01(null);
    expect(inventory(p).parts.some((x) => /Grommet, Ø2[05]\.5/.test(x.what))).toBe(false);
  });
});
