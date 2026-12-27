import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { stripSteps } from "../core/buildpack";
import type { Project } from "../core/model";
import { placedStrips, stripHasField } from "../core/strips";
import { stripFieldSide } from "../core/termdraw";

// v0.9 E581 (ruled 27 Dec 2026, 08:43, as drafted): every strip's tag says *field* and points to its field side, the
// side its markers and lines call the field side (up, or down where it's turned on its rail), whether or not any of its
// terminals is a field one; in the pack and on the layouts. Found on a print of the pack: X33's tag its name alone, the
// plain up arrow saying nothing of which side its lines' *field side* is.
const ks = buildKs01(null).project as Project;
const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E581: a strip with no field terminals still shows its field side", () => {
  test("every strip has a field side, its up: up or down on a level rail, right or left on an upright one", () => {
    expect(stripFieldSide(false)).toBe("up");
    expect(stripFieldSide(false, true)).toBe("down");
    expect(stripFieldSide(true)).toBe("right");
    expect(stripFieldSide(true, true)).toBe("left");
  });
  test("KS-01's X22 and X33 have no field terminal; the pack's tag for them is the one every strip has", () => {
    for (const s of ["X22", "X33"]) {
      expect(stripHasField(ks, s)).toBe(false);
      expect("field" in stripSteps(ks, placedStrips(ks).find((q) => q.rs.strip === s)!)[0]!).toBe(false);
    }
    const pp = src("PackPrint.svelte");
    expect(pp).not.toContain("st.field");
    expect(pp).toContain('{@const tw = Math.max(textWidth(st.name, T), textWidth("field", small)) + T * 0.8}');
    expect(pp).not.toContain('class="sp-up"');
  });
  test("on the layouts: every strip's tag with *field* and its point, no up arrow", () => {
    const g = src("GaLayer.svelte");
    expect(g).toContain("const field = stripFieldSide(up, turned);");
    expect(g).not.toContain("stripHasField");
    expect(g).toContain("{#if ps && stripTag(it)}");
    expect(g).toContain('<text class="fieldword" x={q.cx} y={onCaps(fieldY, q.small)} font-size={q.small} text-anchor="middle">field</text>\n');
  });
});
