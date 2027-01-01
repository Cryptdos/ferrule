/** v0.9.x4 step 15: on the panel, tags at a size you can read; a selector shown on in each on position; every surface's state shown (E114, E115, E117). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { doorCode, selectorOn } from "./ga";
import type { Element } from "./model";

const src = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const sel = (params: Record<string, string>) => ({ id: "s", symbol: "selector", pos: [0, 0], rot: 0, params }) as unknown as Element;

describe("E114: a selector is on in every position but OFF", () => {
  test("HAND, OFF, AUTO: on at I and at II, off at 0", () => {
    const s = sel({ positions: "3", pos1: "HAND", pos0: "OFF", pos2: "AUTO" });
    expect([1, 0, 2].map((p) => selectorOn(s, p))).toEqual([true, false, true]);
    expect([1, 0, 2].map((p) => selectorOn(sel({ positions: "3" }), p))).toEqual([true, false, true]);
  });
  test("two positions: its 0 off, unless the other's the one that says OFF", () => {
    expect([0, 1].map((p) => selectorOn(sel({ positions: "2" }), p))).toEqual([false, true]);
    expect([0, 1].map((p) => selectorOn(sel({ positions: "2", pos0: "AUTO", pos1: "Off" }), p))).toEqual([true, false]);
  });
  test("four positions have no off, but one that says so", () => {
    expect([1, 2, 3, 4].map((p) => selectorOn(sel({ positions: "4" }), p))).toEqual([true, true, true, true]);
    expect([1, 2, 3, 4].map((p) => selectorOn(sel({ positions: "4", pos1: "OFF", pos2: "LEAD" }), p))).toEqual([false, true, true, true]);
  });
  test("SOURCE: read in one place, for the schematic and the panel alike", () => {
    const c = src("Canvas.svelte");
    expect(c).toContain("class:active={shownOn(el)}");
    expect(c).toContain("class:active={shownOn(d.el)}");
    expect(c).toContain('el.symbol === "selector" ? selectorOn(el, sim.value(el.id))');
  });
});

describe("E115: every surface on the canvas shows its parts' state", () => {
  test("SOURCE: what operates is outlined on every surface shown, and a click on one works it, whichever is worked on", () => {
    const c = src("Canvas.svelte");
    expect(c).toContain("for (const s of picture ?? []) if (s.page.id !== page.id && s.page.ga) surface(s.page, (it) => partBox(s, it));");
    expect(c).toContain("const there = sim ? doorPartAt(pt) : null;");
    expect(c).toContain("if (!there) return;");
  });
});

describe("E117: on the panel's canvas, tags at a set size on screen", () => {
  const g = src("GaLayer.svelte");
  test("SOURCE: tags and marks by the screen's pixel, kept in the part; a plate's words and a legend by the millimetre", () => {
    expect(g).toContain('const BEST = $derived(screen ? 12 * screen : textUnits("tag"));');
    expect(g).toContain('const SMALLEST = $derived(screen ? 10 * screen : textUnits("detail"));');
    expect(g).toContain("if (screen) return { size, vertical, halo: false };");
    expect(src("PlateFace.svelte")).toContain("const sizes = fitted.sizes.map(u);");
    expect(g).toContain("font-size={u(lsz[i] ?? tm)}");
    // Only the canvas says so: a sheet, a print, a detail and a view are as they were.
    expect(src("Canvas.svelte")).toContain("gaScreen={picture ? px : undefined}");
    expect(g).toContain("const CODE_MAX = $derived(screen ? BEST : Infinity);");
  });
  test("a terminal's number is on its piece", () => {
    // On one line along the strip's middle since v0.9 E361, still on the canvas only.
    expect(g).toContain('{#if screen && line.size > 4 * screen}');
  });
  test("a lamp's code is no larger than the set size, its place the same", () => {
    const big = doorCode(["Rd"], 20, 0)!;
    const set = doorCode(["Rd"], 20, 0, 4)!;
    expect(big.size).toBeGreaterThan(4);
    expect(set.size).toBe(4);
    expect(set.baselines[0]! / set.size).toBeCloseTo(big.baselines[0]! / big.size, 6);
    expect(doorCode(["Rd"], 20, 1)).toEqual(big);
  });
});
