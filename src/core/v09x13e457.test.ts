import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { panelDataJson, panelSet, PANEL_DATA_ROWS } from "./annotations";
import { FORMAT_VERSION } from "./model";
import { setCanopy, setGlandPlates, setPanelFrame, setPanelSet, setPanelSize } from "./ops";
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
    const rows = panelRows(project, "panel");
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
    for (const which of ["panel", "build"] as const) {
      const rows = panelRows(project, which);
      expect(row(rows, "enclosure").value).toBe("1000 × 1040 × 250 mm");
      expect(row(rows, "frame").value).toBe("Fitted");
      // A canopy puts the gland plates on the bottom, unless they're set (v0.9 E263).
      expect(row(rows, "glandPlate").value).toBe("Bottom");
      expect(row(rows, "weather").value).toBe("Rain canopy");
    }
    setGlandPlates(project, "top");
    expect(settingText(project, "glandPlate")).toBe("Top");
  });
  test("written back, a setting's row keeps only its own: the Enclosure's words after its size, nothing for the others", () => {
    const { project } = buildKs01(null);
    const rows = panelRows(project, "panel").map((r) => (r.key === "enclosure" ? { ...r, rest: "steel" } : r.key === "weather" ? { ...r, value: "typed over" } : r));
    setPanelSet(project, "panel", rows);
    const kept = JSON.parse(project.panelData!);
    expect(kept.enclosure.value).toBe("steel");
    expect(kept.weather.value).toBe("");
    expect(row(panelRows(project, "panel"), "enclosure").value).toBe("900 × 1040 × 250 mm, steel");
    expect(panelDataJson(panelSet(project, "panel"))).toContain('"enclosure":{"on":true,"value":"steel"}');
  });
  test("a table on a sheet prints the panel's: DB-01's door its size from the panel, its words after it", () => {
    const { project } = buildDb01(null);
    const el = project.pages.flatMap((p) => p.elements).find((e) => e.symbol === "paneldata")!;
    const t = elementTexts(el, project) as { rows?: string[][] };
    expect(t.rows!.find((r) => r[0] === "Enclosure")![1]).toBe("800 × 1200 × 400 mm, steel, grey");
  });
  test("in the Panel window: the Enclosure row three sizes and its words, the others a drop-down, ticked or not", () => {
    const w = web("PanelWindow.svelte");
    expect(w).toContain("{@const rows = panelRows(editor.project, which)}");
    expect(w).toContain("{#if r.setting && box}");
    expect(w).toContain('onchange={(e) => editor.apply((p) => setPanelSize(p, { w: Number(e.currentTarget.value) }))}');
    expect(w).toContain('<option value="">None</option><option value="on">Fitted</option>');
    expect(w).toContain('<option value="">Auto ({autoGland === "top" ? "Top" : "Bottom"})</option><option value="top">Top</option><option value="bottom">Bottom</option>');
    expect(w).toContain('<option value="">None</option><option value="canopy">Rain canopy</option>');
  });
  test("Enclosure keeps its doors and backplates; what moved goes from it, with a way to Panel data", () => {
    const e = web("PanelEnclosure.svelte");
    // The stand-off too since v0.9 E488: a row of Panel data.
    for (const gone of ["setPanelSize(", "setPanelFrame(", "setCanopy(", "setGlandPlates(", "> Rain canopy</label>", "> Mounting frame</label>", "setStandoff("]) expect(e).not.toContain(gone);
    expect(e).toContain('<button class="link" onclick={ondata} title="Panel data, where the panel\'s size and its enclosure\'s extras are set">Panel data →</button>');
    expect(web("PanelWindow.svelte")).toContain('<PanelEnclosure {editor} ondata={() => (picked = "panel")} />');
  });
  test("the file format moves: the rows keep less of their own (R42: nothing older is opened)", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(128);
  });
});
