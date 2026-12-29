import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject } from "../core/model";
import { addPlant, updatePlant } from "../core/ops";
import { savePattern, shapeKey, teachFrom } from "../core/descfromtag";
import { reviewOutside, stepHint, unreadOf } from "./descstep";

// v0.9 E630 (ruled 28 Dec 2026, 23:58, as on the board), the step's part (2 of 2): a plant whose tag falls outside its
// pattern says why on its step, the part named and dashed, with no pattern card and no *Follow it again*; its eraser
// empties it; a reading's footnote counts those outside it.
const step = readFileSync(join(import.meta.dir, "components", "DescFromTag.svelte"), "utf8");

describe("v0.9 E630: outside its pattern, on the step", () => {
  test("its hint, the part its pattern doesn't read, and a reading's count of those outside it", () => {
    const p = newProject("t");
    const a = addPlant(p, "FCU-04-N-001-SA-TT", "FCU Level 04 North 001 - Supply Air Temperature");
    const b = addPlant(p, "FCU-04-N-002-CHW-VLV-POS");
    const key = shapeKey(a.tag)!;
    teachFrom(p, a.id);
    expect(reviewOutside(p, key)).toBe(1);
    savePattern(p, key);
    updatePlant(p, b.id, { description: "Chilled water valve position" });
    expect(stepHint(p, b)).toBe("its tag falls outside its pattern: typed, it's yours");
    expect(unreadOf(p.tagPatterns![key], b.tag).map((x) => x.text)).toEqual(["CHW"]);
  });
  test("the line saying why, its part dashed, teaching from its words offered", () => {
    expect(step).toContain("{:else if outside && !mine && pattern && key}");
    expect(step).toContain("Its tag falls outside pattern {shapeName(key)}: the pattern doesn't read");
    expect(step).toContain('<span class="chip unread {colourOf(x.place)}">{x.text}</span>');
    expect(step).toContain(', so it isn\'t inferred from it{plant.description ? "" : ": type its description"}.');
  });
  test("no pattern card, its eraser emptying it, the footnote counting those outside", () => {
    expect(step).toContain("{:else if pattern && key && !ownWords && !outside}");
    expect(step).toContain("\"Clear its description: its tag falls outside its pattern, so it's left empty\"");
    expect(step).toContain('{out ? ` ${out} fall${out === 1 ? "s" : ""} outside it.` : ""}');
  });
});
