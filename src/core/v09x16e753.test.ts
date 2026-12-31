/** v0.9 E753 and E754 (ruled 30 Dec 2026, 14:43 and 14:45): a part left out of a pattern, and an ending it hasn't got. */
import { describe, expect, test } from "bun:test";
import { newProject, type Project } from "./model";
import { addPlant, updatePlant } from "./ops";
import { addEndings, descState, dropReview, fits, followAgain, leaveOut, leftOut, newEndings, patternWith, broughtIn, readAgain, savePattern, shapeKey, teachFrom, unreadParts, workOut } from "./descfromtag";
import { sameNow, unreadWarning } from "../web/descstep";
import { parseProject } from "./validate";

const add = (p: Project, tag: string, d = "") => addPlant(p, tag, d);
const said = (p: Project) => p.plant.map((x) => `${x.tag}: ${x.description}`);

describe("E753: a part left out", () => {
  function valves() {
    const p = newProject("t");
    const a = add(p, "FCU-MV-CHW", "FCU Mechanical Valve Actuator - CHW");
    const b = add(p, "FCU-MV-LTHW");
    teachFrom(p, a.id);
    return { p, a, b, key: shapeKey(a.tag)! };
  }
  test("its words and the dash that joined them go; any code there fits, and both read the same", () => {
    const { p, a, key } = valves();
    leaveOut(p, key, "end");
    const rv = p.tagReview![key]!;
    expect(rv.skip).toEqual(["end"]);
    expect(unreadParts(rv, a.tag)).toEqual([]);
    expect(leftOut(rv, a.tag).map((x) => x.text)).toEqual(["CHW"]);
    expect(fits(rv, "FCU-MV-LTHW")).toBe(true);
    // Said before it's saved: nothing's unread, but two would read alike.
    expect(unreadWarning(p, key, a)).toEqual({ codes: [], lines: ["Saved as it is, FCU-MV-CHW and FCU-MV-LTHW would both read “FCU Mechanical Valve Actuator”."] });
    savePattern(p, key);
    expect(said(p)).toEqual(["FCU-MV-CHW: FCU Mechanical Valve Actuator", "FCU-MV-LTHW: FCU Mechanical Valve Actuator"]);
    expect(sameNow(p, key)[0]![1]).toHaveLength(2);
    expect(parseProject(JSON.parse(JSON.stringify(p))).tagPatterns![key]!.skip).toEqual(["end"]);
  });
  test("one in the middle, and one at the start of what's said", () => {
    const { p, a, key } = valves();
    leaveOut(p, key, "f1");
    expect(workOut(p.tagReview![key]!, a.tag).text).toBe("FCU Actuator - CHW");
    dropReview(p, key);
    updatePlant(p, a.id, { description: "CHW, Mechanical Valve" });
    teachFrom(p, a.id);
    // Its family's first part is its shape's: not said, it keeps no tag out.
    expect(unreadParts(p.tagReview![key]!, a.tag)).toEqual([]);
    leaveOut(p, key, "end");
    expect(workOut(p.tagReview![key]!, a.tag).text).toBe("Mechanical Valve");
    expect(() => leaveOut(p, key, "f1")).toThrow("nothing to follow");
    expect(() => leaveOut(p, key, "f0")).toThrow("every tag of it has it");
  });
  test("typed again it stays left out, till the words say it; read again, it's to review and nothing's changed", () => {
    const { p, a, key } = valves();
    leaveOut(p, key, "end");
    updatePlant(p, a.id, { description: "FCU Mechanical Valve" });
    expect(p.tagReview![key]!.skip).toEqual(["end"]);
    updatePlant(p, a.id, { description: "FCU Mechanical Valve, CHW" });
    expect(p.tagReview![key]!.skip).toBeUndefined();
    leaveOut(p, key, "end");
    savePattern(p, key);
    readAgain(p, key, "end");
    expect(p.tagPatterns![key]!.skip).toEqual(["end"]);
    expect(p.tagReview![key]!.skip).toBeUndefined();
    expect(unreadParts(p.tagReview![key]!, a.tag).map((x) => x.text)).toEqual(["CHW"]);
    expect(said(p)).toEqual(["FCU-MV-CHW: FCU Mechanical Valve", "FCU-MV-LTHW: FCU Mechanical Valve"]);
  });
  test("left out of a pattern that's set, what follows it is said without it, its teacher too", () => {
    const { p, a, b, key } = valves();
    savePattern(p, key);
    expect(b.description).toBe("FCU Mechanical Valve Actuator - LTHW");
    leaveOut(p, key, "end");
    expect([a.description, b.description]).toEqual(["FCU Mechanical Valve Actuator", "FCU Mechanical Valve Actuator"]);
    expect([descState(p, a), descState(p, b)]).toEqual(["teaches", "inferred"]);
  });
});

describe("E754: an ending its pattern hasn't got", () => {
  function floor() {
    const p = newProject("t");
    const t = add(p, "FCU-02-N-01-TT", "FCU, Level 02, North, 01 - Temperature");
    add(p, "FCU-02-N-02-TT");
    teachFrom(p, t.id);
    const key = shapeKey(t.tag)!;
    savePattern(p, key);
    p.tagPatterns![key]!.words.f2!.E = "East";
    const a = add(p, "FCU-02-E-02-MV-CHW", "FCU Mechanical Valve Actuator - CHW");
    const b = add(p, "FCU-02-E-02-MV-LTHW", "FCU Mechanical Valve Actuator - LTHW");
    return { p, t, a, b, key };
  }
  test("asked a code at a time, as their descriptions say them, those like it with it", () => {
    const { p, t, a } = floor();
    expect(newEndings(p, a)).toEqual([
      { place: "end2", code: "MV", words: "Mechanical Valve Actuator -", n: 2 },
      { place: "end", code: "CHW", words: "CHW", n: 1 },
      { place: "end", code: "LTHW", words: "LTHW", n: 1 },
    ]);
    expect(newEndings(p, t)).toEqual([]);
  });
  test("added, the front's the same for all of them, and the ones it had read as they did", () => {
    const { p, a, key } = floor();
    const rows = newEndings(p, a);
    const next = patternWith(p, key, rows);
    expect(broughtIn(p, key, next).map((x) => workOut(next, x.tag).text)).toEqual(["FCU, Level 02, East, 02 - Mechanical Valve Actuator - CHW", "FCU, Level 02, East, 02 - Mechanical Valve Actuator - LTHW"]);
    expect(addEndings(p, key, rows)).toBe(2);
    expect(said(p)).toEqual([
      "FCU-02-N-01-TT: FCU, Level 02, North, 01 - Temperature",
      "FCU-02-N-02-TT: FCU, Level 02, North, 02 - Temperature",
      "FCU-02-E-02-MV-CHW: FCU, Level 02, East, 02 - Mechanical Valve Actuator - CHW",
      "FCU-02-E-02-MV-LTHW: FCU, Level 02, East, 02 - Mechanical Valve Actuator - LTHW",
    ]);
    expect(p.plant.map((x) => descState(p, x))).toEqual(["teaches", "inferred", "inferred", "inferred"]);
    // The next valve is asked nothing but what's new of it.
    const c = add(p, "FCU-02-N-02-MV-CHW");
    expect(c.description).toBe("FCU, Level 02, North, 02 - Mechanical Valve Actuator - CHW");
  });
  test("a pattern taught from the FCU's own tag takes an ending after a dash; one read as its tag has it keeps what it had", () => {
    const p = newProject("t");
    const f = add(p, "FCU-02-N-01", "FCU 02 North 01");
    teachFrom(p, f.id);
    const key = shapeKey(f.tag)!;
    savePattern(p, key);
    const v = add(p, "FCU-02-N-01-TT", "Temperature");
    expect(newEndings(p, v)).toEqual([{ place: "end", code: "TT", words: "Temperature", n: 1 }]);
    addEndings(p, key, newEndings(p, v));
    expect(said(p)).toEqual(["FCU-02-N-01: FCU 02 North 01", "FCU-02-N-01-TT: FCU 02 North 01 - Temperature"]);
    const q = newProject("t");
    const x = add(q, "AHU-01-CHW", "AHU 01 valve CHW");
    teachFrom(q, x.id);
    savePattern(q, shapeKey(x.tag)!);
    const y = add(q, "AHU-01-MV-LTHW", "Mixing");
    addEndings(q, shapeKey(x.tag)!, newEndings(q, y));
    expect(x.description).toBe("AHU 01 valve CHW");
    followAgain(q, y.id);
  });
  test("more than its ending not read, it's outside as before", () => {
    const { p } = floor();
    const x = add(p, "FCU-02-N-9-01-MV", "x");
    expect(newEndings(p, x)).toEqual([]);
  });
});

describe("E755: any part can have codes (ruled 14:51)", () => {
  test("taught again from the valve, the codes it knew are kept: the TTs read as they did, with no comma left over", () => {
    const p = newProject("t");
    const t = add(p, "FCU-02-N-01-TT", "FCU, Level 02, North, 01 - Temperature");
    const t2 = add(p, "FCU-02-N-02-TT");
    teachFrom(p, t.id);
    const key = shapeKey(t.tag)!;
    savePattern(p, key);
    const v = add(p, "FCU-02-N-02-MV-CHW", "FCU, Level 02, North, 02 - Mechanical Valve, CHW");
    add(p, "FCU-02-N-02-MV-LTHW");
    teachFrom(p, v.id);
    savePattern(p, key);
    updatePlant(p, t.id, { description: "" });
    expect(p.tagPatterns![key]!.words.end).toEqual({ TT: "Temperature" });
    expect(said(p)).toEqual([
      "FCU-02-N-01-TT: FCU, Level 02, North, 01 - Temperature",
      "FCU-02-N-02-TT: FCU, Level 02, North, 02 - Temperature",
      "FCU-02-N-02-MV-CHW: FCU, Level 02, North, 02 - Mechanical Valve, CHW",
      "FCU-02-N-02-MV-LTHW: FCU, Level 02, North, 02 - Mechanical Valve, LTHW",
    ]);
    void t2;
  });
  test("one read as its tag has it, given words for one of its codes; and a missing part takes the weaker joiner with it", () => {
    const p = newProject("t");
    const v = add(p, "FCU-02-N-02-MV-CHW", "FCU, Level 02, North, 02 - Mechanical Valve, CHW");
    const t = add(p, "FCU-02-N-02-TT");
    teachFrom(p, v.id);
    const key = shapeKey(v.tag)!;
    savePattern(p, key);
    expect(t.description).toBe("FCU, Level 02, North, 02 - TT");
    savePattern(p, key, { add: [{ place: "end", code: "TT", words: "Temperature" }] });
    expect([t.description, v.description]).toEqual(["FCU, Level 02, North, 02 - Temperature", "FCU, Level 02, North, 02 - Mechanical Valve, CHW"]);
    const w = (tag: string, segs: never) => workOut({ segs, words: {} }, tag).text;
    const [a, b, c] = [{ place: "f1", by: "value" }, { place: "f2", by: "value" }, { place: "unit", by: "value" }];
    expect(w("X-1-9", [a, { t: ", " }, b, { t: " - " }, c] as never)).toBe("1 - 9");
    expect(w("X-1-9", [a, { t: " " }, b, { t: ", " }, c] as never)).toBe("1, 9");
  });
});
