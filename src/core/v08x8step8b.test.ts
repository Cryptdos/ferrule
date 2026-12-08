/** v0.8.x8 step 8b: build notes in the Panel data table (E150). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { PANEL_DATA_ROWS, addPanelDataRow, movePanelDataRow, panelData, panelDataJson } from "./annotations";
import { newProject } from "./model";
import { addElement } from "./ops";
import { localGeometry } from "./symbols";
import { elementTexts } from "./tags";
import { parseProject } from "./validate";

const table = () => {
  const p = newProject("x");
  return { p, el: addElement(p, p.pages[0]!.id, "paneldata", [10, 10]) };
};
const texts = (p: ReturnType<typeof newProject>, el: ReturnType<typeof addElement>) => localGeometry(el, elementTexts(el, p)).prims.flatMap((x) => (x.t === "text" ? [x.text] : []));

describe("E150: build rows", () => {
  test("sixteen more, none ticked to start, after the ratings", () => {
    const build = PANEL_DATA_ROWS.slice(24);
    expect(build.map((r) => r.name)).toEqual([
      "Enclosure material",
      "Enclosure finish",
      "Mounting plate",
      "Gland plate",
      "Mains cable entry",
      "Controls cable entry",
      "Outgoing cables",
      "Mounting",
      "Plinth",
      "Door type",
      "Door hinge",
      "Lock",
      "Weather protection",
      "Ventilation and cooling",
      "Anti-condensation heater",
      "Lifting eyes",
    ]);
    expect(build.some((r) => r.on)).toBe(false);
    const { el } = table();
    expect(panelData(el).filter((r) => r.on)).toHaveLength(11);
  });
});

describe("E150: rows of your own, moved, and a heading typed", () => {
  test("a row of your own: named, valued, printed with the rest, deleted", () => {
    const { p, el } = table();
    const rows = addPanelDataRow(panelData(el), "Cable glands").map((r) => (r.own ? { ...r, value: "Nylon, IP68" } : r));
    el.params.data = panelDataJson(rows);
    expect(panelData(el).at(-1)).toMatchObject({ name: "Cable glands", value: "Nylon, IP68", on: true, own: true });
    expect(texts(p, el)).toContain("Cable glands");
    el.params.data = panelDataJson(panelData(el).filter((r) => !r.own));
    expect(texts(p, el)).not.toContain("Cable glands");
  });
  test("any row moves up or down among the rest, and the table prints in that order", () => {
    const { p, el } = table();
    let rows = addPanelDataRow(panelData(el), "First");
    for (let i = 0; i < 40; i++) rows = movePanelDataRow(rows, rows.at(-1)!.own ? rows.at(-1)!.key : rows.find((r) => r.own)!.key, -1);
    expect(rows[0]!.name).toBe("First");
    rows = movePanelDataRow(rows, "maker", -1);
    expect(rows.slice(0, 2).map((r) => r.key)).toEqual(["maker", rows[1]!.key]);
    el.params.data = panelDataJson(rows);
    const drawn = texts(p, el).filter((t) => ["First", "Manufacturer"].includes(t));
    expect(drawn).toEqual(["Manufacturer", "First"]);
  });
  test("the heading is typed: PANEL DATA to start", () => {
    const { p, el } = table();
    expect(texts(p, el)[0]).toBe("PANEL DATA");
    el.params.heading = "BUILD NOTES";
    expect(texts(p, el)[0]).toBe("BUILD NOTES");
  });
  test("each table keeps its own; saved and opened again", () => {
    const { p, el } = table();
    el.params.data = panelDataJson(addPanelDataRow(panelData(el), "Mine"));
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(panelData(back.pages[0]!.elements[0]!).at(-1)!.name).toBe("Mine");
  });
  test("KS-01's backplate: PANEL DATA as it starts, and BUILD NOTES with the build rows and one of its own", () => {
    const { project: ks, parts } = buildKs01(null);
    expect(panelData(parts.panelData!).filter((r) => r.on).map((r) => r.key)).toEqual(PANEL_DATA_ROWS.filter((r) => r.on).map((r) => r.key));
    const notes = panelData(parts.buildNotes!).filter((r) => r.on);
    expect(notes.map((r) => r.name)).toEqual([...PANEL_DATA_ROWS.slice(24).map((r) => r.name), "Cable glands"]);
    expect(texts(ks, parts.buildNotes!)[0]).toBe("BUILD NOTES");
  });
});
