import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject } from "../core/model";
import { addPlant } from "../core/ops";
import { savePattern, shapeKey, tagParts, teachFrom } from "../core/descfromtag";
import { partColours } from "./descstep";

// v0.9 E615 (ruled 28 Dec 2026, 23:58, as on the board): each part keeps its colour across every tag of its pattern, by its
// place in the pattern; a tag whose shape has no pattern colours by its own parts, as before.
const step = readFileSync(join(import.meta.dir, "components", "DescFromTag.svelte"), "utf8");

describe("v0.9 E615: a part's colour by its place in its pattern", () => {
  test("TT alone and TT after SA, the same colour; FCU, the level and the unit too", () => {
    const p = newProject("t");
    const a = addPlant(p, "FCU-04-N-001-SA-TT", "FCU Level 04 North 001 - Supply Air Temperature");
    const key = shapeKey(a.tag)!;
    teachFrom(p, a.id);
    savePattern(p, key);
    const pat = p.tagPatterns![key];
    const full = partColours([pat], tagParts(a.tag)!);
    const short = partColours([pat], tagParts("FCU-04-N-002-TT")!);
    for (const place of ["f0", "f1", "f2", "unit", "end"]) expect(short(place)).toBe(full(place));
    // By its own parts, TT would take the qualifier's colour.
    const own = partColours([], tagParts("FCU-04-N-002-TT")!);
    expect(own("end")).not.toBe(full("end"));
  });
  test("with no pattern, by its own parts", () => {
    const c = partColours([], tagParts("EF-04-N-001")!);
    expect(["f0", "f1", "f2", "unit"].map(c)).toEqual(["accent", "good", "violet", "warn"]);
  });
  test("the step colours by them, a part its tag hasn't drawn in its own colour", () => {
    expect(step).toContain("const colourOf = $derived(partColours([pattern], parts));");
    expect(step).toContain('<span class="gap missing {colourOf(pc.place)}"');
  });
});
