import { describe, expect, test } from "bun:test";
import { buildPack, stripBuildRows } from "./buildpack";
import { buildKs01 } from "../bench/ks01";
import { levelNumbers, placedStrips } from "./strips";

// v0.9 E24: terminal strips built up a piece at a time, from their rails since v0.9 E397.
describe("v0.9 E24: terminal strips built up a piece at a time", () => {
  const { project } = buildKs01(null);
  const pack = buildPack(project);
  const strips = placedStrips(project);
  test("each strip on a rail is a step of its own, titled by it, its rows its pieces in order", () => {
    expect(strips.length).toBeGreaterThan(0);
    for (const ps of strips) {
      const steps = pack.filter((p) => p.title.endsWith(`: terminal strip ${ps.rs.strip}`));
      expect(steps.length).toBe(1);
      const p = steps[0]!;
      const heavy = p.items.filter((i) => i.heavy);
      expect(heavy.map((i) => i.id)).toEqual([`strip:${ps.rail.id}:${ps.rs.strip}`]);
      expect(heavy[0]!.no).toBeUndefined();
      expect(p.rows.map((r) => r.no)).toEqual(p.rows.map((_, i) => i + 1));
    }
  });
  test("a run of alike one-level blocks is one line with its count; every other piece a line", () => {
    for (const ps of strips) {
      const built = stripBuildRows(project, ps);
      const counted = built.reduce((n, r) => n + (Number(/^(\d+) × /.exec(r.what)?.[1]) || 1), 0);
      expect(counted).toBe(ps.pieces.length);
    }
  });
  test("KS-01's X5: its end brackets and end plates in place, in order along the rail (v0.9 E397, E406)", () => {
    const x5 = strips.find((ps) => ps.rs.strip === "X5")!;
    const what = stripBuildRows(project, x5).map((r) => r.what);
    expect(what[0]).toBe("End bracket");
    expect(what.at(-1)).toBe("End bracket");
    expect(what.at(-2)).toBe("End plate");
    expect(what.filter((w) => w === "End plate").length).toBeGreaterThan(1);
    expect(what.some((w) => /^\d+ × /.test(w))).toBe(true);
  });
  test("a long run names its first and last number, so the line fits", () => {
    const x0 = strips.find((ps) => ps.rs.strip === "X0")!;
    const long = stripBuildRows(project, x0).find((r) => /^\d+ × /.test(r.what) && Number(/^(\d+)/.exec(r.what)![1]) > 3)!;
    expect(long.note).toMatch(/^\d+ numbers, \S+ to \S+$/);
  });
});

describe("v0.9 E24: a long strip carries on, on the next page, under its step's number", () => {
  test("a line a piece since v0.9 E73, numbered in order along the strip; a strip of more than a page's lines carries on (v0.9 E73's tests)", () => {
    const { project } = buildKs01(null);
    const x0 = placedStrips(project).find((ps) => ps.rs.strip === "X0")!;
    const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
    // Every other block's level fused: a line each, each with its note.
    x0.rs.pieces.forEach((q, i) => {
      if (q.kind !== "block" || !(i % 2)) return;
      q.levels[0]!.fn = "fuse";
      const e = els.get(levelNumbers(q.levels[0]!)[0] ?? "");
      if (e) e.params.function = "fuse";
    });
    const pack = buildPack(project);
    const pages = pack.filter((p) => p.title.includes(": terminal strip X0"));
    expect(new Set(pages.map((p) => p.step)).size).toBe(1);
    const lines = pages.flatMap((p) => p.strip!.lines);
    expect(lines.map((l) => l.no)).toEqual(lines.map((_, i) => i + 1));
    // A line a piece as it's built: its brackets and its plates, now one round each fused block, among them; and a line
    // of its own for a cover across a group, after its last block (v0.9 E408: X0's across L2 and L3).
    expect(lines.filter((l) => !l.what.startsWith("Warning cover")).length).toBe(placedStrips(project).find((ps) => ps.rs.strip === "X0")!.pieces.length);
    expect(lines.filter((l) => l.what.startsWith("Warning cover")).length).toBe(1);
  });
});
