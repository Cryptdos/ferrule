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
  // E306's pop-up (a + with a Fields part and a Characters part) is replaced by v0.8 E334's window: see x15step4.test.ts.
  test("it's on a plate's lines, a part's label, a section's, a sheet's title, a plant's description and a project detail", () => {
    // A plate's text, held in its row of the grid (v0.9 E414).
    // The same box in a list's row, `RowField`, since v0.9 E855.
    expect(src("RowField.svelte")).toContain("<FieldInput {...props} />");
    expect(src("GaProps.svelte")).toMatch(/<RowField \{editor\} multiline value=\{it\.text/);
    expect(src("Props.svelte").match(/<(FieldInput|RowField)/g)!.length).toBeGreaterThanOrEqual(5);
    expect(src("SheetProps.svelte")).toContain("<FieldInput");
    // A plant's description is typed in its Set up (v0.8 E348), in its Description step after its tag (v0.9 E296).
    // Its teacher's new words held in it while they're asked about since v0.9 E634.
    expect(src("DescFromTag.svelte")).toContain("<FieldInput {editor} fields={false} value={pending ?? plant.description}");
    expect(src("ProjectDialog.svelte")).toContain("fields={false}");
  });
});
