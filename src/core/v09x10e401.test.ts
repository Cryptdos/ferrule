import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { clone, type Project, type TermBlock } from "./model";
import { addStripPiece, placeNumbers, setBlockLevel, splitIntoCommon, stripInNumberOrder, takeNumberOff } from "./ops";
import { levelPlace, levelsLowerFirst, placedStrips, stripBlocks, type PlacedStrip } from "./strips";
import { cellOffers, dropSaid, numberGoes, runPlaces, stripNumbers, targetsFrom } from "./termnums";
import { tableRows } from "./termtable";
import { ownNumbers } from "./ownnumbers.testkit";

/** v0.9 E401: numbers dropped onto connections; with R56 (ruled 24 Dec 2026, 09:45): the lower level, the lower number. */
// Every supply ticked Number by terminal (v0.9 E483's opt-out): the terminals keep the sheet-columns these tests read.
const ks = ownNumbers(buildKs01(null).project);
const strip = (p: Project, name: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === name)!;
const where = (p: Project, name: string) => ({ page: strip(p, name).page.id, rail: strip(p, name).rail.id });
const idOf = (p: Project, s: string, tag: string) => stripNumbers(p, s).find((n) => n.tag === tag)!.id;
/** A new plain block at the strip's foot, by its id. */
const newBlock = (p: Project, s: string, conns?: 3 | 4): TermBlock => {
  const w = where(p, s);
  const last = strip(p, s).rs.pieces.at(-1)!.id;
  const b = addStripPiece(p, w.page, w.rail, s, "default", last) as TermBlock;
  if (conns) setBlockLevel(p, w.page, w.rail, s, [b.id], 0, { conns });
  return stripBlocks(strip(p, s).rs).find((x) => x.id === b.id)!;
};

describe("R56 (09:45): a block's lower level takes the lower number, and is listed first", () => {
  test("a block's levels in their listed order: the lower first, each place from 1", () => {
    expect(levelsLowerFirst(3)).toEqual([2, 1, 0]);
    expect([levelPlace(3, 2), levelPlace(3, 1), levelPlace(3, 0)]).toEqual([1, 2, 3]);
    expect(levelsLowerFirst(1)).toEqual([0]);
  });
  test("Put in number order goes by each block's lower level's first number", () => {
    const p = clone(ks);
    const w = where(p, "X7");
    const [a, b] = stripBlocks(strip(p, "X7").rs);
    // A: upper 28-8, lower 28-23; B: upper 28-18, lower 28-13. By the lower levels, B comes first.
    const [n8, n13, n18, n23] = ["28-8", "28-13", "28-18", "28-23"].map((t) => idOf(p, "X7", t));
    a!.levels = [{ ...a!.levels[0]!, on: { f1: n8! } }, { ...a!.levels[1]!, on: { f1: n23! } }];
    b!.levels = [{ ...b!.levels[0]!, on: { f1: n18! } }, { ...b!.levels[1]!, on: { f1: n13! } }];
    stripInNumberOrder(p, w.page, w.rail, "X7");
    expect(stripBlocks(strip(p, "X7").rs).map((x) => x.id)).toEqual([b!.id, a!.id]);
  });
  test("a block split into common blocks: the lower level's first", () => {
    const p = clone(ks);
    const w = where(p, "X19");
    const b = stripBlocks(strip(p, "X19").rs)[0]!;
    const lower = b.levels[2]!.on;
    const made = splitIntoCommon(p, w.page, w.rail, "X19", b.id);
    expect(stripBlocks(strip(p, "X19").rs).find((x) => x.id === made[0])!.levels[0]!.on).toEqual(lower);
  });
});

describe("v0.9 E401: the numbers list (15:40, 16:33)", () => {
  test("the drawing's numbers for the strip, in number order, each with its potential and where it sits, or unplaced", () => {
    const ns = stripNumbers(ks, "X0");
    expect(ns.length).toBe(32);
    const tags = ns.map((n) => n.tag);
    expect(tags).toEqual([...tags].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })));
    expect(ns[0]).toMatchObject({ tag: "1-8", potential: { name: "L1 7" }, boundary: true, at: { said: "1 · field 1" } });
    expect(ns.filter((n) => !n.at).map((n) => n.tag)).toEqual(["16-21", "16-22", "16-24", "16-34"]);
  });
  test("a stacked block's level by its place, the lower first (R56): X7's upper level is 1.2", () => {
    const ns = stripNumbers(ks, "X7");
    expect(ns.find((n) => n.tag === "28-8")!.at!.said).toBe("1.2 · field 1");
    expect(ns.find((n) => n.tag === "28-13")!.at!.said).toBe("1.1 · field 1");
  });
});

describe("v0.9 E401: the first number on a level sets its potential (15:36, 16:33, 17:08)", () => {
  test("a boundary terminal takes one end as field; its other ends are panel, worked out and shown as the number, dashed", () => {
    const row = tableRows(ks, strip(ks, "X0")).find((r) => r.no === "1")!;
    expect(row.cells!.map((c) => [c.conn, c.tag ?? "", !!c.worked])).toEqual([
      ["f1", "1-8", false],
      ["f2", "", false],
      ["p1", "1-8", true],
      ["p2", "", false],
    ]);
  });
  test("dropped on an empty level's panel end, a boundary number goes on its field end; on a level with numbers, only a field end", () => {
    const p = clone(ks);
    const b = newBlock(p, "X0", 4);
    const rs = strip(p, "X0").rs;
    const n21 = idOf(p, "X0", "16-21");
    expect(numberGoes(p, rs, { block: b.id, level: 0, conn: "p2" }, n21)).toEqual({ block: b.id, level: 0, conn: "f1" });
    const w = where(p, "X0");
    placeNumbers(p, w.page, w.rail, "X0", { block: b.id, level: 0, conn: "f1" }, [n21]);
    const rs2 = strip(p, "X0").rs;
    // Another number at another potential is refused anywhere on that level; the panel ends are 16-21's own.
    for (const c of ["f2", "p1", "p2"] as const) expect(numberGoes(p, rs2, { block: b.id, level: 0, conn: c }, idOf(p, "X0", "16-22"))).toBeNull();
  });
  test("a panel number gives every connection its potential, and any number at it goes on the rest, in any order: a ring on one block", () => {
    const p = clone(ks);
    const w = where(p, "X5");
    const b = newBlock(p, "X5", 4);
    const ring = ["25-48", "25-37", "25-45", "25-40"].map((t) => idOf(p, "X5", t));
    const r = placeNumbers(p, w.page, w.rail, "X5", { block: b.id, level: 0, conn: "f1" }, ring);
    expect(r).toEqual({ placed: 4, left: [] });
    const lv = stripBlocks(strip(p, "X5").rs).find((x) => x.id === b.id)!.levels[0]!;
    expect(lv.on).toEqual({ f1: ring[0], f2: ring[1], p1: ring[2], p2: ring[3] });
    // Moved there: each off the block it was on, that block left where it is, empty (R31).
    expect(stripNumbers(p, "X5").find((n) => n.tag === "25-37")!.at!.said).toBe(`${stripBlocks(strip(p, "X5").rs).length} · field 2`);
    expect(stripBlocks(strip(p, "X5").rs)[0]!.levels[0]!.on).toBeUndefined();
    // A number at another potential isn't taken there.
    expect(numberGoes(p, strip(p, "X5").rs, { block: b.id, level: 0, conn: "p2" }, idOf(p, "X5", "25-62"))).toBeNull();
  });
});

describe("v0.9 E401: a run of numbers fills the following connections, in the order picked (16:20)", () => {
  test("each on the first connection from the drop on that takes it, field ends for boundary numbers; what's left is said", () => {
    const p = clone(ks);
    const w = where(p, "X0");
    const a = newBlock(p, "X0");
    const b = newBlock(p, "X0");
    const run = ["16-24", "16-21", "16-34"].map((t) => idOf(p, "X0", t));
    const r = placeNumbers(p, w.page, w.rail, "X0", { block: a.id, level: 0, conn: "p1" }, run);
    expect(r).toEqual({ placed: 2, left: [run[2]] });
    const bs = stripBlocks(strip(p, "X0").rs);
    expect(bs.find((x) => x.id === a.id)!.levels[0]!.on).toEqual({ f1: run[0] });
    expect(bs.find((x) => x.id === b.id)!.levels[0]!.on).toEqual({ f1: run[1] });
  });
  test("a stacked block's levels the lower first (R56), so a run in number order gives its lower level the lower number", () => {
    const p = clone(ks);
    const w = where(p, "X0");
    const b = newBlock(p, "X0");
    setBlockLevel(p, w.page, w.rail, "X0", [b.id], 0, {});
    const two = stripBlocks(strip(p, "X0").rs).find((x) => x.id === b.id)!;
    two.levels = [{ fn: "feed" }, { fn: "feed" }];
    const run = ["16-21", "16-22"].map((t) => idOf(p, "X0", t));
    const t0 = targetsFrom(strip(p, "X0").rs, { block: b.id, level: 1, conn: "f1" });
    expect(t0.slice(0, 4).map((t) => `${t.level}${t.conn}`)).toEqual(["1f1", "1p1", "0f1", "0p1"]);
    placeNumbers(p, w.page, w.rail, "X0", { block: b.id, level: 1, conn: "f1" }, run);
    const lv = stripBlocks(strip(p, "X0").rs).find((x) => x.id === b.id)!.levels;
    expect([lv[1]!.on?.f1, lv[0]!.on?.f1]).toEqual(run);
  });
  test("refused only where none can go, the strip as it was", () => {
    const p = clone(ks);
    const w = where(p, "X0");
    const first = stripBlocks(strip(p, "X0").rs)[0]!;
    expect(() => placeNumbers(p, w.page, w.rail, "X0", { block: first.id, level: 0, conn: "f2" }, [idOf(p, "X0", "16-21")])).toThrow("can't go there");
    expect(runPlaces(p, strip(p, "X0").rs, { block: first.id, level: 0, conn: "f2" }, []).placed).toEqual([]);
  });
});

describe("v0.9 E401: typed in a cell, taken off, and what's said by the cursor", () => {
  test("a cell offers only numbers at its level's potential, unplaced first; an empty level offers every number that can go", () => {
    const p = clone(ks);
    const b = newBlock(p, "X0", 4);
    const rs = strip(p, "X0").rs;
    const offers = cellOffers(p, rs, { block: b.id, level: 0, conn: "f1" });
    expect(offers.slice(0, 4).map((n) => n.tag)).toEqual(["16-21", "16-22", "16-24", "16-34"]);
    expect(offers.length).toBe(32);
    const first = stripBlocks(rs)[0]!;
    expect(cellOffers(p, rs, { block: first.id, level: 0, conn: "f1" }).map((n) => n.tag)).toEqual(["1-8"]);
  });
  test("a number taken off leaves its connection empty and its block where it is (R31)", () => {
    const p = clone(ks);
    const w = where(p, "X0");
    const first = stripBlocks(strip(p, "X0").rs)[0]!;
    const n = stripBlocks(strip(p, "X0").rs).length;
    takeNumberOff(p, w.page, w.rail, "X0", { block: first.id, level: 0, conn: "f1" });
    expect(stripBlocks(strip(p, "X0").rs)[0]!.levels[0]!.on).toBeUndefined();
    expect(stripBlocks(strip(p, "X0").rs).length).toBe(n);
    expect(stripNumbers(p, "X0").find((x) => x.tag === "1-8")!.at).toBeUndefined();
  });
  test("by the cursor: the number, or a run's first and how many more, onto the block and connection", () => {
    const rs = strip(ks, "X7").rs;
    const [b1] = stripBlocks(rs);
    expect(dropSaid(rs, ["1-59"], { block: b1!.id, level: 0, conn: "p1" })).toBe("1-59 onto block 1.2 · panel 1");
    expect(dropSaid(rs, ["1-59", "1-60", "1-61"], { block: b1!.id, level: 1, conn: "f1" })).toBe("1-59 and 2 more onto block 1.1 · field 1");
  });
});

describe("v0.9 E401: KS-01's cases", () => {
  // Two blocks of three connections, jumpered, since v0.9 E577 (ruled 27 Dec 2026, 08:05): five wires couldn't land on
  // the one block of four it was.
  test("X21, a ring: six panel numbers at 24 V on two blocks of three connections, jumpered, as dragged", () => {
    const rs = strip(ks, "X21").rs;
    expect(stripBlocks(rs).map((b) => [b.levels[0]!.conns, b.levels[0]!.twoOn])).toEqual([
      [3, undefined],
      [3, undefined],
    ]);
    expect(rs.jumpers).toHaveLength(1);
    for (const no of ["1", "2"]) {
      const row = tableRows(ks, strip(ks, "X21")).find((r) => r.no === no)!;
      expect(row.cells!.map((c) => [c.conn, !!c.tag, !!c.worked])).toEqual([
        ["f1", true, false],
        ["f2", true, false],
        ["p1", true, false],
        ["p2", false, false],
      ]);
      expect(row.potential!.name).toBe("24V 3");
    }
    // The 24 V in on the first's panel side, the door ring on its field side; the panel ring on the second's, the 24 V
    // carried on from its panel side.
    expect(stripNumbers(ks, "X21").map((n) => n.at!.said)).toEqual(["1 · panel 1", "1 · field 1", "1 · field 2", "2 · field 1", "2 · field 2", "2 · panel 1"]);
  });
  test("X0's boundary numbers show their panel ends dashed; its four unplaced numbers are listed, for a run to be dropped", () => {
    const rows = tableRows(ks, strip(ks, "X0")).filter((r) => r.cells?.some((c) => c.worked));
    expect(rows.length).toBeGreaterThan(20);
    expect(stripNumbers(ks, "X0").filter((n) => !n.at).length).toBe(4);
  });
});
