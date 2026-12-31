/** v0.9 E855: *Project details* and Panel's *Rules of thumb* as property lists: every row the forms had, and what each sets. E872: their checks, a line each. */
import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { PROJECT_FIELDS } from "./fields";
import type { GridRow } from "./grid";
import { clone, newProject, type Project } from "./model";
import { CHECKLISTS, checklist, projectRows, putLogo, setChecklist, setProjectRow } from "./projectrows";
import { ruleOfThumbRows, setRuleOfThumb, setTermFigureRow, termFigureRows } from "./rulesrows";
import { parseProject } from "./validate";

const row = (rows: GridRow[], id: string) => rows.find((r) => r.id === id)!;
const fresh = (): Project => newProject("p1", "Example");

describe("Project details as a property list (v0.9 E855)", () => {
  test("every row the form had, in its groups, each saying what it's for", () => {
    const rows = projectRows(fresh(), "C:\\Jobs\\Example\\example.ferrule");
    expect(rows.map((r) => r.id)).toEqual([...PROJECT_FIELDS.map((f) => `info:${f.key}`), "logo", "file", "folder", "backups.every", "backups.keep", ...CHECKLISTS.map((c) => `checks:${c.id}`), "lock", "panWays", "library"]);
    expect([...new Set(rows.map((r) => r.category))]).toEqual(["Title block", "File", "Backups", "Inspection and finishing checks", "Sheets", "Devices"]);
    for (const r of rows) expect([r.id, (r.why ?? "").length > 20]).toEqual([r.id, true]);
    expect([row(rows, "file").value, row(rows, "folder").value]).toEqual(["example.ferrule", "C:\\Jobs\\Example"]);
    expect(row(rows, "folder").after?.label).toBe("Show in folder");
    // One not saved anywhere it knows of has no file to say.
    expect(projectRows(fresh()).some((r) => r.category === "File")).toBe(false);
  });
  test("each set as the form set it: a detail, the backups within their limits, the ticks", () => {
    const p = fresh();
    setProjectRow(p, "info:client", "Example Client");
    setProjectRow(p, "info:serialNo", "typed");
    expect([p.project.client, p.project.serialNo === "typed"]).toEqual(["Example Client", false]);
    setProjectRow(p, "backups.every", "5000");
    setProjectRow(p, "backups.keep", "0");
    expect(p.backups).toEqual({ every: 1440, keep: 0 });
    setProjectRow(p, "backups.every", "");
    expect(p.backups.every).toBe(30);
    setProjectRow(p, "library", "0");
    setProjectRow(p, "panWays", "0");
    setProjectRow(p, "lock", "1");
    expect([p.useDeviceLibrary, row(projectRows(p), "library").value, row(projectRows(p), "panWays").value, row(projectRows(p), "lock").value]).toEqual([false, "0", "0", "1"]);
    expect(row(projectRows(p), "lock").why).toMatch(/^Locked/);
    setProjectRow(p, "library", "1");
    expect("useDeviceLibrary" in p).toBe(false);
  });
  test("its logo is one picture: another takes its place, and it's taken off", () => {
    const p = fresh();
    putLogo(p, { data: "data:image/png;base64,AA==", w: 4, h: 2, name: "logo.png" });
    const e = row(projectRows(p), "logo").editor;
    expect(e).toMatchObject({ kind: "pictures", one: true, items: [{ name: "logo.png" }] });
    putLogo(p, null);
    expect(row(projectRows(p), "logo").editor).toMatchObject({ items: [] });
  });
});

describe("the checks to tick (v0.9 E872)", () => {
  test("a line a list, saying how many it has, each opening its window", () => {
    const { project } = buildCp01(null);
    const rows = projectRows(project).filter((r) => r.id.startsWith("checks:"));
    expect(rows.map((r) => [r.label, r.shown, r.editor])).toEqual(CHECKLISTS.map((c) => { const n = checklist(project, c.id).length; return [c.name, `${n} check${n === 1 ? "" : "s"}…`, { kind: "link", to: `checks:${c.id}`, act: true }]; }));
    setChecklist(project, "runs", []);
    expect(row(projectRows(project), "checks:runs").shown).toBe("None yet…");
  });
  test("kept as they were: a line a check, none blank, and read back the same", () => {
    const p = clone(buildCp01(null).project);
    setChecklist(p, "inspection", ["  Doors   earthed ", "", "Spares\ncounted"]);
    setChecklist(p, "whole", ["Lifted onto its plinth"]);
    expect([p.inspectionChecks, p.finishingChecks.whole]).toEqual([["Doors earthed", "Spares counted"], ["Lifted onto its plinth"]]);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect([back.inspectionChecks, back.finishingChecks]).toEqual([p.inspectionChecks, p.finishingChecks]);
  });
});

describe("Panel's rules of thumb as a property list (v0.9 E855)", () => {
  test("the five there were, Ferrule's read as from elsewhere, one typed set here and given back", () => {
    const p = fresh();
    expect(ruleOfThumbRows(p).map((r) => [r.label, (r.editor as { unit?: string }).unit])).toEqual([["Room from trunking", "mm"], ["Spare rail", "%"], ["Door edge clearance", "mm"], ["Door thickness", "mm"], ["Mark-out spacing", "mm"]]);
    expect(ruleOfThumbRows(p).every((r) => r.from === "Ferrule's figures")).toBe(true);
    setRuleOfThumb(p, "spareRail", "30");
    expect(row(ruleOfThumbRows(p), "spareRail")).toMatchObject({ value: "30", from: "here" });
    expect(() => setRuleOfThumb(p, "spareRail", "130")).toThrow("0 to 100");
    setRuleOfThumb(p, "spareRail", "");
    expect(p.layoutRules).toBeUndefined();
  });
  test("and the figures a strip's laid out to between its blocks, with the side its markers go", () => {
    const p = fresh();
    expect(termFigureRows(p).map((r) => r.label)).toEqual(["End bracket", "End plate", "Partition", "Tolerance a block", "Markers"]);
    setTermFigureRow(p, "bracket", "9.5");
    setTermFigureRow(p, "markers", "both");
    expect(termFigureRows(p).map((r) => [r.value, r.from === "here"])).toEqual([["9.5", true], ["1.5", false], ["2", false], ["0.2", false], ["both", true]]);
    setTermFigureRow(p, "bracket", "");
    setTermFigureRow(p, "markers", "");
    expect(p.layoutRules).toBeUndefined();
  });
});
