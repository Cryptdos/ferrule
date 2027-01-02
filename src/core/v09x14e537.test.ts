/**
 * v0.9.x14 PR 5: Panel data and Build notes as one grid, each row ticked for either (v0.9 E537, as drafted). Found on
 * 0.9.153: the two pages held the same rows apart, each its own values, so the two tables could say different things.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { PANEL_DATA_ROWS, addPanelDataRow, panelData, panelDataJson } from "./annotations";
import { lockSaid } from "./doorlock";
import { layoutsToExport } from "./layoutsexport";
import { FORMAT_VERSION, newProject, type Project } from "./model";
import { addElement, ensurePanel, setPanelData } from "./ops";
import { PANEL_COLS, panelValueChoices, panelValueText, setEnclosureSize, setPanelCell, tickOf } from "./panelgrid";
import { panelRows } from "./panelrows";
import { elementTexts } from "./tags";
import { parseProject } from "./validate";

const web = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");
const printed = (p: Project, which: "panel" | "build") => {
  const el = p.pages.flatMap((x) => x.elements).find((e) => e.symbol === "paneldata" && (e.params.which === "build" ? "build" : "panel") === which)!;
  return (elementTexts(el, p) as { rows?: string[][] }).rows!;
};
const fresh = () => {
  const p = newProject("t");
  ensurePanel(p);
  const pg = p.pages[0]!.id;
  addElement(p, pg, "paneldata", [10, 10]);
  addElement(p, pg, "paneldata", [80, 10], { params: { which: "build" } });
  return p;
};
const set = (p: Project, key: string, col: "name" | "value" | "build" | "panel", value: string) => setPanelData(p, setPanelCell(p, panelRows(p), key, col, value));

describe("v0.9 E537: Panel data and Build notes, one set of rows", () => {
  test("a row each, one value and two ticks; the ticks start as each set's did", () => {
    const rows = panelData(newProject("t"));
    expect(rows.map((r) => r.key)).toEqual(PANEL_DATA_ROWS.map((r) => r.key));
    for (const r of rows) expect(Object.keys(r).sort()).toEqual(["build", "example", "key", "name", "panel", "value"]);
    expect(rows.filter((r) => r.panel).map((r) => r.key)).toEqual(PANEL_DATA_ROWS.filter((r) => r.on).map((r) => r.key));
    const from = PANEL_DATA_ROWS.findIndex((r) => r.key === "encMaterial");
    expect(rows.filter((r) => r.build).map((r) => r.key)).toEqual(PANEL_DATA_ROWS.slice(from).filter((r) => !["standoff", "spareFuses", "termLevels", "deviceLabels"].includes(r.key)).map((r) => r.key));
  });
  test("a value typed once prints in both tables where the row is ticked for both: the two never say different things", () => {
    const p = fresh();
    set(p, "maker", "build", "Yes");
    set(p, "maker", "value", "Example Panels");
    expect(printed(p, "panel").find((r) => r[0] === "Manufacturer")).toEqual(["Manufacturer", "Example Panels"]);
    expect(printed(p, "build").find((r) => r[0] === "Manufacturer")).toEqual(["Manufacturer", "Example Panels"]);
    set(p, "maker", "value", "Another Panels");
    expect([printed(p, "panel"), printed(p, "build")].map((t) => t.find((r) => r[0] === "Manufacturer")![1])).toEqual(["Another Panels", "Another Panels"]);
    // Unticked for one, it keeps its value and prints in the other alone.
    set(p, "maker", "panel", "No");
    expect(printed(p, "panel").some((r) => r[0] === "Manufacturer")).toBe(false);
    expect(printed(p, "build").find((r) => r[0] === "Manufacturer")![1]).toBe("Another Panels");
  });
  test("held as one JSON, each row its value and its two ticks; no build notes apart; the file format moves (R42)", () => {
    const p = fresh();
    set(p, "weight", "value", "85 kg");
    const json = JSON.parse(p.panelData!);
    expect(json.weight).toEqual({ panel: false, build: false, value: "85 kg" });
    expect(json._order).toEqual(PANEL_DATA_ROWS.map((r) => r.key));
    expect("buildNotes" in p).toBe(false);
    const back = parseProject(JSON.parse(JSON.stringify({ ...p, buildNotes: '{"weight":{"on":true,"value":"90 kg"}}' })));
    expect("buildNotes" in back).toBe(false);
    expect(panelData(back)).toEqual(panelData(p));
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(131);
    expect(web("../core/validate.ts")).not.toContain("buildNotes");
  });
  test("a row of your own: added ticked for both, its name typed, each tick its own", () => {
    const p = fresh();
    setPanelData(p, addPanelDataRow(panelRows(p), "Cable glands"));
    const own = panelData(p).at(-1)!;
    expect(own).toMatchObject({ name: "Cable glands", panel: true, build: true, own: true });
    set(p, own.key, "value", "Nylon, IP68");
    set(p, own.key, "panel", "No");
    set(p, own.key, "name", "Glands");
    expect(printed(p, "panel").some((r) => r[0] === "Glands")).toBe(false);
    expect(printed(p, "build").at(-1)).toEqual(["Glands", "Nylon, IP68"]);
    expect(JSON.parse(p.panelData!)._own).toEqual([{ id: "r1", name: "Glands", value: "Nylon, IP68", panel: false, build: true }]);
    // A built-in row's name isn't typed over.
    set(p, "maker", "name", "Maker");
    expect(panelData(p)[0]!.name).toBe("Manufacturer");
  });
  test("a tick as typed or pasted: Yes, y, true, 1, ✓ or x ticks it; anything else unticks it", () => {
    expect(["Yes", "y", "TRUE", "1", "✓", "x", " yes "].map(tickOf)).toEqual(Array(7).fill(true));
    expect(["No", "", "n", "0", "maybe"].map(tickOf)).toEqual(Array(5).fill(false));
  });
});

describe("v0.9 E537: the panel's own settings, set in their value", () => {
  // Set in its Values window since v0.9 E568, never typed as words; its size alone, what followed it gone.
  test("the Enclosure's size set in its Values window, never typed; printed as its size alone", () => {
    const p = fresh();
    expect(() => set(p, "enclosure", "value", "1000 × 1200 × 300 mm")).toThrow(/Values window/);
    setEnclosureSize(p, { w: "800", h: "1000", d: "250" });
    expect([p.panel!.w, p.panel!.h, p.panel!.d]).toEqual([800, 1000, 250]);
    expect(panelRows(p).find((r) => r.key === "enclosure")!.value).toBe("800 × 1000 × 250 mm");
    expect(printed(p, "panel").find((r) => r[0] === "Enclosure")![1]).toBe("800 × 1000 × 250 mm");
  });
  test("the frame, the gland plate and the weather protection picked from their lists; anything else refused", () => {
    const p = fresh();
    const row = (key: string) => panelRows(p).find((r) => r.key === key)!;
    expect(panelValueChoices(p, row("frame"))).toEqual(["None", "Fitted"]);
    expect(panelValueChoices(p, row("weather"))).toEqual(["None", "Rain canopy"]);
    expect(panelValueChoices(p, row("glandPlate"))).toEqual(["Auto (Top)", "Top", "Bottom"]);
    expect(panelValueChoices(p, row("maker"))).toBeUndefined();
    expect(panelValueText(p, row("glandPlate"))).toBe("Auto (Top)");
    set(p, "frame", "value", "Fitted");
    set(p, "weather", "value", "Rain canopy");
    expect([p.panel!.frame, p.panel!.canopy]).toEqual([true, true]);
    // A canopy puts the gland plates on the bottom by themselves (v0.9 E263): its *Auto* says so.
    expect(panelValueText(p, row("glandPlate"))).toBe("Auto (Bottom)");
    set(p, "glandPlate", "value", "Top");
    expect(p.panel!.glandPlates).toBe("top");
    set(p, "glandPlate", "value", "Auto (Bottom)");
    expect(p.panel!.glandPlates).toBeUndefined();
    expect(() => set(p, "frame", "value", "Maybe")).toThrow("Mounting frame is None or Fitted");
    expect(() => set(p, "glandPlate", "value", "Side")).toThrow("Gland plate is Auto, Top or Bottom");
    expect(() => set(p, "weather", "value", "Hood")).toThrow("Weather protection is None or Rain canopy");
  });
  test("the lock's key is the one Lock row's, whichever table shows it", () => {
    const p = fresh();
    set(p, "lock", "value", "Triangle 8 mm");
    expect(lockSaid(p)).toBe("Triangle 8 mm");
    set(p, "lock", "build", "No");
    expect(lockSaid(p)).toBe("Triangle 8 mm");
  });
  test("the layouts' page of the two tables comes with what's typed in a row ticked for either", () => {
    const p = fresh();
    const room = { w: 260, h: 160 };
    const has = () => layoutsToExport(p, true, room).some((x) => x.title === "Panel data and build notes");
    setPanelData(p, panelRows(p).map((r) => ({ ...r, panel: false, build: false })));
    set(p, "weight", "value", "85 kg");
    expect(has()).toBe(false);
    set(p, "weight", "build", "Yes");
    expect(has()).toBe(true);
  });
});

describe("v0.9 E537: KS-01 and the Panel window", () => {
  test("KS-01: its Panel data table the rows ticked for it as they start; its Build notes the build rows and Cable glands", () => {
    const { project } = buildKs01(null);
    expect(printed(project, "panel").map((r) => r[0])).toEqual(PANEL_DATA_ROWS.filter((r) => r.on).map((r) => r.name));
    expect(printed(project, "build").map((r) => r[0])).toEqual([...PANEL_DATA_ROWS.slice(24).filter((r) => !["standoff", "spareFuses"].includes(r.key)).map((r) => r.name), "Cable glands"]);
    expect(printed(project, "build").at(-1)).toEqual(["Cable glands", "Nylon, IP68"]);
    // One value a row: the build rows' values are the rows' own, not the build notes'.
    expect(panelData(project).find((r) => r.key === "encMaterial")).toMatchObject({ value: "Mild steel", panel: false, build: true });
    expect(panelDataJson(panelData(project))).not.toContain('"on"');
  });
  test("one page, one grid: its name, its value, then Build notes and Panel data, a tick box each", () => {
    const w = web("components/PanelWindow.svelte");
    expect(w).toContain('{ v: "data", name: "Panel data and build notes", sub: "The assembly\'s ratings, its enclosure and what the builder works to, a tick for each table" },');
    expect(w).not.toContain('name: "Panel data", sub');
    expect(w).not.toContain('name: "Build notes"');
    expect(w).toContain("<PanelDataGrid {editor} />");
    expect(PANEL_COLS.map((c) => c.label)).toEqual(["Row", "Value", "Build notes", "Panel data"]);
    const g = web("components/PanelDataGrid.svelte");
    expect(g).toContain('build: { text: r.build ? "Yes" : "No", tick: r.build, title: TICK_TITLE.build },');
    expect(g).toContain('panel: { text: r.panel ? "Yes" : "No", tick: r.panel, title: TICK_TITLE.panel },');
    expect(g).toContain('empty: { hint: "+ a row of your own: type its name", cols: { name: "its name" } }');
    expect(g).toContain("undo={() => editor.undo()}");
  });
  test("the grid's tick box: its cell's box, clicked or Space or Enter with it picked; typing doesn't edit it", () => {
    const d = web("components/DataGrid.svelte");
    expect(web("gridtypes.ts")).toContain("tick?: boolean;");
    // Clicked through its span since v0.9 E679, the box drawn from what's stored.
    expect(d).toContain('<span class="tkat" class:off={!canEdit(l, c.key)} onclick={(e) => canEdit(l, c.key) && tickClick(e, l.i, ci)}');
    expect(d).toContain('<input type="checkbox" class="tk" checked={cell.tick}');
    expect(d).toContain('if (tickAt()) return void flipTick();');
    expect(d).toContain('if (e.key === " ") flipTick();');
    expect(web("keys.ts")).toContain('{ id: "grid-tick", on: ["grid"], key: "Space", does: "ticks or unticks" },');
  });
});
