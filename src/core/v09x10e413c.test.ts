// v0.9 E413 (3 of 4): the build pack: a strip's pick list by setup (16:49), its picture from the one geometry.
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { placedStrips, type PlacedStrip } from "./strips";
import { buildPack, stripSteps } from "./buildpack";

const ks = buildKs01(null).project as Project;
const strip = (p: Project, name: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === name)!;

describe("v0.9 E413: the build pack", () => {
  test("a strip's pick list by setup (16:49), its fuse holders, then the bill's other lines, then its markers by width", () => {
    const st = stripSteps(ks, strip(ks, "X22"))[0]!;
    expect(st.pick!.map((r) => `${r.n} × ${r.what}`)).toEqual([
      // Named in full as its lines name them (v0.9 E478): levels, connection, size, colour; its short code first (v0.9 E490).
      "3 × P-1L-2C-2.5-FT-BE · Feed-through, push-in, 2.5 mm², beige",
      // Its first black by its function, its second set to beige (v0.9 E481).
      "1 × P-2L-2C-2.5-FU/FT-BK · Fused / Feed-through, push-in, 2.5 mm², black",
      "1 × P-2L-2C-2.5-FU/FT-BE · Fused / Feed-through, push-in, 2.5 mm², beige",
      "2 × Fuse holder",
      // Its fuses by their rating in Draft (v0.9 E480).
      "2 × Fuse, 5×20 mm, 2 A",
      "2 × End bracket, 8 mm",
      "1 × Partition plate, 2 mm",
      "1 × End plate, 1.5 mm",
      "1 × Jumper, 3 way, tooth out at 2",
      "2 × Jumper, 2 way",
      // Its fused blocks' markers at their 6.1 mm since v0.9 E485.
      "3 × Marker, 5.1 mm, 41-10 to 41-16",
      "4 × Marker, 6.1 mm, 41-25 to 41-28A",
    ]);
    const x0 = stripSteps(ks, strip(ks, "X0"))[0]!;
    expect(x0.pick!.find((r) => r.what.includes(" · Earth,"))!.what).toBe("P-1L-2C-2.5-PE-GNYE · Earth, push-in, 2.5 mm², green and yellow");
    expect(x0.pick!.find((r) => r.what === "Fuse holder")!.n).toBe(1);
  });
  test("its picture from the one geometry: each piece its height and shapes; a strip says whether it has a field side, for its tag", () => {
    const x0 = stripSteps(ks, strip(ks, "X0"));
    expect(x0.every((s) => s.field)).toBe(true);
    expect(stripSteps(ks, strip(ks, "X5"))[0]!.field).toBe(false);
    for (const q of x0[0]!.pic.filter((x) => x.kind !== "gap")) {
      expect(q.h).toBeGreaterThan(0);
      expect(q.shapes.length).toBeGreaterThan(0);
      expect(q.shapes.some((s) => s.t === "text")).toBe(false);
    }
  });
  test("every strip in the pack has its pieces' shapes", () => {
    const pages = buildPack(ks).filter((pg) => pg.strip);
    expect(pages.length).toBeGreaterThan(5);
    for (const pg of pages) expect(pg.strip!.pic.filter((q) => q.kind !== "gap").every((q) => q.shapes.length > 0)).toBe(true);
  });
});

