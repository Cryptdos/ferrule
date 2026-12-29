import { describe, expect, test } from "bun:test";
import { learnPattern, workOut } from "./descfromtag";

// v0.9 E633 (ruled 28 Dec 2026, 23:58, as on the board): a number written straight after letters (U001) is still its
// tag's part. Found on the board (11:27): "FCU Level 04 North U001" left 001 unread, so every FCU read U001.
describe("v0.9 E633: a number straight after letters", () => {
  test("U001 reads its unit by its value, its letters the pattern's own words", () => {
    const p = learnPattern("FCU-04-N-001", "FCU Level 04 North U001")!;
    expect(p.segs.filter((s) => !("t" in s)).map((s) => ("place" in s ? s.place : ""))).toContain("unit");
    expect(workOut(p, "FCU-04-N-017").text).toBe("FCU Level 04 North U017");
  });
  test("its noughts dropped where the description drops them (No3 for 003)", () => {
    const p = learnPattern("EF-003", "Extract fan No3")!;
    expect(workOut(p, "EF-012").text).toBe("Extract fan No12");
  });
  test("looked for only where the number isn't found as a word of its own", () => {
    const p = learnPattern("FCU-04-N-001", "FCU Level 04 North Unit 001")!;
    expect(workOut(p, "FCU-04-N-002").text).toBe("FCU Level 04 North Unit 002");
  });
});
