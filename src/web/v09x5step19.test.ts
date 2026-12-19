/** v0.9.x5 step 19: tiles, the hotbar on the sheet's, the sheet fitted again, and its room kept (E202). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { findLeaf, leaves, roomiest, setRatio, sheetLeaf, splitLeaf, tileId, widths, type TileLeaf, type TileNode } from "./tiles";
import { sameMiddle, wholeIn } from "./viewfit";

const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const win = (name: string): TileLeaf => ({ kind: "leaf", id: tileId(), content: { type: "window", name } });
/** A window's tile button, as `dockBeside` does it. */
const add = (t: TileNode, name: string): TileNode => splitLeaf(t, roomiest(t).id, "row", win(name));
const px = (t: TileNode, w: number) => Object.fromEntries(widths(t).map((x) => [x.leaf.content.type === "window" ? x.leaf.content.name : "sheet", Math.round(x.share * w)]));

describe("v0.9 E202: a window's tile button keeps the sheet's room", () => {
  test("Check, then the 3D view, at 3440 wide: the sheet 1720, each window 860", () => {
    const one = add(sheetLeaf("p"), "check");
    expect(px(one, 3440)).toEqual({ sheet: 1720, check: 1720 });
    expect(px(add(one, "panel3d"), 3440)).toEqual({ sheet: 1720, check: 860, panel3d: 860 });
  });
  test("the widest tile, whatever's in it; a divider dragged is read as it is", () => {
    const sheet = sheetLeaf("p");
    let t = add(sheet, "check");
    if (t.kind !== "split") throw new Error();
    t = setRatio(t, t.id, 0.7);
    expect(roomiest(t).id).toBe(sheet.id);
    t = setRatio(t, t.id, 0.3);
    expect(roomiest(t).content).toEqual({ type: "window", name: "check" });
    // One above the other, both are the whole width: the window's is taken.
    const col = splitLeaf(sheetLeaf("p"), leaves(sheetLeaf("p"))[0]!.id, "col", win("x"));
    expect(roomiest(col.kind === "leaf" ? splitLeaf(col, col.id, "col", win("x")) : col).content.type).toBe("window");
  });
  test("only the button: a window dropped on a tile splits that tile", () => {
    const e = src("./editor.svelte.ts");
    expect(e).toContain('this.dockWindow(name, roomiest(tree).id, "right");');
    expect(e).toContain("tree = dropOn(tree, target, zone,");
    const t = add(sheetLeaf("p"), "check");
    expect(findLeaf(t, leaves(t)[0]!.id)!.content.type).toBe("sheet");
  });
});

describe("v0.9 E202: the sheet fitted again as its tile changes size, where the whole of it was in view", () => {
  const sheet = { x0: 0, y0: 0, x1: 297, y1: 210 };
  test("the whole of it in view, or some of it out", () => {
    const box = { w: 1000, h: 800 };
    expect(wholeIn({ x: -5, y: -10, w: 307 }, box, sheet)).toBe(true);
    expect(wholeIn({ x: 20, y: -10, w: 307 }, box, sheet)).toBe(false);
    expect(wholeIn({ x: -5, y: 40, w: 307 }, box, sheet)).toBe(false);
    expect(wholeIn({ x: 60, y: 60, w: 100 }, box, sheet)).toBe(false);
    // Half as high, what was in view down isn't.
    expect(wholeIn({ x: -5, y: -10, w: 307 }, { w: 1000, h: 400 }, sheet)).toBe(false);
  });
  test("zoomed in on something, its zoom and its middle stay", () => {
    const v = sameMiddle({ x: 60, y: 60, w: 100 }, { w: 1000, h: 800 }, { w: 500, h: 800 });
    expect(v).toEqual({ x: 85, y: 60, w: 50 });
    expect(src("./components/Canvas.svelte")).toContain("else if (whole) fit();\n      else view = sameMiddle(view, was, now);");
  });
  test("a tile split has its canvas made anew: one left whole in view at another size is fitted, not brought back as it was", () => {
    expect(src("./components/Canvas.svelte")).toContain("if (!was || (was.whole && (Math.abs(was.w - box.w) > 1 || Math.abs(was.h - box.h) > 1))) return false;");
  });
});

test("v0.9 E202: the hotbar is in the tile of the sheet being worked on, and wraps in a narrow one", () => {
  expect(src("./components/Tiles.svelte")).toContain("{#if active}<Hotbar {editor} />{/if}");
  expect(src("./components/EditorView.svelte")).not.toContain("<Hotbar");
  expect(src("./components/Hotbar.svelte")).toContain("flex-wrap: wrap;");
});
