// v0.9 E296: a copy's description worked out from its tag (ruled 21 Dec 2026; its look on N1's board 5, 23 Dec 18:56):
// a pattern for each tag shape learnt from the first description typed, its parts linked by value or meaning; a new code
// asked once; a tag short of a part leaving a gap; copies, renames and imports following it; what's typed left alone.
import { describe, expect, test } from "bun:test";
import { addPlant, updatePlant } from "./ops";
import { duplicatePlant } from "./design";
import { newProject } from "./model";
import { describedByTag, fillFromPattern, learnPattern, notFollowing, refollow, relink, shapeKey, tagParts, teachWord, workOut, editPattern } from "./descfromtag";
import { applyReview, decisionOf, reviewRows } from "./review";
import { parseProject } from "./validate";

/** The FCU tags' shape, as it's keyed (its family's first part since v0.9 E612). */
const FCU = shapeKey("FCU-04-N-02-TT")!;

describe("v0.9 E296: a tag's shape and its parts", () => {
  test("its family's first part (v0.9 E612: and its ending, before): every FCU-04-N-… one shape, EF-04-N-001 and EF-04-N-001-TT one between them", () => {
    expect(shapeKey("FCU-04-N-02-TT")).toBe(shapeKey("FCU-04-S-09A-TT"));
    expect(shapeKey("FCU-04-N-02")).toBe(shapeKey("FCU-04-N-02-TT"));
    expect(shapeKey("EF-04-N-001")).toBe(shapeKey("EF-04-N-001-TT"));
    expect(shapeKey("EF-04-N-001")).not.toBe(shapeKey("FCU-04-N-001"));
    expect(shapeKey("AHU")).toBeUndefined();
    expect(tagParts("FCU-04-N-08B-TT")).toEqual([
      { place: "f0", text: "FCU" },
      { place: "f1", text: "04" },
      { place: "f2", text: "N" },
      { place: "unit", text: "08B" },
      { place: "end", text: "TT" },
    ]);
  });
});

describe("v0.9 E296: a pattern learnt from the first description typed", () => {
  test("parts found word for word linked by value; N and TT by meaning, kept by their place", () => {
    const p = learnPattern("FCU-04-N-02-TT", "FCU Supply Air Temperature, Level 04, North, Unit 02")!;
    expect(p.segs.filter((s) => !("t" in s))).toEqual([
      { place: "f0", by: "value" },
      { place: "end", by: "meaning" },
      { place: "f1", by: "value" },
      { place: "f2", by: "meaning" },
      { place: "unit", by: "value" },
    ]);
    // TT takes the whole phrase its word sits in since v0.9 E597, back to the part before it.
    expect(p.words).toEqual({ end: { TT: "Supply Air Temperature" }, f2: { N: "North" } });
    expect(workOut(p, "FCU-04-N-03-TT").text).toBe("FCU Supply Air Temperature, Level 04, North, Unit 03");
  });
  test("board 5: Fan coil for FCU (its initials' start), 2 for 02, East, temperature", () => {
    const p = learnPattern("FCU-02-E-01-TT", "Fan coil 01 supply air temperature, level 2 East")!;
    expect(p.words).toEqual({ f0: { FCU: "Fan coil" }, f2: { E: "East" }, end: { TT: "supply air temperature" } });
    const w = workOut(p, "FCU-02-S-09A-TT");
    // Asked with nothing guessed since v0.9 E613 (no compass table).
    expect(w.text).toBe("Fan coil 09A supply air temperature, level 2 S?");
    expect(w.gaps).toEqual([expect.objectContaining({ gap: "new", code: "S", place: "f2" })]);
  });
  test("words whose initials spell it: SF is Supply fan", () => {
    expect(learnPattern("AHU-01-SF", "Supply fan")!.words).toEqual({ end: { SF: "Supply fan" } });
  });
  test("nothing linked, no pattern", () => {
    expect(learnPattern("B3-36", "Temperature sensor")).toBeUndefined();
  });
  test("a tag short of a part leaves its gap blank, marked", () => {
    const p = learnPattern("FCU-04-N-02-TT", "FCU Supply Air Temperature, Level 04, North, Unit 02")!;
    const w = workOut(p, "FCU-04-02-TT");
    expect(w.text).toBe("FCU Supply Air Temperature, Level 04, Unit 02");
    expect(w.gaps).toEqual([expect.objectContaining({ gap: "missing", place: "f2" })]);
  });
});

describe("v0.9 E296: descriptions that follow their tag", () => {
  // Its pattern taught from its description when it's asked for since v0.9 E628 (the first one typed taught it by itself
  // before): set here as teaching it does.
  const start = () => {
    const p = newProject("t");
    const a = addPlant(p, "FCU-04-N-02-TT", "FCU Supply Air Temperature, Level 04, North, Unit 02");
    p.tagPatterns = { [FCU]: learnPattern(a.tag, a.description)! };
    return { p, a };
  };
  // Grey till they were kept before v0.9 E619 (ruled 28 Dec 2026, 23:58): inferred, they're set as they read.
  test("FCU-04-N-02-TT described once, thirteen copies described by themselves, inferred and set as they read", () => {
    const { p, a } = start();
    expect(p.tagPatterns?.[FCU]).toBeDefined();
    expect(a.descByTag).toBeUndefined();
    const r = duplicatePlant(p, [a.id], 13);
    expect(r.plant).toHaveLength(13);
    expect(r.plant.map((x) => x.description)).toEqual(r.plant.map((x) => `FCU Supply Air Temperature, Level 04, North, Unit ${x.tag.split("-")[3]}`));
    expect(r.plant.every((x) => x.descByTag === "worked")).toBe(true);
  });
  test("a copy with no pattern for its shape keeps the description as typed", () => {
    const p = newProject("t");
    const b = addPlant(p, "B3-36", "Temperature sensor");
    const r = duplicatePlant(p, [b.id], 2);
    expect(r.plant.map((x) => x.description)).toEqual(["Temperature sensor", "Temperature sensor"]);
    expect(r.plant.every((x) => !x.descByTag)).toBe(true);
  });
  test("FCU-04-S-09A-TT asks S? once (South? guessed before v0.9 E613); answered, it's known from then on", () => {
    const { p } = start();
    const s = addPlant(p, "FCU-04-S-09A-TT");
    expect(s.description).toBe("FCU Supply Air Temperature, Level 04, S?, Unit 09A");
    teachWord(p, FCU, "f2", "S", "South");
    expect(s.description).toBe("FCU Supply Air Temperature, Level 04, South, Unit 09A");
    expect(describedByTag(p, "FCU-04-S-10-TT")).toBe("FCU Supply Air Temperature, Level 04, South, Unit 10");
  });
  test("renaming a tag fills its description again; one typed is left alone", () => {
    const { p, a } = start();
    const c = addPlant(p, "FCU-04-N-05-TT");
    expect(c.descByTag).toBe("worked");
    updatePlant(p, c.id, { tag: "FCU-04-N-06-TT" });
    expect(c.description).toBe("FCU Supply Air Temperature, Level 04, North, Unit 06");
    updatePlant(p, c.id, { description: "My own words" });
    expect(c.descByTag).toBeUndefined();
    updatePlant(p, c.id, { tag: "FCU-04-N-07-TT" });
    expect(c.description).toBe("My own words");
    // The first description typed is the teacher's: typed again, the pattern isn't learnt again.
    updatePlant(p, a.id, { description: "Something else, 02" });
    expect(workOut(p.tagPatterns![FCU]!, "FCU-04-N-09-TT").text).toBe("FCU Supply Air Temperature, Level 04, North, Unit 09");
  });
  test("changing the pattern updates every description it made, never one typed; Fill them from it", () => {
    const { p, a } = start();
    const c = addPlant(p, "FCU-04-N-05-TT");
    const typed = addPlant(p, "FCU-04-N-06-TT", "Hand typed");
    // Its words between the links: Supply Air is TT's own since v0.9 E597, so Level is edited.
    const seg = p.tagPatterns![FCU]!.segs.findIndex((s) => "t" in s && s.t.includes("Level"));
    expect(p.tagPatterns![FCU]!.segs[seg]).toEqual({ t: ", Level " });
    editPattern(p, FCU, { [seg]: ", Floor " });
    expect(c.description).toBe("FCU Supply Air Temperature, Floor 04, North, Unit 05");
    expect(typed.description).toBe("Hand typed");
    expect(a.description).toBe("FCU Supply Air Temperature, Level 04, North, Unit 02");
    expect(notFollowing(p, FCU).map((x) => x.tag)).toEqual(["FCU-04-N-02-TT", "FCU-04-N-06-TT"]);
    expect(fillFromPattern(p, FCU)).toBe(2);
    expect(typed.description).toBe("FCU Supply Air Temperature, Floor 04, North, Unit 06");
  });
  test("a link switched: by its meaning, by its value, unlinked", () => {
    const { p } = start();
    const c = addPlant(p, "FCU-04-N-05-TT");
    const fcu = p.tagPatterns![FCU]!.segs.findIndex((s) => !("t" in s) && s.place === "f0");
    relink(p, c.id, fcu, "meaning");
    expect(p.tagPatterns![FCU]!.words.f0).toEqual({ FCU: "FCU" });
    const unit = p.tagPatterns![FCU]!.segs.findIndex((s) => !("t" in s) && s.place === "unit");
    relink(p, c.id, unit, "unlink");
    // Its unit read no more, its tags fall outside it since v0.9 E630: c keeps its words as its own, and a new one isn't
    // worked out from it.
    expect(c.description).toBe("FCU Supply Air Temperature, Level 04, North, Unit 05");
    expect(c.descByTag).toBeUndefined();
    expect(addPlant(p, "FCU-04-N-08-TT").description).toBe("");
    refollow(p, FCU);
  });
  test("import: a row with no description takes the pattern's; one with a description keeps the file's", () => {
    const { p } = start();
    const rows = reviewRows(p, [
      { line: 2, cells: { tag: "FCU-04-N-11-TT", point: "Value", form: "analogue output", type: "AI" } },
      { line: 3, cells: { tag: "FCU-04-N-12-TT", description: "From the file", point: "Value", form: "analogue output", type: "AI" } },
    ]);
    applyReview(p, rows, (r) => decisionOf(r, {}));
    const by = (t: string) => p.plant.find((x) => x.tag === t)!;
    expect(by("FCU-04-N-11-TT").description).toBe("FCU Supply Air Temperature, Level 04, North, Unit 11");
    expect(by("FCU-04-N-11-TT").descByTag).toBe("worked");
    expect(by("FCU-04-N-12-TT").description).toBe("From the file");
  });
  test("the pattern and what follows it are saved with the project and read back", () => {
    const { p } = start();
    addPlant(p, "FCU-04-N-05-TT");
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.tagPatterns).toEqual(p.tagPatterns);
    expect(back.plant.find((x) => x.tag === "FCU-04-N-05-TT")!.descByTag).toBe("worked");
  });
});
