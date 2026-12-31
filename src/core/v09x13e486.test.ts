/** v0.9.x13 PR 7: the pack's strip picture says each block's number (v0.9 E486). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { stripSteps } from "./buildpack";
import type { Project } from "./model";
import { placedStrips, type PlacedStrip } from "./strips";

const ks = buildKs01(null).project;
const strip = (p: Project, n: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === n)!;
const pic = (n: string) => stripSteps(ks, strip(ks, n))[0]!.pic;

describe("v0.9 E486: a callout over each block in a strip's picture", () => {
  test("a block's number, a level's first, the lower first; a bracket's the strip's name; none on a plate or a numberless block", () => {
    const x5 = pic("X5");
    // X5 has no group marker: its brackets no callout since v0.9 E580 (the strip's name on each before).
    expect(x5.filter((q) => q.kind === "clamp").map((q) => q.callout)).toEqual([undefined, undefined]);
    expect(x5.filter((q) => q.kind === "plate").every((q) => q.callout === undefined)).toBe(true);
    const calls = x5.filter((q) => q.kinds.length).map((q) => q.callout);
    expect(calls[0]).toBe("25-37");
    // A block of two levels: the lower level's first (R56), as its marker says them.
    expect(calls).toContain("25-53 / 25-51");
    // KS-01's every-family strips have no numbers: their blocks have no callout, their brackets the strip's name, each
    // carrying its group marker (v0.9 E580).
    const x30 = pic("X30");
    expect(x30.filter((q) => q.kinds.length).every((q) => q.callout === undefined)).toBe(true);
    expect(x30.filter((q) => q.kind === "clamp").map((q) => q.callout)).toEqual(["X30", "X30"]);
  });
  // A ring's block of three or four connections has each connection's number at its end since v0.9 E492
  // (v09x13e492.test.ts), its one callout gone; X21's are on two blocks of three since v0.9 E577, each its own number
  // since v0.9 E804 (all *3* by v0.9 E483 before it).
  test("a ring's block: its connections' numbers at its ends, in place of its one callout (v0.9 E492)", () => {
    const bs = pic("X21").filter((q) => q.kinds.length);
    expect(bs).toHaveLength(2);
    for (const b of bs) expect(b.callout).toBeUndefined();
    expect(bs.map((b) => b.ends)).toEqual([
      { field: ["41-49", "41-53"], panel: ["41-45"] },
      { field: ["41-57", "41-61"], panel: ["41-65"] },
    ]);
  });
  test("drawn up a thin dashed leader from the block's top, written along it, staggered onto the next row where neighbours' would touch", () => {
    const src = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");
    // Laid out in the core since v0.9 E571, which pages the list over the picture's band.
    const core = readFileSync(new URL("./strippic.ts", import.meta.url), "utf8");
    // From across the block since v0.9 E492, where a block's connections each have one.
    expect(src).toContain(`<line class="sp-leader" x1={c.from}`);
    expect(src).toContain(`transform="rotate(-90 {c.x} {ty})"`);
    expect(core).toContain("const pitch = PIC_CALL.t + PIC_CALL.gap;");
    expect(core).toContain("while (last[row] !== undefined && x - last[row]! < pitch - 1e-6) row++;");
    expect(src).toContain("stroke-dasharray: 0.8 0.6;");
  });
});
