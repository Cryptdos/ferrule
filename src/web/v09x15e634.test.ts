import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// v0.9 E634 (ruled 28 Dec 2026, 23:58, as on the board): new words set on the plant that teaches its pattern are held in
// its box and asked about under it: *It teaches pattern FCU-·-·-…, 47 following it: what of its new words?*: ***Teach the
// pattern from these words →*** (read again, to review, E623), *Keep them as its own* (the pattern stays, and it no longer
// teaches), or *Cancel* (its words as they were; Esc too). Its words emptied aren't taken.
const step = readFileSync(join(import.meta.dir, "components", "DescFromTag.svelte"), "utf8");

describe("v0.9 E634: the teacher's new words asked about", () => {
  test("held, not set: on the plant that teaches, new words wait in the box", () => {
    expect(step).toMatch(/if \(teacherHere && words !== plant\.description\) \{[\s\S]*?pending = words;\s*typing = true;\s*return;/);
    expect(step).toContain("value={pending ?? plant.description}");
  });
  test("emptied, they're not taken: it teaches, so they stay", () => {
    expect(step).toContain('"It teaches its pattern, so its words stay: teach the pattern from another description, or forget it, to change that"');
  });
  test("the choice: teach the pattern from them, keep them as its own, or cancel", () => {
    expect(step).toContain("It teaches pattern {shapeName(key)}{n ? `, ${n} following it` : \"\"}: what of its new words?");
    expect(step).toContain("onclick={pendTeach}");
    expect(step).toContain(">Teach the pattern from these words →</button>");
    expect(step).toContain(">Keep them as its own</button>");
    expect(step).toContain('title="Back to its words as they were (Esc)">Cancel</button>');
    expect(step).toMatch(/function pendTeach\(\) \{[\s\S]*?updatePlant\(p, plant\.id, \{ description: words \}\);\s*teachFrom\(p, plant\.id\);/);
  });
});
