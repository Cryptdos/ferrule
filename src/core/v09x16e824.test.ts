/** v0.9 E824 (asked for 31 Dec 2026, 08:26 to 08:28): the set as a schedule to type. Here, what its rows say, take and make. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject, type Project } from "./model";
import { addElement, addLayoutSheet, addPage, addPlant, renamePage } from "./ops";
import { SHEET_CSV, addSheets, copySheets, dropSheets, moveSheets, readSheetType, setSheetCell, sheetCsvRows, sheetHolds, sheetText, sheetsOf, stepSheets } from "./sheetlist";

const titles = (p: Project) => sheetsOf(p).map((s) => s.title);
/** A project whose sheets are these, the first a new project's own. */
const set = (first: string, ...names: string[]) => { const p = newProject("t"); renamePage(p, p.pages[0]!.id, first); addSheets(p, names.map((title) => ({ title }))); return p; };
const id = (p: Project, title: string) => sheetsOf(p).find((s) => s.title === title)!.id;

describe("v0.9 E824: a set laid out in rows", () => {
  test("35 titles pasted into a new project are 35 sheets, numbered as they come; its one blank sheet is the first", () => {
    const p = newProject("t");
    const { made, left } = addSheets(p, Array.from({ length: 35 }, (_, i) => ({ title: `Sheet of ${i + 1}` })));
    expect([made.length, left, sheetsOf(p).length]).toEqual([35, [], 35]);
    expect(sheetsOf(p).map((s) => [s.number, s.title]).at(-1)).toEqual([35, "Sheet of 35"]);
    // One typed on its own is another sheet, whatever the first is.
    const q = newProject("t");
    addSheets(q, [{ title: "Notes" }]);
    expect(titles(q)).toEqual(["Sheet 1", "Notes"]);
    // One that's been given a title, or anything on it, is kept.
    const r = newProject("t");
    addElement(r, r.pages[0]!.id, "text", [10, 10]);
    addSheets(r, [{ title: "A" }, { title: "B" }]);
    expect(titles(r)).toEqual(["Sheet 1", "A", "B"]);
  });
  test("a line's type and boundary come with it; one that says nothing it knows is said, and its sheet's made", () => {
    const p = set("Cover", "Supplies");
    const { left } = addSheets(p, [{ title: "Door", type: "Layout", boundary: "Yes" }, { title: "Fans", type: "schem", boundary: "yes" }, { title: "Odd", type: "Poster" }, {}]);
    expect(sheetsOf(p).slice(2).map((s) => [s.title, sheetText(p, s, "type"), sheetText(p, s, "boundary")])).toEqual([["Door", "Layout", ""], ["Fans", "Schematic", "Yes"], ["Odd", "Schematic", "No"], ["", "Schematic", "No"]]);
    expect(left).toEqual(["Sheet 5: Poster isn't a type of sheet: Schematic or Layout"]);
  });
  test("put in where they're asked for: after a row, or before the first", () => {
    const p = set("A", "B");
    addSheets(p, [{ title: "A1" }, { title: "A2" }], id(p, "A"));
    addSheets(p, [{ title: "0" }, { title: "00" }], "first");
    expect(titles(p)).toEqual(["0", "00", "A", "A1", "A2", "B"]);
    expect(sheetsOf(p).map((s) => s.number)).toEqual([1, 2, 3, 4, 5, 6]);
  });
  test("moved: several together, in the order they're in; before one of themselves, or past the end, they stay a block", () => {
    const p = set("A", "B", "C", "D", "E");
    moveSheets(p, [id(p, "D"), id(p, "B")], id(p, "A"));
    expect(titles(p)).toEqual(["B", "D", "A", "C", "E"]);
    moveSheets(p, [id(p, "B"), id(p, "D")], id(p, "D"));
    expect(titles(p)).toEqual(["B", "D", "A", "C", "E"]);
    moveSheets(p, [id(p, "B")], null);
    expect(titles(p)).toEqual(["D", "A", "C", "E", "B"]);
    stepSheets(p, [id(p, "A"), id(p, "C")], 1);
    expect(titles(p)).toEqual(["D", "E", "A", "C", "B"]);
    stepSheets(p, [id(p, "D")], -1);
    stepSheets(p, [id(p, "B")], 1);
    expect(titles(p)).toEqual(["D", "E", "A", "C", "B"]);
    stepSheets(p, [id(p, "A"), id(p, "C")], -1);
    expect(titles(p)).toEqual(["D", "A", "C", "E", "B"]);
  });
  test("copied with what's on them, after the last of them; deleted, never the last sheet there is", () => {
    const p = set("A", "B", "C");
    addElement(p, id(p, "A"), "lamp", [30, 30]);
    copySheets(p, [id(p, "A"), id(p, "B")]);
    expect(titles(p)).toEqual(["A", "B", "A (copy)", "B (copy)", "C"]);
    expect(sheetsOf(p)[2]!.elements.length).toBe(1);
    dropSheets(p, sheetsOf(p).slice(1).map((s) => s.id));
    expect(titles(p)).toEqual(["A"]);
    expect(() => dropSheets(p, [id(p, "A")])).toThrow("at least one sheet");
  });
  test("a cell set as its settings set it; a sheet that's drawn on isn't made a layout, and says how much is in the way", () => {
    const p = set("A", "B");
    setSheetCell(p, id(p, "A"), "title", " Fans ");
    setSheetCell(p, id(p, "Fans"), "boundary", "Yes");
    expect(sheetsOf(p)[0]).toMatchObject({ title: "Fans", boundaryY: 88 });
    // Said again, one that's been moved stays where it is.
    sheetsOf(p)[0]!.boundaryY = 60;
    setSheetCell(p, id(p, "Fans"), "boundary", "Yes");
    expect(sheetsOf(p)[0]!.boundaryY).toBe(60);
    addElement(p, id(p, "Fans"), "lamp", [30, 30]);
    expect(() => setSheetCell(p, id(p, "Fans"), "type", "Layout")).toThrow("1 drawing items on it");
    setSheetCell(p, id(p, "B"), "type", "lay");
    expect(sheetText(p, sheetsOf(p)[1]!, "type")).toBe("Layout");
    expect(() => setSheetCell(p, id(p, "B"), "boundary", "Yes")).toThrow("a panel boundary is a schematic's");
    expect(() => setSheetCell(p, id(p, "B"), "holds", "x")).toThrow("read from the drawing");
    expect([readSheetType("Schematic"), readSheetType("L"), readSheetType(""), readSheetType("spare")]).toEqual(["schematic", "layout", undefined, undefined]);
  });
});

describe("v0.9 E824: what's on a sheet, read from the drawing", () => {
  test("its plant across it, then how many other parts; its tables by name; notes where there's nothing else", () => {
    const p = set("Plant", "Notes", "Tables", "Empty");
    const [plant, notes, tables, empty] = sheetsOf(p);
    for (const [tag, x] of [["FCU-02", 60], ["FCU-01", 20]] as const) { const it = addPlant(p, tag, "", ["1", "2"]); addElement(p, plant!.id, "plant-view", [x, 50], { params: { plant: it.id } } as never); }
    addElement(p, plant!.id, "lamp", [90, 30]);
    addElement(p, plant!.id, "coil", [95, 30]);
    addElement(p, plant!.id, "terminal", [98, 30]);
    addElement(p, notes!.id, "text", [10, 10]);
    addElement(p, notes!.id, "text", [10, 20]);
    addElement(p, tables!.id, "legend", [10, 10]);
    addElement(p, tables!.id, "text", [10, 60]);
    expect(sheetHolds(p, plant!)).toBe("FCU-01, FCU-02 · 2 other parts");
    expect(sheetHolds(p, notes!)).toBe("2 notes");
    expect(sheetHolds(p, tables!)).toMatch(/legend/i);
    expect(sheetHolds(p, empty!)).toBe("");
  });
  test("a title's fields read as they print; its CSV has the sheet's number first", () => {
    const p = newProject("t", "Boiler house");
    renamePage(p, sheetsOf(p)[0]!.id, "{project:title}: cover");
    addPage(p, "Second");
    addLayoutSheet(p, "Door");
    expect(sheetText(p, sheetsOf(p)[0]!, "title")).toBe("Boiler house: cover");
    expect(SHEET_CSV.map(([, h]) => h)).toEqual(["Sheet", "Title", "Type", "Panel boundary", "What's on it"]);
    expect(sheetCsvRows(p).map((r) => [r.sheet, r.title, r.type])).toEqual([["1", "Boiler house: cover", "Schematic"], ["2", "Second", "Schematic"], ["3", "Door", "Layout"]]);
  });
});

describe("v0.9 E824: where it is", () => {
  const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
  test("a schedule of Schedules', first in its list, with its CSV; opened from the sheet list's ▾ too", () => {
    const s = web("SchedulesDialog.svelte");
    expect(s).toContain('{ group: "Drawing", rows: [{ key: "sheets", name: "Sheets"');
    expect(s).toContain("<SheetsGrid {editor} />");
    expect(s).toContain('table("sheets", sheetCsvRows(editor.project), SHEET_CSV as never)');
    expect(web("SheetTree.svelte")).toContain('editor.showSchedule("sheets")');
  });
  test("a paste that names the sheets there and adds more is one undo (E815)", () => {
    expect(web("SheetsGrid.svelte")).toContain("together={(fn) => editor.together(fn)}");
  });
});
