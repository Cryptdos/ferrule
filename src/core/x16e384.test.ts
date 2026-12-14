import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject } from "./model";
import { addPlant, placePlantView, syncPlantViews, updatePlant } from "./ops";
import { hiddenNumberChecks } from "./checks";
import { localGeometry } from "./symbols";
import { elementTexts } from "./tags";
import { numbersHidden, terminalsWithoutId } from "./terminals";

function meter() {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const m = addPlant(p, "P1", "Meter", ["1", "2", "3"], { pins: { "1": { id: "COM1" }, "2": { id: "L" } } });
  const v = placePlantView(p, pg, m.id, [20, 10]);
  return { p, m, v };
}
const texts = (p: ReturnType<typeof meter>["p"], v: ReturnType<typeof meter>["v"]) =>
  localGeometry(v, elementTexts(v, p)).prims.filter((x): x is Extract<typeof x, { t: "text" }> => x.t === "text").map((t) => t.text);

describe("v0.8 E384: with terminal numbers hidden, every terminal has an id", () => {
  test("Hide terminal numbers is refused while a terminal has no id, saying which", () => {
    const { p, m } = meter();
    expect(terminalsWithoutId(m)).toEqual(["3"]);
    expect(() => updatePlant(p, m.id, { hideNumbers: true })).toThrow("Give terminal 3 an id first");
    expect(m.hideNumbers).toBeUndefined();
    updatePlant(p, m.id, { pins: { ...m.pins, "3": { id: "N" } } });
    updatePlant(p, m.id, { hideNumbers: true });
    expect(numbersHidden(m)).toBe(true);
  });
  test("hidden with a terminal that has no id (from a file): every number stays drawn in its box, and Check warns", () => {
    const { p, m, v } = meter();
    m.hideNumbers = true;
    syncPlantViews(p);
    expect(numbersHidden(m)).toBe(false);
    expect(v.params.phide).toBeUndefined();
    expect(texts(p, v)).toEqual(expect.arrayContaining(["1", "2", "3"]));
    const f = hiddenNumberChecks(p);
    expect(f.map((x) => [x.level, x.message])).toEqual([["warning", "P1 hides its terminal numbers but terminal 3 has no id: its numbers stay drawn, in their boxes, until every terminal has one"]]);
    expect(f[0]!.ids).toEqual([v.id]);
  });
  test("given its id, the numbers go and Check says nothing", () => {
    const { p, m, v } = meter();
    m.hideNumbers = true;
    updatePlant(p, m.id, { pins: { ...m.pins, "3": { id: "N" } } });
    syncPlantViews(p);
    expect(v.params.phide).toBe(true);
    const t = texts(p, v);
    expect(t.some((x) => ["1", "2", "3"].includes(x))).toBe(false);
    expect(hiddenNumberChecks(p)).toEqual([]);
  });
  test("an id cleared after the tick: the tick stays, the numbers come back with Check's warning", () => {
    const { p, m, v } = meter();
    updatePlant(p, m.id, { pins: { ...m.pins, "3": { id: "N" } } });
    updatePlant(p, m.id, { hideNumbers: true });
    updatePlant(p, m.id, { pins: { ...m.pins, "1": {} } });
    syncPlantViews(p);
    expect(m.hideNumbers).toBe(true);
    expect(v.params.phide).toBeUndefined();
    expect(hiddenNumberChecks(p)[0]!.message).toContain("terminal 1 has no id");
  });
  test("Terminals greys the tick while any terminal has no id, saying which", () => {
    const src = readFileSync(new URL("../web/components/TerminalsBody.svelte", import.meta.url), "utf8");
    expect(src).toContain("const noId = $derived(item ? terminalsWithoutId(item) : []);");
    expect(src).toContain("disabled={noId.length > 0 && !item.hideNumbers}");
    expect(src).toMatch(/has" : "have"\} no id<\/span>/);
  });
});
