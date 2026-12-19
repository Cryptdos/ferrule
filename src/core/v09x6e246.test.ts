import { describe, expect, test } from "bun:test";
import { elementTexts } from "./tags";
import { newProject, type Element, type Project } from "./model";
import { addPage, addPlant, placePlantView, setGroupSide, setPlantViewShows, setViewMarkAt, syncPlantViews, updateElement, updatePlant } from "./ops";
import { inLabelBlock, localGeometry, textBounds, viewLayout, type Prim, type ViewSide } from "./symbols";

/** v0.9 E246: a break at the side always says the same thing: power on the left, controls on the right. */
const SIDES: ViewSide[] = ["top", "right", "bottom", "left"];
const P4 = ["P1", "P2", "P3", "P4"];
const drive = () => {
  const p = newProject("E246");
  addPage(p);
  const it = addPlant(p, "VSD-01", "Supply fan motor drive, 2.2 kW", ["1", "2", "3", "4", "11", "12", "13", "14"], {
    points: [
      ...P4.map((name, i) => ({ name, form: "supply-in" as const, pins: [String(i + 1)] })),
      ...["C1", "C2", "C3", "C4"].map((name, i) => ({ name, form: "contact" as const, pins: [String(i + 11)] })),
    ],
  });
  it.mark = "other";
  it.markText = "VSD";
  return { p, it, pg: p.pages[0]!.id };
};
type Text = Extract<Prim, { t: "text" }>;
const words = (p: Project, el: Element) => localGeometry(el, elementTexts(el, p)).prims.filter((x): x is Text => x.t === "text" && /^(POWER|CONTROLS|ON |NOT |OTHERS)/.test(x.text));
/** Where its break's words are, against its box. */
const where = (p: Project, el: Element): ViewSide | "corner" => {
  const l = viewLayout(el);
  const b = words(p, el).map(textBounds).reduce((a, q) => ({ x: Math.min(a.x, q.x), y: Math.min(a.y, q.y), w: Math.max(a.x + a.w, q.x + q.w) - Math.min(a.x, q.x), h: Math.max(a.y + a.h, q.y + q.h) - Math.min(a.y, q.y) }));
  const zig = localGeometry(el, elementTexts(el, p)).prims.some((x) => x.t === "line" && x.pts.length === 4);
  if (!zig) return "corner";
  return b.x >= l.right ? "right" : b.x + b.w <= l.left ? "left" : b.y >= l.bottom ? "bottom" : "top";
};
/** The view's groups on every mix of sides. */
const mixes = [...Array(15).keys()].map((n) => SIDES.filter((_, i) => (n + 1) & (1 << i)));
const spread = (p: Project, pg: string, el: Element, groups: string[], sides: ViewSide[]) => {
  groups.forEach((g, i) => setGroupSide(p, pg, el.id, g.toUpperCase(), sides[i % sides.length]!));
  expect(new Set(viewLayout(el).terms.map((t) => t.side))).toEqual(new Set(sides));
};

describe("v0.9 E246: which side says what", () => {
  for (const sides of mixes)
    test(`terminals on the ${sides.join(", ")}: controls never on the left, power never on the right`, () => {
      const { p, it, pg } = drive();
      updatePlant(p, it.id, { power: "panel", powerPoints: P4 });
      const power = placePlantView(p, pg, it.id, [60, 20]);
      setPlantViewShows(p, pg, power.id, "power");
      spread(p, pg, power, P4, sides);
      const controls = placePlantView(p, p.pages[1]!.id, it.id, [60, 20]);
      spread(p, p.pages[1]!.id, controls, ["C1", "C2", "C3", "C4"], sides);
      const free = (own: ViewSide) => ([own, "bottom", "top"] as ViewSide[]).find((s) => !sides.includes(s)) ?? "corner";
      expect(words(p, power).map((x) => x.text).join(" ")).toMatch(/^CONTROLS ON 2-\d+$/);
      expect(where(p, power)).toBe(free("right"));
      expect(words(p, controls).map((x) => x.text).join(" ")).toMatch(/^POWER ON 1-\d+$/);
      expect(where(p, controls)).toBe(free("left"));
      // Power by others, the same as any power.
      const other = drive();
      updatePlant(other.p, other.it.id, { power: "others" });
      const v = placePlantView(other.p, other.pg, other.it.id, [60, 20]);
      spread(other.p, other.pg, v, [...P4, "C1", "C2", "C3", "C4"], sides);
      expect(where(other.p, v)).toBe(free("left"));
      // Its mark's on an edge with no break and no terminals, where there is one.
      for (const [q, el] of [[p, power], [p, controls], [other.p, v]] as const) {
        const edge = viewLayout(el).mark!.edge;
        const brk = where(q, el);
        const clear = SIDES.filter((s) => !sides.includes(s) && s !== brk);
        if (clear.length) expect(clear).toContain(edge);
      }
    });

  test("sharing the one free edge with its break, the mark stands clear of the notch; slid by hand, it stays", () => {
    const { p, it, pg } = drive();
    updatePlant(p, it.id, { power: "panel", powerPoints: P4 });
    const v = placePlantView(p, pg, it.id, [60, 20]);
    setPlantViewShows(p, pg, v.id, "power");
    spread(p, pg, v, P4, ["top", "left", "right"]);
    const l = viewLayout(v);
    expect(l.mark!.edge).toBe("bottom");
    expect(Math.abs(l.mark!.at[0] - (l.left + l.right) / 2)).toBeGreaterThan(2);
    setViewMarkAt(p, pg, v.id, 2.5);
    expect(viewLayout(v).mark!.at[0]).toBeCloseTo((l.left + l.right) / 2);
  });
});

describe("v0.9 E246: plant with terminals top and bottom has its name beside it", () => {
  const block = (p: Project, el: Element) => localGeometry(el, elementTexts(el, p)).prims.filter((x): x is Text => x.t === "text" && inLabelBlock(x) && !!x.text).map(textBounds);
  const made = (both: boolean) => {
    const { p, it, pg } = drive();
    updatePlant(p, it.id, { power: "panel", powerPoints: P4 });
    const v = placePlantView(p, pg, it.id, [60, 20]);
    setPlantViewShows(p, pg, v.id, "power");
    if (both) spread(p, pg, v, P4, ["top", "bottom"]);
    return { p, it, pg, v };
  };
  test("on the side with no break, clear of its mark, and nothing under the box", () => {
    const { p, v } = made(true);
    const l = viewLayout(v);
    expect(where(p, v)).toBe("right");
    expect(l.mark!.edge).toBe("left");
    for (const b of block(p, v)) {
      expect(b.x + b.w).toBeLessThan(l.left - 1);
      expect(b.y).toBeLessThan(l.bottom);
      expect(b.y + b.h).toBeGreaterThan(l.top);
    }
  });
  test("power by others, its break on the left: its name on the right", () => {
    const { p, it, pg } = drive();
    updatePlant(p, it.id, { power: "others" });
    const v = placePlantView(p, pg, it.id, [60, 20]);
    spread(p, pg, v, [...P4, "C1", "C2", "C3", "C4"], ["top", "bottom"]);
    for (const b of block(p, v)) expect(b.x).toBeGreaterThan(viewLayout(v).right);
  });
  test("with terminals on the top only it's under the box, as it was", () => {
    const { p, v } = made(false);
    for (const b of block(p, v)) expect(b.y).toBeGreaterThan(viewLayout(v).bottom);
  });
  test("one dragged stays where it was put, whichever sides its terminals are on", () => {
    const { p, pg, v } = made(true);
    const g = localGeometry(v, elementTexts(v, p));
    const auto = block(p, v);
    // Dragged 3 to the left: what the canvas writes is measured from where it was.
    updateElement(p, pg, v.id, { labelAt: [g.nameShift![0] - 3, g.nameShift![1]] });
    const now = block(p, v);
    auto.forEach((b, i) => expect(now[i]!.x).toBeCloseTo(b.x - 3, 1));
    expect(localGeometry(v, elementTexts(v, p)).nameShift).toBeUndefined();
    // Put back, it stands beside it again.
    updateElement(p, pg, v.id, { labelAt: null });
    block(p, v).forEach((b, i) => expect(b.x).toBeCloseTo(auto[i]!.x));
  });
  test("a view says which section it doesn't show, and stops when it shows both", () => {
    const { p, pg, v } = made(false);
    expect(v.params.psec).toBe("controls");
    setPlantViewShows(p, pg, v.id, "both");
    syncPlantViews(p);
    expect(v.params.psec).toBeUndefined();
  });
});
