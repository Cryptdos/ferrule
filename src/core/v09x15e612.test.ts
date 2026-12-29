import { describe, expect, test } from "bun:test";
import { learnPattern, shapeKey, workOut } from "./descfromtag";

// v0.9 E612 (ruled 28 Dec 2026, 23:58, as on the board): a shape is its family's first part, one pattern for the family,
// its ending read code by code. Found on 0.9.160: FCU…TT, FCU…SA-TT and FCU… were three shapes, each taught apart.
describe("v0.9 E612: one pattern for a family", () => {
  test("every FCU tag one shape, with its ending or without", () => {
    const k = shapeKey("FCU-04-N-001")!;
    for (const t of ["FCU-04-N-001-TT", "FCU-04-N-001-SA-TT", "FCU-04-S-002-RA-TT"]) expect(shapeKey(t)).toBe(k);
    expect(shapeKey("EF-03-001")).not.toBe(k);
  });
  test("its ending read code by code by its meaning, as its segment is", () => {
    const p = learnPattern("FCU-04-N-001-RA-TT", "FCU Level 04 North 001 - Return Air Temperature")!;
    expect(p.words.end2).toEqual({ RA: "Return Air" });
    expect(workOut({ ...p, words: { ...p.words, end2: { ...p.words.end2, SA: "Supply Air" } } }, "FCU-04-N-002-SA-TT").text).toBe("FCU Level 04 North 002 - Supply Air Temperature");
  });
  test("a part missing at the end takes the punctuation that joined it: an FCU's own tag reads whole", () => {
    const p = learnPattern("FCU-04-N-001-TT", "FCU Level 04 North 001 - Temperature")!;
    expect(workOut(p, "FCU-04-N-002").text).toBe("FCU Level 04 North 002");
  });
  test("and at the start; any punctuation alone, never words", () => {
    const p = learnPattern("FCU-04-N-001-TT", "Temperature / FCU Level 04 North 001")!;
    expect(workOut(p, "FCU-04-N-003").text).toBe("FCU Level 04 North 003");
    const q = learnPattern("FCU-04-N-001-TT", "Temperature of FCU Level 04 North 001")!;
    expect(workOut(q, "FCU-04-N-003").text).toBe("of FCU Level 04 North 003");
  });
});
