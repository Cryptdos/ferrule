import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addPlant } from "./ops";
import { descGaps, savePattern, shapeKey, teachFrom } from "./descfromtag";

// v0.9 E621 (ruled 28 Dec 2026, 23:58, as on the board): a part's other codes set up front, in the pattern's editor: new
// codes with their words, the codes found on its tags given theirs, codes taken off by their ✕ or their words emptied
// (never one on the tag that taught it, nor its family's); saved, every description of its shape follows.
const fcus = () => {
  const p = newProject("t");
  const a = addPlant(p, "FCU-04-N-001-SA-TT", "FCU Level 04 North 001 - Supply Air Temperature");
  const s3 = addPlant(p, "FCU-04-S-003-SA-TT");
  const e5 = addPlant(p, "FCU-05-E-001-SA-TT");
  return { p, a, s3, e5, key: shapeKey(a.tag)! };
};

describe("v0.9 E621: a part's codes set up front", () => {
  test("S South and E East given in its review: read without asking once it's saved", () => {
    const { p, a, s3, e5, key } = fcus();
    teachFrom(p, a.id);
    savePattern(p, key, { add: [{ place: "f2", code: "S", words: "South" }, { place: "f2", code: "e", words: "East" }] });
    expect(s3.description).toBe("FCU Level 04 South 003 - Supply Air Temperature");
    expect(e5.description).toBe("FCU Level 05 East 001 - Supply Air Temperature");
    expect(descGaps(p, s3)).toEqual([]);
  });
  test("taken off by its ✕, or its words emptied: a tag with it asks what it is again", () => {
    const { p, a, s3, key } = fcus();
    teachFrom(p, a.id);
    savePattern(p, key, { add: [{ place: "f2", code: "S", words: "South" }] });
    savePattern(p, key, { drop: ["f2|S"] });
    expect(descGaps(p, s3)).toEqual(["S is new here: to answer"]);
    savePattern(p, key, { add: [{ place: "f2", code: "S", words: "South" }] });
    savePattern(p, key, { codes: { "f2|S": "  " } });
    expect(p.tagPatterns![key]!.words.f2).toEqual({ N: "North" });
  });
  test("one on the tag that taught it stays, its description saying it", () => {
    const { p, a, key } = fcus();
    teachFrom(p, a.id);
    savePattern(p, key, { drop: ["f2|N", "end|TT"], codes: { "end2|SA": "" } });
    expect(p.tagPatterns![key]!.words).toMatchObject({ f2: { N: "North" }, end2: { SA: "Supply Air" }, end: { TT: "Temperature" } });
  });
});

describe("v0.9 E621: the codes grid on the step", () => {
  const step = require("node:fs").readFileSync(require("node:path").join(import.meta.dir, "..", "web", "components", "DescFromTag.svelte"), "utf8") as string;
  test("laid out as the property grid's rows, folded to start, Expand all and Collapse all over them", () => {
    expect(step).toContain('<div class="pg" role="grid" aria-label="Its parts\' codes">');
    expect(step).toContain('<div class="pghead"><span class="pgtitle">Codes</span><FoldAllButton compact');
    expect(step).toContain("const folded = (place: string) => !openCodes[place];");
    expect(step).toContain('<span class="cnote">{catCount(p, c.place, c.codes, editingIt)}</span>');
  });
  test("in the editor: ✕ never tabbed to, ↺ putting it back, the teacher's code staying", () => {
    expect(step).toContain('<button class="pgx" tabindex="-1" title="Take {code} off: once saved, a tag with it asks what it is again"');
    expect(step).toContain('<button class="pgx" tabindex="-1" title="Put {code} back"');
    expect(step).toContain('<button class="pgx" tabindex="-1" disabled title="{code} is on the tag that taught it: its description says it"');
  });
  test("the codes found on its tags, dashed with how many, and a new code at the foot, no +", () => {
    expect(step).toContain('<span class="chip found {colourOf(c.place)}" title={asIs(p, c.place) ? `${code}: on ${n} of its tags, read as it is` : `${code}: on ${n} of its tags, not read by it yet`}>{code}</span><span class="cnt"');
    expect(step).toContain('<input class="ncode {colourOf(c.place)}" use:fit data-ncode="{c.place}|{k}"');
    expect(step).not.toContain(">+</button>");
    expect(step).toContain("savePattern(p, key!, { text, codes, add, drop });");
  });
  test("a part's chip on its tag, clicked, opens its category at its first code waiting", () => {
    expect(step).toContain('<button class="chip chipbtn {colourOf(p.place)}" title="{placeWords(p.place)}: {p.text}. Click to set its other codes" onclick={() => openPart(p.place)}>');
    expect(step).toContain("const found = [...document.querySelectorAll<HTMLInputElement>(`.dft [data-found^=\"${place}|\"]`)].find((x) => !x.value.trim());");
  });
});
