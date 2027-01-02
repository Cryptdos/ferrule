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
  test("sixteen more, none ticked to start, after the ratings (seventeen with v0.9 E457's Mounting frame, eighteen with v0.9 E488's stand-off)", () => {
    const build = PANEL_DATA_ROWS.slice(24);
    expect(build.map((r) => r.name)).toEqual([
      "Enclosure material",
      "Enclosure finish",
      "Mounting plate",
      "Mounting frame",
      // The backplate's stand-off, the panel's own too (v0.9 E488).
      "Backplate stands off",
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
      // How many to send with the panel (v0.9 E943), unticked in both tables to start.
      "Spare fuses",
      // Two with a way or another (v0.9 E947, E950), the same.
      "Terminal levels",
      "Device labels",
    ]);
    expect(build.some((r) => r.on)).toBe(false);
    const { p } = table();
    expect(panelData(p).filter((r) => r.panel)).toHaveLength(11);
    // The build notes (v0.9 E14) start with the build rows ticked, but the stand-off's (v0.9 E488: unticked to start);
    // a tick each in one set of rows since v0.9 E537.
    expect(panelData(p).filter((r) => r.build).map((r) => r.name)).toEqual(build.filter((r) => !["standoff", "spareFuses", "termLevels", "deviceLabels"].includes(r.key)).map((r) => r.name));
  });
});

// Moved on by v0.9 E14: the rows are the project's (its panel data and build notes), a table showing one of them; and
// by v0.9 E537: one set of rows, each ticked for either table.
describe("E150: rows of your own, moved, and a heading (v0.9 E14: the panel's; v0.9 E537: one set, two ticks)", () => {
  test("a row of your own: named, valued, printed with the rest, deleted", () => {
    const { p, el } = table();
    const rows = addPanelDataRow(panelData(p), "Cable glands").map((r) => (r.own ? { ...r, value: "Nylon, IP68" } : r));
    p.panelData = panelDataJson(rows);
    // Added ticked for both tables (v0.9 E537), as a row added was ticked for its own.
    expect(panelData(p).at(-1)).toMatchObject({ name: "Cable glands", value: "Nylon, IP68", panel: true, build: true, own: true });
    expect(texts(p, el)).toContain("Cable glands");
    p.panelData = panelDataJson(panelData(p).filter((r) => !r.own));
    expect(texts(p, el)).not.toContain("Cable glands");
  });
  test("any row moves up or down among the rest, and the table prints in that order", () => {
    const { p, el } = table();
    let rows = addPanelDataRow(panelData(p), "First");
    for (let i = 0; i < PANEL_DATA_ROWS.length; i++) rows = movePanelDataRow(rows, rows.at(-1)!.own ? rows.at(-1)!.key : rows.find((r) => r.own)!.key, -1);
    expect(rows[0]!.name).toBe("First");
    rows = movePanelDataRow(rows, "maker", -1);
    expect(rows.slice(0, 2).map((r) => r.key)).toEqual(["maker", rows[1]!.key]);
    p.panelData = panelDataJson(rows);
    const drawn = texts(p, el).filter((t) => ["First", "Manufacturer"].includes(t));
    expect(drawn).toEqual(["Manufacturer", "First"]);
  });
  test("its heading is the set it shows: PANEL DATA to start, BUILD NOTES", () => {
    const { p, el } = table();
    expect(texts(p, el)[0]).toBe("PANEL DATA");
    el.params.which = "build";
    expect(texts(p, el)[0]).toBe("BUILD NOTES");
  });
  test("the project keeps its own; saved and opened again", () => {
    const { p } = table();
    p.panelData = panelDataJson(addPanelDataRow(panelData(p), "Mine"));
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(panelData(back).at(-1)!.name).toBe("Mine");
  });
  test("KS-01: PANEL DATA as it starts, and BUILD NOTES with the build rows and one of its own", () => {
    const { project: ks, parts } = buildKs01(null);
    expect(panelData(ks).filter((r) => r.panel).map((r) => r.key)).toEqual(PANEL_DATA_ROWS.filter((r) => r.on).map((r) => r.key));
    const notes = panelData(ks).filter((r) => r.build);
    expect(notes.map((r) => r.name)).toEqual([...PANEL_DATA_ROWS.slice(24).filter((r) => !["standoff", "spareFuses"].includes(r.key)).map((r) => r.name), "Cable glands"]);
    expect(texts(ks, parts.buildNotes!)[0]).toBe("BUILD NOTES");
  });
});

