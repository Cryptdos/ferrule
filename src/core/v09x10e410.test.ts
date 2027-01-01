// v0.9 E410: Panel draws a rail's strips and slides them (ruled 10:11): a strip is picked on its rail, slid along it as in
// the Terminals window, its Properties the property grid (the strip, its ends, on its rail), and Terminals… to open it.
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { OpError, slideStrip } from "./ops";
import { builtExtent, placedStrips, type PlacedStrip } from "./strips";
import { clearSaid, stripClear } from "./termtable";
import { applyPlacedStripRow, placedStripRows } from "./termpage";
import { checkProject } from "./checks";
import { pushIn } from "./pushin.testkit";

const ks = () => pushIn((buildKs01(null) as { project: Project }).project);
const strip = (p: Project, name: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === name)!;
const plate = (p: Project) => strip(p, "X0").page;

describe("v0.9 E410: a strip slid along its rail", () => {
  test("KS-01's X22 is slid to rail 10's far end, kept on it", () => {
    const p = ks();
    const x22 = strip(p, "X22");
    const w = builtExtent(x22.pieces).w;
    expect(x22.rail.w).toBe(70);
    expect(x22.rs.at).toBe(Math.round((70 - w) * 10) / 10);
    expect(stripClear(p, x22)).toEqual({ over: [], off: 0 });
  }, 120000);

  test("slid, it goes where it's put, never off its rail's start or end", () => {
    const p = ks();
    const x0 = strip(p, "X0");
    const pg = plate(p).id;
    expect(slideStrip(p, pg, x0.rail.id, "X0", 4.06)).toBe(4.1);
    expect(strip(p, "X0").rs.at).toBe(4.1);
    expect(slideStrip(p, pg, x0.rail.id, "X0", -20)).toBe(0);
    const w = builtExtent(strip(p, "X0").pieces).w;
    expect(slideStrip(p, pg, x0.rail.id, "X0", 9999)).toBe(Math.round((330 - w) * 10) / 10);
    expect(() => slideStrip(p, pg, x0.rail.id, "X99", 10)).toThrow(OpError);
  }, 120000);

  test("a strip over a part is said, where and by how much, as Check says it", () => {
    const p = ks();
    const x0 = strip(p, "X0");
    expect(stripClear(p, x0)).toEqual({ over: [], off: 0 });
    slideStrip(p, plate(p).id, x0.rail.id, "X0", 22.4);
    const c = stripClear(p, strip(p, "X0"));
    expect(c.off).toBe(0);
    expect(c.over.map((o) => [o.label, o.by])).toEqual([["Q1-5", 10.3]]);
    expect(clearSaid(c)).toBe("over Q1-5 by 10.3 mm");
    // Check's own line on the rail, as before (v0.9 E397), says the same pair.
    const lines = checkProject(p).map((f) => f.message);
    expect(lines.some((m) => /rail 3: strip X0 and Q1-5 overlap|rail 3: .*X0.*Q1-5.*overlap/.test(m))).toBe(true);
  }, 120000);

  test("a strip longer than its rail is off its end by what's over", () => {
    const p = ks();
    const x22 = strip(p, "X22");
    x22.rail.w = 30;
    const c = stripClear(p, strip(p, "X22"));
    expect(c.off).toBeGreaterThan(0);
    expect(clearSaid(c)).toContain("off its rail's end by");
  }, 120000);
});

describe("v0.9 E410: a picked strip's Properties", () => {
  test("the grid: the strip, its ends, on its rail, as v2-panel.png sets them out", () => {
    const p = ks();
    const rows = placedStripRows(p, strip(p, "X0"));
    expect(rows.map((r) => [r.category, r.label])).toEqual([
      ["The strip", "Strip"],
      ["The strip", "Starts at"],
      // Its field side set on it since v0.9 E479.
      ["The strip", "Field side"],
      ["The strip", "Length"],
      ["The strip", "Blocks"],
      ["Its ends", "Group marker"],
      ["On its rail", "Rail"],
      ["On its rail", "Used"],
      ["On its rail", "Clear of others"],
    ]);
    const by = Object.fromEntries(rows.map((r) => [r.id, r]));
    expect(by["p.strip"]!.value).toBe("X0");
    expect(by["p.at"]!.value).toBe("8");
    expect(by["p.at"]!.editor).toMatchObject({ kind: "number", unit: "mm" });
    // 173.9 since v0.9 E485: its fused block 6.1 wide.
    expect(by["p.length"]!.value).toBe("173.9 mm");
    expect(by["p.blocks"]!.value).toMatch(/^\d+ · 2\.5 mm² push-in$/);
    expect(by["p.rail"]!.value).toBe("Rail 3 · 330 mm");
    expect(by["p.used"]!.value).toMatch(/^[\d.]+ mm · \d+ %$/);
    expect(by["p.clear"]!.value).toBe("yes");
    expect(by["p.clear"]!.alert).toBeUndefined();
    // Only where it starts, its field side (v0.9 E479) and the strip's group marker are set here: the rest is read.
    expect(rows.filter((r) => r.editor.kind !== "read").map((r) => r.id)).toEqual(["p.at", "p.field", "s.group"]);
  }, 120000);

  test("over a part, Clear of others says so, in the error colour", () => {
    const p = ks();
    const x0 = strip(p, "X0");
    applyPlacedStripRow(p, plate(p).id, x0.rail.id, "X0", "p.at", "22.4");
    const clear = placedStripRows(p, strip(p, "X0")).find((r) => r.id === "p.clear")!;
    expect(clear.value).toBe("over Q1-5 by 10.3 mm");
    expect(clear.alert).toBe(true);
  }, 120000);

  test("typed: where it starts slides it; the group marker is the strip's; a word is refused", () => {
    const p = ks();
    const x0 = strip(p, "X0");
    const pg = plate(p).id;
    applyPlacedStripRow(p, pg, x0.rail.id, "X0", "p.at", "0");
    expect(strip(p, "X0").rs.at).toBe(0);
    applyPlacedStripRow(p, pg, x0.rail.id, "X0", "s.group", "1");
    expect(p.strips?.X0?.group).toBe(true);
    expect(() => applyPlacedStripRow(p, pg, x0.rail.id, "X0", "p.at", "ten")).toThrow(OpError);
    expect(() => applyPlacedStripRow(p, pg, x0.rail.id, "X0", "p.length", "10")).toThrow(OpError);
  }, 120000);
});
