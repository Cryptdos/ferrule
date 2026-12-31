import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { billOfMaterials, pointsSchedule, POINTS_COLS, toCsv, toSheet } from "./schedules";
import { testSheetCsv, testSheetXlsx, testSheets } from "./testsheets";
import { parseCsv } from "./csv";
import { readXlsx, writeXlsx } from "./xlsx";

/** A workbook's own XML, its sheet's: what Excel reads. */
const xmlOf = (b: Uint8Array) => new TextDecoder().decode(b);

describe("v0.9 E845: an Excel button beside Download CSV on every schedule", () => {
  const p = buildCp02(null).project;
  test("CP-02's points schedule is the CSV's rows, each value as it's written", () => {
    const rows = pointsSchedule(p);
    const b = writeXlsx([toSheet("Points schedule", rows, POINTS_COLS)]);
    expect(readXlsx(b)).toEqual(parseCsv(toCsv(rows, POINTS_COLS)));
  });
  test("+24V is words, never a formula; a count's a number, so it adds up", () => {
    const b = writeXlsx([toSheet("Terminals", [{ t: "+24V", w: "=1+1", n: 12, x: "1-31", none: "" }], [["t", "Terminal"], ["w", "Wire"], ["n", "Count"], ["x", "Where"], ["none", "Note"]])]);
    expect(readXlsx(b)[1]!.slice(0, 4)).toEqual(["+24V", "=1+1", "12", "1-31"]);
    expect(xmlOf(b)).toContain('<c r="C2" s="0"><v>12</v></c>');
    expect(xmlOf(b)).toContain('<c r="A2" s="1" t="inlineStr"><is><t xml:space="preserve">+24V</t></is></c>');
    expect(xmlOf(b)).not.toContain("<f>");
    const bom = billOfMaterials(p);
    expect(bom.length).toBeGreaterThan(0);
    expect(typeof toSheet("Bill", bom, [["quantity", "Quantity"]]).rows[1]![0]).toBe("number");
  });
  test("a test sheet's workbook is its CSV's rows, its headings kept in sight under its head; the sign-off has none", () => {
    for (const s of testSheets(p)) {
      const b = writeXlsx([testSheetXlsx(p, s)]);
      const csv = parseCsv(testSheetCsv(p, s)).filter((r) => r.some(Boolean));
      expect(readXlsx(b).filter((r) => r.some(Boolean)).map((r) => r.join("|").replace(/\|+$/, ""))).toEqual(csv.map((r) => r.join("|").replace(/\|+$/, "")));
      const heads = testSheetXlsx(p, s).heads!;
      if (!s.results) expect([heads, /<pane|<autoFilter/.test(xmlOf(b))]).toEqual([-1, false]);
      else {
        expect(testSheetXlsx(p, s).rows[heads]!.slice(0, s.columns.length)).toEqual(s.columns);
        expect(xmlOf(b)).toContain(`<pane ySplit="${heads + 1}" topLeftCell="A${heads + 2}"`);
      }
    }
  });
  test("every schedule that has Download CSV has Excel beside it, written in one place", () => {
    const s = readFileSync(new URL("../web/components/SchedulesDialog.svelte", import.meta.url), "utf8");
    expect(s.match(/>Download CSV<\/button>/g)).toHaveLength(1);
    expect(s).toMatch(/>Download CSV<\/button>\s*<button title="An Excel workbook: /);
    expect(s.match(/\{@render ways\(/g)).toHaveLength(2);
    for (const k of ["sheets", "terminals", "cables", "points", "io", "plant", "network", "bom", "cut", "labels"]) expect(s).toMatch(new RegExp(`case "${k}":\\s*return table\\(`));
    expect(s).toContain('xlsx: { text: "", act: { text: "Excel"');
  });
});

describe("v0.9 E850: the schedules you can type in are marked", () => {
  test("a pencil by Sheets, and by Terminals for its Strip, and by no other", () => {
    const s = readFileSync(new URL("../web/components/SchedulesDialog.svelte", import.meta.url), "utf8");
    expect([...s.matchAll(/key: "(\w+)"[^\n]*typed: "([^"]+)"/g)].map((m) => [m[1], m[2]])).toEqual([["sheets", "Typed here"], ["terminals", "Its Strip is typed here"]]);
  });
});
