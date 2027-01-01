import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { stripSteps } from "./buildpack";
import { clone, type Project, type TermBlock } from "./model";
import { panel3d } from "./panel3d";
import { blockHeight, blockWidth, placedStrips, stripBlocks, stripBuilt, stripItem, type PlacedStrip } from "./strips";
import { stackOf, termFigures } from "./termrules";
import { pushIn } from "./pushin.testkit";

// v0.9 E485: each block drawn at its catalogued size (as drafted, 21:00). Found refitting the models (19:19 to 20:59):
// a 4 mm² two-level screw block was drawn 69.5 long, the compact one's length, where its body is 95.5; a fused block and
// a block of three or four wires likewise came out short.
const ks = pushIn(buildKs01(null).project);
const strip = (p: Project, n: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === n)!;
const blk = (levels: TermBlock["levels"], o: Partial<TermBlock> = {}): TermBlock => ({ id: "b", kind: "block", levels, ...o });
const H = (b: TermBlock, p: Project = ks, s = "X22") => blockHeight(p, s, b);

describe("v0.9 E485: each block at its catalogued size", () => {
  test("the catalogue corrected from the models: push-in feed-throughs at 4 and 6 mm², a push-in two-level at 4, a fused block's width at 2.5", () => {
    expect(stackOf(["feed"], "push", 4)!.push!["4"]).toEqual([6.1, 59.5]);
    expect(stackOf(["feed"], "push", 6)!.push!["6"]).toEqual([8.1, 66.5]);
    expect(stackOf(["feed", "feed"], "push", 4)!.push!["4"]).toEqual([6.1, 100]);
    expect(termFigures(ks).fusedWidth.push["2.5"]).toBe(6.1);
    expect(termFigures(ks).fusedWidth.screw["2.5"]).toBe(8);
    expect(blockWidth(ks, "X22", blk([{ fn: "fuse" }], { connection: "screw" }))).toBe(8);
  });
  test("a block's length its catalogued body's for its levels, connection and size: a 4 mm² two-level screw block beside a 2.5 mm² one", () => {
    expect(H(blk([{ fn: "feed" }, { fn: "feed" }], { connection: "screw", size: 4 }))).toBe(95.5);
    expect(H(blk([{ fn: "feed" }, { fn: "feed" }], { connection: "screw", size: 2.5 }))).toBe(69.5);
    expect(H(blk([{ fn: "feed" }], { size: 4 }))).toBe(59.5);
    expect(H(blk([{ fn: "feed" }]))).toBe(55);
  });
  test("a fused block its own body's: screw 50.5, push-in 73.5, two levels push-in 127.5", () => {
    expect(H(blk([{ fn: "fuse" }], { connection: "screw" }))).toBe(50.5);
    expect(H(blk([{ fn: "fuse" }]))).toBe(73.5);
    expect(H(blk([{ fn: "fuse" }, { fn: "feed" }]))).toBe(127.5);
  });
  test("a level of three or four wires adds its extra clamps' ends: 11.4 and 22.8, 7.3 and 18.7 with a switch", () => {
    expect(H(blk([{ fn: "feed", conns: 3 }]))).toBeCloseTo(55 + 11.4, 6);
    expect(H(blk([{ fn: "feed", conns: 4 }]))).toBeCloseTo(55 + 22.8, 6);
    expect(H(blk([{ fn: "disconnect", conns: 3 }]))).toBeCloseTo(77.5 + 7.3, 6);
    expect(H(blk([{ fn: "disconnect", conns: 4 }]))).toBeCloseTo(77.5 + 18.7, 6);
  });
  test("a project's own typed figure still wins; else the strip's figures where the catalogue holds none", () => {
    const p = clone(ks);
    p.layoutRules = { ...(p.layoutRules ?? {}), terminals: { height: { push: { "1": 58, "2s": 120 } } } } as Project["layoutRules"];
    expect(H(blk([{ fn: "feed" }], { size: 4 }), p)).toBe(58);
    expect(H(blk([{ fn: "fuse" }, { fn: "feed" }]), p)).toBe(120);
    // No stack of three feed-throughs at 4 mm²: the strip's figure for three levels.
    expect(H(blk([{ fn: "feed" }, { fn: "feed" }, { fn: "feed" }], { size: 4 }))).toBe(termFigures(ks).height.push["3"]);
  });
  test("KS-01: the layout, the pack and the 3D follow (X6's 4 mm² fused screw block, X22's fused pair, X25's blocks of three)", () => {
    const len = (n: string) => stripBuilt(ks, strip(ks, n).rs).filter((q) => q.kind === "block").map((q) => q.h);
    expect(len("X6")).toContain(95.5);
    expect(len("X22").filter((h) => h > 100)).toEqual([127.5, 127.5]);
    // Two blocks of three connections (v0.9 E584's X25; X21's before), each its one extra clamp's end; X21's of two.
    expect(len("X25")).toEqual([55 + 11.4, 55 + 11.4]);
    expect(len("X21")).toEqual([55, 55, 55, 55]);
    const x22 = stripSteps(ks, strip(ks, "X22"))[0]!;
    expect(x22.pic.filter((q) => q.kinds?.includes("fuseTerminal")).map((q) => q.h)).toEqual([127.5, 127.5]);
    const m = panel3d(ks)!;
    const id = stripItem(strip(ks, "X22")).id;
    expect(m.blocks.find((b) => b.id === id)).toBeTruthy();
    expect(stripBlocks(strip(ks, "X22").rs).length).toBe(5);
  });
});
