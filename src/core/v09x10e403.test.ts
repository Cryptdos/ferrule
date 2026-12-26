import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { clone, type GaItem, type Page, type Project } from "./model";
import { railNumber } from "./ga";
import { builtExtent, placedStrips } from "./strips";
import { railTitle, railView } from "./termtable";
import { addStripPiece, setStripGap } from "./ops";
import { TERM_INK, blockBands, blockShapes, bracketShapes, channelY, inkOn, plateShapes, type TermShape } from "./termdraw";

/** v0.9 E403: the rail under the table, in 2D and 3D. */
const ks = buildKs01(null).project;
const railOn = (p: Project, n: number): { page: Page; rail: GaItem } => {
  const ps = placedStrips(p).find((q) => railNumber(q.page, q.rail) === n)!;
  return { page: ps.page, rail: ps.rail };
};

describe("v0.9 E403: the whole rail, to scale (16:48)", () => {
  test("its name as the layout says it, its length, its strips, and what else is on it", () => {
    const { page, rail } = railOn(ks, 9);
    const v = railView(ks, page, rail);
    expect(v.name).toBe(railTitle(ks, page, rail));
    expect(v.name).toMatch(/^Rail 9 · Backplate/);
    expect(v.length).toBe(rail.upright ? rail.h : rail.w);
    // X23 after X21 since v0.9 E411, running off the rail's end.
    expect(v.strips.map((s) => s.rs.strip)).toEqual(["X19", "X6", "X7", "X21", "X23"]);
  });
  test("the space left is the stretches nothing's on, each measured; used and free make the rail", () => {
    const { page, rail } = railOn(ks, 3);
    const v = railView(ks, page, rail);
    expect(v.others.map((o) => o.label)).toEqual(["Q1-5", "F1-16", "F9-61", "Q14-6"]);
    const free = v.free.reduce((a, f) => a + (f.to - f.from), 0);
    expect(Math.round((v.used + free) * 10) / 10).toBe(v.length);
    const x0 = builtExtent(v.strips[0]!.pieces);
    expect(v.free[0]).toEqual({ from: 0, to: x0.from });
  });
  test("it's drawn from the table: a gap typed there moves what's after it, and the space left with it", () => {
    const p = clone(ks);
    const { page, rail } = railOn(p, 9);
    const before = railView(p, page, rail);
    const x19 = before.strips[0]!;
    const g = addStripPiece(p, page.id, rail.id, "X19", "gap", x19.rs.pieces[0]!.id);
    setStripGap(p, page.id, rail.id, "X19", g.id, 4);
    const after = railView(p, page, rail);
    expect(builtExtent(after.strips[0]!.pieces).w).toBeGreaterThan(builtExtent(x19.pieces).w);
    expect(after.used).toBeGreaterThan(before.used);
  });
});

describe("v0.9 E403: a block drawn as its anatomy (v2-anatomy.png, to the fidelity ruled in chat, 24 Dec 2026, 09:03)", () => {
  const p = { w: 5.3, h: 55, colour: "Be" };
  const count = (s: TermShape[], f: (x: TermShape) => boolean) => s.filter(f).length;
  test("a plain block: its body, a marker on the field side with its number, a wire entry and a release each connection", () => {
    const s = blockShapes(p, [{ fn: "feed" }], "push", 2.5, ["1-23"]);
    expect(count(s, (x) => x.t === "rect" && x.role === "body")).toBe(1);
    expect(count(s, (x) => x.t === "rect" && x.role === "marker")).toBe(1);
    const marker = s.find((x) => x.t === "rect" && x.role === "marker") as Extract<TermShape, { t: "rect" }>;
    // Field side up: the marker's above the rail's middle.
    expect(marker.y).toBeLessThan(0);
    expect(s.find((x) => x.t === "text" && x.role === "number")).toMatchObject({ text: "1-23" });
    // Two connections: an entry and a push-in release each, one each side.
    expect(count(s, (x) => x.t === "circle" && x.fill === TERM_INK.entry)).toBe(2);
    expect(count(s, (x) => x.t === "rect" && x.fill === TERM_INK.release)).toBe(2);
  });
  test("markers on the panel side where the strip says; screw heads for a screw block; a push-in block of four connections, four entries", () => {
    const s = blockShapes(p, [{ fn: "feed" }], "screw", 2.5, ["1-23"], "panel");
    const marker = s.find((x) => x.t === "rect" && x.role === "marker") as Extract<TermShape, { t: "rect" }>;
    expect(marker.y).toBeGreaterThan(0);
    expect(count(s, (x) => x.t === "circle" && x.fill === TERM_INK.screw)).toBe(2);
    expect(count(s, (x) => x.t === "rect" && x.fill === TERM_INK.release)).toBe(0);
    // Each extra wire a clamp's end of its own, its entry, release and socket, since v0.9 E453 (a push-in block's).
    const q = blockShapes(p, [{ fn: "feed", conns: 4 }], "push", 2.5, ["1-23"], "panel");
    expect(count(q, (x) => x.t === "circle" && x.fill === TERM_INK.entry)).toBe(4);
    expect(count(q, (x) => x.t === "rect" && x.fill === TERM_INK.release)).toBe(4);
  });
  test("levels stepped, the lower outermost: a marker a level, the lower level's furthest out; a fuse and a knife each on its own row", () => {
    const s = blockShapes({ w: 5.3, h: 116, colour: "Be" }, [{ fn: "disconnect" }, { fn: "feed" }, { fn: "earth" }], "push", 4, ["41-9", "41-14", "41-19"]);
    const nums = s.filter((x): x is Extract<TermShape, { t: "text" }> => x.t === "text" && x.role === "number");
    expect(nums.map((x) => x.text)).toEqual(["41-9", "41-14", "41-19"]);
    expect(nums[2]!.y).toBeLessThan(nums[1]!.y);
    expect(nums[1]!.y).toBeLessThan(nums[0]!.y);
    expect(count(s, (x) => x.t === "rect" && x.role === "knife")).toBe(1);
    const f = blockShapes({ w: 6.3, h: 115, colour: "Bk" }, [{ fn: "fuse" }, { fn: "feed" }], "push", 2.5, ["1", "2"]);
    expect(count(f, (x) => x.t === "rect" && x.role === "fuse")).toBe(1);
  });
  test("a jumper sits in its level's channel; brackets carry the strip's name where it shows it; a plate keeps its block's steps", () => {
    // From the one anatomy since v0.9 E455: a level's at its deck's inner end, the upper's innermost; a single level's in
    // its middle, by its side (a push-in's 7.5 mm from it on a 55 mm block, a screw's square slot 3 mm).
    const y0 = channelY(90, [{ fn: "feed" }, { fn: "feed" }], 0);
    const y1 = channelY(90, [{ fn: "feed" }, { fn: "feed" }], 1);
    expect(Math.abs(y0)).toBeLessThan(Math.abs(y1));
    expect(Math.abs(channelY(55, [{ fn: "feed" }], 0))).toBeLessThan(55 * 0.15);
    expect(Math.abs(channelY(55, [{ fn: "feed" }], 0, "screw"))).toBeLessThan(4);
    expect(bracketShapes(8, 50, "X1").some((x) => x.t === "text" && x.text === "X1")).toBe(true);
    expect(bracketShapes(8, 50, "").some((x) => x.t === "text")).toBe(false);
    expect(plateShapes(1.5, 90, 2, "Be").filter((x) => x.t === "line").length).toBe(4);
    expect(blockBands(90, 2).field(1)[0]).toBe(-45);
  });
});

describe("v0.9 E403: words on a potential's colour", () => {
  test("black or white, whichever reads better on it: the drawing's colours, not the theme's (R47)", () => {
    expect(inkOn("#e6e6e0")).toBe("#111111"); // white core
    expect(inkOn("#e2b41e")).toBe("#111111"); // yellow
    expect(inkOn("#22262a")).toBe("#ffffff"); // black
    expect(inkOn("#b5271d")).toBe("#ffffff"); // red
    expect(inkOn("none")).toBe("#ffffff");
  });
});
