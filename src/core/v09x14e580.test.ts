import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { stripSteps } from "./buildpack";
import type { Project } from "./model";
import { placedStrips } from "./strips";

// v0.9 E580 (ruled 27 Dec 2026, 08:43, as drafted): an end bracket's callout over the strip only where it carries the
// strip's group marker, as its fitting line says; none on a bracket with no marker. Found on a print of the pack: *X22*
// over its brackets, as if they had a marker, the pick list with none.
const ks = buildKs01(null).project as Project;
const step = (s: string) => stripSteps(ks, placedStrips(ks).find((q) => q.rs.strip === s)!)[0]!;
const clamps = (s: string) => step(s).pic.filter((q) => q.kind === "clamp");

describe("v0.9 E580: a bracket's callout only with its group marker", () => {
  test("X22's brackets, with no group marker, have no callout; its pick list no group marker", () => {
    expect(clamps("X22").length).toBeGreaterThan(1);
    expect(clamps("X22").every((q) => q.callout === undefined && !q.named)).toBe(true);
    expect(step("X22").pick!.some((r) => /^Group marker/.test(r.what))).toBe(false);
  });
  test("X30's and X7's, each with its group marker, have the strip's name over them, as their pick lists count", () => {
    for (const s of ["X30", "X7"]) {
      const c = clamps(s);
      expect(c.map((q) => q.callout)).toEqual(c.map((q) => (q.named ? s : undefined)));
      expect(c.filter((q) => q.callout === s).length).toBe(2);
      expect(step(s).pick!.find((r) => /^Group marker/.test(r.what))?.n).toBe(2);
    }
  });
});
