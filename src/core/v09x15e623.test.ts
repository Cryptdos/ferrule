import { describe, expect, test } from "bun:test";
import { addPlant, deletePlant, updatePlant } from "./ops";
import { newProject } from "./model";
import { dropReview, relinkReview, reviewOf, savePattern, shapeKey, teachFrom, teaches } from "./descfromtag";
import { parseProject } from "./validate";

// v0.9 E623 (ruled 28 Dec 2026, 23:58, as on the board): a pattern read from a description opens for review, and nothing
// follows it till it's saved. Found on the board: a pattern taught was set at once, every plant of its shape inferred from
// a reading no one had checked.
const start = () => {
  const p = newProject("t");
  const a = addPlant(p, "FCU-04-N-001-SA-TT", "FCU Level 04 North 001 - Supply Air Temperature");
  const b = addPlant(p, "FCU-04-N-002-SA-TT");
  return { p, a, b, key: shapeKey(a.tag)! };
};

describe("v0.9 E623: read, then reviewed, then set", () => {
  test("taught, it's held for review: no pattern set, nothing inferred", () => {
    const { p, a, b, key } = start();
    teachFrom(p, a.id);
    expect(p.tagReview?.[key]?.from).toBe(a.id);
    expect(p.tagPatterns?.[key]).toBeUndefined();
    expect(reviewOf(p, a)).toBe(true);
    expect(reviewOf(p, b)).toBe(false);
    expect(b.description).toBe("");
  });
  test("saved, it's the shape's pattern; the plant it was read from teaches", () => {
    const { p, a, key } = start();
    teachFrom(p, a.id);
    savePattern(p, key);
    expect(p.tagReview?.[key]).toBeUndefined();
    expect(p.tagPatterns?.[key]?.from).toBe(a.id);
    expect(teaches(p, a)).toBe(true);
    const c = addPlant(p, "FCU-04-N-003-SA-TT");
    expect(c.description).toBe("FCU Level 04 North 003 - Supply Air Temperature");
  });
  test("dropped, its shape keeps the pattern it had, or none; the description stays", () => {
    const { p, a, key } = start();
    teachFrom(p, a.id);
    dropReview(p, key);
    expect(p.tagReview?.[key]).toBeUndefined();
    expect(p.tagPatterns?.[key]).toBeUndefined();
    expect(a.description).toBe("FCU Level 04 North 001 - Supply Air Temperature");
  });
  test("new words on the plant it was read from read it again; a new tag, or the plant gone, drops it", () => {
    const { p, a, key } = start();
    teachFrom(p, a.id);
    updatePlant(p, a.id, { description: "FCU Level 04 North 001 - Supply Air Temp" });
    expect(p.tagReview?.[key]?.words.end).toEqual({ TT: "Temp" });
    updatePlant(p, a.id, { tag: "FCU-04-N-009-SA-TT" });
    expect(p.tagReview?.[key]).toBeUndefined();
    teachFrom(p, a.id);
    deletePlant(p, a.id);
    expect(p.tagReview?.[key]).toBeUndefined();
  });
  test("a link switched on it while it's reviewed, nothing worked out again; nothing linked, nothing to review", () => {
    const { p, a, key } = start();
    teachFrom(p, a.id);
    const r = p.tagReview![key]!;
    const unit = r.segs.findIndex((s) => !("t" in s) && s.place === "unit");
    relinkReview(p, key, unit, "unlink");
    expect(p.tagReview![key]!.segs.some((s) => !("t" in s) && s.place === "unit")).toBe(false);
    for (let i = p.tagReview![key]!.segs.length - 1; i >= 0; i--) {
      const s = p.tagReview?.[key]?.segs[i];
      if (s && !("t" in s)) relinkReview(p, key, i, "unlink");
    }
    expect(p.tagReview?.[key]).toBeUndefined();
  });
  test("held with the project and read back", () => {
    const { p, a, key } = start();
    teachFrom(p, a.id);
    expect(parseProject(JSON.parse(JSON.stringify(p))).tagReview?.[key]?.from).toBe(a.id);
  });
});
