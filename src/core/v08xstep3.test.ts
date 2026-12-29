/**
 * v0.8.x step 3: a part's rating is a block of its own, dragged apart from its
 * label (E40), on the isolator (an overload's setting), the fuse, the
 * transformer and the motor, by one piece of code. E42's and E46's rules are
 * in `src/web/labeldrag.test.ts`.
 */
import { describe, expect, test } from "bun:test";
import { checkProject } from "./checks";
import { FORMAT_VERSION, newProject, type Element, type Project } from "./model";
import { addElement, updateElement } from "./ops";
import { labelBlockRect, localGeometry, ratingBlockRect } from "./symbols";
import { elementTexts } from "./tags";
import { parseProject } from "./validate";

const parts: [string, Record<string, string | number>][] = [
  ["isolator", { function: "overload", rating: "2.5 to 4 A" }],
  ["fuse", { rating: "2A" }],
  ["transformer", { rating: "230/24V 300VA" }],
];

function place(symbol: string, params: Record<string, string | number>) {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const el = addElement(p, pg, symbol, [40, 40], { label: "A LABEL", params });
  return { p, pg, el };
}
const geo = (p: Project, el: Element) => localGeometry(el, elementTexts(el, p));
type R = { x: number; y: number; w: number; h: number } | null;
/** The same box, moved by d. */
function near(a: R, b: R, d: [number, number] = [0, 0]) {
  expect(a).not.toBeNull();
  for (const k of ["x", "y", "w", "h"] as const) expect(a![k]).toBeCloseTo(b![k] + (k === "x" ? d[0] : k === "y" ? d[1] : 0), 6);
}

describe("v0.8 E40: a part's rating is dragged apart from its label", () => {
  for (const [symbol, params] of parts) {
    test(`${symbol}: the rating and the label each move by themselves; Label back to its place puts both back`, () => {
      const { p, pg, el } = place(symbol, params);
      const label0 = labelBlockRect(el, geo(p, el))!;
      const rating0 = ratingBlockRect(el, geo(p, el))!;
      expect(label0).not.toBeNull();
      expect(rating0).not.toBeNull();
      // The rating isn't in the label's block.
      const ratingText = geo(p, el).prims.find((q) => q.t === "text" && q.rating);
      expect(ratingText && ratingText.t === "text" && ratingText.text).toBe(String(params.rating));
      // Dragged from where it prints (under its tag since v0.9 E607, for an isolator and a fuse): the drag starts from
      // that place's offset, as the sheet's drag does.
      const from = geo(p, el).rateShift ?? [0, 0];
      updateElement(p, pg, el.id, { ratingAt: [from[0] + 3.17, from[1] + 6] });
      // Kept to the hundredth, as the drag is (v0.8 E37): it moved by what's stored less where it started.
      const by: [number, number] = [el.ratingAt![0] - from[0], el.ratingAt![1] - from[1]];
      near(ratingBlockRect(el, geo(p, el)), rating0, by);
      near(labelBlockRect(el, geo(p, el)), label0);
      updateElement(p, pg, el.id, { labelAt: [-2, 1.5] });
      near(labelBlockRect(el, geo(p, el)), label0, [-2, 1.5]);
      near(ratingBlockRect(el, geo(p, el)), rating0, by);
      updateElement(p, pg, el.id, { labelAt: null, ratingAt: null });
      expect(el.labelAt).toBeUndefined();
      expect(el.ratingAt).toBeUndefined();
      near(ratingBlockRect(el, geo(p, el)), rating0);
    });
  }

  test("its place is saved and read back; the file format moved on (33 at E40)", () => {
    const { p, pg, el } = place("transformer", { rating: "230/24V 300VA" });
    updateElement(p, pg, el.id, { ratingAt: [0.123, 4.5] });
    expect(el.ratingAt).toEqual([0.12, 4.5]);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.pages[0]!.elements.find((e) => e.id === el.id)!.ratingAt).toEqual([0.12, 4.5]);
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(33);
  });

  test("a timer's function stays in the label's block; a part with no rating has no rating block", () => {
    const { p, el } = place("coil", { timer: "TON", time: "5s" });
    expect(ratingBlockRect(el, geo(p, el))).toBeNull();
    const q = place("fuse", {});
    expect(ratingBlockRect(q.el, geo(q.p, q.el))).toBeNull();
  });

  test("a rating dragged onto another part is said by Check, as a label is", () => {
    const { p, pg, el } = place("fuse", { rating: "2A" });
    const other = addElement(p, pg, "coil", [60, 40]);
    const r = ratingBlockRect(el, geo(p, el))!;
    const body = geo(p, other).body;
    const from = geo(p, el).rateShift ?? [0, 0];
    updateElement(p, pg, el.id, { ratingAt: [from[0] + other.pos[0] + body.x - r.x + 0.5, from[1] + other.pos[1] + body.y - r.y + 0.5] });
    expect(checkProject(p).some((f) => /'s label overlaps/.test(f.message) && f.ids.includes(el.id) && f.ids.includes(other.id))).toBe(true);
  });
});
