/** v0.9.x6 PR 3: a backplate's corners are rounded (E258), wherever it's drawn, and nothing's measured to them. */
import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { buildDb01 } from "../bench/db01";
import { buildPack } from "./buildpack";
import { PACK_MARKS, pageKey } from "./packpages";
import { PLATE_CORNER, cornersIn, plateCorner, platePoints, roundedPath } from "./plateshape";
import type { Project } from "./model";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
/** The pack's figures, every one: the marks, the running figures and the lists. */
const figures = (p: Project) =>
  createHash("sha1")
    .update(JSON.stringify(buildPack(p).map((x) => [x.title, x.of, x.area && [x.area.w, x.area.h], x.marks?.map((m) => [m.kind, m.x, m.y, m.d, m.w, m.h, m.letter]), x.runs?.map((r) => [r.text, r.at]), x.list?.map((l) => ("note" in l ? l.lines.map((q) => q.what) : l))])))
    .digest("hex")
    .slice(0, 12);

describe("v0.9 E258: a backplate's corners", () => {
  test("15 mm, the same on every plate, half of one too small for it", () => {
    expect([PLATE_CORNER, plateCorner(500, 900), plateCorner(20, 300)]).toEqual([15, 15, 10]);
    expect(roundedPath(0, 0, 100, 50, 15)).toBe("M15 0L85 0A15 15 0 0 1 100 15L100 35A15 15 0 0 1 85 50L15 50A15 15 0 0 1 0 35L0 15A15 15 0 0 1 15 0Z");
    // A part of one on a page of the pack: only the corners in view.
    const on = cornersIn(1000, 800, { x: 0, y: 0, w: 500, h: 800 });
    expect(on).toEqual([true, false, false, true]);
    expect(roundedPath(0, 0, 100, 50, 15, on)).toBe("M15 0L100 0L100 50L15 50A15 15 0 0 1 0 35L0 15A15 15 0 0 1 15 0Z");
    expect(roundedPath(0, 0, 100, 50, 0)).toBe("M0 0L100 0L100 50L0 50L0 0Z");
  });
  test("in 3D, its outline goes round each corner and touches each edge", () => {
    const ps = platePoints(10, 20, 400, 600);
    expect([Math.min(...ps.map((q) => q[0])), Math.max(...ps.map((q) => q[0])), Math.min(...ps.map((q) => q[1])), Math.max(...ps.map((q) => q[1]))].map(Math.round)).toEqual([10, 410, 20, 620]);
    // The corner itself is cut off: the nearest point to it is r(√2 − 1) away.
    expect(Math.min(...ps.map((q) => Math.hypot(q[0] - 10, q[1] - 20)))).toBeCloseTo(15 * (Math.SQRT2 - 1), 3);
  });
  test("drawn from here on a layout and a sheet, in the pack and in 3D", () => {
    for (const f of ["web/components/GaLayer.svelte", "web/components/PackPrint.svelte", "web/scene3d.ts"]) expect(read(f)).toContain("core/plateshape");
    const pages = buildPack(buildCp01(null).project);
    const round = (t: string) => new Set(pages.filter((x) => x.area && x.of.startsWith(t)).map((x) => x.area!.r));
    expect([[...round("Backplate")], [...round("Door")]]).toEqual([[15], [undefined]]);
  });
  test("the pack says where its datum is: from its edges, not its rounded corner", () => {
    const pages = buildPack(buildCp01(null).project);
    const mark = pages.find((x) => x.title === "Mark out" && x.of.startsWith("Backplate"))!;
    expect(pageKey(mark).marks).toContain("edges");
    expect(pageKey(mark).marks).not.toContain("datum");
    expect(PACK_MARKS.edges[0]).toBe("from its top and left edges, not its rounded corner");
    expect(pageKey(pages.find((x) => x.title === "Mark out" && x.of.startsWith("Door"))!).marks).toContain("datum");
  });
  test("every figure in CP-01's and DB-01's packs is as it was with square corners", () => {
    expect([figures(buildCp01(null).project), figures(buildDb01(null).project)]).toEqual(["ba89a21af483", "3a894537a427"]);
  });
});
