/** v0.9 E97, E99, E100, E118, E120. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { benchOnArrival, sheetForBench, sheetKind, worksOn } from "./benches";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const pages = [{ id: "s1" }, { id: "s2" }, { id: "g3", ga: {} }, { id: "bp", ga: {}, surface: true }, { id: "s5" }];

describe("v0.9 E100: Annotate picked on a panel surface goes to a sheet", () => {
  test("a surface is a kind of its own: Layout and Simulate work on it, Annotate and Draft don't", () => {
    expect(sheetKind({ ga: {}, surface: true })).toBe("surface");
    expect(["draft", "annotate", "ga"].map((b) => worksOn(b as "ga", "surface"))).toEqual([false, false, true]);
  });
  test("the last sheet annotated, else the nearest", () => {
    expect(sheetForBench("annotate", pages, "bp", { annotate: "s1" })).toBe("s1");
    expect(sheetForBench("annotate", pages, "bp", {})).toBe("g3");
    // The last one annotated can't be a surface.
    expect(sheetForBench("annotate", pages, "bp", { annotate: "bp" })).toBe("g3");
    expect(sheetForBench("annotate", pages, "g3", {})).toBeNull();
  });
  test("arriving on a surface in Annotate goes to Panel", () => {
    expect(benchOnArrival("surface", "layout", "annotate", {})).toBe("ga");
    expect(benchOnArrival("surface", "surface", "ga", {})).toBeNull();
  });
});

test("v0.9 E97: the surface's properties have a button on the bar, and a double-click on a part opens its own, folded away or not", () => {
  const ev = read("components/EditorView.svelte");
  // The button went with v0.9 E534: picking a part opens its Properties, a surface's own settings are the Panel window's.
  expect(ev).not.toContain('label="Properties" active={gaSelected || editor.sheetSettings}');
  expect(ev).toContain("ask={editor.propsAsk}");
  expect(read("components/Canvas.svelte")).toContain('if (editor.onLayout && editor.selection.length) editor.propsAsk++;');
  expect(read("components/FloatBox.svelte")).toContain("if (ask) min = false;");
});

test("v0.9 E99: each workbench's button shows its key while Alt is held, and not after the window is left", () => {
  const ev = read("components/EditorView.svelte");
  for (let i = 1; i <= 5; i++) expect(ev).toContain(`keycap={altDown ? "${i}" : ""}`);
  expect(ev).toContain("onblur={() => (altDown = false)}");
});

test("v0.9 E118: the drawing cursor is light with a dark edge, the system's crosshair behind it", () => {
  expect(read("components/Canvas.svelte")).toContain("cursor: var(--draw-cursor), crosshair;");
  const css = read("drawing.css");
  expect(css).toMatch(/--draw-cursor: url\("data:image\/svg\+xml,.*%23000.*%23fff.*12 12;/);
});

test("v0.9 E120, E215: a view is kept by tile, one for every sheet, and one for the panel's surfaces", () => {
  const c = read("components/Canvas.svelte");
  expect(c).toContain('`${tile ?? ""}|${picture ? `panel:${editor.panelView}` : "sheet"}`');
  expect(c).toContain("if (!restoreView()) fit();");
  // It's brought back before what's jumped to is centred.
  expect(c.indexOf("function restoreView()")).toBeLessThan(c.indexOf("void editor.focusRequest;"));
});
