import { describe, expect, test } from "bun:test";
import { addPlant } from "./ops";
import { newProject } from "./model";
import { fillFromPattern, savePattern, shapeKey, teachFrom, teaches } from "./descfromtag";

// v0.9 E622 (ruled 28 Dec 2026, 23:58, as on the board): a plant with no description is inferred as soon as its shape has
// a pattern, never the plant that teaches. Found on 0.9.160: a plant added before its shape's pattern stayed empty till
// Fill them, and on the board (11:04) Fill took the teacher too.
describe("v0.9 E622: inferred once there's a pattern", () => {
  test("every one of its shape with no description inferred as the pattern's saved; one outside it left empty", () => {
    const p = newProject("t");
    const a = addPlant(p, "FCU-04-N-001-SA-TT", "FCU Level 04 North 001 - Supply Air Temperature");
    const b = addPlant(p, "FCU-04-N-002-SA-TT");
    const out = addPlant(p, "FCU-02-E-007-CHW-VLV-POS");
    teachFrom(p, a.id);
    expect(b.description).toBe("");
    savePattern(p, shapeKey(a.tag)!);
    expect(b.description).toBe("FCU Level 04 North 002 - Supply Air Temperature");
    expect(b.descByTag).toBe("worked");
    expect(out.description).toBe("");
    expect(out.descByTag).toBeUndefined();
  });
  test("Fill never takes the plant that teaches; it counts those it infers", () => {
    const p = newProject("t");
    const a = addPlant(p, "FCU-04-N-001-SA-TT", "FCU Level 04 North 001 - Supply Air Temperature");
    const typed = addPlant(p, "FCU-04-N-005-SA-TT", "Hand typed");
    addPlant(p, "FCU-02-E-007-CHW-VLV-POS", "Valve position");
    teachFrom(p, a.id);
    const key = shapeKey(a.tag)!;
    savePattern(p, key);
    expect(fillFromPattern(p, key)).toBe(1);
    expect(typed.description).toBe("FCU Level 04 North 005 - Supply Air Temperature");
    expect(teaches(p, a)).toBe(true);
    expect(a.descByTag).toBeUndefined();
  });
});
