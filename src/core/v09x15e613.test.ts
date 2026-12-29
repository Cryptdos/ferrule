import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { learnPattern, workOut } from "./descfromtag";

// v0.9 E613 (ruled 28 Dec 2026, 23:58, as on the board): no compass table; every code is learned from what's typed, or
// asked once (the learner's tiers 0, 1 and 3). Found on 0.9.160: a side's new code was guessed from a compass built in
// (S as South), where a designer's own codes needn't be a compass's.
const src = readFileSync(new URL("./descfromtag.ts", import.meta.url), "utf8");

describe("v0.9 E613: nothing built in", () => {
  test("no compass table, no guess", () => {
    expect(src).not.toContain("COMPASS");
    expect(src).not.toContain("guessWord");
    expect(src).toContain("for (const tier of [0, 1, 3]) {");
  });
  test("a new code asked as itself, S?, with nothing guessed", () => {
    const p = learnPattern("FCU-04-N-001", "FCU Level 04 North 001")!;
    const w = workOut(p, "FCU-04-S-002");
    expect(w.text).toBe("FCU Level 04 S? 002");
    expect(w.gaps).toEqual([{ text: "S?", seg: expect.any(Number), place: "f2", by: "meaning", gap: "new", code: "S" }]);
  });
  test("a code still learned from what's typed: one word starting with its letter", () => {
    expect(learnPattern("FCU-04-W-001", "FCU Level 04 Wing 001")!.words.f2).toEqual({ W: "Wing" });
  });
});
