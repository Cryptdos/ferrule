import { describe, expect, test } from "bun:test";
import { learnPattern, placeWords, tagParts, workOut } from "./descfromtag";
import { FORMAT_VERSION, newProject } from "./model";
import { parseProject } from "./validate";

// v0.9 E618 (ruled 28 Dec 2026, 23:58, as on the board): an ending of several parts is a part each, counted from its end
// (`end`, `end2` …), so TT alone lines up with SA-TT's. Found on 0.9.160: SA-TT was one ending, read as a whole or not.
describe("v0.9 E618: an ending's parts, each a part, counted from its end", () => {
  test("SA-TT: SA its qualifier (end2), TT its ending (end); TT alone its ending too", () => {
    expect(tagParts("FCU-04-N-001-SA-TT")).toEqual([
      { place: "f0", text: "FCU" },
      { place: "f1", text: "04" },
      { place: "f2", text: "N" },
      { place: "unit", text: "001" },
      { place: "end2", text: "SA" },
      { place: "end", text: "TT" },
    ]);
    expect(tagParts("FCU-04-N-001-TT")!.at(-1)).toEqual({ place: "end", text: "TT" });
    expect(tagParts("FCU-02-E-007-CHW-VLV-POS")!.slice(-3).map((p) => p.place)).toEqual(["end3", "end2", "end"]);
  });
  test("named so: its qualifier, its qualifier 2", () => {
    expect(placeWords("end")).toBe("its ending");
    expect(placeWords("end2")).toBe("its qualifier");
    expect(placeWords("end3")).toBe("its qualifier 2");
  });
  test("SA and TT read by their meanings, each by its place", () => {
    const p = learnPattern("FCU-04-N-001-SA-TT", "FCU Level 04 North 001 - Supply Air Temperature")!;
    expect(p.words.end2).toEqual({ SA: "Supply Air" });
    expect(Object.keys(p.words.end ?? {})).toEqual(["TT"]);
    expect(workOut(p, "FCU-04-N-002-SA-TT").text).toContain("Supply Air");
  });
  test("a file keeps an ending's parts' places (the format moves: 136)", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(136);
    const p = newProject("t");
    p.tagPatterns = { "FCU…": { segs: [{ place: "end2", by: "meaning" }, { t: " " }, { place: "end", by: "meaning" }], words: { end2: { SA: "Supply Air" }, end: { TT: "Temperature" } } } };
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.tagPatterns?.["FCU…"]?.segs).toEqual([{ place: "end2", by: "meaning" }, { t: " " }, { place: "end", by: "meaning" }]);
  });
});
