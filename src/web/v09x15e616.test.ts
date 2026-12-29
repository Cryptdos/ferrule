import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject } from "../core/model";
import { addPlant, updatePlant } from "../core/ops";
import { savePattern, shapeKey, teachFrom } from "../core/descfromtag";
import { bandSaid, descTone } from "./descstep";

// v0.9 E616 (ruled 28 Dec 2026, 23:58, as on the board): the Description step in bands, its tag, its description and its
// pattern, each with a rule at its left in its state's colour (09:30, 09:49): grey empty, green set and the system's,
// plain ink manual, amber to set, blue while a box in it has the focus or its pattern's being edited.
const step = readFileSync(join(import.meta.dir, "components", "DescFromTag.svelte"), "utf8");
const fcus = () => {
  const p = newProject("t");
  const a = addPlant(p, "FCU-04-N-001-SA-TT", "FCU Level 04 North 001 - Supply Air Temperature");
  const b = addPlant(p, "FCU-04-N-002-SA-TT");
  const c = addPlant(p, "FCU-04-S-003-SA-TT");
  return { p, a, b, c, key: shapeKey(a.tag)! };
};

describe("v0.9 E616: the step in bands", () => {
  test("three bands, each headed, in order", () => {
    const tag = step.indexOf('<section class="band b-tag"');
    const desc = step.indexOf('<section class="band b-desc {tone}">');
    const pat = step.indexOf('<section class="band b-pat" class:editing>');
    expect(tag).toBeGreaterThan(0);
    expect(desc).toBeGreaterThan(tag);
    expect(pat).toBeGreaterThan(desc);
    expect(step).toContain('<div class="bandhead">Its tag <small>typed by you; its parts read from it</small></div>');
    expect(step).toContain('<div class="bandhead">Its description <small>{said}</small></div>');
  });
  test("each rule in its state's colour, blue while a box in it has the focus", () => {
    expect(step).toMatch(/\.band \{[^}]*border-left: 3px solid var\(--line-strong\);/);
    expect(step).toMatch(/\.band\.empty \{\s*border-left-color: var\(--text-3\);/);
    expect(step).toMatch(/\.band\.set,\s*\.band\.b-pat \{\s*border-left-color: var\(--good\);/);
    expect(step).toMatch(/\.band\.manual \{\s*border-left-color: var\(--text\);/);
    expect(step).toMatch(/\.band\.toset,\s*\.band\.toreview \{\s*border-left-color: var\(--warn\);/);
    // The box may be a component's (FieldInput), so its focus is read through it.
    expect(step).toMatch(/\.band\.editing,\s*\.band:has\(:global\(input:focus\)\) \{\s*border-left-color: var\(--accent\);/);
  });
  test("its description's rule and head by what it is", () => {
    const { p, a, b, c, key } = fcus();
    expect(descTone(p, b)).toBe("empty");
    expect(bandSaid(p, b)).toBe("none yet");
    expect(descTone(p, a)).toBe("manual");
    expect(bandSaid(p, a)).toBe("manual: typed by you");
    teachFrom(p, a.id);
    savePattern(p, key);
    expect(descTone(p, a)).toBe("set");
    expect(bandSaid(p, a)).toBe("typed by you, and it teaches its pattern");
    expect(descTone(p, b)).toBe("set");
    expect(bandSaid(p, b)).toBe("inferred from its pattern, and following it");
    // A code to answer (S, new here): amber.
    expect(descTone(p, c)).toBe("toset");
    updatePlant(p, b.id, { description: "Its own words" });
    expect(descTone(p, b)).toBe("manual");
    expect(bandSaid(p, b)).toBe("manual: typed by you, its pattern leaves it alone");
  });
  test("what a band's head says isn't said again under it", () => {
    expect(step).not.toContain("Typed, it's yours: its pattern leaves it alone.");
    expect(step).not.toContain("Inferred from its pattern, grey until it's kept.");
  });
});
