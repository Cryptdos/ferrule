/** v0.8 x2 step 4: E67, a cable screen dashed when placed, its cable text in its label block. */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addElement } from "./ops";
import { labelBlockRect, localGeometry, requireSymbol } from "./symbols";

describe("v0.8 E67: a cable screen is dashed when placed, and its cable text drags with its label", () => {
  test("placed, it's dashed; unticked, solid", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const scr = addElement(p, pg, "screen", [20, 20]);
    expect(scr.params.dashed).toBe(true);
    const outline = (el: typeof scr) => requireSymbol("screen").draw(el).prims.find((q) => q.t === "line")!;
    expect(outline(scr)).toMatchObject({ dash: true });
    scr.params.dashed = false;
    expect("dash" in outline(scr)).toBe(false);
  });
  test("its label and cable text are one block, moved together", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const scr = addElement(p, pg, "screen", [20, 20], { label: "SCREEN", params: { cable: "2-pair screened" } });
    const texts = (el: typeof scr) => localGeometry(el, { tag: "", label: el.label }).prims.filter((q) => q.t === "text") as Extract<ReturnType<typeof localGeometry>["prims"][number], { t: "text" }>[];
    const before = texts(scr);
    const cable = before.find((q) => q.text === "2-pair screened")!;
    const label = before.find((q) => q.text === "SCREEN")!;
    const rect = labelBlockRect(scr, localGeometry(scr, { tag: "", label: scr.label }))!;
    // The block takes both lines.
    expect(rect.h).toBeGreaterThan(label.size * 1.5);
    scr.labelAt = [3, 2];
    const after = texts(scr);
    expect(after.find((q) => q.text === "2-pair screened")!.at).toEqual([cable.at[0] + 3, cable.at[1] + 2]);
    expect(after.find((q) => q.text === "SCREEN")!.at).toEqual([label.at[0] + 3, label.at[1] + 2]);
  });
});
