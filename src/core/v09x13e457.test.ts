import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { panelDataJson, panelData, PANEL_DATA_ROWS } from "./annotations";
import { FORMAT_VERSION } from "./model";
import { setCanopy, setGlandPlates, setPanelFrame, setPanelData, setPanelSize } from "./ops";
import { PANEL_SETTING_ROWS, panelRows, settingText } from "./panelrows";
import { elementTexts } from "./tags";

// v0.9 E457 (ruled 25 Dec 2026, 15:19: Panel data drives the panel's configuration; 16:56, on mock-up 07: as drawn,
// the gland plate's row its location only): each enclosure setting a Panel data row describes is set in that row and
// shapes the panel as Enclosure's control did; Enclosure's own controls for them go. Found on 0.9.145: the rows were
// free text beside Enclosure's ticks, so the panel and its data could disagree.
const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const row = (rows: ReturnType<typeof panelRows>, key: string) => rows.find((r) => r.key === key)!;

describe("v0.9 E457: the enclosure set from Panel data", () => {
  test("the four rows are the panel's: its size and what follows it, its frame, its gland plate's side, a canopy or none", () => {
    // The backplate's stand-off with them since v0.9 E488.
    expect([...PANEL_SETTING_ROWS]).toEqual(["enclosure", "frame", "glandPlate", "weather", "standoff"]);
    expect(PANEL_DATA_ROWS.findIndex((r) => r.key === "frame")).toBe(PANEL_DATA_ROWS.findIndex((r) => r.key === "mountPlate") + 1);
    const { project } = buildKs01(null);
    const rows = panelRows(project);
    expect(row(rows, "enclosure").value).toBe("900 × 1040 × 250 mm");
    expect(row(rows, "enclosure").setting).toBe("enclosure");
    expect(row(rows, "frame").value).toBe("None");
    // Worked out where it isn't set (v0.9 E259): KS-01's glands are laid out on its bottom and none on its top.
    expect(row(rows, "glandPlate").value).toBe("Bottom");
    expect(row(rows, "weather").value).toBe("None");
  });
  test("set in its row, it shapes the panel; the row reads the panel back, in Panel data and Build notes alike", () => {
    const { project } = buildKs01(null);
    setPanelSize(project, { w: 1000 });
    setPanelFrame(project, true);
    setCanopy(project, true);
    // One set of rows since v0.9 E537, each table printing those ticked for it.
    for (const which of ["panel", "build"] as const) {
      const rows = panelRows(project).map((r) => ({ ...r, [which]: true }));
      expect(row(rows, "enclosure").value).toBe("1000 × 1040 × 250 mm");
      expect(row(rows, "frame").value).toBe("Fitted");
      // A canopy puts the gland plates on the bottom, unless they're set (v0.9 E263).
      expect(row(rows, "glandPlate").value).toBe("Bottom");
      expect(row(rows, "weather").value).toBe("Rain canopy");
    }
    setGlandPlates(project, "top");
    expect(settingText(project, "glandPlate")).toBe("Top");
  });
  // A setting's row keeps nothing of its own since v0.9 E568: the Enclosure's words after its size went.
  test("written back, a setting's row keeps only its ticks: nothing after the Enclosure's size, nothing for the others", () => {
    const { project } = buildKs01(null);
    const rows = panelRows(project).map((r) => (r.key === "enclosure" ? { ...r, rest: "steel" } : r.key === "weather" ? { ...r, value: "typed over" } : r));
    setPanelData(project, rows);
    const kept = JSON.parse(project.panelData!);
    expect(kept.weather.value).toBe("");
    expect(row(panelRows(project), "enclosure").value).toBe("900 × 1040 × 250 mm");
    // Its two ticks (v0.9 E537): ticked for a Panel data table, not for Build notes, as it starts.
    expect(panelDataJson(panelData(project))).toContain('"enclosure":{"panel":true,"build":false,');
  });
  test("a table on a sheet prints the panel's: DB-01's door its size from the panel, alone (v0.9 E568)", () => {
    const { project } = buildDb01(null);
    const el = project.pages.flatMap((p) => p.elements).find((e) => e.symbol === "paneldata")!;
    const t = elementTexts(el, project) as { rows?: string[][] };
    expect(t.rows!.find((r) => r[0] === "Enclosure")![1]).toBe("800 × 1200 × 400 mm");
  });
  // Moved on by v0.9 E537: one grid, the Enclosure row's size typed in its value, the others picked from its list.
  test("in the Panel window's grid: the Enclosure row its size and its words, the others a list, ticked or not", () => {
    const g = web("PanelDataGrid.svelte");
    expect(g).toContain("const list = panelValueChoices(editor.project, r);");
    expect(g).toContain("for (const x of sets) rs = setPanelCell(p, rs, x.key, x.col as PanelCol, x.value);");
    expect(web("PanelWindow.svelte")).toContain("<PanelDataGrid {editor} />");
  });
  test("Enclosure keeps its doors and backplates; what moved goes from it, with a way to Panel data", () => {
    const e = web("PanelEnclosure.svelte");
    // The stand-off too since v0.9 E488: a row of Panel data.
    for (const gone of ["setPanelSize(", "setPanelFrame(", "setCanopy(", "setGlandPlates(", "> Rain canopy</label>", "> Mounting frame</label>", "setStandoff("]) expect(e).not.toContain(gone);
    expect(e).toContain('<button class="link" onclick={ondata} title="Panel data, where the panel\'s size and its enclosure\'s extras are set">Panel data →</button>');
    // Its one page since v0.9 E537.
    expect(web("PanelWindow.svelte")).toContain('<PanelEnclosure {editor} ondata={() => (picked = "data")} />');
  });
  test("the file format moves: the rows keep less of their own (R42: nothing older is opened)", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(128);
  });
});
