import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { addPlantLines, equipmentRows, layoutOf, reviewSheet, tagsFromAbove, takeSheet, type SheetLine } from "./gridsheet";
import { newProject, type Project } from "./model";
import { PLANT_COLS, type PCol } from "./plantgrid";

/** A point list as they often come: each plant's tag on its first line alone. */
const HEADS = ["Tag", "Description", "Point", "IO type", "Signal", "Terminals"];
const LIST = [
  ["EF-01", "Extract fan 1", "Enable", "DO", "Relay", "1=Input 2=Common"],
  ["", "", "Running", "DI", "Volt-free", "3=Common 4=NO"],
  ["", "", "Fault", "DI", "Volt-free", "5=Common 6=NO"],
  ["TT-01", "Space temperature", "Sensor", "AI", "Resistance", "T1=Signal T2=Return"],
  ["EF-02", "Extract fan 2", "Enable", "DO", "Relay", "1=Input 2=Common"],
  ["", "", "Running", "DI", "Volt-free", "3=Common 4=NO"],
];
const KEYS = HEADS.map((h) => PLANT_COLS.find((c) => c.label === h)!.key) as PCol[];
const points = (p: Project) => p.plant.map((x) => [x.tag, x.points?.map((q) => q.name)]);

describe("v0.9 E856: a row pasted in Equipment with no tag is the plant above's", () => {
  test("pasted and imported, the two the same", () => {
    const pasted = newProject("pasted");
    expect(addPlantLines(pasted, LIST, KEYS).length).toBe(3);
    expect(points(pasted)).toEqual([["EF-01", ["Enable", "Running", "Fault"]], ["TT-01", ["Sensor"]], ["EF-02", ["Enable", "Running"]]]);
    const imported = newProject("imported");
    const l = layoutOf([HEADS, ...LIST]);
    if (l.kind !== "grid") throw new Error(l.kind);
    expect(l.carried).toBe(3);
    takeSheet(imported, reviewSheet(imported, l.lines).rows, () => true);
    expect(equipmentRows(imported)).toEqual(equipmentRows(pasted));
  });
  test("with nothing above it, it's plant with no tag yet, its own points with it", () => {
    const p = newProject("p");
    expect(addPlantLines(p, LIST.slice(1), KEYS).length).toBe(3);
    expect(points(p)).toEqual([["", ["Running", "Fault"]], ["TT-01", ["Sensor"]], ["EF-02", ["Enable", "Running"]]]);
    const l = layoutOf([HEADS, ...LIST.slice(1)]);
    if (l.kind !== "grid") throw new Error(l.kind);
    expect(reviewSheet(newProject("q"), l.lines).rows.slice(0, 2).map((r) => r.what)).toEqual(["No tag: a row is matched by its tag", "No tag: a row is matched by its tag"]);
  });
  test("past the grid's last row, a line with no tag runs on from the plant there; one with no point is a plant of its own", () => {
    const p = newProject("p");
    const [ef] = addPlantLines(p, LIST.slice(0, 1), KEYS);
    expect(addPlantLines(p, [["", "", "Trip", "DI", "Volt-free", ""], ["", "Roof fan", "", "", "", ""]], KEYS, ef).length).toBe(1);
    expect(p.plant.map((x) => [x.tag, x.description, x.points?.map((q) => q.name) ?? []])).toEqual([["EF-01", "Extract fan 1", ["Enable", "Trip"]], ["", "Roof fan", []]]);
    // Points alone, no tag among their columns, all go on it, as they did.
    expect(addPlantLines(p, [["Hand", "DI"], ["Auto", "DI"]], ["point", "type"], ef)).toEqual([]);
    expect(p.plant[0]!.points!.map((q) => q.name)).toEqual(["Enable", "Trip", "Hand", "Auto"]);
  });
  test("a list whose tags are here already is reviewed with its tags filled in too", () => {
    const raw: SheetLine[] = LIST.map((l, i) => ({ line: i + 1, cells: Object.fromEntries(KEYS.map((k, n) => [k, l[n]!])) }));
    expect(tagsFromAbove(raw)).toBe(3);
    expect(raw.map((r) => r.cells.tag)).toEqual(["EF-01", "EF-01", "EF-01", "TT-01", "EF-02", "EF-02"]);
    const grid = readFileSync(new URL("../web/components/PlantGrid.svelte", import.meta.url), "utf8");
    expect(grid).toMatch(/tagsFromAbove\(raw\);\s*if \(raw\.length\) paste = \{ raw/);
    expect(grid.match(/addPlantLines\(p, /g)).toHaveLength(2);
  });
});
