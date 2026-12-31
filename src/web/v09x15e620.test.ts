import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject } from "../core/model";
import { addPlant, updatePlant } from "../core/ops";
import { descState, savePattern, shapeKey, teachFrom } from "../core/descfromtag";
import { rowState, stepHint } from "./descstep";

// v0.9 E620 (ruled 28 Dec 2026, 23:58, as on the board), the step's and the list's part (2 of 2): a description worked out
// from its pattern is *inferred* in the interface; the plant that taught it *teaches*, in the AO badge's colours; one
// typed apart from it *manual*, in plain ink; its state right of its words in Equipment's list.
const src = (f: string) => readFileSync(join(import.meta.dir, "components", f), "utf8");
const fcus = () => {
  const p = newProject("t");
  const a = addPlant(p, "FCU-04-N-001-SA-TT", "FCU Level 04 North 001 - Supply Air Temperature");
  const b = addPlant(p, "FCU-04-N-002-SA-TT");
  const one = addPlant(p, "PSU-01", "24 V DC power supply");
  return { p, a, b, one, key: shapeKey(a.tag)! };
};

describe("v0.9 E620: what a description is, said", () => {
  test("teaches, inferred, manual, to review, none", () => {
    const { p, a, b, one, key } = fcus();
    expect(descState(p, a)).toBe("manual");
    teachFrom(p, a.id);
    expect(descState(p, a)).toBe("to review");
    expect(descState(p, b)).toBe("none");
    savePattern(p, key);
    expect(descState(p, a)).toBe("teaches");
    expect(descState(p, b)).toBe("inferred");
    expect(descState(p, one)).toBe("manual");
    updatePlant(p, b.id, { description: "Its own words" });
    expect(descState(p, b)).toBe("manual");
  });
  test("its row says it only where its shape has a pattern or a reading to review", () => {
    const { p, a, b, one, key } = fcus();
    expect(rowState(p, a)).toBeUndefined();
    teachFrom(p, a.id);
    expect(rowState(p, a)?.text).toBe("to review");
    savePattern(p, key);
    expect(rowState(p, a)).toMatchObject({ text: "teaches", kind: "teaches" });
    expect(rowState(p, b)).toMatchObject({ text: "inferred", kind: "inferred" });
    // A one-off, its shape with no pattern: its words alone, as before.
    expect(rowState(p, one)).toBeUndefined();
  });
  test("the step's hint by what its description is", () => {
    const { p, a, b, key } = fcus();
    teachFrom(p, a.id);
    savePattern(p, key);
    expect(stepHint(p, a)).toBe("its description taught its pattern");
    expect(stepHint(p, b)).toBe("inferred from its pattern; typed, it's yours");
    updatePlant(p, b.id, { description: "Its own words" });
    expect(stepHint(p, b)).toBe("typed: its pattern leaves it alone");
  });
  test("its Description cell has the state right of its words (v0.9 E705: the list's before), pressed for its patterns (E706)", () => {
    const grid = src("DataGrid.svelte");
    expect(src("PlantGrid.svelte")).toContain("const st = r.first ? rowState(editor.project, plantOf(r.plant)!) : undefined;");
    expect(src("PlantGrid.svelte")).toContain("onpill={(row) => onpattern?.(prow(row).plant)}");
    expect(grid).toContain('class="dpill {cell.pill.kind}"');
    expect(grid).toMatch(/\.dpill\.teaches \{\s*color: var\(--violet\);/);
    expect(grid).toMatch(/\.dpill\.inferred \{\s*color: var\(--good\);/);
    expect(src("RowSetUp.svelte")).toContain("stepHint(editor.project, plant)");
    // *Worked out* is gone from the interface's words.
    for (const f of ["PlantGrid.svelte", "DescFromTag.svelte", "RowSetUp.svelte"]) expect(src(f)).not.toMatch(/[Ww]orked out from its tag[,;:]/);
  });
});
