import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { learnPattern, workOut } from "./descfromtag";

// v0.9 E597 (ruled 28 Dec 2026, 23:58, as on the board): a part that's the same for every tag takes the whole phrase its
// word sits in; the learner wrapped, not rewritten. Found on 0.9.160: "Supply Air Temperature - FCU Level 04 North 001"
// taught TT as Temperature alone, Supply Air left as the pattern's plain words.
describe("v0.9 E597: the whole phrase", () => {
  test("TT reads Supply Air Temperature, back to the start", () => {
    const p = learnPattern("FCU-04-N-001-TT", "Supply Air Temperature - FCU Level 04 North 001")!;
    expect(p.words.end).toEqual({ TT: "Supply Air Temperature" });
    expect(p.segs[0]).toEqual({ place: "end", by: "meaning" });
    expect(workOut({ ...p, words: { ...p.words, end: { ...p.words.end, PT: "Pressure" } } }, "FCU-04-N-002-PT").text).toBe("Pressure - FCU Level 04 North 002");
  });
  test("and after its word, up to a dash or a comma", () => {
    const p = learnPattern("FCU-04-N-001-TT", "FCU Level 04 North 001 - Temperature of the room, read at the wall")!;
    expect(p.words.end).toEqual({ TT: "Temperature of the room" });
  });
  test("with SA-TT, SA is the part before TT: TT reads Temperature, SA Supply Air", () => {
    const p = learnPattern("FCU-04-N-001-SA-TT", "FCU Level 04 North 001 - Supply Air Temperature")!;
    expect(p.words.end).toEqual({ TT: "Temperature" });
    expect(p.words.end2).toEqual({ SA: "Supply Air" });
  });
  test("a part that changes from tag to tag keeps its one word: a segment, North", () => {
    const p = learnPattern("FCU-04-N-001-TT", "Supply Air Temperature - FCU Level 04 North 001")!;
    expect(p.words.f2).toEqual({ N: "North" });
  });
  test("its family's first part by its meaning the same: Fan coil unit", () => {
    const p = learnPattern("FCU-04-N-001", "Ceiling mounted fan coil unit, level 04 North 001")!;
    expect(p.words.f0).toEqual({ FCU: "Ceiling mounted fan coil unit" });
  });
  test("the learner wrapped, Ferrule's own reading kept as it was", () => {
    const src = readFileSync(new URL("./descfromtag.ts", import.meta.url), "utf8");
    expect(src).toContain("function linkParts(tag: string, description: string): TagPattern | undefined {");
    expect(src).toContain("const base = linkParts(tag, description);");
  });
});
