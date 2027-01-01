/** v0.9 E867: the *Functions* test sheet, read off the wiring: every way each thing comes on, what makes it so and what stops it, a box a test. */
import { describe, expect, test } from "bun:test";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { functionRows, waysOf } from "./logicsheet";
import type { Logic } from "./logic";
import { testSheetCsv, testSheets, testSheetsHtml } from "./testsheets";

const row = (rows: string[][], check: string) => rows.filter((r) => r[1]!.startsWith(check)).map((r) => r.join(" | "));
const t = (ref: string, on = true, at?: number[]): Logic => ({ op: "is", kind: at ? "switch" : "relay", ref, on, by: [], ...(at ? { at } : {}) });

describe("v0.9 E867: CP-02's functions", () => {
  const p = buildCp02(null).project;
  const rows = functionRows(p);
  test("as the logic's written: true takes all of it at once, false any one, a box for each test", () => {
    expect(row(rows, "FCCT live")).toEqual(["2 | FCCT live | ☐ FAI-01 healthy AND ES-2-47 Emergency stop not pressed | ☐ FAI-01 not healthy OR ☐ ES-2-47 Emergency stop pressed"]);
    expect(row(rows, "R4-13 in")).toEqual(["4 | R4-13 in, P4-19 lit, BMS A20-7:DI9 on | ☐ LIFT-1 non-critical fault | ☐ LIFT-1 non-critical fault cleared"]);
  });
  test("a thing with two ways on has a row for each, a switch put where it's drawn or the next that stops it, and never *neither*", () => {
    expect(row(rows, "R7-18 in")).toEqual([
      "7 | R7-18 in, P7-24 lit | ☐ PCCT live AND S7-19 to Hand | ☐ PCCT dead OR ☐ S7-19 to Off",
      "7 | R7-18 in, P7-24 lit | ☐ PCCT live AND S7-19 to Auto AND BMS A28-7:DO1 on | ☐ PCCT dead OR ☐ S7-19 to Off OR ☐ BMS A28-7:DO1 off",
    ]);
    expect(rows.flat().join(" ")).not.toContain("neither");
  });
  test("an interlock's contact is one of them: heating in Auto wants cooling's relay out, and cooling's pushed in stops it", () => {
    expect(row(rows, "R8-16 in")[1]).toBe("8 | R8-16 in, P8-30 lit | ☐ PCCT live AND S8-19 to Auto AND BMS A28-7:DO2 on AND R8-23 out | ☐ PCCT dead OR ☐ S8-19 to Off OR ☐ BMS A28-7:DO2 off OR ☐ R8-23 in");
  });
  test("every thing that's worked is checked, in the drawing's order, and the sheet's head says how", () => {
    expect(rows.length).toBe(88);
    const at = rows.map((r) => Number(r[0]));
    expect(at).toEqual([...at].sort((a, b) => a - b));
    const sheet = testSheets(p).find((s) => s.key === "functions")!;
    expect(sheet.columns).toEqual(["No.", "Sheet", "Check", "True when", "False when"]);
    expect(sheet.about).toContain("One that changes nothing is linked out or wired round");
    expect(testSheetCsv(p, sheet)).toContain('1,2,FCCT live,☐ FAI-01 healthy AND ES-2-47 Emergency stop not pressed,');
  });
  test("printed, a box never parts from its words", () => {
    const html = testSheetsHtml(p);
    expect(html.includes('<span class="one">☐ FAI-01 not healthy</span> <span class="one">OR ☐ ES-2-47 Emergency stop pressed</span>')).toBe(true);
    expect(html.includes('<span class="one">R4-13 in,</span> <span class="one">P4-19 lit,</span>')).toBe(true);
  });
});
describe("v0.9 E867: KS-01's", () => {
  const rows = functionRows(buildKs01(null).project);
  test("one that keeps itself in isn't stopped by letting go of what brought it in, and is tested for that", () => {
    expect(row(rows, "R49-8")).toEqual([
      "49 | R49-8 in, P49-17 lit | ☐ B49-8 Stop not pressed AND B49-8A Start pressed | ☐ B49-8 Stop pressed",
      "49 | R49-8 stays in, P49-17 stays lit | ☐ B49-8 Stop not pressed AND B49-8A Start not pressed, once it's in | ☐ B49-8 Stop pressed",
    ]);
  });
  test("a *never* has nothing to make it true, and is tried against whatever else there is; one the wiring doesn't hold says so", () => {
    expect(row(rows, "R49-58 in").at(-1)).toBe("49 | R49-58 in |  | ☐ R49-66 in, whatever else is tried");
    expect(row(rows, "R49-66 in").at(-1)).toBe("49 | R49-66 in |  | ☐ B49-48 Test pressed, whatever else is tried (not held by the wiring yet)");
  });
  test("a rail joined by wire has nothing to work; one that's dead isn't there to test", () => {
    expect(row(rows, "JOINED")).toEqual([]);
    expect(rows.some((r) => r[1]!.includes("Never lit"))).toBe(false);
  });
});
describe("v0.9 E867: the ways a thing comes on", () => {
  const refs = (x: Logic) => waysOf(x).map((w) => w.map((q) => `${q.ref}${q.at ? q.at.join("") : q.on ? "" : "'"}`).join(" "));
  test("each of them whole, one that can't be left out, and one that comes back round no way at all", () => {
    expect(refs({ op: "and", of: [t("A"), { op: "or", of: [t("B"), { op: "and", of: [t("C"), t("D", false)] }] }] })).toEqual(["A B", "A C D'"]);
    const sw = (at: number) => t("S", true, [at]);
    expect(refs({ op: "and", of: [{ op: "or", of: [sw(1), sw(2)] }, { op: "or", of: [{ op: "and", of: [sw(1), t("X")] }, t("Y")] }] })).toEqual(["S1 X", "S1 Y", "S2 Y"]);
    expect(refs({ op: "or", of: [t("A"), t("B")], back: 1 })).toEqual(["A"]);
  });
  test("past a couple of dozen, each alternative's tried once with the rest at their first, not with every other", () => {
    const or = (n: string, k: number): Logic => ({ op: "or", of: Array.from({ length: k }, (_, i) => t(`${n}${i}`)) });
    expect(refs({ op: "and", of: [or("A", 4), or("B", 6)] }).length).toBe(24);
    const many = refs({ op: "and", of: [or("A", 4), or("B", 7)] });
    expect([many.length, many[0], many[1], many.at(-1)]).toEqual([10, "A0 B0", "A1 B0", "A0 B6"]);
  });
});
