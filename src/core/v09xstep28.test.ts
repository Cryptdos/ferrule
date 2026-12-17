import { describe, expect, test } from "bun:test";
import { buildPack, stripBuildRows } from "./buildpack";
import { buildKs01 } from "../bench/ks01";
import { itemStrip, stripPartPieces } from "./ga";
import { stripRows } from "./strips";
import { displayTag } from "./tags";

// v0.9 E24: terminal strips built up a piece at a time.
describe("v0.9 E24: terminal strips built up a piece at a time", () => {
  const { project } = buildKs01(null);
  const pack = buildPack(project);
  const strips = project.pages.flatMap((pg) => (pg.gaItems ?? []).filter((it) => itemStrip(project, it)));
  test("each strip on a rail is a step of its own, titled by it, its rows its pieces in order", () => {
    expect(strips.length).toBeGreaterThan(0);
    for (const it of strips) {
      const name = itemStrip(project, it)!;
      const steps = pack.filter((p) => p.title.endsWith(`: terminal strip ${name}`));
      expect(steps.length).toBe(1);
      const p = steps[0]!;
      const heavy = p.items.filter((i) => i.heavy);
      expect(heavy.map((i) => i.id)).toEqual([it.id]);
      expect(heavy[0]!.no).toBeUndefined();
      expect(p.rows.map((r) => r.no)).toEqual(p.rows.map((_, i) => i + 1));
    }
  });
  test("its lines are its strip window's rows: a run of one piece one line with its count", () => {
    for (const it of strips) {
      const rows = stripRows(stripPartPieces(project, it.refs ?? []), (el) => displayTag(el, project), () => 0);
      const built = stripBuildRows(project, it);
      expect(built.length).toBe(rows.length);
      rows.forEach((r, i) => expect(built[i]!.what.startsWith(r.count > 1 ? `${r.count} × ` : "")).toBe(true));
    }
  });
  test("KS-01's X5: its end clamps, marker carrier and end plates in place, in order along the rail", () => {
    const x5 = strips.find((it) => itemStrip(project, it) === "X5")!;
    const what = stripBuildRows(project, x5).map((r) => r.what);
    expect(what[0]).toBe("End clamp");
    expect(what[1]).toBe("Marker carrier");
    expect(what.at(-1)).toBe("End clamp");
    expect(what.filter((w) => w === "End plate").length).toBeGreaterThan(0);
    expect(what.some((w) => /^\d+ × /.test(w))).toBe(true);
  });
  test("a long run names its first and last terminal, so the line fits", () => {
    const x0 = strips.find((it) => itemStrip(project, it) === "X0")!;
    const long = stripBuildRows(project, x0).find((r) => r.what.startsWith("12 × "))!;
    expect(long.note).toMatch(/^12 terminals, \S+ to \S+$/);
  });
});

describe("v0.9 E24: a long strip carries on, on the next page, under its step's number", () => {
  test("a line a piece since v0.9 E73, numbered in order along the strip; a strip of more than a page's lines carries on (v0.9 E73's tests)", () => {
    const { project } = buildKs01(null);
    const x0 = project.pages.flatMap((pg) => pg.gaItems ?? []).find((it) => itemStrip(project, it) === "X0")!;
    const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
    // Every other terminal a fused one: a line each, each with its note.
    (x0.refs ?? []).forEach((r, i) => {
      const e = els.get(r);
      if (e && i % 2) e.params.function = "fuse";
    });
    const pack = buildPack(project);
    const pages = pack.filter((p) => p.title.includes(": terminal strip X0"));
    expect(new Set(pages.map((p) => p.step)).size).toBe(1);
    const lines = pages.flatMap((p) => p.strip!.lines);
    expect(lines.map((l) => l.no)).toEqual(lines.map((_, i) => i + 1));
    expect(lines).toHaveLength((x0.refs ?? []).length);
  });
});
