import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { newProject, type Project } from "./model";
import { addGaItem, addGaPage, addLayoutSheet, addPage, deletePage, movePage, setPageType } from "./ops";
import { isSurface, sheetCount, sheetName, sheetsOf, surfacesOf } from "./panel";
import { titleBlock } from "./titleblock";
import { parseProject } from "./validate";

const src = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");
const bare = (): Project => {
  const p = newProject("t");
  return p;
};

describe("v0.9 E1 (step 1a): a panel's surfaces apart from its sheets", () => {
  test("a backplate or a door is a surface, kept after every sheet in the order made; a layout sheet is a sheet", () => {
    const p = bare();
    const s1 = p.pages[0]!;
    const back = addGaPage(p, "", { scale: 5, enclosure: { w: 600, h: 800 }, view: "backplate" }, s1.id);
    const door = addGaPage(p, "", { scale: 5, enclosure: { w: 600, h: 800 }, view: "door-front" }, s1.id);
    const inside = addGaPage(p, "", { scale: 5, enclosure: { w: 600, h: 800 }, view: "door-back", of: door.id });
    const lay = addLayoutSheet(p, "Layouts", s1.id);
    const s3 = addPage(p, "Three");
    expect(p.pages.map((x) => x.title)).toEqual(["Sheet 1", "Layouts", "Three", "Backplate", "Door", "Door: inside"]);
    expect([back, door, inside].every(isSurface)).toBe(true);
    expect(isSurface(lay)).toBe(false);
    expect(lay.ga?.view).toBe("detail");
    // Sheets numbered by place; surfaces counted on after them, never shown.
    expect([s1.number, lay.number, s3.number]).toEqual([1, 2, 3]);
    expect(sheetCount(p)).toBe(3);
    expect(sheetsOf(p).length).toBe(3);
    expect(surfacesOf(p).map((x) => x.title)).toEqual(["Backplate", "Door", "Door: inside"]);
  });

  test("a sheet added after a surface goes at the end of the sheets; a page moves only among its own", () => {
    const p = bare();
    const door = addGaPage(p, "Door", { scale: 5, enclosure: { w: 400, h: 500 }, view: "door-front" });
    const back = addGaPage(p, "Plate", { scale: 5, enclosure: { w: 400, h: 500 }, view: "backplate" });
    const two = addPage(p, "Two", door.id);
    expect(p.pages.map((x) => x.title)).toEqual(["Sheet 1", "Two", "Door", "Plate"]);
    movePage(p, back.id, 0);
    expect(p.pages.map((x) => x.title)).toEqual(["Sheet 1", "Two", "Plate", "Door"]);
    movePage(p, two.id, 0);
    expect(p.pages.map((x) => x.title)).toEqual(["Two", "Sheet 1", "Plate", "Door"]);
    // A sheet never moves past a surface.
    movePage(p, two.id, 9);
    expect(p.pages.map((x) => x.title)).toEqual(["Sheet 1", "Two", "Plate", "Door"]);
  });

  test("the last sheet can't go while surfaces remain; a surface can always go", () => {
    const p = bare();
    const door = addGaPage(p, "Door", { scale: 5, enclosure: { w: 400, h: 500 }, view: "door-front" });
    expect(() => deletePage(p, p.pages[0]!.id)).toThrow("at least one sheet");
    deletePage(p, door.id);
    expect(surfacesOf(p)).toEqual([]);
  });

  test("a sheet made a layout is a layout sheet, not a backplate", () => {
    const p = bare();
    setPageType(p, p.pages[0]!.id, "layout");
    expect(p.pages[0]!.ga?.view).toBe("detail");
    expect(isSurface(p.pages[0]!)).toBe(false);
  });

  test("the title block counts sheets, not surfaces", () => {
    const p = bare();
    addGaPage(p, "Door", { scale: 5, enclosure: { w: 400, h: 500 }, view: "door-front" });
    addPage(p, "Two");
    const tb = titleBlock(p, p.pages[1]!);
    expect(tb.cells.find((c) => c.label === "Sheet")!.value).toBe("2 of 2");
  });

  test("Check names a surface by its name, a sheet by its number", () => {
    const p = bare();
    const door = addGaPage(p, "Door", { scale: 5, enclosure: { w: 400, h: 500 }, view: "door-front" });
    addGaItem(p, door.id, { kind: "label", x: 380, y: 480, w: 60, h: 40, text: "OFF THE DOOR", textMm: 5 });
    const msgs = checkProject(p).map((f) => f.message);
    expect(msgs.some((m) => m.startsWith("Door:"))).toBe(true);
    expect(msgs.some((m) => /Sheet 2\b/.test(m))).toBe(false);
    expect(sheetName(door)).toBe("Door");
    expect(sheetName(p.pages[0]!)).toBe("Sheet 1");
  });

  test("a file keeps its surfaces after its sheets, renumbered, whatever order it holds them in", () => {
    const p = bare();
    addGaPage(p, "Door", { scale: 5, enclosure: { w: 400, h: 500 }, view: "door-front" });
    addPage(p, "Two");
    const raw = JSON.parse(JSON.stringify(p));
    raw.pages = [raw.pages[2], raw.pages[0], raw.pages[1]];
    const back = parseProject(raw);
    expect(back.pages.map((x) => [x.title, x.number, !!x.surface])).toEqual([
      ["Sheet 1", 1, false],
      ["Two", 2, false],
      ["Door", 3, true],
    ]);
  });

  test("the examples: each layout a surface, a layout sheet in its place, no sheet's number moved", () => {
    const { project: ks } = buildKs01(null);
    expect(surfacesOf(ks).map((x) => x.title)).toEqual(["Door", "Door: inside", "Left side", "Backplate C1", "Backplate C2", "Right side", "Top", "Bottom", "Wall C1|C2: left face", "Wall C1|C2: right face"]);
    const at = (n: number) => sheetsOf(ks)[n - 1]!;
    expect([at(12).title, at(13).title, at(21).title, at(22).title]).toEqual(["Door", "Backplate", "Label plates", "Inside the door"]);
    expect([12, 13, 21, 22].every((n) => at(n).ga?.view === "detail")).toBe(true);
    const cp = buildCp01(null).project;
    expect(surfacesOf(cp).map((x) => x.title)).toEqual(["Door", "Door: inside", "Left side", "Backplate", "Right side", "Top", "Bottom"]);
    expect([sheetsOf(cp)[2]!.title, sheetsOf(cp)[4]!.title]).toEqual(["General arrangement: door", "General arrangement: backplate"]);
  }, 120_000);

  test("SOURCE: the browser's two groups, no surface to add, a surface with no border or title block", () => {
    // The Panel group went with v0.9 E15, and the browser's Panel button with v0.9 E119: the panel is a workbench.
    expect(src("components/Browser.svelte")).not.toContain("openPanel");
    expect(src("components/SheetTree.svelte")).toContain(">Layout sheet</button>");
    // *Surface…* went with v0.9 E85: the panel's surfaces are always there.
    expect(src("components/SheetTree.svelte")).not.toContain("Surface…");
    expect(src("components/Sheet.svelte")).toContain("{#if !page.surface && !bare}<Frame />{/if}");
    expect(src("components/PrintView.svelte")).toContain(": sheetsOf(project));");
  });
});
