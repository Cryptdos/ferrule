/**
 * v0.9 E804 (ruled 30 Dec 2026, 20:44 and 20:51, withdrawing v0.9 E483's numbers): a terminal keeps its own number, by
 * where it is, whatever supply it's on, the wires on it reading the supply's; and a ring is one marker (v0.9 E483).
 */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { stripSteps } from "./buildpack";
import type { Element, Project } from "./model";
import { renumber } from "./renumber";
import { terminalMarkerExport, terminalMarkers, wireMarkers } from "./schedules";
import { placedStrips, type PlacedStrip } from "./strips";
import { displayTag } from "./tags";

const ks = buildKs01(null).project;
const strip = (p: Project, n: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === n)!;
const terms = (p: Project, n: string): Element[] => p.pages.flatMap((pg) => pg.elements).filter((e) => e.symbol === "terminal" && e.params.strip === n);
const numbers = (p: Project, n: string) => terms(p, n).map((e) => `${displayTag(e, p)}${e.params.function && e.params.function !== "plain" ? ` (${e.params.function})` : ""}`);
const clone = (p: Project): Project => JSON.parse(JSON.stringify(p));

describe("v0.9 E804: every terminal by where it is, whatever supply it's on", () => {
  test("KS-01's X21, its rings fed in on 24 V and back out on it: a number each, every wire on them reading 3", () => {
    const x21 = numbers(ks, "X21");
    expect(new Set(x21).size).toBe(6);
    for (const n of x21) expect(n).toMatch(/^41-\d+$/);
    for (const n of x21) expect(new Set(wireMarkers(ks).filter((r) => r.where === n && r.what === "wire").map((r) => r.text))).toEqual(new Set(["3"]));
  });
  test("a terminal between a supply and the field keeps its own, the wire to the supply reading the supply's (E804): X24's 0 V", () => {
    expect(numbers(ks, "X24")).toEqual(["44-11 (fuse)", "44-13", "44-15 (disconnect)", "44-29 (fuse)", "44-31", "44-33 (disconnect)", "44-47 (fuse)", "44-49", "44-51 (disconnect)"]);
    const at = wireMarkers(ks).filter((r) => r.where === "44-13");
    expect(at.filter((r) => r.what === "wire").map((r) => r.text)).toEqual(["4"]);
    // The field core into it says the terminal, as every core does.
    expect(at.filter((r) => r.what.startsWith("core")).map((r) => r.text)).toEqual(["44-13"]);
  });
  test("X0's mains terminals are numbered by where they are", () => {
    for (const n of numbers(ks, "X0")) expect(n).toMatch(/^\d+-\d+/);
  });
  test("a supply ticked Number by terminal keeps its terminals' own numbers, its wires taking them: the opt-out", () => {
    // PAN_N (NU-15's case), on the pan assembly's sheets.
    expect(numbers(ks, "X13")).toEqual(expect.arrayContaining(["36-42", "36-61", "37-14"]));
  });
  test("a locked terminal keeps its own", () => {
    const p = clone(ks);
    const t = terms(p, "X21")[0]!;
    t.tag = "41-46";
    t.params.locked = true;
    renumber(p);
    expect(displayTag(terms(p, "X21").find((e) => e.id === t.id)!, p)).toBe("41-46");
  });
});

describe("v0.9 E483: a ring is one marker, its first number along the strip, never its numbers joined", () => {
  // Two blocks of three connections since v0.9 E577: each block's one marker its first number along the strip.
  test("X21: six numbers, a marker a block, each its first along the strip", () => {
    const p = ks;
    const sorted = [...terms(p, "X21")].sort((a, b) => a.pos[0] - b.pos[0] || a.pos[1] - b.pos[1]);
    // The first's three numbers (the 24 V in and the door ring), then the second's (the panel ring and the 24 V on).
    const firsts = [sorted[0]!, sorted[3]!].map((e) => displayTag(e, p));
    expect(terminalMarkerExport(p).filter((r) => r.strip === "X21").map((r) => r.text)).toEqual(firsts);
    expect(stripSteps(p, strip(p, "X21"))[0]!.lines.filter((l) => l.marker).map((l) => l.marker)).toEqual(firsts);
    expect(terminalMarkers(p).find((s) => s.strip === "X21")!.markers.map((m) => m.text)).toEqual(firsts);
  });
});
