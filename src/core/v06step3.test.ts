/** v0.6 step 3: drawing (design-v0.6.md §4). */
import { describe, expect, test } from "bun:test";
import { newProject, type Element } from "./model";
import { addElement, addPlant, placePlantView, setBoundary } from "./ops";
import { localGeometry, PLANT, plantViewLayout, sideViewLayout, terminalPoint } from "./symbols";
import { CELL_PITCH, freeCellX } from "./blocks";
import { addController, addModule } from "./controllers";

const sheet = () => {
  const p = newProject("t");
  return { p, pg: p.pages[0]!.id };
};
const brackets = (el: Element) => localGeometry(el, "U1").prims.filter((q) => q.t === "line" && q.pts.length === 4 && q.w !== undefined);

describe("v0.6 step 3: E1, terminals 3 apart and a bracket for each group", () => {
  test("a view's terminals are 3 apart in boxes 2 wide, so a two- and a three-pole part wire straight down", () => {
    const { p, pg } = sheet();
    const item = addPlant(p, "U1", "Fan", ["L", "N", "L1", "L2", "L3"], { pins: { L: { group: "LINE" }, N: { group: "LINE" }, L1: { group: "SUPPLY" }, L2: { group: "SUPPLY" }, L3: { group: "SUPPLY" } } });
    const v = placePlantView(p, pg, item.id, [20, 76]);
    const lay = plantViewLayout(v);
    const xs = lay.terms.map((t) => t.x);
    expect(xs[1]! - xs[0]!).toBe(3);
    expect(xs[3]! - xs[2]!).toBe(3);
    expect(xs[4]! - xs[3]!).toBe(3);
    // Boxes 2 wide: a unit between them.
    const boxes = localGeometry(v, "U1").prims.filter((q) => q.t === "poly" && q.pts[0]![1] === 0 && q.pts.length >= 4);
    expect(boxes.length).toBe(5);
    for (const b of boxes) if (b.t === "poly") expect(Math.max(...b.pts.map((q) => q[0])) - Math.min(...b.pts.map((q) => q[0]))).toBe(PLANT.box);
    // A two-pole and a three-pole breaker over them: their poles are 3 apart too.
    const q2 = addElement(p, pg, "isolator", [terminalPoint(v, "L")![0], 30], { params: { poles: 2 } });
    const q3 = addElement(p, pg, "isolator", [terminalPoint(v, "L1")![0], 30], { params: { poles: 3 } });
    expect(terminalPoint(q2, "4")![0]).toBe(terminalPoint(v, "N")![0]);
    expect(terminalPoint(q3, "4")![0]).toBe(terminalPoint(v, "L2")![0]);
    expect(terminalPoint(q3, "6")![0]).toBe(terminalPoint(v, "L3")![0]);
  });

  test("each named group has a bracket, a group of one too; terminals with no group have none", () => {
    const { p, pg } = sheet();
    const named = addPlant(p, "U1", "", ["1", "2", "3"], { pins: { "1": { group: "POWER" }, "2": { group: "POWER" }, "3": { group: "FAULT" } } });
    const v = placePlantView(p, pg, named.id, [20, 76]);
    const bs = brackets(v);
    expect(bs.length).toBe(2);
    // From the outside edge of the first box to the outside edge of the last, ends turned up.
    const lay = plantViewLayout(v);
    const power = bs.find((b) => b.t === "line" && b.pts[0]![0] === lay.terms[0]!.x - 1)!;
    expect(power.t === "line" && power.pts[2]![0]).toBe(lay.terms[1]!.x + 1);
    expect(power.t === "line" && power.pts[0]![1] < power.pts[1]![1]).toBe(true);
    const plain = addPlant(p, "U2", "", ["1", "2"]);
    expect(brackets(placePlantView(p, pg, plain.id, [80, 76])).length).toBe(0);
  });

  test("the bracket goes under a row of ids, and the view is about 0.7 taller for it", () => {
    const { p, pg } = sheet();
    const withIds = addPlant(p, "U1", "", ["1", "2"], { pins: { "1": { group: "RELAY", id: "C" }, "2": { group: "RELAY", id: "NO" } } });
    const lay = plantViewLayout(placePlantView(p, pg, withIds.id, [20, 76]));
    const b = brackets(placePlantView(p, pg, withIds.id, [60, 76]))[0]!;
    expect(b.t === "line" && b.pts[1]![1]).toBeGreaterThan(lay.termH + lay.idH);
    const plain = addPlant(p, "U2", "", ["1", "2"]);
    expect(lay.h - plantViewLayout(placePlantView(p, pg, plain.id, [100, 76])).h).toBeCloseTo(0.7 + lay.idH, 6);
  });

  test("on a side the terminals are 3 apart and the bracket runs alongside them", () => {
    const { p, pg } = sheet();
    const item = addPlant(p, "U1", "", ["1", "2"], { pins: { "1": { group: "POWER" }, "2": { group: "POWER" } } });
    for (const side of ["left", "right", "bottom"]) {
      const v = placePlantView(p, pg, item.id, [20, 40]);
      v.params.side = side;
      const g = localGeometry(v, "U1");
      const ts = g.terminals;
      const along = side === "bottom" ? 0 : 1;
      expect(Math.abs(ts[1]!.at[along] - ts[0]!.at[along])).toBe(3);
      expect(brackets(v).length).toBe(1);
      expect(sideViewLayout(v).bracketOn(side as "left")).toBe(PLANT.bracketRoom);
    }
  });

  test("a module view's channels each have a bracket over their ids", () => {
    const { p, pg } = sheet();
    const c = addController(p, "Outstation");
    const m = addModule(p, c.id, { type: "di", channels: 4 });
    const v = placePlantView(p, pg, m.id, [10, 30]);
    expect(brackets(v).length).toBe(m.points!.length);
  });

  test("terminals on the boundary are at least 3 apart: one dropped closer moves along", () => {
    expect(CELL_PITCH).toBe(3);
    const { p, pg } = sheet();
    setBoundary(p, pg, 70);
    addElement(p, pg, "terminal", [30, 70]);
    const page = p.pages[0]!;
    expect(Math.abs(freeCellX(page, 31, new Set()) - 30)).toBeGreaterThanOrEqual(3);
  });

  test("a view is 1 unit wider for every terminal after the first in each group", () => {
    const { p, pg } = sheet();
    const one = addPlant(p, "U1", "", ["1", "2", "3", "4"], { pins: Object.fromEntries(["1", "2", "3", "4"].map((t) => [t, { group: "SIXTEEN CHARACTER" }])) });
    const lay = plantViewLayout(placePlantView(p, pg, one.id, [20, 40]));
    expect(lay.terms.at(-1)!.x - lay.terms[0]!.x).toBe(9);
  });
});
