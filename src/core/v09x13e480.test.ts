/** v0.9.x13 PR 7: a fused block's fuse named in the pack (v0.9 E480). */
import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { stripSteps } from "./buildpack";
import type { Project } from "./model";
import { billOfMaterials, ratingWords } from "./schedules";
import { placedStrips, type PlacedStrip } from "./strips";
import { pushIn } from "./pushin.testkit";

const ks = pushIn(buildKs01(null).project);
const cp01 = buildCp01(null).project;
const strip = (p: Project, n: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === n)!;

describe("v0.9 E480: a fused block's fuse named in the pack", () => {
  test("its line names its fuse by its terminal's rating in Draft; with none set, NO RATING, for the builder to ask", () => {
    // A line of its own under its block's part since v0.9 E576.
    const lines = stripSteps(ks, strip(ks, "X24"))[0]!.lines.filter((l) => l.part.startsWith("Push-in, fused"));
    expect(lines.map((l) => l.do.at(-1))).toEqual(["A 5×20 mm 1 A fuse in", "A 5×20 mm 1 A fuse in", "A 5×20 mm fuse in, NO RATING"]);
    // A rating from the terminal's device where its device rates it, as the bill reads it: CP-01's 500 mA.
    expect(stripSteps(cp01, strip(cp01, "X1"))[0]!.lines.find((l) => l.marker === "10-6")!.do.at(-1)).toBe("A 5×20 mm 500 mA fuse in");
  });
  test("its pick list counts the fuses by rating, after its blocks (no fuse holder since v0.9 E574)", () => {
    const pick = stripSteps(ks, strip(ks, "X24"))[0]!.pick!.map((r) => `${r.n} × ${r.what}`);
    const at = pick.indexOf("2 × Fuse, 5×20 mm, 1 A");
    expect(pick.slice(at, at + 2)).toEqual(["2 × Fuse, 5×20 mm, 1 A", "1 × Fuse, 5×20 mm, NO RATING"]);
    expect(pick.some((r) => /Fuse holder/.test(r))).toBe(false);
    // The bill counts them by the same ratings (v0.8 E167).
    // By the same name since v0.9 E912 (*Fuse 1A, for a fused terminal* before).
    expect(billOfMaterials(ks).filter((r) => /^Fuse,/.test(r.item) && r.sheet === "Wall C1|C2: left face").map((r) => `${r.quantity} × ${r.item}`).sort()).toEqual(["1 × Fuse, 5×20 mm, NO RATING", "2 × Fuse, 5×20 mm, 1 A"]);
  });
  test("a rating said with its unit spaced: 2A as 2 A, 500mA as 500 mA, anything else as typed", () => {
    expect([ratingWords("2A"), ratingWords("500mA"), ratingWords("1.6 A"), ratingWords("T2A")]).toEqual(["2 A", "500 mA", "1.6 A", "T2A"]);
  });
});
