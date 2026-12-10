/** v0.8.x9 step 3, first PR: one scheme for the modifier keys, read from one table (E206); every drag free, Ctrl snaps (E217). */
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { held, KEYS, keysFor } from "../web/keys";
import { snapAlong, labelDrag } from "../web/labeldrag";

const ev = (m: { shift?: boolean; ctrl?: boolean; alt?: boolean; meta?: boolean } = {}) => ({ shiftKey: !!m.shift, ctrlKey: !!m.ctrl, altKey: !!m.alt, metaKey: !!m.meta });

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|svelte)$/.test(f) && !/\.test\.ts$/.test(f) ? [p] : [];
  });
}

describe("E207's rule: code reads Ctrl, Alt or Shift only through the one table of keys", () => {
  test("no file in the interface but keys.ts reads shiftKey, ctrlKey, altKey or metaKey", () => {
    const web = join(import.meta.dir, "..", "web");
    const out = files(web)
      .filter((f) => !f.endsWith("keys.ts"))
      .filter((f) => /\.(shiftKey|ctrlKey|altKey|metaKey)\b/.test(readFileSync(f, "utf8")));
    expect(out).toEqual([]);
  });
  test("every row has a key, what it does, and where it applies; ids are unique", () => {
    const ids = KEYS.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const r of KEYS) {
      expect(r.key.length).toBeGreaterThan(0);
      expect(r.does.length).toBeGreaterThan(0);
      expect(r.on.length).toBeGreaterThan(0);
    }
  });
});

describe("E206: Ctrl is fine control, Alt the alternative, Shift the bigger step and selecting", () => {
  test("kept as people expect: Shift+click and Ctrl+click add to a selection; Shift and a drag boxes on a layout", () => {
    expect(held(ev({ shift: true }), "select-add")).toBe(true);
    expect(held(ev({ ctrl: true }), "select-add")).toBe(true);
    expect(held(ev({ meta: true }), "select-add")).toBe(true);
    expect(held(ev({ shift: true }), "layout-box")).toBe(true);
    expect(held(ev({ ctrl: true }), "layout-box")).toBe(false);
  });
  test("Ctrl: 1 mm steps on a layout (not Shift); half units for a label, a rail's code, a wire's text", () => {
    expect(held(ev({ ctrl: true }), "layout-fine")).toBe(true);
    expect(held(ev({ shift: true }), "layout-fine")).toBe(false);
    for (const id of ["label-snap", "rail-code-snap", "wire-text-snap", "mark-snap"] as const) {
      expect(held(ev({ ctrl: true }), id)).toBe(true);
      expect(held(ev({ alt: true }), id)).toBe(false);
    }
  });
  test("Alt: keep placing in Draft, pick up the next on a layout, pull a coil's tag out, latch in Simulate (none of them Ctrl or Shift)", () => {
    for (const id of ["keep-placing", "layout-place-next", "coil-tag-out", "sim-latch", "sim-push-in", "sim-flag-now", "layout-free"] as const) {
      expect(held(ev({ alt: true }), id)).toBe(true);
      expect(held(ev({ ctrl: true }), id)).toBe(false);
      expect(held(ev({ shift: true }), id)).toBe(false);
    }
  });
  test("Shift: the bigger nudge and ten steps in a number box", () => {
    expect(held(ev({ shift: true }), "nudge-big")).toBe(true);
    expect(held(ev({ shift: true }), "number-big")).toBe(true);
  });
  test("Ctrl and Alt together: 1 mm steps with the helpers off", () => {
    expect(held(ev({ ctrl: true, alt: true }), "layout-fine-free")).toBe(true);
    expect(held(ev({ ctrl: true }), "layout-fine-free")).toBe(false);
    expect(held(ev({ ctrl: true, alt: true }), "layout-fine")).toBe(true);
    expect(held(ev({ ctrl: true, alt: true }), "layout-free")).toBe(true);
  });
  test("the rows for a workbench and what's in hand: placing a lamp in Draft", () => {
    const rows = keysFor("draft", ["placing", "placing-turns"]);
    expect(rows.map((r) => r.key)).toEqual(expect.arrayContaining(["Alt+click", "R", "Esc"]));
    expect(keysFor("simulate", ["placing"]).some((r) => r.key === "R")).toBe(false);
  });
});

describe("E217: everything dragged on a schematic sheet moves freely and snaps to half a unit with Ctrl", () => {
  test("a label: free to a hundredth, half units with Ctrl", () => {
    expect(labelDrag(false, [1.237, 0], [0, 0])).toEqual([1.24, 0]);
    expect(labelDrag(true, [1.237, 0], [0, 0])).toEqual([1, 0]);
  });
  test("a wire's text: free along its wire, half units along it with Ctrl", () => {
    const pts: [number, number][] = [[0, 0], [10, 0]];
    expect(snapAlong(pts, 0.123, false)).toBe(0.123);
    expect(snapAlong(pts, 0.123, true)).toBeCloseTo(0.1, 6);
    expect(snapAlong(pts, 0.177, true)).toBeCloseTo(0.2, 6);
  });
});
