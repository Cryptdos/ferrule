// v0.9 E413 (3 of 4): the build pack: a strip's pick list by setup (16:49), its picture from the one geometry.
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { placedStrips, type PlacedStrip } from "./strips";
import { buildPack, stripSteps } from "./buildpack";
import { pushIn } from "./pushin.testkit";

const ks = pushIn(buildKs01(null).project) as Project;
const strip = (p: Project, name: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === name)!;

describe("v0.9 E413: the build pack", () => {
  test("a strip's pick list by setup (16:49), its fuse holders, then the bill's other lines, then its markers by width", () => {
    const st = stripSteps(ks, strip(ks, "X22"))[0]!;
    expect(st.pick!.map((r) => `${r.n} × ${[r.what, r.details].filter(Boolean).join(": ")}`)).toEqual([
      // Named in full as its lines name them (v0.9 E478): levels, connection, size, colour; its short code first (v0.9 E490).
      "3 × Push-in, feed-through, 2.5 mm², beige",
      // Each block kind's markers a sub-item of it since v0.9 E579, their numbers said (*7 × Marker, 5.1 mm, 10 to 4*
      // by their width last before); each terminal its own number since v0.9 E804.
      "3 × Marker: 41-10, 41-13, 41-16",
      // Both beige since v0.9 E561: a fused block of levels is its strip's colour, its fuse an add-on on its top.
      "2 × Push-in, fused / feed-through, 2.5 mm², beige",
      // The lower level's first (R56).
      "4 × Marker: 41-25A, 41-25, 41-28A, 41-28",
      // Its end plate a sub-item of the block it closes since v0.9 E575 (*1 × End plate, 1.5 mm* after the partition before).
      "1 × End plate",
      // No fuse holder since v0.9 E574: a fused block's holder is part of it.
      // Its fuses by their rating in Draft (v0.9 E480).
      "2 × Fuse, 5×20 mm, 2 A",
      "2 × End bracket, 8 mm",
      "1 × Partition plate, 2 mm",
      "1 × Jumper, 3 way, tooth out at 2",
      "2 × Jumper, 2 way",
    ]);
    const x0 = stripSteps(ks, strip(ks, "X0"))[0]!;
    expect(x0.pick!.find((r) => r.what.includes(" earth,"))!.what).toBe("Push-in, earth, 2.5 mm², green and yellow");
    expect(x0.pick!.some((r) => /Fuse holder/.test(r.what))).toBe(false);
  });
  test("its picture from the one geometry: each piece its height and shapes (every strip's tag says field since v0.9 E581)", () => {
    const x0 = stripSteps(ks, strip(ks, "X0"));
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

