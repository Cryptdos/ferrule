/** v0.8.x8 step 12c: trunking by two clicks, joining the runs it meets; a rail midway (E194, E201). */
import { describe, expect, test } from "bun:test";
import { railMidway, trunkingRun } from "./ga";
import { newProject } from "./model";
import { addGaItem, addGaPage } from "./ops";

const area = { w: 500, h: 700 };
function setup() {
  const p = newProject("T");
  const back = addGaPage(p, "Back", { scale: 5, enclosure: { w: 550, h: 750 }, view: "backplate" });
  const add = (r: { x: number; y: number; w: number; h: number }) => addGaItem(p, back.id, { kind: "trunking", ...r });
  return { p, back, add };
}

describe("E194: trunking drawn with two clicks, butted to the runs it meets", () => {
  test("across or up and down, whichever the second click is further along", () => {
    const { back } = setup();
    expect(trunkingRun(back, [100, 200], [300, 230], 40, area, 5)).toMatchObject({ x: 100, y: 180, w: 200, h: 40, upright: false });
    expect(trunkingRun(back, [100, 200], [130, 400], 40, area, 5)).toMatchObject({ x: 80, y: 200, w: 40, h: 200, upright: true });
  });
  test("kept inside the area, its ends snapped to its edges", () => {
    const { back } = setup();
    expect(trunkingRun(back, [3, 2], [497, 4], 40, area, 5)).toMatchObject({ x: 0, y: 0, w: 500, h: 40 });
  });
  test("a frame of four, each corner butted, no overlap and no gap", () => {
    const { back, add } = setup();
    const top = trunkingRun(back, [0, 0], [500, 0], 40, area, 5);
    add(top);
    const right = trunkingRun(back, [500, 0], [500, 700], 40, area, 5);
    expect(right).toMatchObject({ x: 460, y: 40, w: 40, h: 660 });
    add(right);
    const bottom = trunkingRun(back, [500, 700], [0, 700], 60, area, 5);
    expect(bottom).toMatchObject({ x: 0, y: 640, w: 460, h: 60 });
    add(bottom);
    const left = trunkingRun(back, [0, 700], [0, 0], 40, area, 5);
    expect(left).toMatchObject({ x: 0, y: 40, w: 40, h: 600 });
  });
  test("a tee: a run ending on another's side stops at it", () => {
    const { back, add } = setup();
    add({ x: 0, y: 300, w: 500, h: 40 });
    expect(trunkingRun(back, [200, 50], [200, 330], 25, area, 5)).toMatchObject({ x: 187.5, y: 50, w: 25, h: 250 });
  });
  test("its side snaps to another run's", () => {
    const { back, add } = setup();
    add({ x: 0, y: 0, w: 40, h: 700 });
    expect(trunkingRun(back, [100, 22], [400, 22], 40, area, 5)).toMatchObject({ y: 0, x: 100 });
  });
});

describe("E201: a rail snaps midway between two runs", () => {
  test("between two runs that face each other, the gaps equal", () => {
    const { back, add } = setup();
    add({ x: 0, y: 100, w: 500, h: 40 });
    add({ x: 0, y: 300, w: 500, h: 40 });
    const m = railMidway(back, { x: 50, y: 200, w: 400, h: 35 }, area, 10)!;
    expect(m).toMatchObject({ axis: "y", a: 140, b: 300, at: 220 });
    expect(m.d).toBe(2.5);
    expect(m.gap).toBe(62.5);
  });
  test("between a run and the area's edge", () => {
    const { back, add } = setup();
    add({ x: 0, y: 500, w: 500, h: 40 });
    const m = railMidway(back, { x: 50, y: 600, w: 400, h: 35 }, area, 10)!;
    expect(m.at).toBe(620);
  });
  test("up and down, between two upright runs", () => {
    const { back, add } = setup();
    add({ x: 0, y: 0, w: 40, h: 700 });
    add({ x: 200, y: 0, w: 40, h: 700 });
    expect(railMidway(back, { x: 105, y: 50, w: 35, h: 500, upright: true }, area, 10)!.at).toBe(120); // its own way (v0.8 E286)
  });
  test("none far from the middle, or with no run about", () => {
    const { back, add } = setup();
    expect(railMidway(back, { x: 50, y: 200, w: 400, h: 35 }, area, 10)).toBeNull();
    add({ x: 0, y: 100, w: 500, h: 40 });
    add({ x: 0, y: 300, w: 500, h: 40 });
    expect(railMidway(back, { x: 50, y: 150, w: 400, h: 35 }, area, 10)).toBeNull();
  });
});
