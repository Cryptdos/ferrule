/**
 * v0.9 E904 (ruled 1 Jan 2027, 07:33): one terminal is one block, with one marker, however many wires it takes; with E584,
 * KS-01's 24 V ring drawn both ways it's wired. It turns round v0.9 E401's numbers of their own on a block's connections,
 * E452's worked-out panel ends and E492's numbers at a ring's ends.
 */
import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { stripSteps } from "./buildpack";
import { clone, type Project, type TermBlock } from "./model";
import { generateFromNumbers, placeNumbers, setBlockLevel } from "./ops";
import { terminalMarkerExport, terminalSchedule } from "./schedules";
import { numberSeats, placedStrips, stripBlocks, stripBom, type PlacedStrip } from "./strips";
import { displayTag } from "./tags";
import { stripNumbers } from "./termnums";
import { tableRows } from "./termtable";
import { parseProject } from "./validate";

const ks = buildKs01(null).project;
const strip = (p: Project, name: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === name)!;
const at = (p: Project, name: string) => [strip(p, name).page.id, strip(p, name).rail.id, name] as const;
const blocks = (p: Project, name: string): TermBlock[] => stripBlocks(strip(p, name).rs);
/** How many wires land on a terminal in Draft. */
const wires = (p: Project, id: string) => p.pages.flatMap((pg) => pg.segments).filter((s) => s.from[0] === id || s.to[0] === id).length;
const tag = (p: Project, id: string) => displayTag(p.pages.flatMap((pg) => pg.elements).find((e) => e.id === id)!, p);

describe("v0.9 E904: a terminal is a block's level, one number and one marker", () => {
  test("KS-01's ring both ways (E584): a terminal a leg on blocks of two, a terminal a ring on blocks of three", () => {
    expect(blocks(ks, "X21").map((b) => [b.levels[0]!.conns ?? 2, wires(ks, b.levels[0]!.on!)])).toEqual([[2, 2], [2, 2], [2, 2], [2, 2]]);
    expect(blocks(ks, "X25").map((b) => [b.levels[0]!.conns, wires(ks, b.levels[0]!.on!)])).toEqual([[3, 3], [3, 3]]);
    // A marker a terminal: its number in the table, the export, the pack's line and its picture's callout, and on the bill.
    for (const [s, n] of [["X21", 4], ["X25", 2]] as const) {
      const ps = strip(ks, s);
      const mine = blocks(ks, s).map((b) => tag(ks, b.levels[0]!.on!));
      expect(new Set(mine).size).toBe(n);
      expect(tableRows(ks, ps).flatMap((r) => (r.number ? [r.number.tag] : []))).toEqual(mine);
      expect(terminalMarkerExport(ks).filter((r) => r.strip === s).map((r) => r.text)).toEqual(mine);
      const step = stripSteps(ks, ps)[0]!;
      expect(step.lines.filter((l) => l.marker).map((l) => l.marker)).toEqual(mine);
      expect(step.pic.flatMap((q) => (q.callout ? [q.callout] : []))).toEqual(mine);
      expect(stripBom(ks, ps.rs, ps.pieces).find((l) => l.what.startsWith("Terminal marker"))!.n).toBe(n);
    }
  });
  test("every number on every example's strips is on one level alone, and the Terminals schedule has a line each", () => {
    for (const p of [ks, buildCp01(null).project]) {
      const on = placedStrips(p).flatMap((q) => stripBlocks(q.rs).flatMap((b) => b.levels.flatMap((l) => (l.on ? [l.on] : []))));
      expect(new Set(on).size).toBe(on.length);
      expect([...numberSeats(p).keys()].sort()).toEqual([...on].sort());
      const lines = terminalSchedule(p).filter((r) => r.block);
      expect(lines.length).toBe(on.length);
    }
  }, 120000);
  test("a number put on a block that has one takes its place (E917): the one before it unplaced, its own block left free", () => {
    const p = clone(ks);
    const [a, b] = blocks(p, "X21");
    const [na, nb] = [a!.levels[0]!.on!, b!.levels[0]!.on!];
    expect(placeNumbers(p, ...at(p, "X21"), { block: b!.id, level: 0 }, [na])).toEqual({ placed: 1, left: [] });
    expect(blocks(p, "X21").slice(0, 2).map((x) => x.levels[0]!.on)).toEqual([undefined, na]);
    expect(stripNumbers(p, "X21").filter((n) => !n.at).map((n) => n.id)).toEqual([nb]);
  });
  test("its connections changed, a block keeps its number; one Ferrule makes has two, whatever lands on it", () => {
    const p = clone(ks);
    const [b] = blocks(p, "X25");
    const id = b!.levels[0]!.on!;
    for (const conns of [4, 2, 3] as const) {
      setBlockLevel(p, ...at(p, "X25"), [b!.id], 0, { conns });
      expect(blocks(p, "X25")[0]!.levels[0]!.on).toBe(id);
    }
    const [made] = generateFromNumbers(p, ...at(p, "X25"), [id]);
    expect([made!.levels, wires(p, id)]).toEqual([[{ fn: "feed", on: id }], 3]);
  });
  test("kept in the file as its terminal; anything else there is left out", () => {
    const back = parseProject(JSON.parse(JSON.stringify(ks)));
    expect(blocks(back, "X25")).toEqual(blocks(ks, "X25"));
    const j = JSON.parse(JSON.stringify(ks)) as Project;
    (blocks(j, "X25")[0]!.levels[0] as { on: unknown }).on = { f1: "x" };
    expect(blocks(parseProject(j), "X25")[0]!.levels[0]).toEqual({ fn: "feed", conns: 3 });
  });
});
