/** v0.8 x2 step 4: E67, a cable screen dashed when placed; its cable text a block of its own since v0.8 E87. */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addElement } from "./ops";
import { labelBlockRect, localGeometry, ratingBlockRect, requireSymbol } from "./symbols";
import { parseProject } from "./validate";

describe("v0.8 E67: a cable screen is dashed when placed; its cable text drags by itself (E87)", () => {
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
  test("its cable text is a block of its own, dragged by itself as a rating is (turned round by v0.8 E87)", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const scr = addElement(p, pg, "screen", [20, 20], { label: "SCREEN", params: { cable: "2-pair screened" } });
    const geom = (el: typeof scr) => localGeometry(el, { tag: "", label: el.label });
    const texts = (el: typeof scr) => geom(el).prims.filter((q) => q.t === "text") as Extract<ReturnType<typeof localGeometry>["prims"][number], { t: "text" }>[];
    const before = texts(scr);
    const cable = before.find((q) => q.text === "2-pair screened")!;
    const label = before.find((q) => q.text === "SCREEN")!;
    // Where it isn't dragged it sits under the label, as it did.
    expect(cable.at[1]).toBeGreaterThan(label.at[1]);
    expect(cable.at[0]).toBe(label.at[0]);
    // The label block is the label alone; the cable is the rating block, boxed when selected.
    const lb = labelBlockRect(scr, geom(scr))!;
    expect(lb.h).toBeLessThan(label.size * 1.5);
    expect(ratingBlockRect(scr, geom(scr))).not.toBeNull();
    // Each drags by itself.
    scr.labelAt = [3, 2];
    expect(texts(scr).find((q) => q.text === "2-pair screened")!.at).toEqual(cable.at);
    expect(texts(scr).find((q) => q.text === "SCREEN")!.at).toEqual([label.at[0] + 3, label.at[1] + 2]);
    scr.ratingAt = [0, 4];
    expect(texts(scr).find((q) => q.text === "2-pair screened")!.at).toEqual([cable.at[0], cable.at[1] + 4]);
    expect(texts(scr).find((q) => q.text === "SCREEN")!.at).toEqual([label.at[0] + 3, label.at[1] + 2]);
    // Saved and opened, it's where it was dragged.
    const back = parseProject(JSON.parse(JSON.stringify(p))).pages[0]!.elements.find((e) => e.id === scr.id)!;
    expect(back.ratingAt).toEqual([0, 4]);
  });
});
