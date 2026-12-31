/** E722: a part that's letters and a number (*S1*) read as two: *Stage 1*, *Stage 2*, with *S* answered once. */
import { describe, expect, test } from "bun:test";
import { descGaps, fits, learnPattern, partsFor, relink, relinkReview, savePattern, shapeKey, teachFrom, teachWord, workOut } from "./descfromtag";
import { newProject, type PlantItem, type Project } from "./model";
import { parseProject } from "./validate";

const plant = (id: string, tag: string, description = ""): PlantItem => ({ id, tag, description, info: "", terminals: [], points: [] }) as unknown as PlantItem;
const proj = (...it: PlantItem[]): Project => ({ ...newProject("t"), plant: it }) as Project;
const words = (p: Project, id: string) => p.plant.find((x) => x.id === id)!.description;

describe("E722 a part's letters and its number", () => {
  test("typed as Stage 1, S1 is read as two, and S2 reads Stage 2 with nothing asked", () => {
    const p = learnPattern("FAI-02-S1", "Fire alarm interface (by others), Level 02 - Stage 1")!;
    expect(workOut(p, "FAI-02-S1").text).toBe("Fire alarm interface (by others), Level 02 - Stage 1");
    expect(workOut(p, "FAI-03-S2").text).toBe("Fire alarm interface (by others), Level 03 - Stage 2");
    expect(partsFor(p, "FAI-02-S1").map((x) => `${x.place}=${x.text}`)).toEqual(["f0=FAI", "unit=02", "end.a=S", "end.n=1"]);
  });
  test("a tag with no ending reads whole without it, and other letters are asked, never guessed", () => {
    const p = learnPattern("FAI-02-S1", "Fire alarm interface (by others), Level 02 - Stage 1")!;
    expect(workOut(p, "FAI-02").text).toBe("Fire alarm interface (by others), Level 02");
    expect(workOut(p, "FAI-02-Z3").gaps.map((g) => g.code)).toEqual(["Z"]);
    expect(fits(p, "FAI-02-Z3") && fits(p, "FAI-02")).toBe(true);
  });
  test("typed as S1 it's one, by its value, and taken apart by hand: S asked once, then all read", () => {
    const pr = proj(plant("a", "FAI-02-S1", "Fire alarm interface (by others), Level 02 - S1"), plant("b", "FAI-02-S2"));
    teachFrom(pr, "a");
    const k = shapeKey("FAI-02-S1")!;
    savePattern(pr, k);
    expect(words(pr, "b")).toBe("Fire alarm interface (by others), Level 02 - S2");
    const seg = pr.tagPatterns![k]!.segs.findIndex((s) => !("t" in s) && s.place === "end");
    relink(pr, "a", seg, "apart");
    expect(descGaps(pr, pr.plant[1]!)).toEqual(["S is new here: to answer"]);
    teachWord(pr, k, "end.a", "S", "Stage");
    expect(words(pr, "b")).toBe("Fire alarm interface (by others), Level 02 - Stage 2");
    // And back as one.
    relink(pr, "a", pr.tagPatterns![k]!.segs.findIndex((s) => !("t" in s) && s.place === "end.n"), "whole");
    expect(words(pr, "b")).toBe("Fire alarm interface (by others), Level 02 - S2");
  });
  test("read by its meaning as Stage 1, taken apart its letters keep Stage", () => {
    const pr = proj(plant("a", "FAI-02-S1", "Fire alarm interface, Level 02 - S1"), plant("b", "FAI-02-S2"));
    teachFrom(pr, "a");
    const k = shapeKey("FAI-02-S1")!;
    const at = () => pr.tagReview![k]!.segs.findIndex((s) => !("t" in s) && s.place.startsWith("end"));
    relinkReview(pr, k, at(), "meaning");
    pr.tagReview![k]!.words.end = { S1: "Stage 1" };
    relinkReview(pr, k, at(), "apart");
    savePattern(pr, k);
    expect(words(pr, "a")).toBe("Fire alarm interface, Level 02 - Stage 1");
    expect(words(pr, "b")).toBe("Fire alarm interface, Level 02 - Stage 2");
  });
  test("a family's part too: L02 reads Level 2, and AHU1 Air handling unit 1", () => {
    const p = learnPattern("FCU-L02-N-001", "Fan coil Level 2 North 001")!;
    expect(workOut(p, "FCU-L03-N-004").text).toBe("Fan coil Level 3 North 004");
    const q = learnPattern("AHU1-SF-01", "Air handling unit 1 supply fan 01")!;
    expect(workOut(q, "AHU1-SF-02").text).toBe("Air handling unit 1 supply fan 02");
  });
  test("a unit with letters after it stays one: 08A is 08A", () => {
    const p = learnPattern("FCU-02-N-08A-TT", "Fan coil Level 02 North 08A - Temperature")!;
    expect(workOut(p, "FCU-02-N-09-TT").text).toBe("Fan coil Level 02 North 09 - Temperature");
    expect(partsFor(p, "FCU-02-N-08A-TT").some((x) => x.place.includes("."))).toBe(false);
  });
  test("kept in the file", () => {
    const pr = proj(plant("a", "FAI-02-S1", "Fire alarm interface, Level 02 - Stage 1"));
    teachFrom(pr, "a");
    savePattern(pr, shapeKey("FAI-02-S1")!);
    const back = parseProject(JSON.parse(JSON.stringify(pr)));
    expect(workOut(back.tagPatterns![shapeKey("FAI-02-S1")!]!, "FAI-02-S7").text).toBe("Fire alarm interface, Level 02 - Stage 7");
  });
});
