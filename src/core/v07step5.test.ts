/** v0.7 step 5: the project's records (design-v0.7.md §4). */
import { describe, expect, test } from "bun:test";
import { REVISION_STATUSES, newProject } from "./model";
import { addElement, addRevision, updateRevision } from "./ops";
import { titleBlock } from "./titleblock";
import { PANEL_DATA_ROWS, panelData, revisionRows } from "./annotations";
import { localGeometry, requireSymbol } from "./symbols";
import { elementTexts } from "./tags";
import { parseProject } from "./validate";

function sheet() {
  const p = newProject("t");
  return { p, pg: p.pages[0]!.id };
}
const texts = (el: Parameters<typeof localGeometry>[0], p: ReturnType<typeof sheet>["p"]) =>
  localGeometry(el, elementTexts(el, p)).prims.flatMap((x) => (x.t === "text" ? [x.text] : []));

describe("v0.7 step 5: E31, a revision has a status", () => {
  test("free text, three offered; the latest's is printed in the title block, each row has its own", () => {
    expect(REVISION_STATUSES).toEqual(["For approval", "For construction", "As built"]);
    const { p } = sheet();
    updateRevision(p, 0, { status: "For approval", date: "01/01/27", drawnBy: "AB" });
    addRevision(p, { status: "For construction", date: "02/01/27", drawnBy: "AB" });
    const tb = titleBlock(p, p.pages[0]!);
    expect(tb.revisions.status).toBe("For construction");
    expect(tb.revisions.rows).toEqual([
      ["A", "01/01/27", "AB", "For approval"],
      ["B", "02/01/27", "AB", "For construction"],
    ]);
    expect(tb.revisions.cols.map((c) => c.label)).toEqual(["Issue", "Date", "Drawn", "Status"]);
    // It still fits the page: the band and four rows fill its height.
    expect(tb.revisions.x + tb.revisions.cols.reduce((s, c) => s + c.w, 0)).toBeCloseTo(tb.w);
    expect(tb.revisions.statusH + 4 * tb.revisions.rowH).toBeCloseTo(tb.h);
    // Typed: anything goes, and it's kept in the file.
    updateRevision(p, 1, { status: "For tender" });
    expect(parseProject(JSON.parse(JSON.stringify(p))).revisions.map((r) => r.status)).toEqual(["For approval", "For tender"]);
  });

  test("the revision list has it as a column; no revisions, no status", () => {
    const { p, pg } = sheet();
    updateRevision(p, 0, { status: "As built" });
    expect(revisionRows(p)[0]).toEqual(["A", "", "First issue", "", "As built"]);
    const el = addElement(p, pg, "revtable", [10, 10]);
    expect(texts(el, p)).toEqual(expect.arrayContaining(["STATUS", "As built"]));
    p.revisions = [];
    expect(titleBlock(p, p.pages[0]!).revisions.status).toBe("");
  });
});

describe("v0.7 step 5: E34, a Panel data table", () => {
  test("a table in Annotate under Tables: every row there, those marked ticked to start", () => {
    const def = requireSymbol("paneldata");
    expect([def.name, def.group, def.bench]).toEqual(["Panel data", "Tables", "annotate"]);
    expect(PANEL_DATA_ROWS).toHaveLength(24);
    expect(PANEL_DATA_ROWS.filter((r) => r.on).map((r) => r.name)).toEqual([
      "Manufacturer",
      "Type or identification number",
      "Built to",
      "Rated voltage (Un)",
      "Rated frequency",
      "Rated operational voltage of circuits (Ue)",
      "Rated current of the assembly (InA)",
      "Rated short-time withstand current (Icw)",
      "Short-circuit protective device",
      "Degree of protection",
      "Enclosure",
    ]);
    const { p, pg } = sheet();
    const el = addElement(p, pg, "paneldata", [10, 10]);
    const drawn = texts(el, p);
    expect(drawn[0]).toBe("PANEL DATA");
    expect(drawn).toContain("Manufacturer");
    expect(drawn).not.toContain("Weight");
    // Nothing is filled in: no values at all.
    expect(drawn).toHaveLength(1 + 11);
  });

  test("a row ticked draws with its typed value; unticked, it isn't drawn", () => {
    const { p, pg } = sheet();
    const el = addElement(p, pg, "paneldata", [10, 10], { params: { data: JSON.stringify({ un: { on: true, value: "400 V 3PH+N" }, earthing: { on: true, value: "TN-S" }, maker: { on: false } }) } });
    const drawn = texts(el, p);
    expect(drawn).toEqual(expect.arrayContaining(["Rated voltage (Un)", "400 V 3PH+N", "Earthing system", "TN-S"]));
    expect(drawn).not.toContain("Manufacturer");
    expect(panelData(el).find((r) => r.key === "un")).toMatchObject({ on: true, value: "400 V 3PH+N" });
    // A table's rows keep their order whatever's ticked.
    const order = drawn.filter((t) => PANEL_DATA_ROWS.some((r) => r.name === t));
    expect(order).toEqual(PANEL_DATA_ROWS.filter((r) => panelData(el).find((x) => x.key === r.key)!.on).map((r) => r.name));
  });
});
