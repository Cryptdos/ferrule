import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject } from "./model";
import { addPlant, updatePlant } from "./ops";
import { savePattern, shapeKey, teachFrom } from "./descfromtag";
import { clearPlantStep, plantTodo, type PlantStep } from "./steps";

// v0.9 E601 (ruled 28 Dec 2026, 23:58, as on the board): the Description step cleared is emptied, as every step's Clear
// empties what it holds (v0.9 E132): inferred again from its pattern where its shape has one, else empty and still to
// set; set again as soon as it has a description. Its eraser beside the description's own buttons, not in the step's
// head; greyed where there's nothing to clear, it's inferred already, or on the plant that teaches its pattern.
// Found at 0.9.160: the eraser left the description as it was and marked the step still to set, and nothing set it again.
const web = (f: string) => readFileSync(join(import.meta.dir, "..", "web", f), "utf8");
const fcus = () => {
  const p = newProject("t");
  const a = addPlant(p, "FCU-04-N-001-SA-TT", "FCU Level 04 North 001 - Supply Air Temperature");
  const b = addPlant(p, "FCU-04-N-002-SA-TT");
  const one = addPlant(p, "PSU-01", "24 V DC power supply");
  const key = shapeKey(a.tag)!;
  teachFrom(p, a.id);
  savePattern(p, key);
  updatePlant(p, b.id, { description: "Its own words" });
  return { p, a, b, one, key };
};
const DESC = "desc" as PlantStep;

describe("v0.9 E601: the Description step cleared", () => {
  test("its own words emptied, inferred from its pattern again, and set", () => {
    const { p, b } = fcus();
    clearPlantStep(p, b.id, DESC);
    expect(b.description).toBe("FCU Level 04 North 002 - Supply Air Temperature");
    expect(b.descByTag).toBe("worked");
    expect(plantTodo(b)).toEqual([]);
  });
  test("with no pattern for its shape, empty and still to set; set again once a description's typed", () => {
    const { p, one } = fcus();
    clearPlantStep(p, one.id, DESC);
    expect(one.description).toBe("");
    expect(plantTodo(one)).toEqual([DESC]);
    updatePlant(p, one.id, { description: "24 V DC power supply" });
    expect(plantTodo(one)).toEqual([]);
  });
  test("the plant's mark names the step", () => {
    expect(web("pointstatus.ts")).toContain('desc: "Description",');
  });
  test("its eraser beside the description, not in the step's head; greyed with its reason", () => {
    const step = web("components/DescFromTag.svelte");
    expect(step).toContain('<button class="sq danger clear" title={clearWhy} aria-label="Clear its description" disabled={!plant.description || teacherHere || plant.descByTag === "worked"} onclick={clearIt}>');
    expect(web("components/PlantSetUp.svelte")).toContain('...(s.key === "desc" ? {} : { clear: () => clear(s.key) })');
  });
});

describe("v0.9 E601: kept in the file", () => {
  test("a cleared Description step is still to set when the file's read again", async () => {
    const { parseProject } = await import("./validate");
    const { FORMAT_VERSION } = await import("./model");
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(137);
    const { p, one } = fcus();
    clearPlantStep(p, one.id, DESC);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.plant.find((x) => x.id === one.id)?.todo).toEqual([DESC]);
  });
});
