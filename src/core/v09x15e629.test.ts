import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject } from "./model";
import { addPlant, updatePlant } from "./ops";
import { descState, followAgain, followAgainAll, makeManual, savePattern, shapeKey, teachFrom } from "./descfromtag";

// v0.9 E629 (ruled 28 Dec 2026, 23:58, as on the board): an inferred description made manual by one button, its words
// kept as they read; *Follow its pattern again* undoes it; a manual one's words are plain, its pattern not shown on its
// step, a line saying which it'd follow; for many, *All n manual … follow it again →* and the plant grid's right-click.
const web = (f: string) => readFileSync(join(import.meta.dir, "..", "web", "components", f), "utf8");
const fcus = () => {
  const p = newProject("t");
  const a = addPlant(p, "FCU-04-N-001-SA-TT", "FCU Level 04 North 001 - Supply Air Temperature");
  const b = addPlant(p, "FCU-04-N-002-SA-TT");
  const c = addPlant(p, "FCU-04-N-003-SA-TT");
  const out = addPlant(p, "FCU-04-N-004-CHW-VLV-POS");
  const key = shapeKey(a.tag)!;
  teachFrom(p, a.id);
  savePattern(p, key);
  return { p, a, b, c, out, key };
};

describe("v0.9 E629: manual and following again", () => {
  test("made manual, its words kept as they read; following again, inferred", () => {
    const { p, b } = fcus();
    const words = b.description;
    makeManual(p, b.id);
    expect(descState(p, b)).toBe("manual");
    expect(b.description).toBe(words);
    followAgain(p, b.id);
    expect(descState(p, b)).toBe("inferred");
    expect(b.description).toBe(words);
  });
  test("never following on the plant that teaches, nor one outside its pattern", () => {
    const { p, a, out } = fcus();
    expect(() => followAgain(p, a.id)).toThrow("teaches its pattern");
    updatePlant(p, out.id, { description: "A valve" });
    expect(() => followAgain(p, out.id)).toThrow("falls outside its pattern");
  });
  test("many at once: the manual ones among those picked, the teacher left", () => {
    const { p, a, b, c } = fcus();
    updatePlant(p, b.id, { description: "Its own" });
    updatePlant(p, c.id, { description: "Its own too" });
    expect(followAgainAll(p, [a.id, b.id, c.id])).toBe(2);
    expect([b, c].map((x) => descState(p, x))).toEqual(["inferred", "inferred"]);
    expect(descState(p, a)).toBe("teaches");
  });
  test("the step: one button switching it, its manual line, no pattern band for a manual one", () => {
    const step = web("DescFromTag.svelte");
    // A square as its neighbours: not the app's link button (style.css's button.link has no border).
    expect(step).not.toContain('class="sq link"');
    expect(step).toContain('<button class="sq relink"');
    expect(step).toContain('aria-label="Follow its pattern again" onclick={followIt}><Icon name="link" size={15} /></button>');
    expect(step).toContain('aria-label="Make it manual" onclick={manualIt}><Icon name="unlink" size={15} /></button>');
    expect(step).toContain(">Follow it again →</button>");
    expect(step).toContain(">All {manualKin.length} manual {shapeName(key)} follow it again →</button>");
    expect(step).toContain("{:else if pattern && key && !ownWords}");
    expect(step).toContain("const linked = $derived(!!work && (mine || !!plant.descByTag || (!!pattern && teaches(editor.project, plant))));");
  });
  test("the plant grid's right-click: Follow their patterns again", () => {
    const grid = web("PlantGrid.svelte");
    expect(grid).toContain('label: "Follow their patterns again",');
    expect(grid).toContain("followAgainAll(p, can.map((x) => x.id))");
    expect(grid).toContain("  {menuItems}\n>");
  });
});
