import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject } from "../core/model";
import { addPlant } from "../core/ops";
import { shapeKey, teachFrom } from "../core/descfromtag";
import { unreadWarning } from "./descstep";

// v0.9 E625 (ruled 28 Dec 2026, 23:58, as on the board): a pattern's review names the parts of its tag its description
// doesn't say, and what would then read the same; a tag's part its pattern doesn't read is a dashed chip on every
// plant's step, with why on hover. It never stops the save.
const step = readFileSync(join(import.meta.dir, "components", "DescFromTag.svelte"), "utf8");
const fcus = (description: string) => {
  const p = newProject("t");
  const own = addPlant(p, "FCU-04-N-001");
  const a = addPlant(p, "FCU-04-N-001-SA-TT", description);
  addPlant(p, "FCU-04-N-001-RA-TT");
  const key = shapeKey(a.tag)!;
  teachFrom(p, a.id);
  return { p, a, own, key };
};

describe("v0.9 E625: what a reading doesn't read", () => {
  // The RA-TT falls outside such a reading since v0.9 E630 (11:18, after E625's draft), so the FCU and the SA-TT read alike.
  test("FCU Level 04 North 001: SA and TT named, what falls outside it, the FCU and its sensor reading alike", () => {
    const { p, a, key } = fcus("FCU Level 04 North 001");
    const w = unreadWarning(p, key, a)!;
    expect(w.codes.map((x) => x.text)).toEqual(["SA", "TT"]);
    expect(w.lines[0]).toBe("Its tag's SA and TT aren't in its description, so its pattern doesn't read them.");
    expect(w.lines[1]).toBe("Saved as it is, the 1 FCU-·-·-… with them falls outside it, and isn't inferred from it.");
    expect(w.lines[2]).toBe("And FCU-04-N-001 and FCU-04-N-001-SA-TT would both read “FCU Level 04 North 001”.");
    expect(w.lines[w.lines.length - 1]).toBe("Type them into its description to read them, or leave them out.");
  });
  test("with - Supply Air Temperature: no warning", () => {
    const { p, a, key } = fcus("FCU Level 04 North 001 - Supply Air Temperature");
    expect(unreadWarning(p, key, a)).toBeUndefined();
  });
  test("the step: the warning in its review, and a part its pattern doesn't read dashed", () => {
    expect(step).toContain('<p class="warnline unreadline">{#each warn.codes as x (x.place)}<span class="chip unread {colourOf(x.place)}">');
    // Pressed as it's reviewed, it's left out of the pattern (v0.9 E753).
    expect(step).toContain('<button class="chip chipbtn unread {colourOf(p.place)}" title="{placeWords(p.place)}: nothing in its description says it. Type it in to have it read, or press to leave it out"');
    expect(step).toContain('<span class="chip unread {colourOf(p.place)}" title="{placeWords(p.place)}: {p.text}, not read by its pattern: nothing in its description says it');
  });
});
