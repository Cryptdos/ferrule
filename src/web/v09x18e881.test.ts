/** v0.9 E881: a panel over the sheet has its height set by its foot or a corner, as its width is by a side. */
import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { FLOAT, floatSized } from "./floatsize";

const from = { x: 1100, y: 160, w: 420, h: 500 };
const room = { w: 1600, h: 900 };

describe("a panel over the sheet, sized (v0.9 E881)", () => {
  it("takes its height from its foot, its width and its place as they were", () => expect(floatSized(from, 40, -180, { foot: true }, room)).toEqual({ ...from, h: 320 }));
  it("is never shorter than its bar and a few rows, nor past the sheet's foot", () => {
    expect(floatSized(from, 0, -900, { foot: true }, room).h).toBe(FLOAT.short);
    expect(floatSized(from, 0, 900, { foot: true }, room).h).toBe(room.h - from.y - FLOAT.under);
  });
  it("takes both from a corner, the side that isn't dragged staying where it is", () => {
    expect(floatSized(from, -60, 100, { left: true, foot: true }, room)).toEqual({ x: 1040, y: 160, w: 480, h: 600 });
    expect(floatSized(from, 60, 100, { right: true, foot: true }, room)).toEqual({ x: 1100, y: 160, w: 480, h: 600 });
  });
  it("keeps to its widths, as it did", () => {
    expect(floatSized(from, 900, 0, { left: true }, room)).toMatchObject({ w: FLOAT.least, x: 1100 + 420 - FLOAT.least });
    expect(floatSized(from, 900, 0, { right: true }, room).w).toBe(500);
    expect(floatSized({ ...from, x: 400 }, 900, 0, { right: true }, room).w).toBe(FLOAT.most);
  });
  it("is kept for the session, and given back by a double-click", () => {
    const src = readFileSync(new URL("./components/FloatBox.svelte", import.meta.url), "utf8");
    expect(src).toContain("...(tall !== undefined ? { h: tall } : {})");
    expect(src).toContain("if (edge.foot) tall = undefined;");
  });
});
