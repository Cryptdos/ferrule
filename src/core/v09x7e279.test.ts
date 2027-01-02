/** v0.9.x7 PR 6: an oval cut-out, edged with a grommet strip (v0.9 E279). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildPack, ovalCentres } from "./buildpack";
import { cutoutText, ovalEnds, ovalRound, parseCutout } from "./ga";
import { inventory } from "./inventory";
import { ovalEdgingModel, ovalOutline } from "./models3d";
import { panel3d } from "./panel3d";
import { PACK_MARKS } from "./packpages";

describe("v0.9 E279: an oval cut-out, edged with a grommet strip", () => {
  test("typed as its width by its height and oval; said so; its ends round, across where it's wider", () => {
    expect(parseCutout("120 x 40 oval")).toEqual({ w: 120, h: 40, oval: true });
    expect(parseCutout("Oval 40x120")).toEqual({ w: 40, h: 120, oval: true });
    expect(parseCutout("92 x 92")).toEqual({ w: 92, h: 92 });
    expect(cutoutText("120 x 40 oval")).toBe("120 × 40 oval");
    expect(ovalEnds(120, 40)).toEqual({ a: [20, 20], b: [100, 20], width: 40 });
    expect(ovalEnds(40, 120)).toEqual({ a: [20, 20], b: [20, 100], width: 40 });
    // Its straight sides and its two half rounds: 2 × 80 + π × 40.
    expect(Math.ceil(ovalRound(120, 40))).toBe(286);
  });
  test("its outline: points round it, the same count at any offset, within its box", () => {
    const o = ovalOutline(0, 0, 120, 40);
    const out = ovalOutline(0, 0, 120, 40, 4);
    expect(o.length).toBe(out.length);
    for (const [x, y] of o) {
      expect(x).toBeGreaterThanOrEqual(-1e-9);
      expect(x).toBeLessThanOrEqual(120 + 1e-9);
      expect(y).toBeGreaterThanOrEqual(-1e-9);
      expect(y).toBeLessThanOrEqual(40 + 1e-9);
    }
    // A strip a piece between each two points, black rubber over both faces.
    const strip = ovalEdgingModel({ w: 140, h: 60 }, 120, 40, 2);
    expect(strip).toHaveLength(o.length);
    expect(strip.every((s) => s.t === "prism" && s.c === "#191b1e" && s.h[0] < -2 && s.h[1] > 0)).toBe(true);
  });
  test("KS-01's cable pass, in the wall between C1 and C2: a hole through it in 3D, edged with its strip", () => {
    const { project: p } = buildKs01(null);
    const v = panel3d(p)!;
    const hole = v.holes.find((h) => h.oval)!;
    expect(hole.on.startsWith("wall:")).toBe(true);
    expect([hole.w!, hole.h!].sort((a, b) => a - b)).toEqual([40, 120]);
    const pass = v.blocks.find((b) => b.name === "Cable pass")!;
    expect(pass.model!.every((s) => s.t === "prism")).toBe(true);
    expect(readFileSync("src/web/scene3d.ts", "utf8")).toContain("ovalOutline(q.at[0] - q.w! / 2, q.at[1] - q.h! / 2, q.w!, q.h!)");
  });
  test("in the build pack: marked by its two end centres and its width, cut with the square ones, its strip on the inventory", () => {
    const { project: p } = buildKs01(null);
    const pages = buildPack(p);
    const mark = pages.find((pg) => pg.title === "Mark out" && pg.marks?.some((m) => m.kind === "oval"))!;
    const m = mark.marks!.find((x) => x.kind === "oval")!;
    expect(mark.of).toContain("Wall C1|C2: left face");
    expect([m.w, m.h, m.of]).toEqual([120, 40, "Cable pass"]);
    expect(ovalCentres(m)).toEqual([[m.x + 20, m.y + 20], [m.x + 100, m.y + 20]]);
    const cut = pages.find((pg) => pg.holes && pg.marks?.some((x) => x.kind === "oval" && x.heavy))!;
    expect(cut.rows.map((r) => r.what)).toContain("Oval 120 × 40: Ø40 at each end, then cut between");
    // A grommet by its size, then its length, since its ruling of 22 Dec 2026.
    expect(inventory(p).parts.find((x) => x.what.includes("oval"))).toEqual({ n: "1", what: "Grommet, 120 × 40 oval, 0.29 m" });
    expect(PACK_MARKS.oval[0]).toBe("an oval cut-out, by its end centres");
    const print = readFileSync("src/web/components/PackPrint.svelte", "utf8");
    expect(print).toContain('{:else if g === "oval"}');
    expect(readFileSync("src/web/components/PackPiece.svelte", "utf8")).toContain("{#each ovalCentres(m) as [ex, ey], j (j)}");
  });
  test("drawn on a layout with its ends round; typed in the generic part's Cut-out", () => {
    const g = readFileSync("src/web/components/GaLayer.svelte", "utf8");
    expect(g.match(/const r = c\.oval \? Math\.min\(u\(c\.w\), u\(c\.h\)\) \/ 2 : 0/g)).toHaveLength(2);
    // Its row, its why saying so (v0.9 E414: the grid's).
    expect(readFileSync("src/web/components/GaProps.svelte", "utf8")).toContain('add({ id: "genCutout", category: c, label: "Cut-out", value: it.cutout ?? "", editor: { kind: "text", placeholder: "e.g. 186 x 138" }, ...here(it.cutout), why: "In mm: 22.3 round, 92 x 92, or 120 x 40 oval" });');
  });
});
