import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { paramRows, sharedRows } from "./partpage";
import { displayTag } from "./tags";

// v0.9 E594 (ruled 28 Dec 2026, 06:44, turning round E430's "its kind's settings come first, under no heading"): one
// part's own settings headed General, several picked's shared settings Common, each folding as every group does. Found on
// 0.9.160: three lamps picked, Colour (mixed) and Test terminal (T) above Tag and text under no heading, so they didn't fold.
const props = readFileSync(new URL("../web/components/Props.svelte", import.meta.url), "utf8");
const grid = readFileSync(new URL("../web/components/PropGrid.svelte", import.meta.url), "utf8");
const { project } = buildKs01(null);
const lamps = project.pages.flatMap((pg) => pg.elements).filter((e) => e.symbol === "lamp" && ["P1-23", "P1-28", "P1-33"].includes(displayTag(e, project)));

describe("v0.9 E594: General and Common", () => {
  test("one part's own settings under General", () => {
    expect(props).toContain('let c = "General";\n    const lk = letterKey(el);\n    const own = paramRows(proj, el, c);');
    const rows = paramRows(project, lamps[0]!, "General");
    expect(rows.map((r) => r.label)).toEqual(expect.arrayContaining(["Colour"]));
    expect(rows.every((r) => r.category === "General")).toBe(true);
  });
  test("several picked, what they share under Common", () => {
    expect(lamps.length).toBe(3);
    expect(props).toContain('const shared = sameKind ? sharedRows(proj, sel, "Common") : [];');
    const rows = sharedRows(project, lamps, "Common");
    expect(rows.map((r) => r.label)).toEqual(expect.arrayContaining(["Colour", "Test terminal (T)"]));
    expect(rows.every((r) => r.category === "Common")).toBe(true);
  });
  test("each a heading that folds, as every other group; a shape's hint under General too", () => {
    expect(grid).toContain('{#if c}\n          {@const act = actions[c]}\n          <div class="cat" role="button" tabindex="0" aria-expanded={!folded[c]} onclick={() => (folded[c] = !folded[c])}');
    expect(props).toContain('add({ id: "shapeHint", category: "General", label: "To change it",');
  });
});
