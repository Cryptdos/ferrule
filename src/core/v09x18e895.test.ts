import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { addController, addModule } from "./controllers";
import { addSystem, allocate, setPlantDesign } from "./design";
import type { Vec } from "./geometry";
import { type Element, type Page, type Project, newProject } from "./model";
import { addElement, addPage, addPlant, connect, moveElements, pairLinkEnds, placePlantView, setBoundary, updateElement } from "./ops";
import { routePage } from "./routing";
import { endDir as faceOf } from "./wires";
import { terminalPoint } from "./symbols";

/**
 * v0.9 E895: a wire down from a module to a terminal along goes once across. With nothing between the two to turn by, the
 * router took it down to the terminals, back up under the module and down again. And E896: a fused terminal's fuse, which
 * stands out of its block, is in a wire's way.
 */
await AvoidLib.load();
const avoid = AvoidLib.getInstance();

/** A controller over its strip, its terminals `off` along or `every` so many; a rail between for its commons; a fused terminal or a link arrow among its wires. */
function controller({ off = 0, every = 0, arrowAt = -1, fused = [] as number[] }) {
  const p = newProject("E895");
  const pg = p.pages[0]!;
  setBoundary(p, pg.id, 56);
  const m = addModule(p, addController(p, "Controller").id, { type: "uio", channels: 12, pattern: { ids: "IO C", group: "IO#", roles: { IO: "input", C: "common" } } });
  const system = addSystem(p, "AHU-01");
  for (const [i, n] of ["AHU-01", "EF-01", "SF-01", "P-01", "B-01", "T-01"].entries()) {
    const it = addPlant(p, n, "Plant", ["1", "2", "3", "4"], { points: [{ name: "Fault", form: "contact", pins: ["1", "2"] }, { name: "Enable", form: "contact", pins: ["3", "4"] }] });
    setPlantDesign(p, it.id, { system });
    allocate(p, it.id, "Fault", { module: m.id, point: `IO${2 * i + 1}` });
    allocate(p, it.id, "Enable", { module: m.id, point: `IO${2 * i + 2}` });
  }
  const view = placePlantView(p, pg.id, m.id, [6, 10]);
  const rail = addElement(p, pg.id, "rail", [4, 46], { params: { length: 140 } });
  let arrow: Element | undefined;
  for (const [i, q] of m.points!.entries()) {
    const at = terminalPoint(view, q.pins[0]!)!;
    if (i === arrowAt) {
      arrow = addElement(p, pg.id, "link", [at[0], at[1] + 12], { params: { ptext: "down" } });
      connect(p, pg.id, [view.id, q.pins[0]!], [arrow.id, "1"]);
      const far = addElement(p, addPage(p, "Elsewhere").id, "link", [20, 20]);
      pairLinkEnds(p, arrow.id, far.id);
      continue;
    }
    const k = addElement(p, pg.id, "terminal", [every ? 20 + i * every : at[0] + off, 56], { params: { strip: "X1", ...(fused.includes(i) ? { function: "fuse" } : {}) } });
    connect(p, pg.id, [view.id, q.pins[0]!], [k.id, "1"]);
  }
  for (const c of new Set(m.points!.map((q) => q.pins[1]!))) connect(p, pg.id, [view.id, c], [rail.id, String(terminalPoint(view, c)![0] - 4)]);
  routePage(avoid, pg);
  return { p, pg, view, arrow };
}

/** The wires down to an end that faces up at them that go back up on the way. */
const doubled = (pg: Page) => pg.segments.filter((s) => s.points.length && faceOf(pg, s.from) === "down" && faceOf(pg, s.to) === "up" && s.points[s.points.length - 1]![1] > s.points[0]![1] && s.points.some((q, i) => i > 0 && q[1] < s.points[i - 1]![1]));
const meets = (p: Vec, q: Vec, r: Vec, s: Vec) => {
  const [h, v] = p[1] === q[1] ? [[p, q], [r, s]] : [[r, s], [p, q]];
  const [[a, b], [c, d]] = [h as [Vec, Vec], v as [Vec, Vec]];
  return a[1] === b[1] && c[0] === d[0] && Math.min(a[0], b[0]) < c[0] && c[0] < Math.max(a[0], b[0]) && Math.min(c[1], d[1]) < a[1] && a[1] < Math.max(c[1], d[1]);
};
/** How often the sheet's wires cross each other. */
const crossed = (pg: Page) => {
  let n = 0;
  for (const [i, s] of pg.segments.entries()) for (const t of pg.segments.slice(i + 1)) for (let a = 1; a < s.points.length; a++) for (let b = 1; b < t.points.length; b++) if (meets(s.points[a - 1]!, s.points[a]!, t.points[b - 1]!, t.points[b]!)) n++;
  return n;
};
const through = (pts: Vec[], r: { x: number; y: number; w: number; h: number }) =>
  pts.slice(1).some((q, i) => Math.max(q[0], pts[i]![0]) > r.x && Math.min(q[0], pts[i]![0]) < r.x + r.w && Math.max(q[1], pts[i]![1]) > r.y && Math.min(q[1], pts[i]![1]) < r.y + r.h);
const routes = (pg: Page) => JSON.stringify(pg.segments.map((s) => s.points));

describe("v0.9 E895: a wire goes once across", () => {
  // As the router had them, the last three to six of the twelve doubled back, and they crossed 21, 54, 33, 45 and 59 times.
  for (const [where, at, crossings] of [
    ["20 along", { off: 20 }, 15],
    ["40 along", { off: 40 }, 36],
    ["9 apart", { every: 9 }, 16],
    ["11 apart", { every: 11 }, 19],
    ["14 apart", { every: 14 }, 33],
  ] as const)
    test(`a module's channels to terminals ${where}: none back on itself, half the crossings; nudged up and back, as it was`, () => {
      const { p, pg, view } = controller(at);
      expect(doubled(pg)).toEqual([]);
      expect(crossed(pg)).toBeLessThanOrEqual(crossings);
      const was = routes(pg);
      moveElements(p, pg.id, [view.id], [0, -1]);
      routePage(avoid, pg);
      moveElements(p, pg.id, [view.id], [0, 1]);
      routePage(avoid, pg);
      expect(routes(pg)).toBe(was);
    });

  test("no wire goes through what an arrow among them says, nor close past its tip; typed, its own words", () => {
    for (const typed of ["", "TO THE ROOF PLANT"]) {
      const { p, pg, arrow } = controller({ off: 20, arrowAt: 6 });
      if (typed) {
        updateElement(p, pg.id, arrow!.id, { label: typed });
        routePage(avoid, pg);
      }
      const [x, y] = arrow!.pos;
      // Past the tip, as far as the words run.
      for (const s of pg.segments) if (s.to[0] !== arrow!.id && s.from[0] !== arrow!.id) expect([s.points, through(s.points, { x: x - 0.8, y: y + 0.1, w: 1.2, h: 10 })]).toEqual([s.points, false]);
      expect(doubled(pg)).toEqual([]);
    }
  });

  test("on the examples: the three left are where there's no way clear between, two of them two units down and across", () => {
    const left = (p: Project) => p.pages.flatMap((pg) => (doubled(pg).length ? [[pg.number, doubled(pg).length]] : []));
    expect(left(buildCp01(avoid).project)).toEqual([]);
    expect(left(buildCp02(avoid).project)).toEqual([[2, 1]]);
    expect(left(buildBms01(avoid).project)).toEqual([[10, 1]]);
    expect(left(buildDb01(avoid).project)).toEqual([]);
    expect(left(buildKs01(avoid).project)).toEqual([[4, 1]]);
  }, 120000);
});

describe("v0.9 E896: a fused terminal's fuse is in a wire's way", () => {
  test("no wire goes across through the fuse out of the block, and a wire to it comes straight down", () => {
    const { pg } = controller({ off: 20, fused: [2, 5, 9] });
    const fuses = pg.elements.filter((e) => e.symbol === "terminal" && e.params.function === "fuse");
    expect(fuses.length).toBe(3);
    for (const f of fuses) {
      const r = { x: f.pos[0] - 0.4, y: terminalPoint(f, "1")![1] + 0.1, w: 0.8, h: 2.8 };
      for (const s of pg.segments) expect(through(s.points, r)).toBe(false);
      const own = pg.segments.find((s) => s.to[0] === f.id)!;
      expect(own.points[own.points.length - 2]![0]).toBe(f.pos[0]);
    }
  });

  test("on the examples, none", () => {
    for (const p of [buildCp01(avoid).project, buildCp02(avoid).project, buildKs01(avoid).project])
      for (const pg of p.pages)
        for (const f of pg.elements.filter((e) => e.symbol === "terminal" && e.params.function === "fuse" && e.params.onBlock === true))
          for (const s of pg.segments) expect([pg.number, f.tag, through(s.points, { x: f.pos[0] - 0.4, y: terminalPoint(f, "1")![1] + 0.1, w: 0.8, h: 2.8 })]).toEqual([pg.number, f.tag, false]);
  }, 120000);
});
