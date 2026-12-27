import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { billOfMaterials, terminalBlockSchedule } from "./schedules";
import { placedStrips, stripBom } from "./strips";
import { stripSteps } from "./buildpack";
import { railTakes } from "./termtable";

// v0.9 E574 (ruled 27 Dec 2026, 08:43, as drafted): no *Fuse holder* line anywhere: a fused block's holder is the
// block's, in its name; its fuse is still a line of its own. Found on a print of the pack: *1 × Fuse holder*.
const ks = buildKs01(null).project as Project;
const strip = (s: string) => placedStrips(ks).find((q) => q.rs.strip === s)!;

describe("v0.9 E574: no fuse holder, a fused block's holder part of it", () => {
  test("not on a strip's counted parts, the bill, the terminal blocks schedule or the pack's pick list", () => {
    expect(stripBom(ks, strip("X33").rs, strip("X33").pieces).some((l) => /Fuse holder/.test(l.what))).toBe(false);
    expect(billOfMaterials(ks).some((r) => /Fuse holder/.test(r.item))).toBe(false);
    expect(terminalBlockSchedule(ks).some((r) => /Fuse holder/.test(r.words))).toBe(false);
    for (const s of ["X22", "X24", "X33"]) expect(stripSteps(ks, strip(s))[0]!.pick!.some((r) => /Fuse holder/.test(r.what))).toBe(false);
  });
  test("its fuses still lines of their own: on the pick list by rating, on the bill, and What this rail takes' Fuses", () => {
    expect(stripSteps(ks, strip("X22"))[0]!.pick!.map((r) => `${r.n} × ${r.what}`)).toContain("2 × Fuse, 5×20 mm, 2 A");
    expect(billOfMaterials(ks).some((r) => /^Fuse 2A, for a fused terminal$/.test(r.item))).toBe(true);
    const ps = strip("X22");
    const takes = railTakes(ks, { strips: placedStrips(ks).filter((q) => q.rail.id === ps.rail.id) } as never);
    expect(takes.find((l) => l.what === "Fuses")?.n).toBe(2);
    expect(takes.some((l) => /Fuse plugs|Fuse holder/.test(l.what))).toBe(false);
  });
});
