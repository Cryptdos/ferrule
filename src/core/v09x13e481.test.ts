import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { stripSteps } from "./buildpack";
import { clone, type Project, type TermBlock } from "./model";
import { generateFromNumbers, setBlocks, setStripSettings } from "./ops";
import { panel3d } from "./panel3d";
import { blockColourStart, blockSetup, placedStrips, stripBlocks, stripBom, stripBuilt, type PlacedStrip } from "./strips";
import { generatedBlocks, stripNumbers } from "./termnums";
import { blockRows } from "./termpage";
import { fnColour, termMarks } from "./termrules";

// v0.9 E481: a fused block black to start (ruled 19:02, turning round part of C7): as an earth's green and yellow is by
// its function, a fused block's black is by its; its own colour, set, is kept, and its strip's doesn't reach it. Found
// on 0.9.145: a fused block took its strip's beige, so it didn't stand out.
const ks = buildKs01(null).project;
const strip = (p: Project, n: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === n)!;
const at = (p: Project, n: string) => ({ page: strip(p, n).page.id, rail: strip(p, n).rail.id });
const fused: TermBlock = { id: "f", kind: "block", levels: [{ fn: "fuse" }, { fn: "feed" }] };
const feed: TermBlock = { id: "p", kind: "block", levels: [{ fn: "feed" }] };
const earth: TermBlock = { id: "e", kind: "block", levels: [{ fn: "earth" }] };

describe("v0.9 E481: a fused block black to start", () => {
  test("a colour by its function: an earth's green and yellow, a fused block's black (any level fused), else none", () => {
    expect(fnColour(earth.levels)).toBe("GnYe");
    expect(fnColour(fused.levels)).toBe("Bk");
    expect(fnColour([{ fn: "fuse" }])).toBe("Bk");
    expect(fnColour(feed.levels)).toBeUndefined();
    expect(fnColour([{ fn: "earth" }, { fn: "feed" }])).toBeUndefined();
  });
  test("black unless its own colour is set; its strip's colour doesn't reach it; set, it keeps it", () => {
    const p = clone(ks);
    setStripSettings(p, "X22", { colour: "Gy" });
    expect(blockSetup(p, "X22", fused).colour).toBe("Bk");
    expect(blockSetup(p, "X22", { ...fused, colour: "Be" }).colour).toBe("Be");
    expect(blockSetup(p, "X22", feed).colour).toBe("Gy");
    expect(blockSetup(p, "X22", { ...earth, colour: "Bu" }).colour).toBe("GnYe");
    expect(blockColourStart(p, "X22", fused)).toBe("Bk");
    expect(blockColourStart(p, "X22", feed)).toBe("Gy");
  });
  test("set in its page: black goes back to its start, the strip's colour is kept as its own", () => {
    const p = clone(ks);
    const w = at(p, "X22");
    const bs = stripBlocks(strip(p, "X22").rs);
    const [a, b] = [bs[3]!, bs[4]!];
    setBlocks(p, w.page, w.rail, "X22", [a.id], { colour: "Bk" });
    expect(stripBlocks(strip(p, "X22").rs)[3]!.colour).toBeUndefined();
    setBlocks(p, w.page, w.rail, "X22", [a.id], { colour: "Be" });
    expect(stripBlocks(strip(p, "X22").rs)[3]!.colour).toBe("Be");
    setBlocks(p, w.page, w.rail, "X22", [b.id], { colour: null });
    expect(stripBlocks(strip(p, "X22").rs)[4]!.colour).toBeUndefined();
    // A feed-through's start is its strip's: beige isn't kept on a beige strip.
    setBlocks(p, w.page, w.rail, "X22", [bs[0]!.id], { colour: "Be" });
    expect(stripBlocks(strip(p, "X22").rs)[0]!.colour).toBeUndefined();
  });
  test("the page says black from its function; black on a fused block isn't exotic, on a feed-through it is", () => {
    const ps = strip(ks, "X22");
    const row = blockRows(ks, ps, stripBlocks(ps.rs)[3]!, 2).find((r) => r.id === "colour")!;
    expect(row).toMatchObject({ value: "Bk", from: "its function" });
    expect(row.why).toContain("black a fused block's, by their function (v0.9 E481)");
    const mine = blockRows(ks, ps, stripBlocks(ps.rs)[4]!, 2).find((r) => r.id === "colour")!;
    expect(mine).toMatchObject({ value: "Be", from: "here" });
    // Exotic for its colour (a fused block of two levels is exotic anyway, a switch sharing its body).
    const exotic = (b: TermBlock) => termMarks(b, "push", 2.5, "push").some((m) => m.mark === "exotic" && m.why.includes("colour"));
    expect(exotic({ ...fused, colour: "Bk" })).toBe(false);
    expect(exotic({ ...feed, colour: "Bk" })).toBe(true);
    expect(exotic({ ...earth, colour: "Bu" })).toBe(false);
    expect(exotic({ ...fused, colour: "Gy" })).toBe(true);
  });
  test("KS-01: X0's, X6's and X22's first fused blocks black on beige strips, X22's second set to beige", () => {
    const colours = (n: string) => stripBlocks(strip(ks, n).rs).filter((b) => b.levels.some((l) => l.fn === "fuse")).map((b) => blockSetup(ks, n, b).colour);
    expect(colours("X0")).toEqual(["Bk"]);
    expect(colours("X6")).toEqual(["Bk"]);
    expect(colours("X22")).toEqual(["Bk", "Be"]);
    // Drawn so in 2D and 3D: the built pieces carry it, and the 3D's blocks.
    const built = stripBuilt(ks, strip(ks, "X22").rs).filter((q) => q.kind === "block" && q.fns.includes("fuse"));
    expect(built.map((q) => q.colour)).toEqual(["Bk", "Be"]);
    expect(panel3d(ks)).toBeTruthy();
  });
  test("named black on the bill, the pick list and the pack's lines", () => {
    const ps = strip(ks, "X22");
    expect(stripBom(ks, ps.rs, ps.pieces).filter((l) => /^Terminal block.*fuse/.test(l.what)).map((l) => l.colour ?? "")).toEqual(["Bk", ""]);
    const step = stripSteps(ks, ps)[0]!;
    expect(step.pick!.some((l) => /· Fused \/ Feed-through.*, black$/.test(l.what))).toBe(true);
    // In full since v0.9 E478: the second's colour its own, beige.
    expect(step.lines.filter((l) => / · Fused/.test(l.what)).map((l) => l.what.split(":")[0])).toEqual(["P-2L-2C-2.5-FU/FT-BK · Fused / Feed-through, push-in, 2.5 mm², black", "P-2L-2C-2.5-FU/FT-BE · Fused / Feed-through, push-in, 2.5 mm², beige"]);
  });
  test("generated: a fused block black by its function, the rest standard beige whatever the strip's colour", () => {
    const p = clone(ks);
    setStripSettings(p, "X0", { colour: "Gy" });
    const w = at(p, "X0");
    const n = stripNumbers(p, "X0").find((x) => x.tag === "1-68")!;
    const other = generatedBlocks(p, "X0").find((g) => g.fn !== "fuse")!;
    const made = generateFromNumbers(p, w.page, w.rail, "X0", [n.id, other.id]);
    const byFn = Object.fromEntries(made.map((b) => [b.levels[0]!.fn, b]));
    expect(byFn.fuse!.colour).toBeUndefined();
    expect(blockSetup(p, "X0", byFn.fuse!).colour).toBe("Bk");
    expect(Object.values(byFn).filter((b) => b.levels[0]!.fn !== "fuse").map((b) => b.colour)).toEqual(["Be"]);
  });
});
