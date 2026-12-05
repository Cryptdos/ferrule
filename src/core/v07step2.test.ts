/** v0.7 step 2: one drawing for a plant view (design-v0.7.md §4). */
import { describe, expect, test } from "bun:test";
import { newProject, type PinInfo } from "./model";
import { addPlant, placePlantView, setGroupSide, setViewSide, setViewSpan } from "./ops";
import { addController, addModule } from "./controllers";
import { canFlip, localGeometry, PLANT, viewLayout } from "./symbols";
import { elementTexts } from "./tags";

function psu(opts: { pbo?: boolean; mark?: boolean } = {}) {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const pins: Record<string, PinInfo> = { L: { group: "MAINS" }, N: { group: "MAINS" }, E: { group: "MAINS" }, "+": { group: "24V OUT" }, "-": { group: "24V OUT" } };
  const item = addPlant(p, "G1", "24 V DC power supply", ["L", "N", "E", "+", "-"], { pins, ...(opts.pbo ? { power: "others" as const } : {}) });
  if (opts.mark) item.mark = "power-supply";
  return { p, pg, item };
}
const B = PLANT.box;
/** Each side's gaps: first box to its edge, last box to the other. */
function gaps(lay: ReturnType<typeof viewLayout>, side: "top" | "bottom") {
  const xs = lay.terms.filter((t) => t.side === side).map((t) => t.x);
  return [Math.min(...xs) - B / 2 - lay.left, lay.right - (Math.max(...xs) + B / 2)] as const;
}

describe("v0.7 step 2: E19, one drawing for a plant view", () => {
  test("a view with its terminals on another side draws the mark, the broken edge and Power by others, as the usual view does", () => {
    // Two power supplies, each drawn once (v0.8.x4 E88): one as usual, one with its terminals on the right.
    const { p, pg, item } = psu({ pbo: true, mark: true });
    const usual = placePlantView(p, pg, item.id, [20, 20]);
    const two = psu({ pbo: true, mark: true });
    const side = placePlantView(two.p, two.pg, two.item.id, [80, 20]);
    setViewSide(two.p, two.pg, side.id, "right");
    for (const [v, pr] of [[usual, p], [side, two.p]] as const) {
      const p = pr;
      const prims = localGeometry(v, elementTexts(v, p)).prims;
      const texts = prims.flatMap((x) => (x.t === "text" ? [x.text] : []));
      expect(texts.join(" ")).toContain("POWER BY");
      // One break: power by others, its only one now it shows every terminal (v0.8.x4 E88).
      // A break is the drafting break line (v0.8 E137): four points, none of its runs square.
      expect(prims.filter((x) => (x.t === "line" && x.pts.length === 4 && x.pts.slice(1).every((q, i) => q[0] !== x.pts[i]![0] && q[1] !== x.pts[i]![1]))).length).toBe(1);
      // The mark: the power supply's box with its diagonal.
      expect(prims.some((x) => x.t === "text" && x.text === "=")).toBe(true);
    }
  });

  test("the usual view is the one layout with every group on the top; a module view, every group on the bottom", () => {
    const { p, pg, item } = psu();
    const v = placePlantView(p, pg, item.id, [20, 20]);
    const lay = viewLayout(v);
    expect(lay.terms.every((t) => t.side === "top" && t.dir === "up" && t.at[1] === 0)).toBe(true);
    expect([lay.top, lay.terms[0]!.x]).toEqual([0, 0]);
    const c = addController(p, "C");
    const m = addModule(p, c.id, { type: "di", channels: 8 });
    const mv = placePlantView(p, pg, m.id, [20, 60]);
    const ml = viewLayout(mv);
    expect(ml.terms.every((t) => t.side === "bottom" && t.dir === "down" && t.at[1] === 0)).toBe(true);
    expect(ml.bottom).toBe(0);
  });
});

describe("v0.7 step 2: E7, terminals on other sides", () => {
  test("MAINS on top and 24V OUT on the bottom: each side as far from its first box to the edge as from its last, at least half a unit", () => {
    const { p, pg, item } = psu();
    const v = placePlantView(p, pg, item.id, [20, 20]);
    setGroupSide(p, pg, v.id, "24V OUT", "bottom");
    const lay = viewLayout(v);
    for (const side of ["top", "bottom"] as const) {
      const [a, b] = gaps(lay, side);
      expect(Math.min(a, b)).toBeGreaterThanOrEqual(0.5);
      // Equal, to within the half unit the grid allows each.
      expect(Math.abs(a - b)).toBeLessThanOrEqual(1);
    }
    // The top row, the widest, exactly.
    const [a, b] = gaps(lay, "top");
    expect(a).toBeCloseTo(b, 6);
  });

  test("MAINS on top and 24V OUT on the left, a mix again since v0.8.x4 E89 (refused by E25)", () => {
    const { p, pg, item } = psu();
    const v = placePlantView(p, pg, item.id, [20, 20]);
    setGroupSide(p, pg, v.id, "24V OUT", "left");
    expect(viewLayout(v).terms.filter((t) => t.side === "left").map((t) => t.id)).toEqual(["4", "5"]);
  });
});

describe("v0.7 step 2: E9, a view given a width keeps its padding at both ends", () => {
  test("eight single terminals in a width wider than they need: equal gaps at the ends, at least half a unit", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const terms = ["1", "2", "3", "4", "5", "6", "7", "8"];
    const item = addPlant(p, "U1", "", terms, { pins: Object.fromEntries(terms.map((t) => [t, { group: `DI${t}` }])) });
    const v = placePlantView(p, pg, item.id, [10, 20]);
    setViewSpan(p, pg, v.id, 40);
    const lay = viewLayout(v);
    expect(lay.w).toBe(40);
    const [a, b] = gaps(lay, "top");
    expect(a).toBeCloseTo(b, 6);
    expect(a).toBeGreaterThanOrEqual(0.5);
    // Terminals stay on the grid.
    expect(lay.terms.every((t) => Number.isInteger(t.x))).toBe(true);
  });

  test("a module view given a width: the same at both ends", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const c = addController(p, "C");
    const m = addModule(p, c.id, { type: "di", channels: 8 });
    // Four of its eight channels, a run (v0.8.x4 E94), so the view has a split edge.
    const v = placePlantView(p, pg, m.id, [10, 20], 4);
    setViewSpan(p, pg, v.id, 32);
    const [a, b] = gaps(viewLayout(v), "bottom");
    expect(a).toBeCloseTo(b, 6);
    expect(a).toBeGreaterThanOrEqual(0.5);
  });
});

describe("v0.7 step 2: E8, Flip goes from plant views", () => {
  test("a plant view doesn't flip; a flip held from an older file isn't drawn", () => {
    const { p, pg, item } = psu();
    const v = placePlantView(p, pg, item.id, [20, 20]);
    expect(canFlip(v)).toBe(false);
    const before = localGeometry(v, elementTexts(v, p));
    v.flip = true;
    expect(localGeometry(v, elementTexts(v, p))).toEqual(before);
  });
});
