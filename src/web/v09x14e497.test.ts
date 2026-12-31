import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { KEYS } from "./keys";
import { ALIGNS, sheetMenu } from "./sheetmenu";

// v0.9 E497: a right-click menu on the sheet, by what's under the pointer (ruled 21:40: in Draft and Annotate; Panel's
// right-click stays its align and distribute). Found on 0.9.153: a right-click did nothing outside Panel.
const canvas = readFileSync(new URL("./components/Canvas.svelte", import.meta.url), "utf8");
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);

describe("v0.9 E497: the sheet's right-click menu", () => {
  test("a part: Properties, Go to device ↗, Rotate, Flip, Cut, Copy, Delete, Show in Table, each only where it applies", () => {
    expect(ids(sheetMenu({ on: "part", hasDevice: true, turns: true, flips: true, inTable: true }))).toEqual(["props", "device", "rotate", "flip", "cut", "copy", "delete", "table"]);
    // A part with no device that doesn't turn or flip: no such items.
    expect(ids(sheetMenu({ on: "part", inTable: true }))).toEqual(["props", "cut", "copy", "delete", "table"]);
    // A linked link end: its other end.
    expect(ids(sheetMenu({ on: "part", otherEnd: true }))).toContain("otherEnd");
  });
  test("a wire: Fix its number (Unfix where fixed), Go to its other end where it has one", () => {
    expect(ids(sheetMenu({ on: "wire" }))).toEqual(["fixNumber"]);
    expect(ids(sheetMenu({ on: "wire", numberFixed: true, otherEnd: true }))).toEqual(["unfixNumber", "otherEnd"]);
  });
  test("several picked: Cut, Copy, Delete, Align's six; the sheet: Paste, Select all, Characters and fields", () => {
    expect(ids(sheetMenu({ on: "several" }))).toEqual(["cut", "copy", "delete", ...ALIGNS.map(([h]) => `align:${h}`)]);
    expect(sheetMenu({ on: "several" }).find((x) => x.id === "align:left")!.head).toBe("Align");
    expect(ids(sheetMenu({ on: "sheet" }))).toEqual(["paste", "all", "chars"]);
  });
  test("each item with its key, read from the one table of keys (R41)", () => {
    const key = (on: Parameters<typeof sheetMenu>[0], id: string) => sheetMenu(on).find((x) => x.id === id)?.key;
    expect(key({ on: "part", turns: true }, "rotate")).toBe("R");
    expect(key({ on: "part" }, "copy")).toBe("Ctrl+C");
    expect(key({ on: "part" }, "delete")).toBe("Del");
    expect(key({ on: "sheet" }, "paste")).toBe("Ctrl+V");
    expect(key({ on: "sheet" }, "all")).toBe("Ctrl+A");
    for (const id of ["menu-open", "menu-rotate", "menu-cut", "menu-copy", "menu-paste", "menu-delete", "menu-all"]) expect(KEYS.some((r) => r.id === id)).toBe(true);
  });
  test("in Draft and Annotate only; Panel keeps its align and distribute, Simulate none", () => {
    expect(canvas).toContain('if (!editor.onLayout && !page.ga && !sim && !live && (bench === "draft" || bench === "annotate")) openSheetMenu(e, toUnits(e));');
    expect(canvas).toContain("ctxMenu = editor.onLayout && own.length >= 2 ? { x: e.clientX, y: e.clientY, n: own.length } : null;");
    expect(canvas).toContain("{#if it.key}<kbd>{it.key}</kbd>{/if}");
  });
  test("Esc or a click anywhere else closes it, Esc taken by the menu alone, so what's picked stays picked (2 of 2)", () => {
    // Found driving it: Esc went past it to the editor, which let the selection go and left the menu open.
    expect(canvas).toContain('role="menu" use:dismiss={{ isOpen: () => !!sheetMenuAt, close: () => (sheetMenuAt = null) }}>');
    expect(canvas).toContain("Math.min(sheetMenuAt.x, window.innerWidth - 260)");
  });
  test("R41's right-click line reworded", () => {
    const rules = readFileSync(new URL("../../docs/rules.md", import.meta.url), "utf8");
    expect(rules).toContain("~~**Right-click:** Panel's align and distribute menu, the only right-click menu.~~ *Reworded by v0.9 E497");
  });
});
