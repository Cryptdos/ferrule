/** v0.8.x4 step 3: a view's terminals face any sides again, and a break goes only on an edge with no terminals (E89). */
import { describe, expect, test } from "bun:test";
import { addController, addModule } from "./controllers";
import { newProject, type Element, type PinInfo } from "./model";
import { addPlant, placePlantView, setGroupSide, updateElement } from "./ops";
import { localGeometry, ratingBlockRect, viewLayout } from "./symbols";
import { elementTexts } from "./tags";

/** The edges drawn broken (zigzags), by which edge of the box they're on. */
function breaks(el: Element, p: ReturnType<typeof newProject>): string[] {
  const g = localGeometry(el, elementTexts(el, p));
  const lay = viewLayout(el);
  const out: string[] = [];
  for (const x of g.prims) {
    // The break line (v0.8 E137): four points, none of its runs square.
    if (x.t !== "line" || x.pts.length !== 4 || !x.pts.slice(1).every((q, i) => q[0] !== x.pts[i]![0] && q[1] !== x.pts[i]![1])) continue;
    const xs = x.pts.map((q) => q[0]);
    const ys = x.pts.map((q) => q[1]);
    const mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2;
    if (Math.max(...ys) - Math.min(...ys) < Math.max(...xs) - Math.min(...xs)) out.push(Math.abs(my - lay.top) < 1 ? "top" : "bottom");
    else out.push(Math.abs(mx - lay.left) < 1 ? "left" : "right");
  }
  return out.sort();
}
const words = (el: Element, p: ReturnType<typeof newProject>) => localGeometry(el, elementTexts(el, p)).prims.filter((x) => x.t === "text" && /POWER BY|OTHERS/.test(x.text));

function meter(opts: { pbo?: boolean; four?: boolean; mark?: boolean } = {}) {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const pins: Record<string, PinInfo> = { A: { group: "COMMS" }, B: { group: "COMMS" }, S1: { group: "CT" }, S2: { group: "CT" }, L: { group: "SUPPLY" }, N: { group: "SUPPLY" }, P1: { group: "PULSE" }, P2: { group: "PULSE" } };
  const item = addPlant(p, "M1", "Energy meter", Object.keys(pins), { pins, ...(opts.pbo ? { power: "others" as const } : {}) });
  if (opts.mark) item.mark = "usage-meter";
  const v = placePlantView(p, pg, item.id, [30, 40]);
  setGroupSide(p, pg, v.id, "CT", "right");
  setGroupSide(p, pg, v.id, "SUPPLY", "top");
  setGroupSide(p, pg, v.id, "PULSE", opts.four ? "left" : "top");
  if (opts.four) setGroupSide(p, pg, v.id, "SUPPLY", "bottom");
  return { p, pg, item, v };
}

describe("v0.8 E89: any sides, and breaks only on free edges", () => {
  test("groups on the top and the right, power by others: its break on the left, where the row starts", () => {
    const { p, v } = meter({ pbo: true });
    expect(new Set(viewLayout(v).terms.map((t) => t.side))).toEqual(new Set(["top", "right"]));
    expect(breaks(v, p)).toEqual(["left"]);
    expect(words(v, p).every((x) => x.t === "text" && x.vertical && x.anchor === "middle" && !x.rating)).toBe(true);
  });

  test("groups on all four sides: no break; POWER BY OTHERS a block of its own, dragged by itself and put back", () => {
    const { p, pg, v } = meter({ pbo: true, four: true });
    expect(new Set(viewLayout(v).terms.map((t) => t.side))).toEqual(new Set(["top", "right", "bottom", "left"]));
    expect(breaks(v, p)).toEqual([]);
    expect(words(v, p).every((x) => x.t === "text" && x.rating)).toBe(true);
    const g = localGeometry(v, elementTexts(v, p));
    const before = ratingBlockRect(v, g)!;
    updateElement(p, pg, v.id, { ratingAt: [-4, -2] });
    const after = ratingBlockRect(v, localGeometry(v, elementTexts(v, p)))!;
    expect(after.x - before.x).toBeCloseTo(-4, 6);
    updateElement(p, pg, v.id, { ratingAt: null });
    expect(v.ratingAt).toBeUndefined();
  });

  test("a plant's mark starts on a free edge: the opposite one if free, else the first free going round", () => {
    const { v } = meter({ mark: true });
    // Top and right used: the bottom (opposite the top) is free.
    expect(viewLayout(v).mark!.edge).toBe("bottom");
    const four = meter({ mark: true, four: true }).v;
    // None free: where it's always been, the edge opposite the view's own.
    expect(viewLayout(four).mark!.edge).toBe("bottom");
    const p = newProject("t");
    const pins: Record<string, PinInfo> = { A: { group: "ONE" }, B: { group: "TWO" } };
    const it = addPlant(p, "U1", "", ["A", "B"], { pins });
    it.mark = "fan";
    const w = placePlantView(p, p.pages[0]!.id, it.id, [30, 40]);
    setGroupSide(p, p.pages[0]!.id, w.id, "TWO", "bottom");
    // Top and bottom used: the first free going round from the bottom is the left.
    expect(viewLayout(w).mark!.edge).toBe("left");
  });

  test("a split module: its break at the end of its run; its terminals stay on the bottom (v0.8 E144)", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const m = addModule(p, addController(p, "C").id, { type: "di", channels: 8, pattern: { ids: "DI", group: "DI#" } });
    const v = placePlantView(p, pg, m.id, [20, 20], 4);
    // Its own side the bottom; the run leaves channels out at its right end.
    expect(breaks(v, p)).toEqual(["right"]);
    setGroupSide(p, pg, v.id, "DI4", "right");
    expect(breaks(v, p)).toEqual(["right"]);
  });
});
