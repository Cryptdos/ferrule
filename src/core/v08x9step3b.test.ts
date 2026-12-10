/** v0.8.x9 step 3, second PR: a hint box says what the keys do (E207), read from the one table of keys. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { keysFor, lit } from "../web/keys";

const keys = (rows: { key: string; does: string }[]) => rows.map((r) => `${r.key}: ${r.does}`);

describe("E207: the hint box's lines come from the table", () => {
  test("over a coil in Draft: Alt+drag pulls the tag out of its box", () => {
    expect(keys(keysFor("draft", ["coil"]))).toContain("Alt+drag: pull the tag out of its box");
  });
  test("placing a lamp: Alt+click to keep placing, R to turn, Esc to drop it", () => {
    const k = keys(keysFor("draft", ["placing", "placing-turns"]));
    expect(k).toEqual(expect.arrayContaining(["Alt+click: place and keep placing", "R: turn", "Esc: drop it"]));
  });
  test("dragging on a layout: Ctrl for 1 mm steps, Alt for no helpers", () => {
    const k = keysFor("layout", ["layout-dragging"]).map((r) => r.key);
    expect(k).toEqual(expect.arrayContaining(["Ctrl", "Alt", "Ctrl+Alt"]));
  });
  test("a part picked up from Place parts: Alt+click picks up the next, Ctrl for 1 mm", () => {
    const k = keys(keysFor("layout", ["layout-placing"]));
    expect(k).toContain("Alt+click: place and pick up the next");
  });
  test("over a push button in Simulate: a click holds it, Alt+click latches it", () => {
    const k = keysFor("simulate", ["sim-button"]).map((r) => r.key);
    expect(k).toEqual(["Alt+click", "Click"]);
  });
  test("nothing under the pointer and nothing in hand: no lines", () => {
    expect(keysFor("draft", [])).toEqual([]);
  });
  test("a key held lights its line, and only its line", () => {
    const rows = keysFor("draft", ["coil"]);
    const alt = { shiftKey: false, ctrlKey: false, altKey: true };
    expect(rows.filter((r) => lit(alt, r)).map((r) => r.key)).toEqual(["Alt+drag"]);
  });
  test("the hints are drawn from these rows, nothing kept beside them by hand (on the bottom bar since v0.8 E289)", () => {
    const canvas = readFileSync(join(import.meta.dir, "..", "web", "components", "Canvas.svelte"), "utf8");
    expect(canvas).toContain("keysFor(hintBench, hintContext)");
    expect(canvas).toContain("rows: hintRows.map((r) => ({ id: r.id, key: r.key, does: r.does, lit: lit(mods, r) }))");
  });
});
