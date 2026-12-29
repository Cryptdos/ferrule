import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject } from "./model";
import { addPlant } from "./ops";
import { savePattern, shapeKey, teachFrom } from "./descfromtag";

// v0.9 E626 (ruled 28 Dec 2026, 23:58, as on the board): a pattern's spaces are implied, so a box in its editor holds its
// words alone, the spaces round them kept as they were when it's saved; a space alone between two parts is no box; a
// box emptied leaves one space. Each box as wide as its words, measured as it's drawn and growing as it's typed in.
const step = readFileSync(join(import.meta.dir, "..", "web", "components", "DescFromTag.svelte"), "utf8");
const taught = () => {
  const p = newProject("t");
  const a = addPlant(p, "FCU-04-N-001-SA-TT", "FCU Level 04 North 001 - Supply Air Temperature");
  const key = shapeKey(a.tag)!;
  teachFrom(p, a.id);
  savePattern(p, key);
  const segs = p.tagPatterns![key]!.segs;
  const at = (t: string) => segs.findIndex((s) => "t" in s && s.t === t);
  return { p, a, key, at };
};

describe("v0.9 E626: a pattern's words alone, its spaces implied", () => {
  test("Level retyped Lvl and - retyped /: FCU Lvl 04 North 001 / Supply Air Temperature", () => {
    const { p, a, key, at } = taught();
    savePattern(p, key, { text: { [at(" Level ")]: "Lvl", [at(" - ")]: "/" } });
    expect(a.description).toBe("FCU Lvl 04 North 001 / Supply Air Temperature");
  });
  test("a box emptied leaves one space, the parts either side apart", () => {
    const { p, a, key, at } = taught();
    savePattern(p, key, { text: { [at(" - ")]: "  " } });
    expect(a.description).toBe("FCU Level 04 North 001 Supply Air Temperature");
  });
  test("the editor: a box a run of words alone, none for a space alone, each as wide as its words", () => {
    expect(step).toContain('{#if "t" in s}{#if s.t.trim()}<input class="lit" use:fit value={edits[i] ?? s.t.trim()}');
    expect(step).toContain("const w = Math.ceil(fitter.measureText(box.value || box.placeholder || \"\").width);");
    expect(step).toContain('box.addEventListener("input", size);');
    expect(step).toMatch(/\.pedit \.lit \{[^}]*height: 22px;/);
  });
});
