import { describe, expect, test } from "bun:test";
import { addPlant, updatePlant } from "./ops";
import { newProject } from "./model";
import { forgetPattern, savePattern, shapeKey, teachFrom, teaches, workOut } from "./descfromtag";
import { parseProject } from "./validate";

// v0.9 E620 (ruled 28 Dec 2026, 23:58, as on the board): one description teaches a pattern, and the rest are inferred
// from it: a pattern holds `from`, its teacher. Found on the board (10:56): nothing said which plant's words a pattern was.
const fcu = () => {
  const p = newProject("t");
  const a = addPlant(p, "FCU-04-N-001-SA-TT", "FCU Level 04 North 001 - Supply Air Temperature");
  return { p, a, key: shapeKey(a.tag)! };
};
/** Taught and saved: read for review since v0.9 E623, set once it's saved. */
const teach = (p: ReturnType<typeof fcu>["p"], id: string, key: string) => (teachFrom(p, id), savePattern(p, key));

describe("v0.9 E620: a pattern's teacher", () => {
  test("taught from a plant's description, it holds that plant", () => {
    const { p, a, key } = fcu();
    teach(p, a.id, key);
    expect(p.tagPatterns?.[key]?.from).toBe(a.id);
    expect(teaches(p, a)).toBe(true);
  });
  test("the plant teaches while its words read as the pattern makes them; its own words typed over, it doesn't", () => {
    const { p, a, key } = fcu();
    teach(p, a.id, key);
    const b = addPlant(p, "FCU-04-N-002-SA-TT");
    expect(teaches(p, b)).toBe(false);
    updatePlant(p, a.id, { description: "Something else" });
    expect(teaches(p, a)).toBe(false);
  });
  test("the rest follow it: a new one of its shape is worked out from it", () => {
    const { p, a, key } = fcu();
    teach(p, a.id, key);
    const b = addPlant(p, "FCU-04-N-002-SA-TT");
    expect(b.description).toBe(workOut(p.tagPatterns![key]!, b.tag).text);
    expect(b.descByTag).toBe("worked");
  });
  test("nothing linked, nothing taught, saying so", () => {
    const p = newProject("t");
    const a = addPlant(p, "PSU-01", "Main board");
    expect(() => teachFrom(p, a.id)).toThrow("Nothing in its description is linked to PSU-01");
  });
  test("forgotten, what followed it keeps its words, each its own", () => {
    const { p, a, key } = fcu();
    teach(p, a.id, key);
    const b = addPlant(p, "FCU-04-N-002-SA-TT");
    const words = b.description;
    forgetPattern(p, key);
    expect(p.tagPatterns?.[key]).toBeUndefined();
    expect(b.description).toBe(words);
    expect(b.descByTag).toBeUndefined();
  });
  test("its teacher saved with the project and read back", () => {
    const { p, a, key } = fcu();
    teach(p, a.id, key);
    expect(parseProject(JSON.parse(JSON.stringify(p))).tagPatterns?.[key]?.from).toBe(a.id);
  });
});
