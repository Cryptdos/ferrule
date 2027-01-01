/**
 * v0.9 E804 (ruled 30 Dec 2026, 20:44 and 20:51, withdrawing v0.9 E483's numbers): a terminal keeps its own number, by
 * where it is, whatever supply it's on, the wires on it reading the supply's; and a terminal is one marker (v0.9 E904).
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
  // Drawn both ways since v0.9 E584 (six terminals on two blocks before): X21, a terminal a leg; X25, a terminal a ring.
  test("KS-01's 24 V ring, X21 and X25, fed in on 24 V and back out on it: a number each, every wire on them reading 3", () => {
    expect([new Set(numbers(ks, "X21")).size, new Set(numbers(ks, "X25")).size]).toEqual([4, 2]);
    for (const n of [...numbers(ks, "X21"), ...numbers(ks, "X25")]) expect(n).toMatch(/^41-\d+$/);
    for (const n of [...numbers(ks, "X21"), ...numbers(ks, "X25")]) expect(new Set(wireMarkers(ks).filter((r) => r.where === n && r.what === "wire").map((r) => r.text))).toEqual(new Set(["3"]));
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

describe("v0.9 E904: a terminal is one marker, whatever wires it takes", () => {
  test("X21's four blocks and X25's two, two of three connections: a marker a block, its terminal's, in the export, the pack and the marker sheet", () => {
    for (const s of ["X21", "X25"]) {
      const mine = [...terms(ks, s)].sort((a, b) => a.pos[0] - b.pos[0]).map((e) => displayTag(e, ks));
      expect(terminalMarkerExport(ks).filter((r) => r.strip === s).map((r) => r.text)).toEqual(mine);
      expect(stripSteps(ks, strip(ks, s))[0]!.lines.filter((l) => l.marker).map((l) => l.marker)).toEqual(mine);
      expect(terminalMarkers(ks).find((m) => m.strip === s)!.markers.map((m) => m.text)).toEqual(mine);
    }
  });
});
