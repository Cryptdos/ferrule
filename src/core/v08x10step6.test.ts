/** v0.8.x10 step 6: the hint box's mouse rows, the right key named, R only where a part turns (E236); a picked part taken
 *  out of the selection on release, only if it wasn't dragged (E237). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { held, KEYS, keysFor, lit } from "../web/keys";

const canvas = readFileSync(new URL("../web/components/Canvas.svelte", import.meta.url), "utf8");
const spec = readFileSync(new URL("../../docs/functional-specification.md", import.meta.url), "utf8");
const ev = (m: { shift?: boolean; ctrl?: boolean; alt?: boolean }) => ({ shiftKey: !!m.shift, ctrlKey: !!m.ctrl, altKey: !!m.alt });
const lines = (rows: { key: string; does: string }[]) => rows.map((r) => `${r.key}: ${r.does}`);

describe("E236: what the mouse does is a row too", () => {
  test("every double-click the canvas reads has a row", () => {
    expect(lines(keysFor("draft", ["part", "contact"]))).toContain("Double-click: go to its coil");
    expect(lines(keysFor("draft", ["part", "link"]))).toContain("Double-click: go to its partner");
    expect(lines(keysFor("draft", ["coil"]))).toContain("Double-click a row of its table: go to that contact");
    expect(lines(keysFor("draft", ["plant", "break-words"]))).toContain("Double-click: go to the plant's other section");
    expect(lines(keysFor("annotate", ["drawing-polygon"]))).toContain("Double-click: close the polygon");
    expect(lines(keysFor("layout", ["layout-dimension"]))).toContain("Double-click: put the dimension's line here");
    expect(lines(keysFor("draft", ["drawing-wire"]))).toContain("Double-click: end on bare paper: a link end");
    expect(lines(keysFor("simulate", ["link"]))).toContain("Double-click: go to its partner");
  });
  test("off the sheet too (the Sheets list, a window's title bar), in the table but never in the hint box", () => {
    const ids = KEYS.map((r) => r.id as string);
    expect(ids).toEqual(expect.arrayContaining(["dbl-sheet", "dbl-window"]));
    expect(canvas).not.toMatch(/"sheet-list"|"window-title"/);
  });
  test("the canvas's double-clicks are the ones listed: break words, a coil's table, a link end or contact", () => {
    const body = canvas.slice(canvas.indexOf("function onDblClick"), canvas.indexOf("function breakWordsAt"));
    expect(body).toContain("breakWordsAt(el, pt)");
    expect(body).toContain("hitTable(pt)");
    expect(body).toContain("linkedTarget(editor.project, hit)");
    expect(body).toContain('editor.tool === "polygon"');
    expect(body).toContain('editor.tool === "ga-dim"');
  });
  test("a rail on a layout: Alt+drag moves it alone (E253)", () => {
    expect(lines(keysFor("layout", ["layout-item", "layout-rail"]))).toContain("Alt+drag: move the rail alone, leaving what's on it (v0.8 E253)");
    expect(keysFor("layout", ["layout-item"]).some((r) => r.id === "rail-alone")).toBe(false);
  });
  test("the specification's mouse table has them", () => {
    for (const s of ["Double-click a plant view's break words", "Double-click while drawing a polygon", "Double-click with the dimension tool", "Double-click a sheet's name in Sheets", "Double-click a window's title bar", "`Alt`+drag a DIN rail"]) expect(spec).toContain(s);
  });
});

describe("E236: the right key named", () => {
  test("Shift or Ctrl+click: both do it, either lights it", () => {
    const row = KEYS.find((r) => r.id === "select-add")!;
    expect(row.key).toBe("Shift or Ctrl+click");
    expect(lit(ev({ ctrl: true }), row)).toBe(true);
    expect(lit(ev({ shift: true }), row)).toBe(true);
    expect(KEYS.find((r) => r.id === "box-add")!.key).toBe("Shift or Ctrl+drag");
  });
  test("a layout item shows one line for it, not two", () => {
    const rows = keysFor("layout", ["layout-item"]).filter((r) => r.does === "add to or take from the selection");
    expect(rows.map((r) => r.key)).toEqual(["Shift or Ctrl+click"]);
  });
});

describe("E236: R only where a part turns", () => {
  test("placing a part that turns: R; a contact, none", () => {
    expect(keysFor("draft", ["placing", "placing-turns"]).some((r) => r.key === "R")).toBe(true);
    expect(keysFor("draft", ["placing"]).some((r) => r.key === "R")).toBe(false);
  });
  test("the canvas asks the part, as R itself does", () => {
    expect(canvas).toContain('return placeTurns() ? ["placing", "placing-turns"] : ["placing"];');
    expect(canvas).toContain('return !!s && s !== "plant-view" && (s === "connector-block" || canRotate({ symbol: s }));');
  });
});

describe("E237: a picked part is taken out on release, and only if it wasn't dragged", () => {
  test("Shift or Ctrl held: one not yet picked added on the press; a picked one marked to drop", () => {
    expect(held(ev({ ctrl: true }), "select-add")).toBe(true);
    expect(canvas).toContain("if (selected.has(id)) drop = id;");
    expect(canvas).not.toContain("editor.selection = selected.has(id) ? editor.selection.filter((s) => s !== id) : [...editor.selection, id];");
  });
  test("on a layout, and through a frame, the same", () => {
    expect(canvas).toContain('gesture = { kind: "gadrag", ids: [...editor.selection], start: mm, delta: [0, 0], drop: hit.id };');
    expect(canvas).toContain("through: ht.v, drop: ht.it.id };");
  });
  test("on release: taken out only where nothing moved", () => {
    const up = canvas.slice(canvas.indexOf("function onPointerUp"));
    expect(up).toContain('if ((g.kind === "drag" || g.kind === "gadrag" || g.kind === "leg") && g.drop) {');
    expect(up).toContain("if (!moved) {");
  });
});
