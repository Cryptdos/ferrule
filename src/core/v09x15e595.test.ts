import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { setColumn, tableCell, tableThings, type TThing } from "./tablegrid";
import { OpError } from "./ops";
import { displayTag } from "./tags";

// v0.9 E595 (ruled 28 Dec 2026, 07:07, as drafted again): what you set is edited in every grid; what Ferrule works out
// or draws isn't. Found on 0.9.160: Parts' *Label* was read only (only *Device* was edited, a choice of PR 589's, not a
// ruling), and the Table's *Tag* of a plant view was grey, its hover saying Renumber gave it, though a plant's tag is
// its own, typed (R53).
const views = (project: ReturnType<typeof buildCp01>["project"]) => tableThings(project).filter((t): t is Extract<TThing, { kind: "el" }> => t.kind === "el" && t.el.symbol === "plant-view" && !t.el.params.pmod);

describe("v0.9 E595: a plant view's tag in the Table is its plant's own", () => {
  test("typed whole, its editor starting with the plant's tag, its hover saying it's the plant's", () => {
    const { project } = buildCp01(null);
    const v = views(project)[0]!;
    const plant = project.plant.find((p) => p.id === v.el.params.plant)!;
    const cell = tableCell(project, v, "tag");
    expect(cell.edit).toEqual({ kind: "text" });
    expect(cell.value).toBe(plant.tag);
    expect(cell.grey).toBeUndefined();
    expect(cell.title).toBe("The plant's own tag: typed here, it renames the plant, every view of it");
  });
  test("it renames the plant, every view of it", () => {
    const { project } = buildCp01(null);
    const v = views(project)[0]!;
    const id = String(v.el.params.plant);
    setColumn(project, [v], "tag", "AHU-9");
    expect(project.plant.find((p) => p.id === id)!.tag).toBe("AHU-9");
    for (const w of views(project).filter((t) => t.el.params.plant === id)) expect(displayTag(w.el, project)).toBe("AHU-9");
  });
  test("two plants given one tag are refused, saying so; emptied, Renumber gives it again", () => {
    const { project } = buildCp01(null);
    const vs = views(project);
    const two = [vs[0]!, vs.find((t) => t.el.params.plant !== vs[0]!.el.params.plant)!];
    expect(() => setColumn(project, two, "tag", "AHU-9")).toThrow(OpError);
    setColumn(project, [vs[0]!], "tag", "");
    expect(project.plant.find((p) => p.id === vs[0]!.el.params.plant)!.tag).toBe("");
  });
  test("a part's tag stays Renumber's, shown and never typed (R53)", () => {
    const { project } = buildCp01(null);
    const part = tableThings(project).find((t): t is Extract<TThing, { kind: "el" }> => t.kind === "el" && t.el.symbol === "coil" && !!t.el.tag)!;
    const cell = tableCell(project, part, "tag");
    expect(cell.edit).toBeUndefined();
    expect(cell.grey).toBe(true);
    const before = part.el.tag;
    setColumn(project, [part], "tag", "X1");
    expect(part.el.tag).toBe(before);
  });
});

describe("v0.9 E595: Parts' Label edited in its cell, as the Table's", () => {
  const parts = readFileSync(new URL("../web/components/DevicesView.svelte", import.meta.url), "utf8");
  test("a part's label edited, its editor starting with the label as it's kept; its tag and kind not", () => {
    expect(parts).toContain('const editable = (row: GRow, col: string) => (col === "device" && !!rowOf(row.id) && rowNeedsDevice(rowOf(row.id)!)) || (col === "label" && labelled(row.id));');
    expect(parts).toContain("ownLabels.get(r.key) !== labelOf(r) ? { editValue: ownLabels.get(r.key) } : {}");
  });
  test("typed, several picked taking it at once, one undo", () => {
    expect(parts).toContain('col === "label" ? labelTo(rs.map((r) => r.id), value)');
    expect(parts).toContain("if (keys.length) editor.apply((p) => keys.forEach((k) => updateElementAnywhere(p, k.slice(3), { label })));");
  });
  test("pasted into every part picked or down from the cell, and cleared, replaced or filled", () => {
    expect(parts).toContain('if (!all.some((x) => x.col === "device" || x.col === "label")) return landed?.same ? undefined : editor.flash("Nothing pasted: only a part\'s Label and Device are set here");');
    // Labels and devices together, one undo (E815).
    expect(parts).toContain("if (labels.length || gives.length) giveOffers(editor, gives,");
    expect(parts).toContain('const labels = sets.filter((x) => x.col === "label" && labelled(x.row.id));');
  });
  test("a strip's, a pan assembly's, an earth bar's, a module's and a plant's rows have no label of their own to edit", () => {
    expect(parts).toContain("const labelled = (id: string) => ownLabels.has(id);");
    expect(parts).toContain('pg.elements.map((e): [string, string] => [`el:${e.id}`, e.label])');
  });
});
