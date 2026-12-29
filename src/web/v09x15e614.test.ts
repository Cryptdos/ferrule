import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject } from "../core/model";
import { addPlant } from "../core/ops";
import { descGaps, savePattern, shapeKey, teachFrom, teachWord } from "../core/descfromtag";
import { itemMarks } from "./pointstatus";
import { rowState } from "./descstep";

// v0.9 E614 (ruled 28 Dec 2026, 23:58, as on the board): an inferred description with a code still to answer isn't set;
// only a code counts (10:46 to 10:50): its step keeps its dot, its hover a line a code; its row in Equipment's list says
// *1 to set* in amber; the plant's mark counts its *Description*. A part its tag hasn't is its tag's shape: no gap, no
// line, nothing to keep. Not Check's: no finding.
const src = (f: string) => readFileSync(join(import.meta.dir, "components", f), "utf8");
const fcus = () => {
  const p = newProject("t");
  const a = addPlant(p, "FCU-04-N-001-SA-TT", "FCU Level 04 North 001 - Supply Air Temperature");
  const s3 = addPlant(p, "FCU-04-S-003-SA-TT");
  const own = addPlant(p, "FCU-04-N-006");
  const key = shapeKey(a.tag)!;
  teachFrom(p, a.id);
  savePattern(p, key);
  return { p, a, s3, own, key };
};

describe("v0.9 E614: only a code to answer is still to set", () => {
  test("a code to answer is to set, a line each; answered, it's set", () => {
    const { p, s3, key } = fcus();
    expect(descGaps(p, s3)).toEqual(["S is new here: to answer"]);
    expect(rowState(p, s3)).toMatchObject({ text: "1 to set", kind: "toset" });
    teachWord(p, key, "f2", "S", "South");
    expect(descGaps(p, s3)).toEqual([]);
    expect(rowState(p, s3)?.text).toBe("inferred");
  });
  test("a part its tag hasn't is nothing to set: it reads whole", () => {
    const { p, own } = fcus();
    expect(own.description).toBe("FCU Level 04 North 006");
    expect(descGaps(p, own)).toEqual([]);
  });
  test("the plant's mark counts its Description while a code's to answer", () => {
    const { p, s3, own } = fcus();
    expect(itemMarks(p, []).get(s3.id)?.said).toContain("Description");
    expect(itemMarks(p, []).get(own.id)).toBeUndefined();
  });
  test("the step: not set while a code's to answer, its dot naming each; no gap or line for a part its tag hasn't", () => {
    const setup = src("PlantSetUp.svelte");
    expect(setup).toContain('todo: !plant.description || descGaps(editor.project, plant).length > 0, todoSaid: descGaps(editor.project, plant).length ? ["Still to set:", ...descGaps(editor.project, plant)].join("\\n") : undefined');
    expect(src("Steps.svelte")).toContain('<span class="pt-dot warning" title={s.todoSaid ?? "Still to set"}></span>');
    const step = src("DescFromTag.svelte");
    expect(step).not.toContain("the gap is left blank for you to type");
    expect(step).not.toContain('<span class="gap missing');
  });
});
