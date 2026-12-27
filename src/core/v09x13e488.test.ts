/** v0.9.x13 PR 8: the backplate's stand-off set in Panel data (v0.9 E488, ruled 26 Dec 2026, 07:20; widens v0.9 E457). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { PANEL_DATA_ROWS, panelData } from "./annotations";
import { plateOff } from "./ga";
import { setPanelData, setStandoff } from "./ops";
import { setPanelCell } from "./panelgrid";
import { PANEL_SETTING_ROWS, panelRows } from "./panelrows";
import { elementTexts } from "./tags";

const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const row = (rows: ReturnType<typeof panelRows>, key: string) => rows.find((r) => r.key === key)!;

describe("v0.9 E488: Backplate stands off, a row of Panel data with the panel's other settings", () => {
  test("its row after Mounting frame, the panel's own; unticked to start in Panel data and Build notes alike", () => {
    expect(PANEL_SETTING_ROWS).toContain("standoff");
    const i = PANEL_DATA_ROWS.findIndex((r) => r.key === "standoff");
    expect(PANEL_DATA_ROWS[i]).toMatchObject({ name: "Backplate stands off", on: false });
    expect(PANEL_DATA_ROWS[i - 1]!.key).toBe("frame");
    const { project } = buildKs01(null);
    // One row since v0.9 E537, a tick for each table.
    expect(row(panelRows(project), "standoff")).toMatchObject({ panel: false, build: false, setting: "standoff", value: "51 mm" });
    // The build notes start with the build rows ticked, as before: the frame's is, the stand-off's isn't.
    expect(panelData(project).find((r) => r.key === "frame")!.build).toBe(true);
  });
  test("set in its row, it's the panel's: the 3D and Check read it as before; written back, the row keeps nothing of its own", () => {
    const { project } = buildKs01(null);
    setStandoff(project, 30);
    expect(plateOff(project)).toBe(30);
    expect(row(panelRows(project), "standoff").value).toBe("30 mm");
    setPanelData(project, panelRows(project).map((r) => (r.key === "standoff" ? { ...r, panel: true } : r)));
    expect(JSON.parse(project.panelData!).standoff).toEqual({ panel: true, build: false, value: "" });
    // Ticked, a table on a sheet prints it (v0.9 E489: ticked only says it's printed).
    const el = project.pages.flatMap((p) => p.elements).find((e) => e.symbol === "paneldata" && (e.params.shows ?? "panel") === "panel")!;
    expect((elementTexts(el, project) as { rows?: string[][] }).rows!.find((r) => r[0] === "Backplate stands off")).toEqual(["Backplate stands off", "30 mm"]);
  });
  // Moved on by v0.9 E537: its figure typed in the grid's value, emptied back to 51 mm.
  test("the Panel window sets it in its row; the Enclosure page no longer does, and says where it's set", () => {
    const { project } = buildKs01(null);
    setPanelCell(project, panelRows(project), "standoff", "value", "40 mm");
    expect(plateOff(project)).toBe(40);
    setPanelCell(project, panelRows(project), "standoff", "value", "");
    expect(plateOff(project)).toBe(51);
    expect(() => setPanelCell(project, panelRows(project), "standoff", "value", "far")).toThrow("How far a backplate stands off is in mm");
    const e = web("PanelEnclosure.svelte");
    expect(e).not.toContain("Backplate stands off (mm)");
    expect(e).not.toContain("setStandoff(");
    expect(e).toContain("its size, mounting frame, gland plate, weather protection and backplate stand-off are set in Panel data.");
  });
});
