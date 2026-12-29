/** v0.9 E311: what picked parts have in common, edited together; as the property grid's rows since v0.9 E414. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const core = (f: string) => readFileSync(new URL(`../core/${f}`, import.meta.url), "utf8");

describe("E311: several of one kind, every setting they have, (mixed) where they differ", () => {
  // Its own window went with v0.9 E414: the settings they share are rows (partpage.ts), drawn by the grid.
  const s = core("partpage.ts");
  test("their kind's settings that apply to them all, whatever sets them (v0.9 E493), no rail's supply or colour", () => {
    expect(s).toContain("sel.every((el) => paramApplies(p, el, project)");
    // Since v0.9 E493 one a device sets is shown, its device's value counted: it was dropped for them all.
    expect(s).not.toContain("devColour(el)");
    expect(s).toContain("const devs = sel.map((el) => deviceSets(project, el, p.key));");
    expect(s).toContain('!(isBar(sel[0]) && (p.key === "colour" || p.key === "dist"))');
  });
  test("(mixed) or a half-ticked box where they differ; a change on them all, as one undo", () => {
    const g = src("PropGrid.svelte");
    expect(g).toContain("indeterminate={!!r.mixed}");
    expect(g).toContain('{#if r.mixed}<option value={"\\u0000"} disabled>(mixed)</option>{/if}');
    expect(g).toContain('placeholder={r.mixed ? "(mixed)" : (e.placeholder ?? "")}');
    expect(s).toContain("...(alike ? {} : { mixed: true })");
    const p = src("Props.svelte");
    const many = p.slice(p.indexOf("function changeMany("), p.indexOf("/** Their label, where each shows one as one does. */"));
    // One apply a change, over them all: each branch returns its one (v0.9 E438 adds a branch for each kind of row).
    expect(many.match(/editor\.apply\(/g)?.length).toBe(many.match(/return editor\.apply\(/g)!.length + 1);
    expect(many).toContain("ids.forEach(");
  });
  test("Properties shows it for several of one kind; a terminal's strip is no one-off now", () => {
    const p = src("Props.svelte");
    // Under Common since v0.9 E594.
    expect(p).toContain('const shared = sameKind ? sharedRows(proj, sel, "Common") : [];');
    expect(p).toContain('label="What they have in common"');
    expect(p).not.toContain("Show the strip identifier beside them");
    // Its jumper went with v0.9 E398: a jumper is the strip's.
    expect(p).not.toContain(">Add jumper</button");
  });
});
