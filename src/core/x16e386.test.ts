import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildPack, dimLevels, PACK_RUNS_MAX, PACK_STEP_MAX, stepsOf, type PackDim } from "./buildpack";
import { plateRect } from "./ga";

const { project: ks } = buildKs01(null);
const pack = buildPack(ks);
const plate = ks.pages.find((p) => p.ga?.view === "backplate")!;
const o = plateRect(plate.ga!, ks.panel);
const item = (id: string) => plate.gaItems!.find((i) => i.id === id)!;
const steps = pack.filter((p) => p.step);

describe("v0.8 E386: the build pack as numbered steps, a few things a step, each placed by dimensions", () => {
  test("the inventory first (v0.9 E10); then steps, one a page, numbered from 1; a fitting step with a box of what to take", () => {
    // After what the marks mean (v0.9 E173), which is no step either.
    expect(pack[1]!.title).toBe("Build inventory");
    expect([pack[0]!.step, pack[1]!.step]).toEqual([undefined, undefined]);
    // A job over more than a page keeps its number.
    let n = 0;
    expect(steps.map((p) => p.step)).toEqual(steps.map((p) => (p.title.endsWith(" (continued)") ? n : ++n)));
    // A terminal strip's step lists its pieces, and has no number on the drawing (moved on by v0.9 E24).
    for (const p of steps.filter((x) => !x.marks && !x.together && !x.title.includes(": terminal strip "))) {
      expect(p.rows.length).toBeGreaterThan(0);
      // A surface's rail and trunking all in the one step since v0.9 E242, what goes on a rail since E241, and what's
      // screwed down or on a pan as long as its page (v0.9 E907).
      if (!p.rail && !/^(Screwed down|On )/.test(p.title)) expect(p.rows.length).toBeLessThanOrEqual(p.title.startsWith("Rail and trunking") ? PACK_RUNS_MAX : PACK_STEP_MAX);
      // A terminal strip on a rail is a line there, and built up on its own pages.
      const strips = new Set(p.rail?.parts.filter((q) => q.strip).map((q) => q.no));
      expect(p.items.filter((i) => i.heavy).map((i) => i.no)).toEqual(p.rows.map((r) => r.no).filter((n) => !strips.has(n)));
    }
  });
  test("a few alike side by side make one step: along a rail, a run of alike ones in a row, at most a handful (moved on by v0.9 E22)", () => {
    const a = (x: number, y: number, k = "A") => ({ x, y, k });
    const s = stepsOf([a(0, 0), a(10, 0), a(20, 0), a(0, 50), a(10, 50, "B"), ...Array.from({ length: 6 }, (_, i) => a(i * 10, 90))], (t) => t.k, (p, q) => Math.abs(p.y - q.y) < 1, { inOrder: true });
    expect(s.map((x) => x.length)).toEqual([3, 1, 1, PACK_STEP_MAX, 6 - PACK_STEP_MAX]);
  });
  test("a rail: from the trunking over it, or the plate's top edge, and from the plate's left edge (KS-01's backplate)", () => {
    for (const p of steps.filter((x) => x.title === "DIN rails" && x.of.startsWith("Backplate"))) {
      const heavy = p.items.find((i) => i.heavy)!;
      const r = item(heavy.id);
      const v = p.dims.find((d) => d.dir === "v")!;
      expect(v.b[1]).toBeCloseTo(r.y - o.y, 5);
      const over = plate.gaItems!.filter((t) => t.kind === "trunking" && t.x < r.x + r.w && r.x < t.x + t.w && t.y + t.h <= r.y + 0.01);
      expect(v.a[1]).toBeCloseTo(over.length ? Math.max(...over.map((t) => t.y + t.h - o.y)) : 0, 5);
      expect(Number(v.text)).toBeCloseTo(Math.abs(v.b[1] - v.a[1]), 1);
    }
  });
  test("trunking from the plate's left and top edges", () => {
    for (const p of steps.filter((x) => x.title === "Trunking")) {
      const t = item(p.items.find((i) => i.heavy)!.id);
      expect(p.dims.map((d): (string | number)[] => [d.dir, d.a[d.dir === "h" ? 0 : 1], d.b[d.dir === "h" ? 0 : 1]])).toEqual(
        [
          ["h", 0, t.x - o.x],
          ["v", 0, t.y - o.y],
        ].filter(([, a, b]) => Math.abs((b as number) - (a as number)) >= 0.05),
      );
    }
  });
  test("a part on a rail from the one before it, the first from its rail's end; one butted up says so, with no dimension", () => {
    const on = steps.filter((p) => p.title.startsWith("On rail"));
    const butted = on.flatMap((p) => p.rows).filter((r) => r.along === "touching the last");
    expect(butted.length).toBeGreaterThan(0);
    for (const p of on) for (const d of p.dims) expect(Number(d.text)).toBeGreaterThan(0);
  });
  test("figures that would touch go a level further out", () => {
    const d = (a: number, b: number): PackDim => ({ dir: "h", a: [a, 50], b: [b, 50], text: String(b - a) });
    // Two from the same edge along one line touch; a third clear of both stays on the first level.
    expect(dimLevels([d(0, 100), d(0, 200), d(300, 400)], 0.5)).toEqual([0, 1, 0]);
    // The same span at a height well apart doesn't.
    expect(dimLevels([d(0, 100), { ...d(0, 100), a: [0, 150], b: [100, 150] }], 0.5)).toEqual([0, 0]);
  });
  test("a label's fields filled in (a plant tag on CP-02's door had shown as {plant:…})", () => {
    for (const p of pack) for (const r of p.rows) expect(r.what).not.toContain("{");
  });
  test("its page: what to take at the top left, the drawing under it, dimension lines with figures", () => {
    const s = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");
    // Set out by the core since v0.9 E907.
    expect(s).toContain("{@const table = fitTable(pg.rows)}");
    expect(s).toContain("dimLevels(pg.dims, k)");
    expect(s).toContain('<line class="dim"');
    expect(s).toContain("{d.text}</text>");
    expect(s).toContain("`Step ${pg.step} · ${headOf(pg)}`");
  });
});
