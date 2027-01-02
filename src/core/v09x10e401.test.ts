import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { clone, type Project, type TermBlock } from "./model";
import { addStripPiece, placeNumbers, setBlockLevel, splitIntoCommon, stripInNumberOrder, takeNumberOff } from "./ops";
import { levelOrder, levelPlace, placedStrips, stripBlocks, type PlacedStrip } from "./strips";
import { cellOffers, dropSaid, runPlaces, stripNumbers, targetsFrom } from "./termnums";
import { ownNumbers } from "./ownnumbers.testkit";

/**
 * v0.9 E401: numbers dropped onto blocks; with R56 (ruled 24 Dec 2026, 09:45): the lower level, the lower number. One number
 * a level since v0.9 E904, whatever wires it takes: what a block of three or four connections holds is E904's test.
 */
// Every supply ticked Number by terminal (v0.9 E483's opt-out): the terminals keep the sheet-columns these tests read.
const ks = ownNumbers(buildKs01(null).project);
const strip = (p: Project, name: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === name)!;
const where = (p: Project, name: string) => ({ page: strip(p, name).page.id, rail: strip(p, name).rail.id });
const idOf = (p: Project, s: string, tag: string) => stripNumbers(p, s).find((n) => n.tag === tag)!.id;
/** A new plain block at the strip's foot, by its id. */
const newBlock = (p: Project, s: string): TermBlock => {
  const w = where(p, s);
  const last = strip(p, s).rs.pieces.at(-1)!.id;
  return addStripPiece(p, w.page, w.rail, s, "default", last) as TermBlock;
};

describe("R56 (09:45): a block's lower level takes the lower number, and is listed first", () => {
  test("a block's levels in their listed order: the lower first, each place from 1", () => {
    expect(levelOrder(ks, 3)).toEqual([2, 1, 0]);
    expect([levelPlace(ks, 3, 2), levelPlace(ks, 3, 1), levelPlace(ks, 3, 0)]).toEqual([1, 2, 3]);
    expect(levelOrder(ks, 1)).toEqual([0]);
  });
  test("Put in number order goes by each block's lower level's number", () => {
    const p = clone(ks);
    const w = where(p, "X7");
    const [a, b] = stripBlocks(strip(p, "X7").rs);
    // A: upper 28-8, lower 28-23; B: upper 28-18, lower 28-13. By the lower levels, B comes first.
    const [n8, n13, n18, n23] = ["28-8", "28-13", "28-18", "28-23"].map((t) => idOf(p, "X7", t));
    a!.levels = [{ ...a!.levels[0]!, on: n8! }, { ...a!.levels[1]!, on: n23! }];
    b!.levels = [{ ...b!.levels[0]!, on: n18! }, { ...b!.levels[1]!, on: n13! }];
    stripInNumberOrder(p, w.page, w.rail, "X7");
    expect(stripBlocks(strip(p, "X7").rs).map((x) => x.id)).toEqual([b!.id, a!.id]);
  });
  test("a block split into common blocks: the lower level's first", () => {
    const p = clone(ks);
    const w = where(p, "X19");
    const b = stripBlocks(strip(p, "X19").rs)[0]!;
    const lower = b.levels[2]!.on!;
    const made = splitIntoCommon(p, w.page, w.rail, "X19", b.id);
    expect(stripBlocks(strip(p, "X19").rs).find((x) => x.id === made[0])!.levels[0]!.on).toBe(lower);
  });
});

describe("v0.9 E401: the numbers list (15:40, 16:33)", () => {
  test("the drawing's numbers for the strip, in number order, each with its potential and the block it's on, or unplaced", () => {
    const ns = stripNumbers(ks, "X0");
    expect(ns.length).toBe(32);
    const tags = ns.map((n) => n.tag);
    expect(tags).toEqual([...tags].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })));
    expect(ns[0]).toMatchObject({ tag: "1-8", potential: { name: "L1 7" }, at: { said: "1" } });
    expect(ns.filter((n) => !n.at).map((n) => n.tag)).toEqual(["16-21", "16-22", "16-24", "16-34"]);
  });
  test("a stacked block's level by its place, the lower first (R56): X7's upper level is 1.2", () => {
    const ns = stripNumbers(ks, "X7");
    expect(ns.find((n) => n.tag === "28-8")!.at!.said).toBe("1.2");
    expect(ns.find((n) => n.tag === "28-13")!.at!.said).toBe("1.1");
  });
});

describe("v0.9 E401: a run of numbers fills on over the blocks after it, in the order picked (16:20)", () => {
  test("each on the next free block from the drop on; what's left is said", () => {
    const p = clone(ks);
    const w = where(p, "X0");
    const a = newBlock(p, "X0");
    const b = newBlock(p, "X0");
    const run = ["16-24", "16-21", "16-34"].map((t) => idOf(p, "X0", t));
    const r = placeNumbers(p, w.page, w.rail, "X0", { block: a.id, level: 0 }, run);
    expect(r).toEqual({ placed: 2, left: [run[2]!] });
    const bs = stripBlocks(strip(p, "X0").rs);
    expect(bs.find((x) => x.id === a.id)!.levels[0]!.on).toBe(run[0]);
    expect(bs.find((x) => x.id === b.id)!.levels[0]!.on).toBe(run[1]);
  });
  test("a block with a number is stepped over, one the run itself leaves free is filled: nobody else's number comes off", () => {
    const p = clone(ks);
    const w = where(p, "X0");
    const [b1, b2, b3] = stripBlocks(strip(p, "X0").rs);
    const [n1, n2, n3] = [b1!, b2!, b3!].map((b) => b.levels[0]!.on!);
    // Block 1's number dropped on block 2 with block 2's and an unplaced one: 2's steps on to the next place free, which is
    // none of 3's.
    const extra = idOf(p, "X0", "16-21");
    const free = newBlock(p, "X0");
    const r = placeNumbers(p, w.page, w.rail, "X0", { block: b2!.id, level: 0 }, [n1!, n2!, extra]);
    const on = (id: string) => stripBlocks(strip(p, "X0").rs).find((x) => x.id === id)!.levels[0]!.on;
    expect([on(b1!.id), on(b2!.id), on(b3!.id), on(free.id)]).toEqual([undefined, n1!, n3!, n2!]);
    expect(r).toEqual({ placed: 2, left: [extra] });
  });
  test("a stacked block's levels the lower first (R56), so a run in number order gives its lower level the lower number", () => {
    const p = clone(ks);
    const w = where(p, "X0");
    const b = newBlock(p, "X0");
    setBlockLevel(p, w.page, w.rail, "X0", [b.id], 0, {});
    const two = stripBlocks(strip(p, "X0").rs).find((x) => x.id === b.id)!;
    two.levels = [{ fn: "feed" }, { fn: "feed" }];
    const run = ["16-21", "16-22"].map((t) => idOf(p, "X0", t));
    expect(targetsFrom(p, strip(p, "X0").rs, { block: b.id, level: 1 }).map((t) => t.level)).toEqual([1, 0]);
    placeNumbers(p, w.page, w.rail, "X0", { block: b.id, level: 1 }, run);
    const lv = stripBlocks(strip(p, "X0").rs).find((x) => x.id === b.id)!.levels;
    expect([lv[1]!.on, lv[0]!.on]).toEqual(run);
  });
  test("refused only for a block the strip hasn't, or another strip's number, the strip as it was", () => {
    const p = clone(ks);
    const w = where(p, "X0");
    const was = JSON.stringify(strip(p, "X0").rs);
    expect(() => placeNumbers(p, w.page, w.rail, "X0", { block: "none", level: 0 }, [idOf(p, "X0", "16-21")])).toThrow("isn't on the strip");
    expect(() => placeNumbers(p, w.page, w.rail, "X0", { block: stripBlocks(strip(p, "X0").rs)[0]!.id, level: 0 }, [idOf(p, "X7", "28-8")])).toThrow("Only X0's own numbers");
    expect(JSON.stringify(strip(p, "X0").rs)).toBe(was);
    expect(runPlaces(p, strip(p, "X0").rs, { block: stripBlocks(strip(p, "X0").rs)[0]!.id, level: 0 }, []).placed).toEqual([]);
  });
});

describe("v0.9 E401: typed in a cell, taken off, and what's said by the cursor", () => {
  test("a cell offers the strip's numbers, unplaced first, then the rest in order; its own isn't among them", () => {
    const p = clone(ks);
    const b = newBlock(p, "X0");
    const rs = strip(p, "X0").rs;
    const offers = cellOffers(p, rs, { block: b.id, level: 0 });
    expect(offers.slice(0, 5).map((n) => n.tag)).toEqual(["16-21", "16-22", "16-24", "16-34", "1-8"]);
    expect(offers.length).toBe(32);
    const first = stripBlocks(rs)[0]!;
    const its = cellOffers(p, rs, { block: first.id, level: 0 });
    expect([its.length, its.some((n) => n.tag === "1-8")]).toEqual([31, false]);
  });
  test("a number taken off leaves its block free, where it is (R31)", () => {
    const p = clone(ks);
    const w = where(p, "X0");
    const first = stripBlocks(strip(p, "X0").rs)[0]!;
    const n = stripBlocks(strip(p, "X0").rs).length;
    takeNumberOff(p, w.page, w.rail, "X0", { block: first.id, level: 0 });
    expect(stripBlocks(strip(p, "X0").rs)[0]!.levels[0]!.on).toBeUndefined();
    expect(stripBlocks(strip(p, "X0").rs).length).toBe(n);
    expect(stripNumbers(p, "X0").find((x) => x.tag === "1-8")!.at).toBeUndefined();
  });
  test("by the cursor: the number, or a run's first and how many more, onto the block, and the one whose place it takes", () => {
    const rs = strip(ks, "X7").rs;
    const [b1] = stripBlocks(rs);
    const tag = (id: string) => stripNumbers(ks, "X7").find((n) => n.id === id)!.tag;
    expect(dropSaid(ks, rs, ["1-59"], { block: b1!.id, level: 0 })).toBe("1-59 onto block 1.2");
    expect(dropSaid(ks, rs, ["1-59", "1-60", "1-61"], { block: b1!.id, level: 1 }, tag)).toBe("1-59 and 2 more onto block 1.1, in place of 28-13");
    // Its own block: it's in nobody's place.
    expect(dropSaid(ks, rs, ["28-13"], { block: b1!.id, level: 1 }, tag)).toBe("28-13 onto block 1.1");
  });
});
