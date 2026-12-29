import { describe, expect, test } from "bun:test";
import { addPlant, updatePlant } from "./ops";
import { newProject } from "./model";
import { shapeKey } from "./descfromtag";

// v0.9 E628 (ruled 28 Dec 2026, 23:58, as on the board; turning round v0.9 E296 in part): a pattern is taught only when
// it's asked for. Found on the board (10:28): the first description typed for a shape taught it by itself, so a one-off
// plant (a power supply) set a pattern up that nothing wanted.
describe("v0.9 E628: taught when it's asked for", () => {
  test("the first description typed for a shape is its plant's own: no pattern set up by itself", () => {
    const p = newProject("t");
    const a = addPlant(p, "PSU-01", "Power supply 01");
    expect(p.tagPatterns?.[shapeKey("PSU-01")!]).toBeUndefined();
    expect(a.descByTag).toBeUndefined();
    updatePlant(p, a.id, { description: "Panel power supply 01" });
    expect(p.tagPatterns?.[shapeKey("PSU-01")!]).toBeUndefined();
  });
  test("a second plant of the shape isn't worked out from it", () => {
    const p = newProject("t");
    addPlant(p, "FCU-04-N-001", "FCU Level 04 North 001");
    const b = addPlant(p, "FCU-04-N-002");
    expect(b.description).toBe("");
    expect(b.descByTag).toBeUndefined();
  });
});
