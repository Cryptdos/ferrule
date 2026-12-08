/** v0.8.x8 step 12d: distances while dragging, align and distribute, nudge (E198, E199, E200). */
import { describe, expect, test } from "bun:test";
import { alignGaItems, distributeGaItems } from "./align";
import { dragGaps } from "./ga";
import { newProject } from "./model";
import { addGaItem, addGaPage, nudgeGaItems } from "./ops";

function setup() {
  const p = newProject("T");
  const back = addGaPage(p, "Back", { scale: 5, enclosure: { w: 600, h: 800 }, view: "backplate" });
  const rail = addGaItem(p, back.id, { kind: "rail", x: 0, y: 100, w: 400, h: 35 });
  const onRail = addGaItem(p, back.id, { kind: "device", x: 40, y: 77.5, w: 20, h: 80, tag: "K1" });
  const free = addGaItem(p, back.id, { kind: "device", x: 200, y: 300, w: 20, h: 80, tag: "K2" });
  return { p, back, rail, onRail, free };
}
const area = { x0: 0, y0: 0, w: 550, h: 750 };

describe("E198: distances while a layout item is dragged", () => {
  test("to the nearest item each way that lies across from it", () => {
    const gaps = dragGaps({ x: 100, y: 100, w: 20, h: 80 }, [{ x: 40, y: 90, w: 20, h: 80 }, { x: 150, y: 120, w: 40, h: 40 }, { x: 0, y: 200, w: 500, h: 40 }], area, 100);
    expect(gaps.map((g) => g.gap).sort((a, b) => a - b)).toEqual([20, 30, 40, 100]);
    const right = gaps.find((g) => g.from[0] === 120)!;
    expect(right).toEqual({ from: [120, 140], to: [150, 140], gap: 30 });
  });
  test("to the area's edge where nothing is nearer, and only within reach", () => {
    const gaps = dragGaps({ x: 10, y: 600, w: 20, h: 80 }, [], area, 100);
    expect(gaps.map((g) => g.gap).sort((a, b) => a - b)).toEqual([10, 70]);
  });
});

describe("E199: align and distribute a layout selection", () => {
  test("tops aligned; a device on a rail moves along it only, and says so", () => {
    const { p, back, onRail, free } = setup();
    const third = addGaItem(p, back.id, { kind: "device", x: 300, y: 330, w: 20, h: 80, tag: "K3" });
    // Lined up with the last picked.
    const held = alignGaItems(p, back.id, [onRail.id, free.id, third.id], "top");
    expect(free.y).toBe(330);
    expect(third.y).toBe(330);
    expect(onRail.y).toBe(77.5);
    expect(held).toBe(1);
  });
  test("three spaced evenly across", () => {
    const { p, back } = setup();
    const a = addGaItem(p, back.id, { kind: "device", x: 0, y: 500, w: 20, h: 10, tag: "A" });
    const b = addGaItem(p, back.id, { kind: "device", x: 30, y: 500, w: 20, h: 10, tag: "B" });
    const c = addGaItem(p, back.id, { kind: "device", x: 200, y: 500, w: 20, h: 10, tag: "C" });
    expect(distributeGaItems(p, back.id, [a.id, b.id, c.id], "across")).toBe(0);
    expect(b.x).toBe(100);
  });
});

describe("E200: the arrow keys nudge a layout selection", () => {
  test("1 mm, 5 mm, its X and Y following", () => {
    const { p, back, free } = setup();
    nudgeGaItems(p, back.id, [free.id], [1, 0]);
    nudgeGaItems(p, back.id, [free.id], [0, 5]);
    expect([free.x, free.y]).toEqual([201, 305]);
  });
  test("a device on a rail along it only", () => {
    const { p, back, onRail } = setup();
    expect(nudgeGaItems(p, back.id, [onRail.id], [0, 5])).toBe(1);
    expect(onRail.y).toBe(77.5);
    nudgeGaItems(p, back.id, [onRail.id], [-1, 0]);
    expect(onRail.x).toBe(39);
  });
});
