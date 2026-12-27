/** v0.9.x13 PR 7: a screw strip's bracket line says to tighten its screw (v0.9 E487). */
import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { stripSteps } from "./buildpack";
import type { Project } from "./model";
import { placedStrips, stripSettingsOf, type PlacedStrip } from "./strips";

const ks = buildKs01(null).project;
const cp01 = buildCp01(null).project;
const strip = (p: Project, n: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === n)!;
const brackets = (p: Project, n: string) => stripSteps(p, strip(p, n)).flatMap((s) => s.lines).filter((l) => l.what.startsWith("End bracket"));

describe("v0.9 E487: a screw strip's bracket is screwed down, and its line says so", () => {
  // Its part, then what to do under it, since v0.9 E576: no *tight against* or *click it on*, where it's clipped on said
  // only for the strip's first piece (from the rail's end, v0.9 E572).
  test("a screw strip's: tighten its screw; its marker in first where it shows its name", () => {
    expect(stripSettingsOf(ks, "X32").connection).toBe("screw");
    expect(brackets(ks, "X32").map((l) => l.do)).toEqual([["X32 marker in", "Clip it on 162 mm from the rail's left end", "Tighten its screw"], ["X32 marker in", "Tighten its screw"]]);
    expect(stripSettingsOf(cp01, "X1").connection).toBe("screw");
    expect(brackets(cp01, "X1").map((l) => l.do)).toEqual([["Clip it on 10 mm from the rail's left end", "Tighten its screw"], ["Tighten its screw"]]);
  });
  test("a push-in strip's: nothing to screw", () => {
    expect(brackets(ks, "X30").map((l) => l.do)).toEqual([["X30 marker in", "Clip it on 2 mm from the rail's left end"], ["X30 marker in"]]);
  });
});
