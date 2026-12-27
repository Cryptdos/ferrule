/**
 * v0.9.x13 PR 8: a plain terminal on a supply takes the supply's number (v0.9 E483, ruled 25 Dec 2026, 20:22), turning
 * round NU-5's "the terminal keeps its own number either way" for a plain terminal on a supply; and a ring is one marker.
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

describe("v0.9 E483: a plain terminal a supply passes through is numbered by it", () => {
  // Two blocks of three connections since v0.9 E577 (one of four before): six numbers, a marker each block.
  test("KS-01's X21: its ring at 24 V reads 3 on its six connections, a marker 3 on each of its two blocks", () => {
    expect(numbers(ks, "X21")).toEqual(["3", "3", "3", "3", "3", "3"]);
    const lines = stripSteps(ks, strip(ks, "X21"))[0]!.lines.filter((l) => l.marker);
    expect(lines.map((l) => l.marker)).toEqual(["3", "3"]);
    expect(terminalMarkerExport(ks).filter((r) => r.strip === "X21").map((r) => r.text)).toEqual(["3", "3"]);
    expect(terminalMarkers(ks).find((s) => s.strip === "X21")!.markers.map((m) => m.text)).toEqual(["3", "3"]);
  });
  test("a fused or disconnect terminal keeps its own, past it a new potential (NU-7): X24's 0 V reads 4, its fuses and disconnects theirs", () => {
    expect(numbers(ks, "X24")).toEqual(["44-11 (fuse)", "4", "44-15 (disconnect)", "44-29 (fuse)", "4", "44-33 (disconnect)", "44-47 (fuse)", "4", "44-51 (disconnect)"]);
    // The field cores into it say it, both their ends.
    expect(wireMarkers(ks).filter((r) => r.what.startsWith("core") && (r.where === "44-13" || r.wire === "4") && r.where.startsWith("44-")).every((r) => r.text === "4")).toBe(true);
  });
  test("X0's mains terminals take their supplies' numbers, a conductor ticked Mark with name its name", () => {
    const x0 = numbers(ks, "X0");
    for (const n of ["7", "8", "9", "UL"]) expect(x0).toContain(n);
  });
  test("a supply ticked Number by terminal keeps its terminals' own numbers, its wires taking them: the opt-out", () => {
    // PAN_N (NU-15's case), on the pan assembly's sheets.
    expect(numbers(ks, "X13")).toEqual(expect.arrayContaining(["36-42", "36-61", "37-14"]));
  });
  test("a locked terminal keeps its own", () => {
    const p = clone(ks);
    const t = terms(p, "X24").find((e) => displayTag(e, p) === "4")!;
    t.tag = "44-13";
    t.params.locked = true;
    renumber(p);
    expect(displayTag(terms(p, "X24").find((e) => e.id === t.id)!, p)).toBe("44-13");
  });
});

describe("v0.9 E483: a ring is one marker, its first number along the strip, never its numbers joined", () => {
  // Two blocks of three connections since v0.9 E577: each block's one marker its first number along the strip.
  test("X21 numbered by terminal: six numbers, a marker a block, each its first along the strip", () => {
    const p = clone(ks);
    const v24 = p.distributions.find((d) => d.name === "24V" || d.tag === 3)!;
    v24.numberByTerminal = true;
    renumber(p);
    const ring = numbers(p, "X21");
    expect(new Set(ring).size).toBe(6);
    const sorted = [...terms(p, "X21")].sort((a, b) => a.pos[0] - b.pos[0] || a.pos[1] - b.pos[1]);
    // The first's three numbers (the 24 V in and the door ring), then the second's (the panel ring and the 24 V on).
    const firsts = [sorted[0]!, sorted[3]!].map((e) => displayTag(e, p));
    expect(terminalMarkerExport(p).filter((r) => r.strip === "X21").map((r) => r.text)).toEqual(firsts);
    expect(stripSteps(p, strip(p, "X21"))[0]!.lines.filter((l) => l.marker).map((l) => l.marker)).toEqual(firsts);
    expect(terminalMarkers(p).find((s) => s.strip === "X21")!.markers.map((m) => m.text)).toEqual(firsts);
  });
});
