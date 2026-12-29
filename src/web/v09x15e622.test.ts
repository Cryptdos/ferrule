import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject } from "../core/model";
import { addPlant } from "../core/ops";
import { shapeKey, teachFrom } from "../core/descfromtag";
import { reviewFillable } from "./descstep";

// v0.9 E622 (ruled 28 Dec 2026, 23:58, as on the board), the step's part (2 of 2): the line under its pattern counts the
// manual ones alone, never the plant that teaches it (*2 plant of this shape are manual, typed apart from it: infer them
// from it instead?*); a reading's footnote says what Fill will have to do once it's saved.
const step = readFileSync(join(import.meta.dir, "components", "DescFromTag.svelte"), "utf8");

describe("v0.9 E622: Fill's line and a reading's footnote", () => {
  test("a reading counts the manual ones Fill can take once it's saved", () => {
    const p = newProject("t");
    const a = addPlant(p, "FCU-04-N-001-SA-TT", "FCU Level 04 North 001 - Supply Air Temperature");
    addPlant(p, "FCU-04-N-002-SA-TT", "Typed words");
    addPlant(p, "FCU-04-N-003-SA-TT");
    const key = shapeKey(a.tag)!;
    teachFrom(p, a.id);
    expect(reviewFillable(p, key)).toBe(1);
  });
  test("the line counts the manual ones alone, never the teacher, none outside", () => {
    expect(step).toContain("notFollowing(editor.project, key).filter((x) => !!x.description && x.id !== pattern.from && fits(pattern, x.tag) && (x.id !== plant.id || !linked))");
    expect(step).toContain('manual, typed apart from it: infer {others.length === 1 ? "it" : "them"} from it instead?');
    expect(step).toContain("{typed ? ` ${typed} manual one${typed === 1 ? \"\" : \"s\"} can be filled from it once it's saved.` : \"\"}");
    expect(step).not.toContain("grey till each is kept");
  });
});
