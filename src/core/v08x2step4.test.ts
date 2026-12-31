/** v0.8 x2 step 4: E67, a screen dashed (*Cable* with *Screened* ticked since v0.9 E687); its cable text a block of its own since v0.8 E87. */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addElement } from "./ops";
import { labelBlockRect, localGeometry, ratingBlockRect, requireSymbol } from "./symbols";
import { parseProject } from "./validate";

describe("v0.8 E67: a screen is dashed; a cable's text drags by itself (E87)", () => {
  test("placed, its slashes joined by a line, none dashed; *Screened* ticked, the one dashed loop (v0.9 E687)", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const scr = addElement(p, pg, "screen", [20, 20]);
    const lines = (el: typeof scr) => requireSymbol("screen").draw(el).prims.filter((q) => q.t === "line");
    expect(lines(scr)).toHaveLength(3);
    expect(lines(scr).some((q) => "dash" in q && q.dash)).toBe(false);
    scr.params.screened = true;
    expect(lines(scr)).toHaveLength(1);
    expect(lines(scr)[0]).toMatchObject({ dash: true });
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
    // Where it isn't dragged it's along its last core (v0.9 E687), its label at its first.
    expect(cable.at[0]).toBeGreaterThan(label.at[0]);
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
