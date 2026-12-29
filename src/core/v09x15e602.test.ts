import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject, type Project } from "./model";
import { addElement, addPage, newPoles, placingParams, updateElement } from "./ops";
import { parseProject } from "./validate";

// v0.9 E602 (ruled 29 Dec 2026, 01:03, as drafted 07:4x): a new isolator takes the poles last set or placed for its
// function, kept with the project as they're set (2 the first time), whatever the order of the sheets; its preview is
// made the way it's placed, so it shows them.
const canvas = readFileSync(new URL("../web/components/Canvas.svelte", import.meta.url), "utf8");
const isolator = (p: Project, pg: string, x: number, params: Record<string, string | number> = {}) => addElement(p, pg, "isolator", [x, 20], { params: { ...params, poles: params.poles ?? newPoles(p, String(params.function ?? "isolator")) } });

describe("v0.9 E602: an isolator's poles, held and previewed", () => {
  test("fail first: an isolator set to one pole, the next held previews and places one pole", () => {
    const p = newProject("T");
    const pg = p.pages[0]!.id;
    const q = isolator(p, pg, 10);
    expect(q.params.poles).toBe(2);
    updateElement(p, pg, q.id, { params: { poles: 1 } });
    // What the preview is made from, and what's placed: one pole (today the preview drew three).
    expect(placingParams(p, "isolator", {}).poles).toBe(1);
    expect(newPoles(p, "isolator")).toBe(1);
  });
  test("set to one pole on sheet 1, with a two-pole drawn after it on sheet 2: the next is one-pole, whatever the order", () => {
    const p = newProject("T");
    const s1 = p.pages[0]!.id;
    const s2 = addPage(p, "Two").id;
    const a = isolator(p, s1, 10);
    isolator(p, s2, 10);
    updateElement(p, s1, a.id, { params: { poles: 1 } });
    expect(newPoles(p, "isolator")).toBe(1);
  });
  test("one placed and set to four poles: the next held shows four; a breaker keeps its own function's", () => {
    const p = newProject("T");
    const pg = p.pages[0]!.id;
    const q = isolator(p, pg, 10);
    updateElement(p, pg, q.id, { params: { poles: 4 } });
    expect(placingParams(p, "isolator", {}).poles).toBe(4);
    expect(placingParams(p, "isolator", { function: "breaker" }).poles).toBe(2);
    const b = isolator(p, pg, 30, { function: "breaker", poles: 3 });
    expect(b.params.poles).toBe(3);
    expect(placingParams(p, "isolator", { function: "breaker" }).poles).toBe(3);
    expect(placingParams(p, "isolator", {}).poles).toBe(4);
    // A contactor's main contacts, its own function's last.
    expect(placingParams(p, "isolator", { function: "contactor" }).poles).toBe(2);
  });
  test("kept with the project: saved and opened, the next still takes them", () => {
    const p = newProject("T");
    const pg = p.pages[0]!.id;
    const q = isolator(p, pg, 10);
    updateElement(p, pg, q.id, { params: { poles: 1 } });
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.poles).toEqual({ isolator: 1 });
    expect(newPoles(back, "isolator")).toBe(1);
  });
  test("the preview is made by placingParams, as placing makes it", () => {
    expect(canvas).toContain("params: placingParams(editor.project, editor.placeSymbol, editor.placeParams),");
    expect(canvas).toContain("params.poles = placingParams(p, symbol, params).poles!");
  });
  test("a part's settings tidied as placing tidies them, every kind alike", () => {
    const p = newProject("T");
    // A selector's settings as placing tidies them (`normaliseParams`), the same for the preview.
    const pg = p.pages[0]!.id;
    const placed = addElement(p, pg, "selector", [10, 10], { params: {} });
    expect(placingParams(p, "selector", {})).toEqual(placed.params);
  });
});
