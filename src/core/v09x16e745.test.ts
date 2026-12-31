/** E745: a tag with no number in it has a pattern as any other. */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addPlant, updatePlant } from "./ops";
import { descState, describedByTag, learnPattern, savePattern, shapeKey, shapeName, tagParts, teachFrom, workOut } from "./descfromtag";
import { parseProject } from "./validate";

describe("E745: a pattern for a tag with no number", () => {
  test("its shape is its first part and how many come after; one word has none", () => {
    expect(shapeKey("FCU-MV-CHW")).toBe("FCU-·-·");
    expect(shapeKey("FCU-MV-LTHW")).toBe(shapeKey("FCU-MV-CHW"));
    expect(shapeKey("AHU-SA-TT")).not.toBe(shapeKey("FCU-MV-CHW"));
    expect(shapeKey("FCU-04-MV")).not.toBe(shapeKey("FCU-MV-CHW"));
    expect(shapeName("FCU-·-·")).toBe("FCU-·-·");
    expect(shapeKey("AHU")).toBeUndefined();
    expect(shapeKey("-MV-CHW")).toBeUndefined();
    expect(tagParts("AHU-SA-TT")!.map((p) => p.place)).toEqual(["f0", "f1", "end"]);
  });
  test("read from one, the next follows it", () => {
    const p = learnPattern("FCU-MV-CHW", "FCU Mechanical Valve Actuator - CHW")!;
    expect(workOut(p, "FCU-MV-LTHW").text).toBe("FCU Mechanical Valve Actuator - LTHW");
    const q = learnPattern("AHU-SA-TT", "Air handling unit supply air temperature")!;
    expect(workOut(q, "AHU-EA-TT").text).toBe("Air handling unit EA? temperature");
  });
  test("taught and saved, those with no description are worked out, and the file keeps it", () => {
    const p = newProject("t");
    const a = addPlant(p, "FCU-MV-CHW", "");
    updatePlant(p, a.id, { description: "FCU Mechanical Valve Actuator - CHW" });
    const b = addPlant(p, "FCU-MV-LTHW", "");
    teachFrom(p, a.id);
    savePattern(p, shapeKey(a.tag)!);
    expect(b.description).toBe("FCU Mechanical Valve Actuator - LTHW");
    expect(descState(p, b)).toBe("inferred");
    const q = parseProject(JSON.parse(JSON.stringify(p)));
    expect(describedByTag(q, "FCU-MV-CW")).toBe("FCU Mechanical Valve Actuator - CW");
  });
});
