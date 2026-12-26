import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { blockLine, stripLine } from "./stripnums";
import { TERMINAL_CSS, TONE } from "./models3d";
import { stripModel, type StripBit } from "./partmodels";
import { bodyOf } from "./termmodels3d";
import type { Solid } from "./solids";

const m = (t: string, size: number) => t.length * 0.62 * size;
const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const flat = (ss: Solid[]): Solid[] => ss.flatMap((s) => (s.t === "group" ? flat(s.parts) : [s]));
const words = (ss: Solid[]) => flat(ss).flatMap((s) => (s.t === "text" ? [s.s] : []));

describe("v0.9 E361: a strip's numbers on one line, a block's levels stacked on it", () => {
  test("short numbers read across, a block's levels upper first round the middle, a line between; nothing at its ends", () => {
    const line = stripLine([{ words: ["12", "13", "14"], kinds: [], along: 5.2 }, { words: ["1"], kinds: [], along: 5.2 }], 80, m, 3);
    expect(line.turned).toBe(false);
    const b = blockLine({ words: ["12", "13", "14"], kinds: ["terminal", "terminal", "terminal"], along: 5.2 }, line.size, false, m);
    expect(b.words.map((w) => w.text)).toEqual(["12", "13", "14"]);
    expect(b.words[0]!.at).toBeLessThan(0);
    expect(b.words[1]!.at).toBeCloseTo(0);
    expect(b.seps.length).toBe(2);
    // The whole group near the middle: within a fifth of the block's length either way.
    for (const w of b.words) expect(Math.abs(w.at)).toBeLessThan(80 / 5);
  });
  test("a level's fuse or knife against its own number: the upper's above the group, a lower's below", () => {
    const b = blockLine({ words: ["8", "9"], kinds: ["fuseTerminal", "terminal"], along: 6 }, 2, false, m);
    expect(b.marks).toEqual([expect.objectContaining({ level: 0, kind: "fuseTerminal" })]);
    expect(b.marks[0]!.at + b.marks[0]!.len / 2).toBeLessThan(b.words[0]!.at);
    const c = blockLine({ words: ["41-9", "41-14", "41-19"], kinds: ["terminal", "disconnectTerminal", "terminal"], along: 5.2 }, 2, true, m);
    expect(c.marks[0]!.level).toBe(1);
    expect(c.marks[0]!.at - c.marks[0]!.len / 2).toBeGreaterThan(c.words[2]!.at);
    // A knife a blade along the block: longer than it's wide.
    expect(c.marks[0]!.len).toBeGreaterThan(c.marks[0]!.w * 3);
  });
  test("sheet-and-column numbers turn, and if one does they all do; turned, a block's levels end to end, upper first", () => {
    const line = stripLine([{ words: ["25-51", "25-53"], kinds: [], along: 5.2 }, { words: ["1"], kinds: [], along: 5.2 }], 80, m, 3);
    expect(line.turned).toBe(true);
    const b = blockLine({ words: ["25-51", "25-53"], kinds: ["terminal", "terminal"], along: 5.2 }, line.size, true, m);
    expect(b.words[0]!.at).toBeLessThan(b.words[1]!.at);
    expect(b.words[1]!.at - b.words[0]!.at).toBeGreaterThan(m("25-51", line.size));
  });
  // From the one anatomy since v0.9 E453: a block one colour, its own (C7), each level on its own deck, the upper innermost.
  test("in 3D each level its own screws and marker on its own deck, its number on it on its markers' side; its knife in its middle (v0.9 E413, E453)", () => {
    const bit: StripBit = { kind: "block", w: 5.2, h: 80, levels: 3, type: "plain", says: "41-9", conn: "screw", colour: "#8c949a", lv: [{ type: "plain", says: "41-9" }, { type: "disconnect", says: "41-14" }, { type: "plain", says: "41-19" }] };
    const ss = flat(stripModel({ w: 5.2, h: 80, d: 60 }, [bit]));
    expect(words(ss)).toEqual(["41-9", "41-14", "41-19"]);
    const bd = bodyOf("screw", 3, 80, true);
    bit.lv!.forEach((l, i) => {
      const t = ss.find((s) => s.t === "text" && s.s === l.says)!;
      const [a, b] = bd.deck(2 - i);
      expect(t.t === "text" && t.at[1]).toBeGreaterThan(a);
      expect(t.t === "text" && t.at[1]).toBeLessThan(b);
    });
    // Six screws' heads (steel rounds), two a level.
    expect(ss.filter((s) => s.t === "turned" && s.c === TONE.steel).length).toBe(6);
    // The knife in its middle, orange; the block one colour, its own.
    expect(ss.some((s) => s.t === "prism" && s.c === TONE.orange)).toBe(true);
    expect(ss.some((s) => s.t === "prism" && s.c === "#8c949a")).toBe(true);
    expect(ss.some((s) => s.t === "prism" && s.c === TERMINAL_CSS.Be)).toBe(false);
  });
  test("drawn: the layout and the pack read the one line; the knife a blade (the strip window went with v0.9 E397)", () => {
    expect(web("GaLayer.svelte")).toContain("stripLine(");
    expect(web("GaLayer.svelte")).not.toContain("[0.13, 0.87, 0.3][n]");
    expect(() => web("StripDrawing.svelte")).toThrow();
    expect(web("PackPrint.svelte")).toContain("blockLine(");
    expect(web("PackPrint.svelte")).not.toContain("Each level's band (v0.9 E103)");
  });
});
