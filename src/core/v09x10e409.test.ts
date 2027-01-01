import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { placedStrips } from "./strips";
import { railTakes, railView } from "./termtable";
import { pushIn } from "./pushin.testkit";

/** v0.9 E409: What this rail takes (ruled 13:25, V16): a read-only fold at the Terminals window's foot. */
const ks = pushIn(buildKs01(null).project);
const viewOf = (name: string) => {
  const ps = placedStrips(ks).find((q) => q.rs.strip === name)!;
  return railView(ks, ps.page, ps.rail);
};

describe("v0.9 E409: What this rail takes", () => {
  test("every strip on the rail counted: blocks by stack and size, brackets, plates, markers, jumpers by ways, fuse plugs, covers, in that order", () => {
    const t = railTakes(ks, viewOf("X6"));
    const what = t.map((l) => l.what);
    const at = (s: string) => what.findIndex((w) => w.startsWith(s));
    expect(at("Terminal block")).toBe(0);
    expect(at("End bracket")).toBeGreaterThan(what.filter((w) => w.startsWith("Terminal block")).length - 1);
    expect(at("End plate")).toBeGreaterThan(at("End bracket"));
    expect(at("Number markers")).toBeGreaterThan(at("End plate"));
    expect(at("Jumper")).toBeGreaterThan(at("Number markers"));
    // Its fuses, fuse plugs before v0.9 E574 (a block's holder is part of it).
    expect(at("Fuses")).toBeGreaterThan(at("Jumper"));
    expect(at("Flash cover")).toBeGreaterThan(at("Fuses"));
    // Rail 9: X19, X6, X7, X21 and (v0.9 E411) X23, each run two brackets (X19's gap makes three runs of brackets with
    // its two blocks); X23's two numbers on feed-through blocks, its fused one among them, so no fuse plug for it.
    expect(t.find((l) => l.what === "End bracket, 8 mm")!.n).toBe(12);
    // X21 four blocks since v0.9 E584, a marker each (two from v0.9 E577: 18).
    expect(t.find((l) => l.what === "Number markers")!.n).toBe(20);
    expect(t.find((l) => l.what === "Fuses")!.n).toBe(1);
    expect(t.some((l) => l.what === "Fuse plugs" || /Fuse holder/.test(l.what))).toBe(false);
    // X6's four, X21's four and X23's two.
    expect(t.find((l) => l.what === "Terminal block, push-in, 2.5 mm², feed-through")!.n).toBe(10);
  });
  test("X0's rail: its partition plates and its covers, and a colour said by name", () => {
    const t = railTakes(ks, viewOf("X0"));
    expect(t.find((l) => l.what === "Partition plate, 2 mm")!.n).toBe(2);
    // One flash cover, on L1 (v0.9 E476: the group cover across L2 and L3 went with its form).
    expect(t.filter((l) => l.what.startsWith("Flash cover")).map((l) => [l.what, l.n])).toEqual([["Flash cover, for 2.5 mm² push-in terminal blocks", 1]]);
    expect(railTakes(ks, viewOf("X19")).some((l) => l.what.endsWith(", grey"))).toBe(true);
  });
});
