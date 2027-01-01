import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildPack, marksOf, piecesOf, runsOf, splitOf, type PackMark } from "./buildpack";
import { runText } from "./packplace";
import { setPanelSize } from "./ops";

const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const hole = (x: number, y: number): PackMark => ({ kind: "hole", x, y, d: 22 });

describe("v0.9 E10 (step 9b): marking out from one datum, in running figures with check figures", () => {
  test("a lamp central on a 600 door reads 300 and (300), a centre line; each column once, each row once", () => {
    const runs = runsOf({ w: 600, h: 400 }, [hole(300, 100), hole(300, 200), hole(100, 200)]);
    expect(runs.filter((r) => r.dir === "h").map((r) => [r.text, r.check, r.note])).toEqual([["100", "500", undefined], ["300", "300", "CL"]]);
    expect(runs.filter((r) => r.dir === "v").map((r) => [r.text, r.check, r.note])).toEqual([["100", "300", undefined], ["200", "200", "CL"]]);
  });

  test("a row of three or more evenly pitched says so", () => {
    const runs = runsOf({ w: 600, h: 400 }, [hole(100, 50), hole(200, 50), hole(300, 50), hole(100, 90), hole(150, 90), hole(300, 90)]);
    // Said as a builder would since v0.9 E21.
    expect(runs.find((r) => r.dir === "v" && r.at === 50)!.note).toBe("3 at 100 mm centres");
    expect(runs.find((r) => r.dir === "v" && r.at === 90)!.note).toBeUndefined();
  });

  test("inside the door, from its top right as seen from inside: across figures read from the right", () => {
    const runs = runsOf({ w: 400, h: 500 }, [hole(30, 10)], { datum: "right" });
    expect(runs.find((r) => r.dir === "h")).toMatchObject({ at: 30, text: "370", check: "30" });
    const { project: ks } = buildKs01(null);
    expect(buildPack(ks).find((p) => p.title === "Mark out" && p.of === "Door: inside")!.datum).toBe("right");
  }, 60_000);

  test("a door of two leaves: a row on one leaf level with a row on the other says *level with Leaf 2*", () => {
    const { project: p } = buildKs01(null);
    const door = p.pages.find((x) => x.surface && x.title === "Door")!;
    door.ga!.leaves = [{ w: 200, hinge: "left" }, { w: 200, hinge: "right" }];
    const pages = buildPack(p).filter((x) => x.title === "Mark out" && x.of.startsWith("Door: Leaf"));
    // In passes since v0.9 E20: a leaf's figures across its pages.
    expect([...new Set(pages.map((x) => x.of.replace(/ \(pass \d+ of \d+\)$/, "")))]).toEqual(["Door: Leaf 1", "Door: Leaf 2"]);
    const leaf1 = pages.filter((x) => x.of.startsWith("Door: Leaf 1")).flatMap((x) => x.runs!).filter((r) => r.dir === "v");
    // KS-01's lamps at 186 down on both sides of the joint.
    expect(leaf1.some((r) => r.note?.includes("level with Leaf 2"))).toBe(true);
  }, 60_000);

  test("whole millimetres on every figure; a rectangle's corners among the columns and rows", () => {
    const { project: ks } = buildKs01(null);
    const door = piecesOf(ks).find((x) => x.name === "Door")!;
    const ms = marksOf(ks, door);
    const runs = runsOf(door, ms);
    expect(runs.every((r) => /^\d+$/.test(r.text) && /^\d+$/.test(r.check!))).toBe(true);
    const meter = ms.find((m) => m.kind === "rect")!;
    expect(runs.some((r) => r.dir === "h" && r.at === meter.x)).toBe(true);
    expect(runs.some((r) => r.dir === "h" && r.at === meter.x + meter.w!)).toBe(true);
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

  test("the print: check figures in brackets, a part's window, the datum where it's in view", () => {
    const pp = src("web/components/PackPrint.svelte");
    // On a mark-out page the check is in its list since v0.9 E171; a screw-down step has it by its figures.
    expect([runText({ dir: "h", at: 20, text: "20", check: "330" }), runText({ dir: "h", at: 20, text: "20", check: "330" }, false)]).toEqual(["20 (330)", "20"]);
    expect(pp).toContain("{@render edges(mf.across, mf.down, mf, (r) => r.text)}");
  });
});
