/** v0.9.x13 PR 8: the backplate's stand-off set in Panel data (v0.9 E488, ruled 26 Dec 2026, 07:20; widens v0.9 E457). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { PANEL_DATA_ROWS, panelSet } from "./annotations";
import { plateOff } from "./ga";
import { setPanelSet, setStandoff } from "./ops";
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
    for (const which of ["panel", "build"] as const) expect(row(panelRows(project, which), "standoff")).toMatchObject({ on: false, setting: "standoff", value: "51 mm" });
    // The build notes start with the build rows ticked, as before: the frame's is, the stand-off's isn't.
    expect(panelSet(project, "build").find((r) => r.key === "frame")!.on).toBe(true);
  });
  test("set in its row, it's the panel's: the 3D and Check read it as before; written back, the row keeps nothing of its own", () => {
    const { project } = buildKs01(null);
    setStandoff(project, 30);
    expect(plateOff(project)).toBe(30);
    expect(row(panelRows(project, "panel"), "standoff").value).toBe("30 mm");
    setPanelSet(project, "panel", panelRows(project, "panel").map((r) => (r.key === "standoff" ? { ...r, on: true } : r)));
    expect(JSON.parse(project.panelData!).standoff).toEqual({ on: true, value: "" });
    // Ticked, a table on a sheet prints it (v0.9 E489: ticked only says it's printed).
    const el = project.pages.flatMap((p) => p.elements).find((e) => e.symbol === "paneldata" && (e.params.shows ?? "panel") === "panel")!;
    expect((elementTexts(el, project) as { rows?: string[][] }).rows!.find((r) => r[0] === "Backplate stands off")).toEqual(["Backplate stands off", "30 mm"]);
  });
  test("the Panel window sets it in its row; the Enclosure page no longer does, and says where it's set", () => {
    const w = web("PanelWindow.svelte");
    expect(w).toContain('{:else if r.setting === "standoff"}');
    expect(w).toContain("onchange={(e) => editor.apply((p) => setStandoff(p, e.currentTarget.value === \"\" ? undefined : Number(e.currentTarget.value)))}");
    const e = web("PanelEnclosure.svelte");
    expect(e).not.toContain("Backplate stands off (mm)");
    expect(e).not.toContain("setStandoff(");
    expect(e).toContain("its size, mounting frame, gland plate, weather protection and backplate stand-off are set in Panel data.");
  });
});
