import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { panelDataJson, panelData } from "./annotations";
import { FORMAT_VERSION } from "./model";
import { addElement, setPanelData } from "./ops";
import { localGeometry } from "./symbols";
import { elementTexts } from "./tags";
import { parseProject } from "./validate";

const texts = (p: Parameters<typeof elementTexts>[1], el: Parameters<typeof elementTexts>[0]) => localGeometry(el, elementTexts(el, p)).prims.flatMap((x) => (x.t === "text" ? [x.text] : []));
const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

// v0.9 E14: one place for the panel's settings.
describe("v0.9 E14: one place for the panel's settings", () => {
  test("the panel data and build notes are held once on the project; every table showing a set follows it", () => {
    const { project: ks, parts } = buildKs01(null);
    const sheet = ks.pages.find((p) => p.elements.includes(parts.panelData!))!;
    const second = addElement(ks, sheet.id, "paneldata", [10, 60]);
    // One value a row since v0.9 E537: ticked for Panel data, not for Build notes.
    const rows = panelData(ks).map((r) => (r.key === "maker" ? { ...r, panel: true, value: "Example Panels" } : r));
    setPanelData(ks, rows);
    // As the editor has it: each edit a project of its own.
    const after = structuredClone(ks);
    const at = (id: string) => after.pages.flatMap((p) => p.elements).find((e) => e.id === id)!;
    for (const el of [parts.panelData!, second]) expect(texts(after, at(el.id))).toContain("Example Panels");
    expect(texts(after, at(parts.buildNotes!.id))).not.toContain("Example Panels");
    expect(texts(after, at(parts.buildNotes!.id))[0]).toBe("BUILD NOTES");
  });
  test("no surface carries a Panel data table: each is on its view's layout sheet", { timeout: 30000 }, () => {
    for (const { project } of [buildKs01(null), buildCp02(null)]) {
      expect(project.pages.filter((p) => p.surface).some((p) => p.elements.some((e) => e.symbol === "paneldata"))).toBe(false);
      expect(project.pages.filter((p) => !p.surface && p.ga).some((p) => p.elements.some((e) => e.symbol === "paneldata"))).toBe(true);
    }
  });
  test("kept in the file; the format moved on", { timeout: 30000 }, () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(90);
    const { project: cp } = buildCp02(null);
    const back = parseProject(JSON.parse(JSON.stringify(cp)));
    expect(panelData(back)).toEqual(panelData(cp));
    expect(panelDataJson(panelData(back))).toBe(panelDataJson(panelData(cp)));
  });
  // Panel data and Build notes one page since v0.9 E537.
  test("the Panel window: Enclosure, Rules of thumb, Panel data and build notes; from Layout's bar; a surface's settings point to it", () => {
    const w = src("web/components/PanelWindow.svelte");
    for (const n of ['name: "Enclosure"', 'name: "Rules of thumb"', 'name: "Panel data and build notes"']) expect(w).toContain(n);
    expect(w).not.toContain('name: "Build notes"');
    expect(src("web/components/PanelDataGrid.svelte")).toContain("setPanelData(p, rs);");
    expect(src("web/components/EditorView.svelte")).toContain('label="Panel…" active={!!open.panel}');
    const g = src("web/components/GaProps.svelte");
    expect(g).not.toContain("Panel's rules of thumb, and the pack's fixings");
    expect(g).toContain("its size, its doors and its plate are set in the Panel window.");
    expect(src("web/docking.svelte.ts")).toContain('panel: "Panel",');
  });
});
