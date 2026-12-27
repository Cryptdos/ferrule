/** v0.9.x4 step 13: the Panel workbench is the one place for the panel; a Layout sheet is annotated, with views and details of it (E119). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { FORMAT_VERSION, newProject } from "../core/model";
import { placeNetworkSheets } from "../core/network";
import { addElement, addLayoutSheet, addPage, ensurePanel, placeView, setPageType } from "../core/ops";
import { sheetsOf, surfacesOf } from "../core/panel";
import { parseProject } from "../core/validate";
import { benchOnArrival, sheetForBench, sheetKind, worksOn } from "./benches";

const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

describe("E119: one kind of Layout sheet", () => {
  test("annotations, and views and details of the panel; nothing drawn on it, nor on a surface", () => {
    const p = newProject("t");
    ensurePanel(p);
    const s = addLayoutSheet(p, undefined, p.pages[0]!.id);
    expect([s.title, sheetKind(s)]).toEqual(["Layout", "layout"]);
    addElement(p, s.id, "text", [10, 10]);
    expect(placeView(p, s.id, surfacesOf(p)[0]!.id).kind).toBe("frame");
    expect(() => addElement(p, s.id, "coil", [10, 10])).toThrow(/annotations, and views and details of the panel, go on it/);
    expect(() => addElement(p, surfacesOf(p)[0]!.id, "coil", [10, 10])).toThrow(/go on a sheet/);
  });
  test("a sheet made one keeps its annotations; with a view on it, it isn't made a schematic", () => {
    const p = newProject("t");
    ensurePanel(p);
    const s = addPage(p, "Notes", p.pages[0]!.id);
    addElement(p, s.id, "text", [10, 10]);
    setPageType(p, s.id, "layout");
    expect(s.elements.length).toBe(1);
    const v = placeView(p, s.id, surfacesOf(p)[0]!.id);
    expect(() => setPageType(p, s.id, "schematic")).toThrow(/1 view and details on it|delete them first/);
    s.gaItems = s.gaItems!.filter((x) => x !== v);
    setPageType(p, s.id, "schematic");
    expect(sheetKind(s)).toBe("schematic");
  });
  test("no spare sheets: the examples' are Layout sheets, the network diagram's too; kept in the file", { timeout: 60_000 }, () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(99);
    for (const p of [buildCp01(null).project, buildDb01(null).project, buildKs01(null).project]) {
      expect(JSON.stringify(p.pages.map((x) => Object.keys(x)))).not.toContain('"spare"');
      const back = parseProject(JSON.parse(JSON.stringify(p)));
      expect(sheetsOf(back).map(sheetKind)).toEqual(sheetsOf(p).map(sheetKind));
    }
    const p = newProject("n");
    expect(placeNetworkSheets(p).map(sheetKind)).toEqual(["layout"]);
  });
});

describe("E119: one place for each activity", () => {
  test("a Layout sheet opens in Annotate, the panel in Panel; Panel works on no sheet, Annotate not on the panel", () => {
    expect(benchOnArrival("layout", "schematic", "draft", {})).toBe("annotate");
    expect(benchOnArrival("surface", "layout", "annotate", {})).toBe("ga");
    expect([worksOn("ga", "layout"), worksOn("ga", "schematic"), worksOn("ga", "surface"), worksOn("annotate", "surface")]).toEqual([false, false, true, false]);
    // Panel from a Layout sheet goes to the panel, never to a sheet.
    expect(sheetForBench("ga", [{ id: "s" }, { id: "l", ga: {} }, { id: "d", ga: {}, surface: true }], "l", {})).toBe("d");
  });
  test("SOURCE: *Panel* on the bar, Alt+4; the sheets' menu; the browser's Panel gone, and Simulate's (v0.9 E204: the workbench is reached with it on)", () => {
    const ev = src("./components/EditorView.svelte");
    expect(ev).toContain('<LabelButton icon="ga" label="Panel" compact={compactBar} keycap={altDown ? "4" : ""}');
    expect(ev).not.toContain('label="Layout"');
    expect(ev).not.toContain("Run it on the panel");
    const tree = src("./components/SheetTree.svelte");
    expect(tree).toContain(">Layout sheet</button>");
    expect(tree).not.toMatch(/Spare sheet|Surface…/);
    expect(src("./components/Browser.svelte")).not.toContain("openPanel");
  });
  test("SOURCE: in Annotate on a Layout sheet, a view or a detail is placed, picked under any annotation, moved and deleted as before", () => {
    const b = src("./components/Browser.svelte");
    // Panel's tools on the panel alone since v0.9 E536: on a layout sheet, Dimension is one of Annotate's Drawing tools,
    // its views and details from *Place views and details…* (v0.9 E535).
    expect(b).toContain('{#if editor.mode === "ga"}<GaPanel {editor} {onplace} />{/if}');
    const c = src("./components/Canvas.svelte");
    expect(c).toContain("if (!hit && !wireHit && (hitThrough(pt) || hitGa(pt))) {");
    expect(c).toContain('(editor.onLayoutSheet && (editor.tool === "ga-dim" || editor.gaPlace))');
    const ev = src("./components/EditorView.svelte");
    expect(ev).toContain("    if (editor.onLayout) {\n      // The front");
    expect(ev).toContain('(name !== "place" || bench === "ga" || editor.onLayoutSheet)');
  });
});
