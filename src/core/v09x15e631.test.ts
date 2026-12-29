import { describe, expect, test } from "bun:test";
import { learnPattern, shapeKey, shapeName, workOut } from "./descfromtag";

// v0.9 E631 (ruled 28 Dec 2026, 23:58, as on the board): a shape is also its layout, how many parts come before its unit,
// so each layout has a pattern of its own, keyed by it. Found on the board (11:22): FCU-20-N-01-592 read by FCU-04-N-001's
// pattern put its area in its unit's place.
describe("v0.9 E631: a shape's layout", () => {
  test("keyed by its family's first part and a mark a part before its unit", () => {
    expect(shapeKey("FCU-04-N-001")).toBe("FCU-·-·…");
    expect(shapeKey("FCU-04-N-001-SA-TT")).toBe("FCU-·-·…");
    expect(shapeKey("FCU-20-N-01-592")).toBe("FCU-·-·-·…");
    expect(shapeKey("EF-003")).toBe("EF…");
  });
  test("shown as it's keyed, its unit to come", () => {
    expect(shapeName("FCU-·-·…")).toBe("FCU-·-·-…");
    expect(shapeName("EF…")).toBe("EF-…");
  });
  test("each layout taught apart: an area isn't read as a unit", () => {
    const three = learnPattern("FCU-04-N-001", "FCU Level 04 North 001")!;
    const four = learnPattern("FCU-20-N-01-592", "FCU Level 20 North Area 01 Unit 592")!;
    expect(workOut(three, "FCU-05-N-002").text).toBe("FCU Level 05 North 002");
    expect(workOut(four, "FCU-25-N-02-123").text).toBe("FCU Level 25 North Area 02 Unit 123");
    expect(shapeKey("FCU-05-N-002")).not.toBe(shapeKey("FCU-25-N-02-123"));
  });
});
