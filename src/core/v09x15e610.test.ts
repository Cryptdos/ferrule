import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject } from "./model";
import { addPlant } from "./ops";
import { savePattern, shapeKey, teachFrom, teaches, workOut } from "./descfromtag";

// v0.9 E610 (ruled 28 Dec 2026, 23:58, as on the board): a pattern shows what's the same for its whole shape as it reads,
// each part in its chip's colour; every part read by its meaning a code with its chip under it, its words a box in *Edit
// the pattern* (09:44); its head holding its pencil and eraser (08:44).
const step = readFileSync(join(import.meta.dir, "..", "web", "components", "DescFromTag.svelte"), "utf8");
const taught = (description = "FCU Level 04 North 001 - Supply Air Temperature") => {
  const p = newProject("t");
  const a = addPlant(p, "FCU-04-N-001-SA-TT", description);
  const b = addPlant(p, "FCU-04-N-002-SA-TT");
  const key = shapeKey(a.tag)!;
  teachFrom(p, a.id);
  savePattern(p, key);
  return { p, a, b, key };
};

describe("v0.9 E610: a pattern as it reads, its codes under it", () => {
  test("a code's words given in its editor: every description that follows it reads them, the teacher too", () => {
    const { p, a, b, key } = taught();
    savePattern(p, key, { codes: { "end|TT": "Temp" } });
    expect(b.description).toBe("FCU Level 04 North 002 - Supply Air Temp");
    expect(a.description).toBe("FCU Level 04 North 001 - Supply Air Temp");
    expect(teaches(p, a)).toBe(true);
  });
  test("its words between its parts edited: the plant that teaches it reads as it makes it, and still teaches", () => {
    const { p, a, b, key } = taught();
    const i = p.tagPatterns![key]!.segs.findIndex((s) => "t" in s && /Level/.test(s.t));
    savePattern(p, key, { text: { [i]: " Floor " } });
    expect(b.description).toBe("FCU Floor 04 North 002 - Supply Air Temperature");
    expect(a.description).toBe("FCU Floor 04 North 001 - Supply Air Temperature");
    expect(teaches(p, a)).toBe(true);
  });
  test("its family's first part read by its meaning is a code too: Fan Coil Unit", () => {
    const { p, b, key } = taught("Fan Coil Unit Level 04 North 001 - Supply Air Temperature");
    const pat = p.tagPatterns![key]!;
    expect(pat.words.f0).toEqual({ FCU: "Fan Coil Unit" });
    savePattern(p, key, { codes: { "f0|FCU": "Fan coil" } });
    expect(b.description).toBe(workOut(p.tagPatterns![key]!, b.tag).text);
    expect(b.description.startsWith("Fan coil Level 04")).toBe(true);
  });
  test("the step: only its family's first part is fixed, the rest slots named segment, qualifier, ending", () => {
    expect(step).toContain('const fixed = (place: string) => place === "f0";');
    expect(step).toContain('if (s.by === "meaning" && /^f[1-9]/.test(s.place)) return "segment";');
    expect(step).toContain('if (q) return q[1] === "2" ? "qualifier" : `qualifier ${Number(q[1]) - 1}`;');
    expect(step).not.toContain('return "side"');
  });
  test("the step: a fixed part as it reads in its chip's colour, its codes under it, a box each in the editor", () => {
    expect(step).toContain("{fixedText(pattern, s.place, s.by)}</span>");
    // Its codes laid out as the property grid's rows since v0.9 E621, its words a box each in the editor.
    expect(step).toContain("{@render codesGrid(pattern, false)}");
    expect(step).toContain('<input data-code={k} value={codeEdits[k] ?? w} disabled={dropCodes[k]}');
    expect(step).toContain("savePattern(p, key!, { text, codes");
  });
  test("the step: its head's pencil and red eraser, away while it's edited", () => {
    expect(step).toContain('<button class="icon" title="Edit the pattern" aria-label="Edit the pattern" onclick={() => (editing = true)}><Icon name="edit" size={15} /></button>');
    expect(step).toContain('<button class="icon danger" title="Forget this pattern: what follows it keeps its words, each plant\'s own" aria-label="Forget this pattern" onclick={forget}>');
    expect(step).toMatch(/\.pt-chead \.icon\.danger \{\s*color: var\(--error\);/);
    expect(step).toContain("<strong>Pattern {shapeName(key)}</strong>{#if teacher}");
  });
});
