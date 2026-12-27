import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { blockLine } from "./stripnums";
import { stripModel, type StripBit } from "./partmodels";
import { TERMINAL_CSS } from "./models3d";
import { bounds, type Solid } from "./solids";

const m = (t: string, size: number) => t.length * 0.62 * size;
const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const flat = (ss: Solid[]): Solid[] => ss.flatMap((s) => (s.t === "group" ? flat(s.parts) : [s]));

describe("v0.9 E375: jumpers drawn on layouts and in 3D", () => {
  test("a jumper against its level's numbers: the upper's and a single terminal's just above, a lower's just below", () => {
    const one = blockLine({ words: ["1"], kinds: ["terminal"], along: 5.2, jumped: [true] }, 2, false, m);
    expect(one.jumps[0]!.at).toBeLessThan(one.words[0]!.at - 1);
    const low = blockLine({ words: ["7", "8"], kinds: ["terminal", "terminal"], along: 5.2, jumped: [false, true] }, 2, false, m);
    expect(low.jumps).toEqual([expect.objectContaining({ level: 1 })]);
    expect(low.jumps[0]!.at).toBeGreaterThan(low.words[1]!.at);
  });
  // A fuse or knife moved out past it till v0.9 E558, which took them off the line: its face draws them.
  test("a fused level's jumper where a plain one's is, nothing beside it", () => {
    const b = blockLine({ words: ["8", "9"], kinds: ["fuseTerminal", "terminal"], along: 6, jumped: [true, false] }, 2, false, m);
    const plain = blockLine({ words: ["8", "9"], kinds: ["terminal", "terminal"], along: 6, jumped: [true, false] }, 2, false, m);
    expect(b.jumps).toEqual(plain.jumps);
  });
  // Down in its slot since v0.9 E453 (ruled 25 Dec 2026, 20:10: every jumper slot a recess, the jumper sitting down in it).
  test("in 3D a plug-in bridge, red, down in its level's slot, end to end across each block it bridges, short of the first's and the last's edges", () => {
    const bit = (first: boolean, last: boolean): StripBit => ({ kind: "block", w: 5, h: 60, levels: 1, type: "plain", says: "1", jump: [{ level: 0, first, last }] });
    const ss = flat(stripModel({ w: 15, h: 60, d: 45 }, [bit(true, false), bit(false, false), bit(false, true)]));
    const red = ss.filter((s) => s.t === "box" && s.c === "#d22a1f") as Extract<Solid, { t: "box" }>[];
    expect(red.length).toBe(3);
    expect(red[0]!.x[0]).toBeGreaterThan(0.5);
    // The middle's across it end to end, meeting its neighbours' (a hair over, so it reads as one).
    expect(red[1]!.x[0]).toBeLessThanOrEqual(5);
    expect(red[1]!.x[1]).toBeGreaterThanOrEqual(10);
    expect(red[2]!.x[1]).toBeLessThan(14.5);
    const top = bounds(ss.filter((s) => s.t === "prism" && s.c === TERMINAL_CSS.Be)).z[1];
    expect(red.every((r) => r.z[1] < top)).toBe(true);
  });
  test("drawn on the layout and in the pack beside their level's numbers, read from the rail (the strip window went with v0.9 E397)", () => {
    expect(web("GaLayer.svelte")).toContain('class="lv-jumper"');
    expect(() => web("StripDrawing.svelte")).toThrow();
    expect(web("PackPrint.svelte")).toContain("pl.bl.jumps.find(");
  });
});
