// v0.9 E413 (2 of 4): the layouts: a strip's tag (B, ruled 07:29 to 07:38) and its gaps dimensioned where Annotate
// places them.
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { placedStrips, stripHasField, type PlacedStrip } from "./strips";
import { stripFieldSide, stripUp } from "./termdraw";
import { dimLayout, stripRuns } from "./ga";

const ks = buildKs01(null).project as Project;
const strip = (p: Project, name: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === name)!;

describe("v0.9 E413: the strip's tag (B)", () => {
  test("a strip's up is its field side: up a level rail, to the right on an upright one; one with no field side has none", () => {
    expect(stripUp(false)).toBe("up");
    expect(stripUp(true)).toBe("right");
    expect(stripFieldSide(false, true)).toBe("up");
    expect(stripFieldSide(true, true)).toBe("right");
    expect(stripFieldSide(true, false)).toBeNull();
  });
  test("KS-01's X0 has a field side (its boundary numbers); its other strips don't", () => {
    expect(stripHasField(ks, "X0")).toBe(true);
    for (const s of ["X5", "X19", "X6", "X7", "X21", "X22", "X23"]) expect(stripHasField(ks, s)).toBe(false);
  });
});

describe("v0.9 E413: a strip's gaps dimensioned where Annotate places them", () => {
  test("a strip's runs are what a dimension measures from: X19's two, its 5 mm gap between them; X0's one", () => {
    const pg = strip(ks, "X19").page;
    const runs = stripRuns(ks, pg);
    const r19 = runs.filter((r) => r.id.includes(":X19:"));
    expect(r19.map((r) => r.id.split(":").at(-1))).toEqual(["1", "2"]);
    expect(Math.round((r19[1]!.x - (r19[0]!.x + r19[0]!.w)) * 10) / 10).toBe(5);
    expect(runs.filter((r) => r.id.includes(":X0:")).length).toBe(1);
  });
  test("KS-01's backplate has X19's gap dimensioned, a chain from its first run's end to its second's start: 5", () => {
    const pg = strip(ks, "X19").page;
    const dim = (pg.gaItems ?? []).find((it) => it.kind === "dim" && it.dim!.points.some((q) => q.item?.includes(":X19:")))!;
    expect(dim).toBeDefined();
    expect(dimLayout(ks, pg, dim).texts.map((t) => t.text)).toEqual(["5"]);
  });
});

