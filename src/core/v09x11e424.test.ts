import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { gridFootKeys, KEYS } from "../web/keys";

/** v0.9 E424: Schedules as a read-only grid. */
const web = (n: string) => readFileSync(new URL(`../web/components/${n}.svelte`, import.meta.url), "utf8");
const dlg = web("SchedulesDialog");
const sg = web("SchedGrid");
const grid = web("DataGrid");

describe("v0.9 E424: Schedules as a read-only grid", () => {
  test("every schedule but the test sheets' list is E419's grid, read only, its columns as its table had them", () => {
    expect(sg).toContain("<DataGrid readonly {groups} cols={gcols}");
    for (const cols of ["TERMINAL_COLS", "POINTS_COLS", "IO_COLS", "PLANT_COLS", "NET_COLS", "LABEL_COLS"]) expect(dlg).toContain(`<SchedGrid cols={${cols}}`);
    for (const label of ['label="Wire markers, grouped"', 'label="Wire markers"', 'label="Terminal markers"', 'label="Cut list"', 'label="Bill of materials"', 'label="Cables"', 'label="Patch leads and bus cables"']) expect(dlg).toContain(label);
    // The test sheets stay a list, each with its own download.
    expect(dlg.match(/<table>/g)?.length).toBe(1);
    expect(dlg).toContain("testSheetCsv(editor.project, s)");
  });
  test("what each showed is kept: a cable over its cores, a wire's colour swatch, each section's total in bold", () => {
    expect(dlg).toContain("head: { label: `${c.plant} · ${c.cable}`");
    expect(dlg).toContain('swatch={{ col: "colour", code: colourCode }}');
    expect(grid).toContain("<Swatch code={cell.swatch} />");
    expect(dlg).toContain("strong={(_, i) => i >= cut.rows.length}");
    // Each its words with no rows, and Download CSV kept.
    for (const w of ["No plant with points yet.", "No controller yet (Design → Controller).", "No networks yet.", "Nothing cut to length on a layout yet.", "No field plant wired yet."]) expect(dlg).toContain(w);
    expect(dlg.match(/>Download CSV</g)?.length).toBeGreaterThanOrEqual(10);
  });
  test("cells picked as a spreadsheet's, Ctrl+C copying them with their column heads", () => {
    expect(sg).toContain('return [heads.map(clean).join("\\t"), ...p.rows.map((x) => p.cols.map((c) => clean(x.row.cells[c]?.text ?? "")).join("\\t"))].join("\\n");');
    const row = KEYS.find((k) => k.id === "grid-copy-heads")!;
    expect([row.key, row.does]).toEqual(["Ctrl+C", "copy, with the column heads"]);
    // Since v0.9 E512 every grid's foot is `gridFootKeys`: a read-only one's copies with the heads, never the grids that
    // edit, whose is Ctrl+C and Ctrl+V.
    expect(sg).toContain("const footKeys = gridFootKeys({ readonly: true });");
    for (const g of ["PlantGrid", "NetworkGrid"]) expect(web(g)).toContain("const footKeys = gridFootKeys({ duplicate: true });");
    expect(gridFootKeys({ readonly: true }).map((k) => k.id)).toEqual(["grid-copy-heads", "grid-find-only", "grid-menu"]);
    expect(gridFootKeys().map((k) => k.id)).not.toContain("grid-copy-heads");
  });
});
