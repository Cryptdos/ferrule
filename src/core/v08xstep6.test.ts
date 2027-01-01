/**
 * v0.8.x step 6: the Wire sizes table's rows (E38). The supplies' rows as
 * they are; under them, rows the user adds: a name, a colour from the
 * pickers, a size that can be empty. Printed text, read by nothing.
 */
import { describe, expect, test } from "bun:test";
import { wireSizeRows } from "./annotations";
import { FORMAT_VERSION, newProject, type WireSizeRow } from "./model";
import { addElement, addWireSizeRow, deleteWireSizeRow, moveWireSizeRow, updateWireSizeRow } from "./ops";
import { controlBusbars } from "./testing";
import { parseProject } from "./validate";

function table(rows?: WireSizeRow[]) {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  controlBusbars(p, pg);
  const el = addElement(p, pg, "wiresizes", [10, 10], rows ? { sizeRows: rows } : {});
  const supplies = wireSizeRows(p, el).length - (rows?.length ?? 0);
  return { p, pg, el, own: () => wireSizeRows(p, el).slice(supplies) };
}

describe("v0.8 E38: the Wire sizes table's rows are the user's", () => {
  test("a new table starts with none of its own (v0.9 E921: *Signals* is Supplies'); there's no Earth row", () => {
    const { el, own } = table();
    expect(el.sizeRows).toEqual([]);
    expect(own()).toEqual([]);
  });

  test("rows added, edited, reordered and deleted; the colour prints as a wire's label does; an empty size prints nothing", () => {
    const { p, pg, el, own } = table([{ name: "Signals", colour: "", size: "" }]);
    updateWireSizeRow(p, pg, el.id, 0, { colour: "Wh", size: "0.5" });
    addWireSizeRow(p, pg, el.id);
    updateWireSizeRow(p, pg, el.id, 1, { name: "External voltages", colour: "Vt" });
    addWireSizeRow(p, pg, el.id, { name: "Screens", colour: "BuWh", size: "0.75" });
    expect(own()).toEqual([
      ["Signals", "Wh", "0.5mm²"],
      ["External voltages", "Vt", ""],
      ["Screens", "Bu/Wh", "0.75mm²"],
    ]);
    moveWireSizeRow(p, pg, el.id, 2, -1);
    expect(own().map((r) => r[0])).toEqual(["Signals", "Screens", "External voltages"]);
    moveWireSizeRow(p, pg, el.id, 0, -1);
    expect(own().map((r) => r[0])).toEqual(["Signals", "Screens", "External voltages"]);
    deleteWireSizeRow(p, pg, el.id, 0);
    expect(own().map((r) => r[0])).toEqual(["Screens", "External voltages"]);
    expect(() => deleteWireSizeRow(p, pg, el.id, 5)).toThrow(/no row 6/);
  });

  test("the rows are saved and read back; the file format is 34 or later", () => {
    const { p, pg, el } = table([{ name: "Signals", colour: "", size: "" }]);
    addWireSizeRow(p, pg, el.id, { name: "External voltages", colour: "Vt" });
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.pages[0]!.elements.find((e) => e.id === el.id)!.sizeRows).toEqual([
      { name: "Signals", colour: "", size: "" },
      { name: "External voltages", colour: "Vt", size: "" },
    ]);
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(34);
  });

  test("a row is printed text and nothing more: it colours no wire", () => {
    const { p, pg, el } = table([{ name: "Comms", colour: "", size: "" }]);
    updateWireSizeRow(p, pg, el.id, 0, { colour: "Pk" });
    expect(p.pages[0]!.segments.some((s) => s.colour === "Pk")).toBe(false);
  });
});
