import { describe, expect, test } from "bun:test";
import { fits, followTag, learnPattern, shapeKey } from "./descfromtag";
import { newProject, type PlantItem } from "./model";

// v0.9 E630 (ruled 28 Dec 2026, 23:58, as on the board): a tag that falls outside its pattern drops it, its words kept
// as its own. Found on the board (11:14): FCU-02-E-007-CHW-VLV-POS was worked out by a pattern that read two ending codes
// at most, its third read nowhere.
const taught = () => learnPattern("FCU-04-N-001-SA-TT", "FCU Level 04 North 001 - Supply Air Temperature")!;

describe("v0.9 E630: a tag outside its pattern", () => {
  test("it fits where every part it has is read; a part it hasn't is fine", () => {
    expect(fits(taught(), "FCU-05-N-002-SA-TT")).toBe(true);
    expect(fits(taught(), "FCU-05-N-002")).toBe(true);
    expect(fits(taught(), "FCU-05-N-002-TT")).toBe(true);
  });
  test("a part its pattern doesn't read puts it outside: an ending of three", () => {
    expect(fits(taught(), "FCU-02-E-007-CHW-VLV-POS")).toBe(false);
  });
  test("outside, it doesn't follow: its following dropped, its words kept as its own", () => {
    const p = newProject("t");
    const k = shapeKey("FCU-04-N-001")!;
    p.tagPatterns = { [k]: taught() };
    const it = { id: "x", tag: "FCU-02-E-007-CHW-VLV-POS", description: "Chilled water valve position", descByTag: "worked" } as PlantItem;
    followTag(p, it);
    expect(it.descByTag).toBeUndefined();
    expect(it.description).toBe("Chilled water valve position");
    const inside = { id: "y", tag: "FCU-04-N-002-SA-TT", description: "", descByTag: "worked" } as PlantItem;
    followTag(p, inside);
    expect(inside.description).toBe("FCU Level 04 North 002 - Supply Air Temperature");
    expect(inside.descByTag).toBe("worked");
  });
});
