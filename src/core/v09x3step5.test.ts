import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject, type Project } from "./model";
import { addElement, addJumper, addProjectDevice, connect, removeJumper, setJumperDevice, deleteElements } from "./ops";
import { refreshConductors } from "./conductors";
import { jumperMarks, jumperOf, jumperProblem, stripJumpers, suggestJumpers } from "./jumpers";
import { jumperChecks } from "./checks";
import { billOfMaterials } from "./schedules";
import { parseProject } from "./validate";
import { buildKs01 } from "../bench/ks01";
import { displayTag } from "./tags";

/** Four terminals of X3 across a sheet, 1 to 3 wired together along their tops; the fourth on its own. */
function strip(): { p: Project; pg: string; t: ReturnType<typeof addElement>[] } {
  const p = newProject("x");
  const pg = p.pages[0]!.id;
  const t = [0, 1, 2, 3].map((i) => addElement(p, pg, "terminal", [20 + 4 * i, 40], { params: { strip: "X3" } }));
  connect(p, pg, [t[0]!.id, "1"], [t[1]!.id, "1"]);
  connect(p, pg, [t[1]!.id, "1"], [t[2]!.id, "1"]);
  refreshConductors(p);
  return { p, pg, t };
}

describe("v0.9 E75: jumpers, held once on the drawing's terminals", () => {
  test("added across neighbours of one strip; kept in the file; taken off", () => {
    const { p, t } = strip();
    const j = addJumper(p, [t[2]!.id, t[0]!.id, t[1]!.id]);
    expect(j.terminals).toEqual([t[0]!.id, t[1]!.id, t[2]!.id]);
    expect(jumperOf(p, t[1]!.id)?.id).toBe(j.id);
    expect(parseProject(JSON.parse(JSON.stringify(p))).jumpers).toEqual([{ id: j.id, terminals: j.terminals }]);
    removeJumper(p, j.id);
    expect(p.jumpers).toBeUndefined();
  });
  test("refused across non-neighbours, two strips, or a terminal already on one; not for two conductors (v0.9 E152)", () => {
    const { p, pg, t } = strip();
    expect("problem" in jumperProblem(p, [t[2]!.id, t[3]!.id])).toBe(false);
    expect(() => addJumper(p, [t[0]!.id, t[2]!.id])).toThrow(/next to each other/);
    const other = addElement(p, pg, "terminal", [60, 40], { params: { strip: "X4" } });
    expect(() => addJumper(p, [t[2]!.id, other.id])).toThrow(/one strip/);
    addJumper(p, [t[0]!.id, t[1]!.id]);
    expect(() => addJumper(p, [t[1]!.id, t[2]!.id])).toThrow(/already on a jumper/);
  });
  test("Ferrule offers each run of neighbours on one conductor with no jumper", () => {
    const { p, t } = strip();
    expect(suggestJumpers(p, "X3")).toEqual([[t[0]!.id, t[1]!.id, t[2]!.id]]);
    addJumper(p, [t[0]!.id, t[1]!.id, t[2]!.id]);
    expect(suggestJumpers(p, "X3")).toEqual([]);
  });
  test("drawn on its terminals' panel side (v0.9 E104): a dot at each one's top, dashed just above", () => {
    const { p, t } = strip();
    addJumper(p, [t[0]!.id, t[1]!.id]);
    const [m] = jumperMarks(p, p.pages[0]!);
    expect(m!.x1).toBe(20);
    expect(m!.x2).toBe(24);
    expect(m!.dots).toHaveLength(2);
    expect(m!.dots.map((d) => d[1])).toEqual([39, 39]);
    expect(m!.y).toBeLessThan(39);
    expect(m!.y).toBeGreaterThan(38);
  });
  test("Check: an error where it no longer fits the drawing (a terminal gone, the wire between them gone)", () => {
    const { p, pg, t } = strip();
    addJumper(p, [t[0]!.id, t[1]!.id, t[2]!.id]);
    expect(jumperChecks(p)).toEqual([]);
    deleteElements(p, pg, [t[1]!.id]);
    refreshConductors(p);
    const f = jumperChecks(p);
    expect(f).toHaveLength(1);
    expect(f[0]!.level).toBe("error");
    expect(f[0]!.message).toMatch(/^Jumper, 3 way .*no longer on the drawing/);
  });
  test("on the bill with its strip: its device, else by its ways", () => {
    const { project: p } = buildKs01(null);
    expect(JSON.stringify(billOfMaterials(p))).toContain("Jumper, 3 way (no device picked)");
    const d = addProjectDevice(p, { name: "Jumper 3 pole", maker: "", part: "", kind: "jumper", w: 15, h: 5, d: 0 });
    setJumperDevice(p, stripJumpers(p, "X5")[0]!.id, d.id);
    const bom = billOfMaterials(p);
    expect(bom.some((r) => r.item === "Jumper 3 pole" && r.quantity === 1)).toBe(true);
    const lamp = addProjectDevice(p, { name: "Lamp", maker: "", part: "", kind: "lamp", w: 22, h: 22, d: 40 });
    expect(() => setJumperDevice(p, stripJumpers(p, "X5")[0]!.id, lamp.id)).toThrow(/isn't a jumper/);
  });
  test("KS-01: X5's first three jumpered; its next runs offered", () => {
    const { project: p } = buildKs01(null);
    const els = new Map(p.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
    expect(stripJumpers(p, "X5").map((j) => j.terminals.map((id) => displayTag(els.get(id)!, p)))).toEqual([["25-37", "25-40", "25-42"]]);
    expect(suggestJumpers(p, "X5").length).toBeGreaterThan(0);
  });
  test("Properties on the schematic: Add jumper for picked terminals; Take off jumper on one", () => {
    const props = readFileSync(new URL("../web/components/Props.svelte", import.meta.url), "utf8");
    expect(props).toContain("Add jumper");
    expect(props).toContain("Take off jumper");
    expect(readFileSync(new URL("../web/components/Sheet.svelte", import.meta.url), "utf8")).toContain("jumperMarks(project, page)");
  });
});
