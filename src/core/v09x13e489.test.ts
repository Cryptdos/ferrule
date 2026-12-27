/** v0.9.x13 PR 8: a Panel data row set apart from its tick to show it (v0.9 E489, ruled 26 Dec 2026, 07:36). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { setPanelData } from "./ops";
import { panelRows } from "./panelrows";
import { elementTexts } from "./tags";

// The one grid since v0.9 E537: a value cell and two tick boxes a row.
const win = readFileSync(new URL("../web/components/PanelDataGrid.svelte", import.meta.url), "utf8");

describe("v0.9 E489: a row is set whether it's ticked or not; its tick says only whether it's printed", () => {
  test("every row's value is open to typing, ticked or not; the tick's title says what it does", () => {
    expect(win).toContain('const editable = (row: GRow, c: string) => c !== "name" || !!byKey.get(row.id)?.own;');
    expect(win).toContain('build: "Ticked, a Build notes table on a sheet shows this row; unticked, it keeps its value and isn\'t printed there",');
    expect(win).toContain('panel: "Ticked, a Panel data table on a sheet shows this row; unticked, it keeps its value and isn\'t printed there",');
    // Each table's count of its ticked.
    expect(win).toContain('<span class="dim">{counts.build} on Build notes · {counts.panel} on Panel data</span>');
  });
  test("set unticked, a row keeps its value and isn't printed; ticked, KS-01's Panel data table on sheet 13 prints it", () => {
    const { project } = buildKs01(null);
    const set = (on: boolean) => setPanelData(project, panelRows(project).map((r) => (r.key === "weight" ? { ...r, panel: on, value: "85 kg" } : r)));
    const printed = () => {
      const el = project.pages.flatMap((p) => p.elements).find((e) => e.symbol === "paneldata" && (e.params.shows ?? "panel") === "panel")!;
      return (elementTexts(el, project) as { rows?: string[][] }).rows!;
    };
    set(false);
    expect(panelRows(project).find((r) => r.key === "weight")).toMatchObject({ panel: false, value: "85 kg" });
    expect(printed().some((r) => r[0] === "Weight")).toBe(false);
    set(true);
    expect(printed().find((r) => r[0] === "Weight")).toEqual(["Weight", "85 kg"]);
  });
});
