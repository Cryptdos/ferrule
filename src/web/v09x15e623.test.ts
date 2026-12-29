import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject } from "../core/model";
import { addPlant } from "../core/ops";
import { savePattern, shapeKey, teachFrom } from "../core/descfromtag";
import { bandSaid, reviewInfers, stepHint } from "./descstep";

// v0.9 E623 (ruled 28 Dec 2026, 23:58, as on the board), the step's part (2 of 2): a pattern read from a description opens
// on its plant's step as its editor, amber, *Pattern FCU-·-·-… new, from its description: to review*, a (?) giving what
// to do; *Save* (and the save symbol in its head) sets it, a footnote counting what it infers; the eraser drops it, only
// on the plant it was read from; another plant of its shape says where it's being read.
const step = readFileSync(join(import.meta.dir, "components", "DescFromTag.svelte"), "utf8");
const fcus = () => {
  const p = newProject("t");
  const a = addPlant(p, "FCU-04-N-001-SA-TT", "FCU Level 04 North 001 - Supply Air Temperature");
  const b = addPlant(p, "FCU-04-N-002-SA-TT");
  const c = addPlant(p, "FCU-04-N-003-SA-TT", "Typed words");
  return { p, a, b, c, key: shapeKey(a.tag)! };
};

describe("v0.9 E623: a reading to review, on the step", () => {
  test("its plant's and its shape's words while it's to review", () => {
    const { p, a, b, key } = fcus();
    teachFrom(p, a.id);
    expect(stepHint(p, a)).toBe("its description taught a pattern: to review below");
    expect(bandSaid(p, a)).toBe("typed by you: a pattern's read from it, to review below");
    expect(stepHint(p, b)).toBe("its shape's pattern is to review");
    expect(bandSaid(p, b)).toBe("none yet: inferred once its pattern's saved");
    // Its footnote counts what it infers: the one with no description, never the one typed.
    expect(reviewInfers(p, key)).toBe(1);
    savePattern(p, key);
    expect(reviewInfers(p, key)).toBe(0);
  });
  test("an amber band, its editor open, its head's words and (?)", () => {
    expect(step).toContain('<section class="band b-pat toreview">');
    expect(step).toContain('{pattern ? "read again" : "new"}, from {#if mine}its description');
    expect(step).toContain(': to review</small><span class="pt-q" title={help} aria-label={help}>?</span>');
    expect(step).toContain("{@render editorBody(review)}");
  });
  test("Save, in its head and under it, with its footnote counting what it infers", () => {
    expect(step).toContain('aria-label="Save the pattern" onclick={save}><Icon name="saveAs" size={15} /></button>');
    expect(step).toContain('<div class="row"><button class="primary" title="Save the pattern" onclick={save}>Save</button></div>');
    // What else it does follows since v0.9 E630 and E622 (those outside it, the manual ones Fill can take).
    expect(step).toContain('<p class="footnote">{infers ? `${infers} other ${name} ${infers === 1 ? "is" : "are"} inferred from it.` : `No other ${name} to infer from it yet.`}');
    // Edit the pattern alike: Save, and what it does under it.
    expect(step).toContain('<p class="footnote">Every description it made changes with it.</p>');
  });
  test("dropped only on the plant it was read from, its eraser greyed elsewhere naming it", () => {
    expect(step).toContain("{#if mine || !reviewFrom}");
    expect(step).toContain('<button class="icon danger" disabled title="Drop it on {reviewFrom.tag}, the plant it was read from: it\'s reviewed from any plant, but dropped only there"');
  });
  test("another plant of its shape says where it's being read, and what saving it does to this one", () => {
    expect(step).toContain('{pattern ? "this one follows the pattern it has till it\'s saved" : plant.description ? "this one\'s typed, and stays as it is" : "this one\'s inferred from it once it\'s saved"}');
  });
  test("its links switched on the plant it was read from are the reading's", () => {
    expect(step).toContain("editor.apply((p) => (mine && key ? relinkReview(p, key, seg, to) : relink(p, plant.id, seg, to)));");
  });
});
