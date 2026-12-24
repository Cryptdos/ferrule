/** v0.9 E311: what picked parts have in common, edited together. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("E311: several of one kind, every setting they have, (mixed) where they differ", () => {
  const s = src("SharedProps.svelte");
  test("their kind's settings that apply to them all, none their devices set, no rail's supply or colour", () => {
    expect(s).toContain("sel.every((el) => paramApplies(p, el, editor.project)");
    expect(s).toContain("!sel.some((el) => partDriven(editor.project, el).some((d) => d.drive.param === p.key))");
    expect(s).toContain('!(isBar(sel[0]) && (p.key === "colour" || p.key === "dist"))');
  });
  test("(mixed) or a half-ticked box where they differ; a change on them all, as one undo", () => {
    expect(s).toContain("indeterminate={!alike}");
    expect(s).toContain('{#if !alike}<option value={MIXED} disabled>(mixed)</option>{/if}');
    expect(s).toContain('placeholder={alike ? "" : "(mixed)"}');
    expect(s.match(/editor\.apply\(/g)?.length).toBe(2);
  });
  test("Properties shows it for several of one kind; a terminal's strip is no one-off now", () => {
    const p = src("Props.svelte");
    expect(p).toContain("{#if sel.length > 1 && new Set(sel.map((e) => e.symbol)).size === 1}<SharedProps {editor} {sel} />{/if}");
    expect(p).not.toContain("Show the strip identifier beside them");
    // Its jumper went with v0.9 E398: a jumper is the strip's.
    expect(p).not.toContain(">Add jumper</button");
  });
});
