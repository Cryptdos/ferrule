import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildPack, marksOf, piecesOf, splitOf } from "./buildpack";
import { setPanelSize } from "./ops";

const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

describe("v0.9 E10 (step 9b): marking out from one datum, in running figures with check figures", () => {
  /** A door of 600 by 400 with these holes through it: its marking out. */
  const door = (holes: [number, number][]) => {
    const { project: p } = buildKs01(null);
    const pg = p.pages.find((x) => x.surface && x.title === "Door")!;
    pg.ga!.enclosure = { ...pg.ga!.enclosure, w: 600, h: 400 };
    pg.gaItems = holes.map(([x, y], i) => ({ id: `h${i}`, kind: "device" as const, x: x - 11, y: y - 11, w: 22, h: 22, text: `H${i}`, cutout: "Ø22" }));
    return buildPack(p).filter((q) => q.title === "Mark out" && /^Door( \(|$)/.test(q.of));
  };
  test("a lamp central on a 600 door reads 300 (300) CL, a centre line; each column's figure once, each row's once", () => {
    const pages = door([[300, 100], [300, 200], [100, 200]]);
    expect(pages.map((q) => q.of)).toEqual(["Door"]);
    expect(pages[0]!.rows.map((r) => [r.across, r.down])).toEqual([["300 (300) CL", "100 (300)"], ["100 (500)", "200 (200) CL"], ["300 (300) CL", "200 (200) CL"]]);
    expect(pages[0]!.runs!.map((r) => [r.dir, r.text])).toEqual([["h", "100"], ["h", "300"], ["v", "100"], ["v", "200"]]);
  }, 60_000);

  test("a row of three or more evenly pitched says so, under the table by its letters", () => {
    const [q] = door([[100, 50], [200, 50], [300, 50], [100, 90], [150, 90], [300, 90]]);
    // Said as a builder would since v0.9 E21.
    expect(q!.notes).toEqual(["A to C: 3 at 100 mm centres"]);
    // Two rows alike in the one line (v0.9 E935).
    expect(door([[100, 50], [200, 50], [300, 50], [100, 90], [200, 90], [300, 90]])[0]!.notes).toEqual(["A to C; D to F: each 3 at 100 mm centres"]);
  }, 60_000);

  test("inside the door, from its top right as seen from inside: across figures read from the right", () => {
    const { project: ks } = buildKs01(null);
    const q = buildPack(ks).find((p) => p.title === "Mark out" && p.of === "Door: inside")!;
    expect(q.datum).toBe("right");
    const W = Math.round(q.area!.w);
    for (const r of q.runs!.filter((x) => x.dir === "h")) expect(r.text).toBe(String(W - r.at));
  }, 60_000);

  test("a door of two leaves: a row on one leaf level with a row on the other says *level with Leaf 2*", () => {
    const { project: p } = buildKs01(null);
    const front = p.pages.find((x) => x.surface && x.title === "Door")!;
    front.ga!.leaves = [{ w: 200, hinge: "left" }, { w: 200, hinge: "right" }];
    const pages = buildPack(p).filter((x) => x.title === "Mark out" && x.of.startsWith("Door: Leaf"));
    // In passes since v0.9 E20: a leaf's figures across its pages.
    expect([...new Set(pages.map((x) => x.of.replace(/ \(pass \d+ of \d+\)$/, "")))]).toEqual(["Door: Leaf 1", "Door: Leaf 2"]);
    const leaf1 = pages.filter((x) => x.of.startsWith("Door: Leaf 1")).flatMap((x) => x.notes ?? []);
    // KS-01's lamps at 186 down on both sides of the joint.
    expect(leaf1.some((n) => /^[A-Z, to]+: level with Leaf 2$/.test(n))).toBe(true);
  }, 60_000);

  test("whole millimetres on every figure; a rectangle's corners among the columns and rows", () => {
    const { project: ks } = buildKs01(null);
    const piece = piecesOf(ks).find((x) => x.name === "Door")!;
    const pages = buildPack(ks).filter((q) => q.title === "Mark out" && q.of.startsWith("Door ("));
    const runs = pages.flatMap((q) => q.runs!);
    expect(runs.every((r) => /^\d+$/.test(r.text))).toBe(true);
    const meter = marksOf(ks, piece).find((m) => m.kind === "rect")!;
    for (const at of [meter.x, meter.x + meter.w!]) expect(runs.some((r) => r.dir === "h" && r.at === at)).toBe(true);
  }, 60_000);

  test("a piece too big to read on a page is split, each part with the datum's figures", () => {
    expect(splitOf({ w: 400, h: 500 })).toHaveLength(1);
    // At no less than 1:12 since v0.9 E171, its list beside it, and the page's whole height since v0.9 E932: one 2.2 m tall
    // goes on one page, and only one past that on two.
    for (const [w, h] of [[1000, 1800], [1000, 2200], [1600, 2200]] as const) expect(splitOf({ w, h })).toHaveLength(1);
    const parts = splitOf({ w: 1000, h: 2600 });
    expect(parts).toHaveLength(2);
    expect(parts[1]).toEqual({ x: 0, y: 1300, w: 1000, h: 1300 });
    const { project: cp } = buildCp02(null);
    setPanelSize(cp, { h: 2600 });
    const pages = buildPack(cp).filter((p) => p.title === "Mark out" && p.of.startsWith("Door"));
    // Each part in its passes (v0.9 E109: figures 10 mm apart, so more than one).
    expect([...new Set(pages.map((p) => p.of.replace(/, pass .*\)/, ")")))]).toEqual(["Door (part 1 of 2)", "Door (part 2 of 2)"]);
    const second = pages.filter((p) => p.of.startsWith("Door (part 2"));
    // The second part's rows are measured from the door's top, not the part's.
    expect(second.flatMap((p) => p.runs!).filter((r) => r.dir === "v").every((r) => Number(r.text) >= 1300 - 1)).toBe(true);
    expect(second[0]!.view).toEqual({ x: 0, y: 1300, w: 1000, h: 1300 });
    // Nothing of the other part is drawn on it.
    for (const pg of pages) expect(pg.marks!.every((m) => m.y + (m.h ?? 0) >= pg.view!.y - 1 && m.y <= pg.view!.y + pg.view!.h + 1)).toBe(true);
  }, 60_000);

  test("the print: the datum where it's in view, the figures round the piece with nothing by them", () => {
    // On a mark-out page the check is in its list since v0.9 E171; on every page in its table alone since v0.9 E935.
    const pp = src("web/components/PackPiece.svelte");
    expect(pp).toContain("{a.run.text}</text>");
    expect(pp).not.toContain("check");
    expect(pp).toContain(">DATUM</text>");
  });
});
