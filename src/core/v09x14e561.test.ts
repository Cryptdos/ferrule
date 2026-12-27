/**
 * v0.9.x14 PR 7: a two-level fused block as it's made (v0.9 E561, as drafted; its flash cover offered, ruled 23:14):
 * its body in its own colour, its fuse a black add-on standing on its top over its middle, its width its body's (6.1 mm at
 * 4 mm², screw), its code's colour its body's (-BE). A single-level fused block stays black all over at 8 mm (screw).
 * Figures generic, from a maker's model read in the folder and never brought in (R45): 95.3 mm long, its lower towers
 * about 46 mm off the rail, its upper about 74, its add-on about 33 mm long and up to about 98.
 */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { anatomy, bodyOf } from "./termmodels3d";
import { blockCode, fnColour } from "./termrules";
import { blockSetup, blockWidth, placedStrips, stripBlocks } from "./strips";
import { newProject } from "./model";
import { stripModel, type StripBit } from "./partmodels";
import { blockShapes } from "./termdraw";
import type { Solid } from "./solids";

const p = newProject("t");
const lv = (...fns: ("feed" | "fuse" | "earth" | "disconnect")[]) => fns.map((fn) => ({ fn }));
const flat = (ss: Solid[]): Solid[] => ss.flatMap((s) => (s.t === "group" ? flat(s.parts) : [s]));

describe("v0.9 E561: a fused block of levels as it's made", () => {
  test("its body its strip's colour, its code -BE; a single-level fused block black, -BK", () => {
    expect(fnColour(lv("fuse", "feed"))).toBeUndefined();
    expect(fnColour(lv("fuse", "feed", "earth"))).toBeUndefined();
    expect(fnColour(lv("fuse"))).toBe("Bk");
    const two = { connection: "screw" as const, size: 4, levels: lv("fuse", "feed") };
    expect(blockSetup(p, "X1", two).colour).toBe("Be");
    expect(blockCode(two, blockSetup(p, "X1", two))).toMatch(/-BE$/);
    const one = { connection: "screw" as const, size: 4, levels: lv("fuse") };
    expect(blockCode(one, blockSetup(p, "X1", one))).toMatch(/-BK$/);
  });
  test("its width its body's: 6.1 mm at 4 mm² screw; a single-level fused block 8", () => {
    expect(blockWidth(p, "X1", { connection: "screw", size: 4, levels: lv("fuse", "feed") })).toBe(6.1);
    expect(blockWidth(p, "X1", { connection: "screw", size: 4, levels: lv("fuse") })).toBe(8);
  });
  test("its body taller, its fuse an add-on on its top over its middle, about 33 mm long and up to 98 mm off the rail", () => {
    const bd = bodyOf("screw", 2, 95.5, true, false, true);
    expect(bd.decks[0]).toBeCloseTo(46, 0);
    expect(bd.decks[1]).toBeGreaterThan(70);
    expect(bd.decks[1]).toBeLessThan(75);
    const a = anatomy("screw", 2, 95.5, 6.1, [{ level: 0, kind: "fuse" }], "field", true, () => "");
    const add = a.feats.find((f) => f.k === "carrier")!;
    expect(add.top).toBe(98);
    expect(add.y1 - add.y0).toBeGreaterThan(30);
    expect(add.y1 - add.y0).toBeLessThan(36);
    expect(Math.abs((add.y0 + add.y1) / 2 - 95.5 / 2)).toBeLessThan(4);
    // Its flash cover kept, drawn first so the add-on stands through it (ruled 23:14).
    expect(a.feats.findIndex((f) => f.k === "cover")).toBeLessThan(a.feats.findIndex((f) => f.k === "carrier"));
  });
  test("in 3D: its body beige, its add-on black, up to 98 mm off the rail", () => {
    const bit: StripBit = { kind: "block", w: 6.1, h: 95.5, levels: 2, type: "plain", says: "", conn: "screw", colour: "#d9c7a4", lv: [{ type: "fuse", says: "" }, { type: "plain", says: "" }] };
    const ss = flat(stripModel({ w: 6.1, h: 95.5, d: 110 }, [bit]));
    expect(ss.some((s) => s.t === "prism" && s.c === "#d9c7a4")).toBe(true);
    expect(ss.some((s) => s.t === "prism" && s.c === "#1b1d20")).toBe(true);
  });
  test("on its face from above: its fuse drawn over its middle", () => {
    const s = blockShapes({ w: 6.1, h: 95.5, colour: "Be" }, lv("fuse", "feed"), "screw", 4, [], "field", { middle: false });
    const fuse = s.find((x) => "role" in x && x.role === "fuse" && x.t === "rect")! as Extract<(typeof s)[number], { t: "rect" }>;
    expect(fuse.h).toBeGreaterThan(30);
    expect(Math.abs(fuse.y + fuse.h / 2)).toBeLessThan(4);
  });
  test("KS-01's case: X33's fused block, beige, 6.1 mm, its code -BE", () => {
    const { project } = buildKs01(null);
    const ps = placedStrips(project).find((q) => q.rs.strip === "X33")!;
    const b = stripBlocks(ps.rs).find((x) => x.levels.some((l) => l.fn === "fuse"))!;
    expect(blockWidth(project, "X33", b)).toBe(6.1);
    expect(blockSetup(project, "X33", b).colour).toBe("Be");
    expect(blockCode(b, blockSetup(project, "X33", b))).toMatch(/-BE$/);
  });
});
