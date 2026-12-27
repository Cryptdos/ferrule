import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { viewsOf } from "./modules";
import { movePin, syncPlantViews } from "./ops";

// v0.9 E529 (as drafted): a point's terminals put in order in its card, a grip at each row's left, as the terminals table
// at the page's foot puts them in order. Found on 0.9.153: they could be ordered only in the table.
const card = readFileSync(new URL("../web/components/PointTerminals.svelte", import.meta.url), "utf8");

/** The card's drop: a terminal dropped above row `at` (or under the last, at its length), as the table's drop is. */
const dropAt = (terms: string[], t: string, at: number) => {
  const from = terms.indexOf(t);
  return at > from ? at - 1 : at;
};

describe("v0.9 E529: a point's terminals put in order in its card", () => {
  // KS-01's T14-19, whose Bus point the entry names.
  test("a terminal dragged up past two moves in its plant's list, the rest closing up; its view draws them in that order", () => {
    const { project } = buildKs01(null);
    const it = project.plant.find((p) => p.tag === "T14-19")!;
    syncPlantViews(project);
    const before = [...it.terminals];
    expect(before.length).toBeGreaterThan(3);
    const t = before[3]!;
    movePin(project, it.id, t, dropAt(before, t, 1));
    syncPlantViews(project);
    const want = [before[0]!, t, before[1]!, before[2]!, ...before.slice(4)];
    expect(it.terminals).toEqual(want);
    expect(String(viewsOf(project, it.id)[0]!.el.params.terms).split(",")).toEqual(want);
  });
  test("dropped under the last, it goes last; dropped where it is, nothing moves", () => {
    const { project } = buildKs01(null);
    const it = project.plant.find((p) => p.tag === "T14-19")!;
    const before = [...it.terminals];
    movePin(project, it.id, before[0]!, dropAt(before, before[0]!, before.length));
    expect(it.terminals).toEqual([...before.slice(1), before[0]!]);
    expect(card).toContain("if (from < 0 || at === from || at === from + 1) return;");
  });
  test("its grip at each row's left, as the table's; a line where it lands; under the last row a place to drop it last", () => {
    expect(card).toContain('<span class="grip" draggable="true" role="presentation" ondragstart={(e) => ((dragging = t), e.dataTransfer?.setData("text/plain", t))}');
    expect(card).toContain("editor.apply((p) => movePin(p, item.id, t, at > from ? at - 1 : at));");
    expect(card).toContain("class:over={overAt === i}");
    expect(card).toContain('<div class="tend" class:over={overAt === item.terminals.length}');
    // The terminals table's own grip, the same move.
    expect(readFileSync(new URL("../web/components/TerminalsBody.svelte", import.meta.url), "utf8")).toContain("editor.apply((p) => movePin(p, item.id, t, at > from ? at - 1 : at));");
  });
});
