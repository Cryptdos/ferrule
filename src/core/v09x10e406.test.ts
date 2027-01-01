import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { clone, type Project } from "./model";
import { addStripPiece, setStripGap } from "./ops";
import { blockBand, numberBand, placedStrips, stripBlocks, stripBom, stripBuilt, PARTITION_PROUD, type PlacedStrip } from "./strips";
import { tableRows } from "./termtable";
import { TERM_FIGURES } from "./termrules";
import { pushIn } from "./pushin.testkit";

/** v0.9 E406: runs completed by themselves; a partition plate where a run changes between mains and extra-low voltage. */
const ks = pushIn(buildKs01(null).project);
const strip = (p: Project, name: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === name)!;
const where = (p: Project, name: string) => ({ page: strip(p, name).page.id, rail: strip(p, name).rail.id });

describe("v0.9 E406: a partition plate where a run changes between mains and extra-low voltage (16:01, 16:48)", () => {
  test("X0: after its earth (400 V to 24 V) and before 10-11 (0 V to 230 V), as the review found them; nowhere else", () => {
    const built = stripBuilt(ks, strip(ks, "X0").rs);
    const parts = built.filter((p) => p.partition);
    expect(parts.length).toBe(2);
    const before = (p: (typeof built)[number]) => built[built.indexOf(p) - 1]!;
    const after = (p: (typeof built)[number]) => built[built.indexOf(p) + 1]!;
    expect(parts.map((p) => [before(p).no, after(p).no, p.partition!.left, p.partition!.right])).toEqual([
      [4, 5, "lv", "elv"],
      [27, 28, "elv", "lv"],
    ]);
  });
  test("in place of the end plate there, its own width, standing proud of the blocks either side", () => {
    const built = stripBuilt(ks, strip(ks, "X0").rs);
    const [p] = built.filter((x) => x.partition);
    const i = built.indexOf(p!);
    expect(p!.w).toBe(TERM_FIGURES.partition);
    expect(built[i - 1]!.kind).toBe("block");
    expect(built[i + 1]!.kind).toBe("block");
    expect(p!.h).toBe(Math.max(built[i - 1]!.h, built[i + 1]!.h) + 2 * PARTITION_PROUD);
  });
  test("an earth, or a block with no number, changes nothing: the partition goes before the first block of the new band", () => {
    const band = numberBand(ks);
    const bs = stripBlocks(strip(ks, "X0").rs);
    expect(bs.slice(0, 5).map((b) => blockBand(b, band))).toEqual(["lv", "lv", "lv", undefined, "elv"]);
  });
  test("a gap closes the run: no partition across it", () => {
    const p = clone(ks);
    const w = where(p, "X0");
    const bs = stripBlocks(strip(p, "X0").rs);
    const g = addStripPiece(p, w.page, w.rail, "X0", "gap", bs[3]!.id);
    setStripGap(p, w.page, w.rail, "X0", g.id, 5);
    const built = stripBuilt(p, strip(p, "X0").rs);
    expect(built.filter((x) => x.partition).length).toBe(1);
  });
  test("its row says what it's there for, put in by itself; the bill and the pack count and fit it", () => {
    const rows = tableRows(ks, strip(ks, "X0")).filter((r) => r.what === "Partition plate");
    expect(rows.map((r) => [r.byItself, r.note])).toEqual([
      [true, "mains to extra-low voltage: put in by itself, in place of an end plate (V7)"],
      [true, "extra-low voltage to mains: put in by itself, in place of an end plate (V7)"],
    ]);
    const bom = stripBom(ks, strip(ks, "X0").rs, strip(ks, "X0").pieces);
    expect(bom.find((l) => l.what.startsWith("Partition"))).toEqual({ what: "Partition plate, 2 mm", n: 2 });
    const x0 = buildPack(ks).filter((pg) => pg.strip?.name === "X0");
    const lines = x0.flatMap((pg) => pg.strip!.lines);
    // Its part, then what to do under it, since v0.9 E576.
    expect(lines.filter((l) => l.part.startsWith("Partition plate")).map((l) => l.what)).toEqual(["Partition plate, 2 mm: Between mains and extra-low voltage", "Partition plate, 2 mm: Between mains and extra-low voltage"]);
    expect(x0[0]!.strip!.pic.filter((q) => q.partition).length).toBe(2);
  });
});

describe("v0.9 E406: every block gets its markers (C3)", () => {
  test("a block with no number: a blank marker in, in the pack's steps and on its pick list", () => {
    const p = clone(ks);
    const w = where(p, "X5");
    const last = strip(p, "X5").rs.pieces.at(-1)!.id;
    addStripPiece(p, w.page, w.rail, "X5", "default", last);
    const x5 = buildPack(p).filter((pg) => pg.strip?.name === "X5");
    const lines = x5.flatMap((pg) => pg.strip!.lines);
    // Named in full since v0.9 E478, its short code first since v0.9 E490.
    expect(lines.some((l) => l.what === "Push-in, feed-through, 2.5 mm², beige: Blank marker in on the field side")).toBe(true);
    // By its width since v0.9 E413's pick list by setup; a sub-item of its block since v0.9 E579, its width not said.
    expect(x5[0]!.strip!.pick!.find((l) => l.what.endsWith(": blank"))).toMatchObject({ n: 1, what: "Marker, for it: blank", sub: true });
  });
});
