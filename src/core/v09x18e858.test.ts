/** v0.9 E858 (ruled 31 Dec 2026, 17:13): *Contents*, a table of the set's sheets. */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { paletteItems } from "../web/partkeys";
import { keysFor } from "../web/keys";
import { contentsRows } from "./annotations";
import { newProject, type Element, type Project } from "./model";
import { addElement, addLayoutSheet, addPage, deletePage, movePage, renamePage, rotateElements, updateElement, updateProjectInfo, ensurePanel } from "./ops";

import { sheetText, sheetsOf } from "./sheetlist";
import { contentsSheetAt, localGeometry } from "./symbols";
import { elementTexts } from "./tags";

await AvoidLib.load();
const lib = AvoidLib.getInstance();
const of = (n: number) => {
  const p = newProject("t");
  p.pages[0]!.title = "Cover";
  while (p.pages.length < n) addPage(p, `Sheet ${p.pages.length + 1}`);
  return { p, el: addElement(p, p.pages[0]!.id, "contents", [10, 10]) };
};
const geom = (p: Project, el: Element) => localGeometry(el, elementTexts(el, p));
const words = (p: Project, el: Element) => geom(p, el).prims.flatMap((x) => (x.t === "text" ? [x.text] : []));
/** How many columns of sheets it's in: a SHEET over each. */
const cols = (p: Project, el: Element) => words(p, el).filter((t) => t === "SHEET").length;

describe("Contents (v0.9 E858)", () => {
  test("in Annotate's Tables, and fills itself in: a sheet added, moved, renamed or deleted, it follows", () => {
    expect(paletteItems("annotate").find((i) => i.key === "contents")).toMatchObject({ name: "Contents", group: "Tables" });
    const { p, el } = of(3);
    expect(words(p, el)).toEqual(["CONTENTS", "SHEET", "TITLE", "1", "Cover", "2", "Sheet 2", "3", "Sheet 3"]);
    const last = addPage(p, "Heat pump 1");
    movePage(p, last.id, 1);
    renamePage(p, p.pages[2]!.id, "Power");
    expect(contentsRows(p)).toEqual([["1", "Cover"], ["2", "Heat pump 1"], ["3", "Power"], ["4", "Sheet 3"]]);
    deletePage(p, last.id);
    expect(contentsRows(p).map((r) => r[1])).toEqual(["Cover", "Power", "Sheet 3"]);
  });

  test("a layout's in it and the panel's surfaces aren't, as the sheets' schedule has them; a title's fields as they print", () => {
    const { p } = of(2);
    addLayoutSheet(p, "General arrangement");
    ensurePanel(p, {});
    expect(p.pages.length).toBeGreaterThan(3);
    updateProjectInfo(p, { panelName: "CP-9" });
    renamePage(p, p.pages[1]!.id, "{project:panelName}: power");
    expect(contentsRows(p)).toEqual([["1", "Cover"], ["2", "CP-9: power"], ["3", "General arrangement"]]);
    expect(contentsRows(p).map((r) => r[1])).toEqual(sheetsOf(p).map((pg) => sheetText(p, pg, "title")));
    renamePage(p, p.pages[1]!.id, "");
    expect(contentsRows(p)[1]).toEqual(["2", "Untitled sheet"]);
  });

  test("Auto starts another column past 25 sheets; 1 to 4 set by hand, never more than there are sheets", () => {
    for (const [n, want] of [[1, 1], [25, 1], [26, 2], [34, 2], [50, 2], [80, 4]] as const) {
      const { p, el } = of(n);
      expect([n, cols(p, el)]).toEqual([n, want]);
      expect(words(p, el).filter((t) => /^\d+$/.test(t)).map(Number)).toEqual(Array.from({ length: n }, (_, i) => i + 1));
    }
    const { p, el } = of(3);
    updateElement(p, p.pages[0]!.id, el.id, { params: { cols: "4" } });
    expect(cols(p, el)).toBe(3);
  });

  test("the row under the pointer is its sheet, whichever column it's in and turned or not; its headings are none", () => {
    const { p, el } = of(30);
    const at = (v: [number, number]) => contentsSheetAt(el, contentsRows(p), v);
    for (const rot of [0, 270] as const) {
      if (rot) rotateElements(p, p.pages[0]!.id, [el.id]);
      expect(el.rot).toBe(rot);
      const found = geom(p, el).prims.flatMap((x) => {
        const m = x.t === "text" ? /^Sheet (\d+)$/.exec(x.text) : null;
        return x.t === "text" && m ? [[Number(m[1]), at([el.pos[0] + x.at[0] - (rot ? 0.3 : -0.3), el.pos[1] + x.at[1] - 0.3]) + 1]] : [];
      });
      expect(found).toHaveLength(29);
      for (const [n, got] of found) expect(got).toBe(n);
      const head = geom(p, el).prims.find((x) => x.t === "text" && x.text === "CONTENTS")!;
      expect(head.t === "text" && at([el.pos[0] + head.at[0], el.pos[1] + head.at[1]])).toBe(-1);
    }
    expect(at([500, 500])).toBe(-1);
    for (const bench of ["draft", "annotate", "layout", "simulate"] as const) expect(keysFor(bench, ["contents"]).map((k) => [k.key, k.does])).toEqual([["Double-click", "go to that sheet"]]);
  });

  // An example a test: each is built in its own, which takes a busy machine most of a test's time.
  for (const [name, build] of [["CP-01", buildCp01], ["CP-02", buildCp02], ["DB-01", buildDb01], ["the kitchen sink", buildKs01]] as const)
    test(`${name} has one, with every sheet of its own`, () => {
      const p = build(lib).project;
      const els = p.pages.flatMap((pg) => pg.elements.filter((e) => e.symbol === "contents").map((e) => ({ pg, e })));
      expect(els).toHaveLength(1);
      const { pg, e } = els[0]!;
      if (p.pages[0]!.title === "Cover sheet") expect(pg).toBe(p.pages[0]!);
      const g = geom(p, e);
      expect(words(p, e).filter((t) => /^\d+$/.test(t))).toHaveLength(sheetsOf(p).length);
      // On the sheet, all of it.
      expect(e.pos[0] + g.body.w).toBeLessThan(148);
      expect(e.pos[1] + g.body.h).toBeLessThan(88);
      // And on nothing else there: only the box round CP-01's title is.
      const rect = (x: Element) => { const b = geom(p, x).bbox; return { x: x.pos[0] + b.x, y: x.pos[1] + b.y, w: b.w, h: b.h }; };
      const a = rect(e);
      const on = pg.elements.filter((x) => x.id !== e.id && x.symbol !== "box").filter((x) => { const b = rect(x); return Math.min(a.x + a.w, b.x + b.w) > Math.max(a.x, b.x) && Math.min(a.y + a.h, b.y + b.h) > Math.max(a.y, b.y); });
      expect(on.map((x) => x.symbol)).toEqual([]);
    });
});
