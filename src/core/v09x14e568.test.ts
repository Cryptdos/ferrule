import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { PANEL_DATA_ROWS } from "./annotations";
import type { Project } from "./model";
import { setPanelData } from "./ops";
import { ENCLOSURE_ROW, enclosureFields, setEnclosureSize, setPanelCell } from "./panelgrid";
import { panelRows } from "./panelrows";
import { elementTexts } from "./tags";
import { firstFault, mmFigure, readCells, splitCells } from "./valuefields";

// v0.9 E568 (ruled 27 Dec 2026, 07:01 to 07:22): the Enclosure's size a value of three, Width, Height and Depth, set in
// the one Values window a row's cell opens wherever it's made of several; shown joined, its size alone; three cells
// pasted into it fill them in order, anything else refused; copied flat. Found on 0.9.157: free text, no W × H × D.
const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const ks = () => buildKs01(null).project as Project;

describe("v0.9 E568: the Enclosure's size, a value of three", () => {
  test("its fields Width, Height and Depth, in mm, from the panel; shown joined, its size alone", () => {
    const p = ks();
    const vf = enclosureFields(p)!;
    expect(vf.title).toBe("Enclosure (W × H × D)");
    expect(vf.fields.map((f) => [f.label, f.unit, f.kind])).toEqual([["Width", "mm", "number"], ["Height", "mm", "number"], ["Depth", "mm", "number"]]);
    expect(vf.values).toEqual({ w: String(p.panel!.w), h: String(p.panel!.h), d: String(p.panel!.d) });
    expect(vf.join(vf.values)).toBe(`${p.panel!.w} × ${p.panel!.h} × ${p.panel!.d} mm`);
    expect(panelRows(p).find((r) => r.key === "enclosure")!.value).toBe(vf.join(vf.values));
    expect(PANEL_DATA_ROWS.find((r) => r.key === "enclosure")!.example).toBe("800 × 1000 × 300 mm");
  });

  test("each box checked as it's typed; Save says the first fault", () => {
    expect(mmFigure("")).toBe("Give it a figure");
    expect(mmFigure("0")).toBe("A figure over 0, in mm");
    expect(mmFigure("-20")).toBe("A figure over 0, in mm");
    expect(mmFigure("wide")).toBe("A figure over 0, in mm");
    expect(mmFigure("800")).toBeNull();
    const vf = enclosureFields(ks())!;
    expect(firstFault(vf, { w: "800", h: "", d: "0" })).toBe("Height: give it a figure");
    expect(firstFault(vf, { w: "800", h: "1000", d: "300" })).toBe("");
  });

  test("set from its window as one change; typed as words it's refused, saying where it's set", () => {
    const p = ks();
    setEnclosureSize(p, { w: "800", h: "1000", d: "300" });
    expect([p.panel!.w, p.panel!.h, p.panel!.d]).toEqual([800, 1000, 300]);
    expect(() => setPanelData(p, setPanelCell(p, panelRows(p), "enclosure", "value", "600 × 800 × 250 mm, steel"))).toThrow("Enclosure (W × H × D) is set in its Values window: double-click it, or paste its three values");
    expect([p.panel!.w, p.panel!.h, p.panel!.d]).toEqual([800, 1000, 300]);
  });

  test("three cells pasted, down or across, fill Width, Height and Depth in order; anything else refused, saying why", () => {
    const vf = enclosureFields(ks())!;
    expect(splitCells("800\t1000\t300")).toEqual(["800", "1000", "300"]);
    expect(splitCells("800\r\n1000\r\n300\r\n")).toEqual(["800", "1000", "300"]);
    expect(readCells(vf, splitCells("800\t1000\t300"))).toEqual({ w: "800", h: "1000", d: "300" });
    expect(readCells(vf, ["800 mm", "1000mm", "300"])).toEqual({ w: "800", h: "1000", d: "300" });
    expect(readCells(vf, ["800", "1000"])).toBe("Enclosure (W × H × D) takes 3 values, Width, Height, Depth: 2 were pasted. Double-click it to set them in its Values window");
    expect(readCells(vf, ["800 × 1000 × 300 mm"])).toMatch(/^Enclosure \(W × H × D\) takes 3 values.*one was pasted/);
    expect(readCells(vf, ["800", "0", "300"])).toBe("Not pasted into Enclosure (W × H × D): Height: a figure over 0, in mm");
  });

  test("the grid's row says what its value's made of; a sheet's table prints Enclosure, its size alone", () => {
    const p = ks();
    expect(ENCLOSURE_ROW).toBe("Enclosure (W × H × D)");
    const el = p.pages.flatMap((x) => x.elements).find((e) => e.symbol === "paneldata")!;
    const rows = (elementTexts(el, p) as { rows?: string[][] }).rows!;
    const enc = rows.find((r) => r[0] === "Enclosure");
    if (enc) expect(enc[1]).toBe(`${p.panel!.w} × ${p.panel!.h} × ${p.panel!.d} mm`);
    expect(rows.some((r) => r[0] === ENCLOSURE_ROW)).toBe(false);
    const grid = web("PanelDataGrid.svelte");
    expect(grid).toContain('r.setting === "enclosure" ? { text: ENCLOSURE_ROW,');
    expect(grid).toContain("fields: { ...size, save: (v) => void editor.apply((p: Project) => setEnclosureSize(p, v)) }");
  });

  test("the Values window: its head the row's title, Save an icon, no Cancel; the grid edge to edge; 360 px to start", () => {
    const vw = web("ValuesWindow.svelte");
    expect(vw).toContain('<Modal title="Values" store="values" width={360} pad="0" {onclose}>');
    expect(vw).toContain('<h3 title={vf.title}>{vf.title}</h3>');
    expect(vw).toContain('disabled={!!fault} title={fault ? `Not saved: ${fault}` : "Save: written back into the cell as one change (Enter)"} aria-label="Save"');
    expect(vw).toContain('{#if vf.from}<p class="vfrom"');
    expect(vw).not.toMatch(/>Cancel</);
    expect(vw).toContain('if (e.key !== "Enter"');
    expect(vw).toContain("<PropGrid plain fits {rows} onchange={set} onlive={set} label={vf.title} />");
  });

  test("the one grid opens it for any cell made of several; pastes into it; never clears or fills it", () => {
    const dg = web("DataGrid.svelte");
    expect(readFileSync(new URL("../web/gridtypes.ts", import.meta.url), "utf8")).toContain("fields?: HeldFields;");
    expect(dg).toContain("valuesAt = { fields: several, ...(first !== undefined ? { start: first } : {}) };");
    expect(dg).toContain("if (several) return pasteSeveral(several, withoutHeads(text));");
    expect(dg).toContain("if (readonly || !editable(r, k) || r.cells[k]?.fields) return null;");
    expect(dg).toContain("{#if valuesAt}<ValuesWindow fields={valuesAt.fields} start={valuesAt.start}");
  });
});
