import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject } from "./model";
import { addPlant, updatePlant } from "./ops";
import { savePattern, shapeKey, teachFrom } from "./descfromtag";

// v0.9 E601 (ruled 28 Dec 2026, 23:58, as on the board): a description cleared is emptied: inferred again from its
// pattern where its shape has one, else empty and still to set; set again as soon as it has one. Its eraser is beside
// the description's own buttons, greyed where there's nothing to clear, it's inferred already, or on the plant that
// teaches its pattern. In Equipment's cell too since v0.9 E705: Delete on it.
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

describe("v0.9 E601: a description cleared", () => {
  test("its own words emptied, inferred from its pattern again", () => {
    const { p, b } = fcus();
    updatePlant(p, b.id, { description: "" });
    expect(b.description).toBe("FCU Level 04 North 002 - Supply Air Temperature");
    expect(b.descByTag).toBe("worked");
  });
  test("with no pattern for its shape, empty and still to set", () => {
    const { p, one } = fcus();
    updatePlant(p, one.id, { description: "" });
    expect([one.description, one.descByTag]).toEqual(["", undefined]);
  });
  test("its eraser beside the description, greyed with its reason", () => {
    const step = web("components/DescFromTag.svelte");
    expect(step).toContain('<button class="sq danger clear" title={clearWhy} aria-label="Clear its description" disabled={!plant.description || teacherHere || plant.descByTag === "worked"} onclick={clearIt}>');
  });
});
