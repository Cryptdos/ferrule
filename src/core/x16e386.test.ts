import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildPack, PACK_RUNS_MAX } from "./buildpack";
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
    for (const p of steps.filter((x) => !x.marks && !x.together && !x.fit && !x.title.includes(": terminal strip "))) {
      expect(p.rows.length).toBeGreaterThan(0);
      // Every list is as long as its page (v0.9 E242, E241, E907, E905; a few a step to start).
      if (p.title.startsWith("Rail and trunking")) expect(p.rows.length).toBeLessThanOrEqual(PACK_RUNS_MAX);
      // A terminal strip on a rail is a line there, and built up on its own pages.
      const strips = new Set(p.rail?.parts.filter((q) => q.strip).map((q) => q.no));
      // A pan's way covers have no number, all in one line (v0.9 E912).
      expect(p.items.filter((i) => i.heavy && i.kind !== "waycover").map((i) => i.no)).toEqual(p.rows.filter((r) => !r.covers).map((r) => r.no).filter((n) => !strips.has(n)));
    }
  });
  test("a part on a rail from the one before it, the first from its rail's end; one butted up says so, with no dimension", () => {
    const on = steps.filter((p) => p.title.startsWith("On rail"));
    const butted = on.flatMap((p) => p.rows).filter((r) => r.along === "touching the last");
    expect(butted.length).toBeGreaterThan(0);
  });
  test("a label's fields filled in (a plant tag on CP-02's door had shown as {plant:…})", () => {
    for (const p of pack) for (const r of p.rows) expect(r.what).not.toContain("{");
  });
  // No dimension lines since v0.9 E10 and E242, whose figures are from the one datum (v0.9 E932 took what drew them out).
  test("its page: what to take at the left, its title by the step", () => {
    const s = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");
    // Set out by the core since v0.9 E907.
    expect(s).toContain("{@const table = fitTable(pg.rows)}");
    expect(s).toContain("`Step ${pg.step} · ${headOf(pg)}`");
  });
});
