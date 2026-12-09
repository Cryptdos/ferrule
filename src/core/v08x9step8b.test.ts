/** v0.8.x9 step 8b: an earth bar's length from its points (E229); the earth points a job needs, said (E230). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { earthPointsLine, checkProject } from "./checks";
import { earthBarHoles, earthBarLength, earthBarPitch, earthBarSize } from "./ga";
import { newProject } from "./model";
import { addEarthBar, addGaPage, deleteGaItems, sizeEarthBar, updateGaItem } from "./ops";
import { parseProject } from "./validate";

const props = readFileSync(new URL("../web/components/GaProps.svelte", import.meta.url), "utf8");

function plate() {
  const p = newProject("x");
  const b = addGaPage(p, "Back", { scale: 5, enclosure: { w: 600, h: 800 }, view: "backplate" });
  return { p, b };
}

describe("E229: an earth bar's length comes from its points", () => {
  test("the pitch is three times the thread; a bar is (points + 3) pitches", () => {
    expect([earthBarPitch("M5"), earthBarPitch("M6"), earthBarPitch("M8")]).toEqual([15, 18, 24]);
    expect(earthBarLength(14, "M5")).toBe(255);
  });
  test("a fixing one pitch in from each end, the first point one pitch on from it", () => {
    const { p, b } = plate();
    const it = addEarthBar(p, b.id, [300, 400]);
    updateGaItem(p, b.id, it.id, { points: 14 });
    expect(earthBarSize(it).length).toBe(255);
    const h = earthBarHoles(it);
    expect(h.fixings.map((q) => q[0])).toEqual([15, 240]);
    expect(h.points.map((q) => q[0])).toEqual(Array.from({ length: 14 }, (_, i) => 30 + 15 * i));
  });
  test("change its points or their size and its length follows, its start kept", () => {
    const { p, b } = plate();
    const it = addEarthBar(p, b.id, [300, 400]);
    const x = it.x;
    updateGaItem(p, b.id, it.id, { points: 6, hole: "M8" });
    expect([it.x, it.w]).toEqual([x, 9 * 24]);
  });
  test("its width moves nothing along it, and isn't more than its length", () => {
    const { p, b } = plate();
    const it = addEarthBar(p, b.id, [300, 400]);
    const before = earthBarHoles(it).points.map((q) => q[0]);
    sizeEarthBar(p, b.id, it.id, { width: 30 });
    expect(earthBarHoles(it).points.map((q) => q[0])).toEqual(before);
    expect(it.w).toBe(345);
    // A length typed or dragged doesn't stick.
    updateGaItem(p, b.id, it.id, { w: 500, h: 40 });
    expect([it.w, it.h]).toEqual([345, 40]);
  });
  test("upright, the same along it", () => {
    const { p, b } = plate();
    const it = addEarthBar(p, b.id, [300, 400]);
    [it.w, it.h] = [it.h, it.w];
    updateGaItem(p, b.id, it.id, { points: 4 });
    expect([it.w, it.h]).toEqual([15, 105]);
  });
  test("a file's bar is given its length from its points as it's opened", () => {
    const { project } = buildKs01(null);
    const raw = JSON.parse(JSON.stringify(project));
    const bar = raw.pages.flatMap((pg: { gaItems?: { kind: string; w: number }[] }) => pg.gaItems ?? []).find((it: { kind: string }) => it.kind === "earthbar");
    bar.w = 999;
    const back = parseProject(raw);
    const again = back.pages.flatMap((pg) => pg.gaItems ?? []).find((it) => it.kind === "earthbar")!;
    expect(again.w).toBe(earthBarLength(again.points!, again.hole!));
  });
  test("KS-01's bars: 3 at M6 is 108 mm, 2 at M5 is 75", () => {
    const { ga } = buildKs01(null);
    expect([earthBarSize(ga.earthBar1!).length, earthBarSize(ga.earthBar2!).length]).toEqual([108, 75]);
  });
  test("Properties: its length read only, from its points", () => {
    expect(props).toContain('<label>Length (mm), from its points<input class="fixed" type="number" value={z.length} readonly title="From its points" /></label>');
  });
});

describe("E230: the earth points a job needs are said", () => {
  test("in a bar's Properties and as Check's info line, always once one's drawn; short, the warning", () => {
    const { project: p, ga, sheets } = buildKs01(null);
    expect(earthPointsLine(p)).toBe("4 earth connections on the drawing; the layout's bars have 5 points");
    expect(props).toContain("{@const need = earthPointsLine(editor.project)}");
    const said = () => checkProject(p).filter((f) => /earth connection/.test(f.message)).map((f) => `${f.level}: ${f.message}`);
    expect(said()).toEqual([`info: Sheet ${sheets.doorPlate.number}: 4 earth connections on the drawing; the layout's bars have 5 points`]);
    deleteGaItems(p, sheets.doorPlate.id, [ga.earthBar2!.id]);
    expect(said()).toEqual([`warning: Sheet ${sheets.doorPlate.number}: 4 earth connections on the drawing; the layout's bars have 3 points: 1 short`]);
  });
  test("none drawn: nothing said", () => {
    expect(earthPointsLine(newProject("x"))).toBeNull();
  });
});
