/** v0.8.x13 step 7: one picker for fields and characters beside every text that prints (E306). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DRAFTING_CHARACTERS } from "../core/fields";

const src = (f: string) => readFileSync(join(import.meta.dir, "components", f), "utf8");

describe("E306: one picker, Fields and Characters", () => {
  test("every character asked for is offered, with Ø, ±, ² and ³", () => {
    const chars = DRAFTING_CHARACTERS.map((c) => c.char).join("");
    for (const c of "⏚⊥Ωµ⎓∿⏻⏼⏽⭘°⏾¬Ø±²³") expect(chars).toContain(c);
  });
  test("the picker is a + beside the box, with a Fields part and a Characters part", () => {
    const f = src("FieldInput.svelte");
    expect(f).toContain('class="plus"');
    expect(f).toContain('<div class="head">Fields</div>');
    expect(f).toContain('<div class="head">Characters</div>');
    expect(f).toContain("{#if fields}");
  });
  test("it's on a plate's lines, a part's label, a section's, a sheet's title, a plant's description and a project detail", () => {
    expect(src("GaProps.svelte")).toMatch(/<FieldInput \{editor\} multiline value=\{one\.text/);
    expect(src("Props.svelte").match(/<FieldInput/g)!.length).toBeGreaterThanOrEqual(2);
    expect(src("SheetProps.svelte")).toContain("<FieldInput");
    expect(src("PlantPage.svelte")).toContain("<FieldInput {editor} fields={false} value={plant.description}");
    expect(src("ProjectDialog.svelte")).toContain("fields={false}");
  });
});
