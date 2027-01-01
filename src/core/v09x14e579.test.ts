import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { buildPack, markerRuns } from "./buildpack";
import type { Project } from "./model";
import { billOfMaterials, terminalMarkerExport } from "./schedules";
import { pushIn } from "./pushin.testkit";

// v0.9 E579 (ruled 27 Dec 2026, 08:43, as drafted): in the pick list each block's markers a sub-item under its line, as
// its end plates are (E575): *6 × Marker, for it: blank*, *2 × Marker, for it: 10, 11*; their width not said, the markers
// being the block's own kind, whoever makes it; the end brackets' group markers under them, *2 × Group marker, for it:
// X30*. The bill and the terminal markers schedule count them as before, by width. Found on a print of the pack: *8 ×
// Blank marker, 5.1 mm*, with nothing to say which block it's for.
const ks = pushIn(buildKs01(null).project) as Project;
const pick = (s: string) => buildPack(ks).find((pg) => pg.strip?.name === s)!.strip!.pick!;

describe("v0.9 E579: a block's markers a sub-item of it in the pick list", () => {
  test("X22: under each block kind its markers, their numbers said, the lower level's first; none by width", () => {
    const p = pick("X22");
    const at = p.findIndex((r) => r.what === "Push-in, fused / feed-through, 2.5 mm², beige");
    expect(p[at + 1]).toEqual({ n: 4, what: "Marker, for it: 41-25A, 41-25, 41-28A, 41-28", sub: true, rows: expect.any(Array) });
    expect(p[1]).toMatchObject({ n: 3, what: "Marker, for it: 41-10, 41-13, 41-16", sub: true });
    expect(p.some((r) => /^(Blank marker|Marker, \d)/.test(r.what))).toBe(false);
  });
  test("X30: blank ones by count, two of each where its markers are on both sides; its brackets' group markers under them", () => {
    const p = pick("X30");
    const first = p.findIndex((r) => !r.sub);
    expect(p[first + 1]).toMatchObject({ what: "Marker, for it: blank", sub: true });
    // X30 marked at both ends (v0.9 E556): a block of one level takes two.
    expect(p[first + 1]!.n % 2).toBe(0);
    const br = p.findIndex((r) => r.what === "End bracket, 8 mm");
    expect(p[br + 1]).toMatchObject({ n: 2, what: "Group marker, for it: X30", sub: true });
    expect(p.some((r) => /^Group marker, 8 mm/.test(r.what))).toBe(false);
  });
  test("the bill and the terminal markers schedule count them by width, as before", () => {
    expect(billOfMaterials(ks).some((r) => /^Terminal marker, 5\.1 mm/.test(r.item))).toBe(true);
    expect(billOfMaterials(ks).some((r) => /^Group marker, 8 mm/.test(r.item))).toBe(true);
    expect(terminalMarkerExport(ks).length).toBeGreaterThan(0);
  });
  test("a run of numbers one up from the one before said first to last", () => {
    expect(markerRuns(["25-37", "25-38", "25-39", "25-41"])).toBe("25-37 to 25-39, 25-41");
    expect(markerRuns(["10", "11"])).toBe("10, 11");
    expect(markerRuns(["1-08", "1-09", "1-10"])).toBe("1-08 to 1-10");
  });
});
