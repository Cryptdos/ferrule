/** v0.9 E314: Duplicate by ranges, every copy shown. */
import { describe, expect, test } from "bun:test";
import { fits, shapeKey } from "./descfromtag";
import { duplicateAsTagged, duplicatePlant } from "./design";
import { newProject } from "./model";
import { addPlant } from "./ops";
import { alongside, countValues, firstRange, joinParts, lettered, rangeRows, tagParts } from "./tagranges";

describe("E314: a tag's parts, and ranges built from them", () => {
  test("a tag shows as its parts between the hyphens, as capitals (E301)", () => {
    expect(tagParts("FCU-04-N-02-TT")).toEqual(["FCU", "04", "N", "02", "TT"]);
    expect(tagParts("fcu 04 n-02--tt")).toEqual(["FCU", "04", "N", "02", "TT"]);
    expect(tagParts("")).toEqual([]);
  });
  test("numbers keep their width, letters step as letters, by 2 where asked", () => {
    expect(countValues("01", "05")).toEqual(["01", "02", "03", "04", "05"]);
    expect(countValues("08", "12")).toEqual(["08", "09", "10", "11", "12"]);
    expect(countValues("001", "003")).toEqual(["001", "002", "003"]);
    expect(countValues("01", "09", 2)).toEqual(["01", "03", "05", "07", "09"]);
    expect(countValues("A", "D")).toEqual(["A", "B", "C", "D"]);
    expect(countValues("Y", "AB")).toEqual(["Y", "Z", "AA", "AB"]);
    expect(countValues("05", "03")).toEqual(["05", "04", "03"]);
  });
  test("a range is the tag with parts changed and one part counting", () => {
    const base = tagParts("FCU-04-N-02-TT");
    const s = rangeRows(base, { changes: { 2: "S" }, count: { at: 3, from: "01", to: "15", by: 1 } }).map((r) => joinParts(r.parts));
    expect(s).toHaveLength(15);
    expect(s[0]).toBe("FCU-04-S-01-TT");
    expect(s[14]).toBe("FCU-04-S-15-TT");
    // Changes alone make one copy; a change left empty leaves its part as it was.
    expect(rangeRows(base, { changes: { 1: "05" }, count: null }).map((r) => joinParts(r.parts))).toEqual(["FCU-05-N-02-TT"]);
    expect(rangeRows(base, { changes: { 2: "" }, count: null }).map((r) => joinParts(r.parts))).toEqual(["FCU-04-N-02-TT"]);
  });
  test("a range starts as the old default: the unit's next, one copy", () => {
    expect(firstRange(tagParts("FCU-04-N-02-TT"))).toEqual({ changes: {}, count: { at: 3, from: "03", to: "03", by: 1 } });
    expect(firstRange(tagParts("AHU-01-SF"))).toEqual({ changes: {}, count: { at: 1, from: "02", to: "02", by: 1 } });
    expect(firstRange(tagParts("PANEL"))).toEqual({ changes: {}, count: null });
  });
  test("a row's copy icon: 03 splits into 03A and 03B; 03A gives 03B below it", () => {
    expect(lettered("03")).toEqual({ split: ["03A", "03B"] });
    expect(lettered("03A")).toEqual({ next: "03B" });
    expect(lettered("03Z")).toEqual({ next: "03AA" });
  });
  test("another plant picked with the first takes the same changes, or counts on by as much", () => {
    const base = tagParts("AHU-01-SF");
    const row = tagParts("AHU-02-SF");
    expect(alongside(base, row, "AHU-01-EF")).toBe("AHU-02-EF");
    expect(alongside(tagParts("P1-12"), tagParts("P1-14"), "P1-13")).toBe("P1-15");
    expect(alongside(tagParts("P1-12"), tagParts("P1-14A"), "P1-13")).toBe("P1-15A");
    // A word where the first had a number, or no part there: it can't follow, left empty.
    expect(alongside(tagParts("AHU-01"), tagParts("AHU-02"), "PUMP-A")).toBe("");
    expect(alongside(tagParts("AHU-01-SF"), tagParts("AHU-01-SG"), "AHU")).toBe("");
  });
});

describe("E314: Create makes them all, as one apply", () => {
  /** The entry's case: N to S counting 01 to 15, N to E counting 01 to 11, E-03 split, E-07 dropped. */
  function theCase() {
    const base = tagParts("FCU-04-N-02-TT");
    const s = rangeRows(base, { changes: { 2: "S" }, count: { at: 3, from: "01", to: "15", by: 1 } }).map((r) => joinParts(r.parts));
    const e = rangeRows(base, { changes: { 2: "E" }, count: { at: 3, from: "01", to: "11", by: 1 } }).map((r) => joinParts(r.parts));
    const e2 = e.flatMap((t) => (t === "FCU-04-E-03-TT" ? ["FCU-04-E-03A-TT", "FCU-04-E-03B-TT"] : t === "FCU-04-E-07-TT" ? [] : [t]));
    return [...s, ...e2];
  }
  test("FCU-04-N-02-TT made into S 01 to 15 and E 01 to 11, E-03 split, E-07 dropped: 26 made at once", () => {
    const p = newProject("t");
    const it = addPlant(p, "FCU-04-N-02-TT", "Fan coil supply air temperature");
    const tags = theCase();
    expect(tags).toHaveLength(26);
    const r = duplicateAsTagged(p, [it.id], tags.map((t) => [t]));
    expect(r.plant).toHaveLength(26);
    expect(r.untagged).toBe(0);
    expect(r.plant.map((x) => x.tag)).toEqual(tags);
    expect(p.plant.map((x) => x.tag)).toContain("FCU-04-E-03B-TT");
    expect(p.plant.map((x) => x.tag)).not.toContain("FCU-04-E-07-TT");
    // Their tags kept as typed; their descriptions as v0.9 E296 has them: worked out where a pattern knows the shape and
    // the tag fits it (v0.9 E630), else the original's, kept as typed.
    expect(r.plant.every((x) => x.locked === true)).toBe(true);
    const pat = p.tagPatterns?.[shapeKey("FCU-04-N-02-TT")!];
    expect(r.plant.every((x) => (x.descByTag === "worked") === (!!pat && fits(pat, x.tag)))).toBe(true);
  });
  test("a tag already in the project is left empty on that copy (the window skips it before)", () => {
    const p = newProject("t");
    const it = addPlant(p, "FCU-04-N-02-TT", "Fan coil");
    addPlant(p, "FCU-04-S-04-TT", "Fan coil");
    const r = duplicateAsTagged(p, [it.id], [["FCU-04-S-03-TT"], ["fcu-04-s-04-tt"]]);
    expect(r.plant.map((x) => x.tag)).toEqual(["FCU-04-S-03-TT", ""]);
    expect(r.untagged).toBe(1);
  });
  test("a group: each copy a tag for each plant picked; at most 200 copies at once", () => {
    const p = newProject("t");
    const a = addPlant(p, "AHU-01-SF", "Supply fan");
    const b = addPlant(p, "AHU-01-EF", "Extract fan");
    const r = duplicateAsTagged(p, [a.id, b.id], [["AHU-02-SF", "AHU-02-EF"]]);
    expect(r.plant.map((x) => x.tag)).toEqual(["AHU-02-SF", "AHU-02-EF"]);
    expect(() => duplicateAsTagged(p, [a.id, b.id], [["AHU-03-SF"]])).toThrow("Each copy needs a tag for each plant picked");
    expect(() => duplicateAsTagged(p, [a.id], Array.from({ length: 201 }, (_, k) => [`AHU-${k + 10}-SF`]))).toThrow("200 copies at most at once");
    expect(() => duplicateAsTagged(p, [a.id], [])).toThrow("Nothing to make");
  });
  test("tags left blank, for Renumber, still as before (v0.4.x T8)", () => {
    const p = newProject("t");
    const it = addPlant(p, "SEF-1", "Supply fan");
    const r = duplicatePlant(p, [it.id], 3, 1, "blank");
    expect(r.plant.map((x) => x.tag)).toEqual(["", "", ""]);
  });
});
