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
  test("a screw strip's: clip it on tight against its piece, tighten its screw; its marker in first where it shows its name", () => {
    expect(stripSettingsOf(ks, "X32").connection).toBe("screw");
    expect(brackets(ks, "X32").map((l) => l.what)).toEqual(["End bracket: its X32 marker in, clip it on tight against the first piece, tighten its screw", "End bracket: its X32 marker in, clip it on tight against the last piece, tighten its screw"]);
    expect(stripSettingsOf(cp01, "X1").connection).toBe("screw");
    expect(brackets(cp01, "X1").map((l) => l.what)).toEqual(["End bracket: clip it on tight against the first piece, tighten its screw", "End bracket: clip it on tight against the last piece, tighten its screw"]);
  });
  test("a push-in strip's as before: click it on", () => {
    expect(brackets(ks, "X30").map((l) => l.what)).toEqual(["End bracket: its X30 marker in, click it on, tight against the first piece", "End bracket: its X30 marker in, click it on, tight against the last piece"]);
  });
});
