/** v0.9 E244: a loose terminal's number, and a breaker's rating, where they've no room; E248: a supply's N. */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addElement, addPage, connect, addSupply, updateElement } from "./ops";
import { localGeometry, ratingBlockRect, textBounds } from "./symbols";
import { elementTexts } from "./tags";

const rig = () => {
  const p = newProject("t");
  const pg = p.pages[0]!;
  const add = (symbol: string, x: number, y = 30, params: Record<string, string | number | boolean> = {}, tag = "") => {
    const e = addElement(p, pg.id, symbol, [x, y], { params });
    if (tag) Object.assign(e, { tag, tagLocked: true });
    return e;
  };
  const tagOf = (e: ReturnType<typeof add>) => localGeometry(e, elementTexts(e, p)).prims.find((q) => q.t === "text" && q.role === "tag") as Extract<ReturnType<typeof localGeometry>["prims"][number], { t: "text" }>;
  return { p, pg, add, tagOf };
};

describe("v0.9 E244: a loose terminal's number isn't run into by the next", () => {
  test("five of a supply's terminals, 3 apart: every number up the page, right of its wire, clear of the next", () => {
    for (const tags of [["1-13", "1-15", "1-16", "1-18", "1-19"], ["10-113", "10-115", "10-116", "10-118", "10-119"]]) {
      const { p, add, tagOf } = rig();
      const ts = tags.map((t, i) => add("terminal", 30 + 3 * i, 30, i === 4 ? { function: "earth" } : {}, t));
      ts.forEach((e, i) => {
        const q = tagOf(e);
        const b = textBounds(q);
        expect([q.vertical, q.text]).toEqual([true, tags[i]!]);
        expect(b.x).toBeGreaterThan(0.45);
        expect(b.x + b.w).toBeLessThan(3 - 0.45 - 0.5);
        expect(b.y + b.h).toBeLessThan(0);
      });
      expect(p.pages[0]!.elements.some((e) => "up" in e.params)).toBe(false);
    }
  });

  test("with room they stay across; the whole row turns together, and another line's doesn't", () => {
    const { p, pg, add, tagOf } = rig();
    const wide = [add("terminal", 10, 30, {}, "1-5"), add("terminal", 18, 30, {}, "1-9")];
    expect(wide.map((e) => !!tagOf(e).vertical)).toEqual([false, false]);
    const a = add("terminal", 40, 30, {}, "1-20");
    const b = add("terminal", 43, 30, {}, "1-21");
    const c = add("terminal", 49, 30, {}, "1-24");
    const under = add("terminal", 43, 50, {}, "1-21A");
    expect([a, b, c, under, ...wide].map((e) => !!tagOf(e).vertical)).toEqual([true, true, true, false, false, false]);
    // One moved up a step is in the row still.
    b.pos = [43, 28];
    expect([a, b, c].map((e) => !!tagOf(e).vertical)).toEqual([true, true, true]);
    b.pos = [43, 30];
    // Dragged by hand, it stays across where it was put.
    updateElement(p, pg.id, b.id, { labelAt: [1, 4] });
    expect([a, b, c].map((e) => !!tagOf(e).vertical)).toEqual([false, false, false]);
  });

  test("a fused one's rating goes under it, clear of its number", () => {
    const { p, add, tagOf } = rig();
    const a = add("terminal", 30, 30, { function: "fuse", rating: "2A" }, "1-13");
    add("terminal", 33, 30, {}, "1-14");
    expect(tagOf(a).vertical).toBe(true);
    expect(ratingBlockRect(a, localGeometry(a, elementTexts(a, p)))!.y).toBeGreaterThan(30);
  });

  test("in a block they're as they were", () => {
    const { p, add } = rig();
    const a = add("terminal", 30, 30, { onBlock: true }, "1-13");
    expect(elementTexts(a, p).up).toBeUndefined();
  });
});

describe("v0.9 E244: a breaker's rating with something in its way", () => {
  const rate = (r: ReturnType<typeof rig>, e: ReturnType<typeof r.add>) => ratingBlockRect(e, localGeometry(e, elementTexts(e, r.p)))!;

  test("a wire through it: under the label on the left, ending where it ends; without the wire, there too (v0.9 E607)", () => {
    const r = rig();
    const q = r.add("isolator", 40, 30, { function: "breaker", poles: 1, rating: "C20A" }, "F2-27");
    q.label = "Sockets";
    // Its home is under its tag and label since v0.9 E607, with or without anything in its way.
    expect(rate(r, q).x).toBeLessThan(40);
    const top = r.add("terminal", 43, 20, {}, "1");
    const foot = r.add("terminal", 43, 44, {}, "2");
    const s = connect(r.p, r.pg.id, [top.id, "2"], [foot.id, "1"]);
    s.points = [[43, 21], [43, 43]];
    const b = rate(r, q);
    expect(b.x + b.w).toBeLessThan(40);
    const words = localGeometry(q, elementTexts(q, r.p)).prims.flatMap((x) => (x.t === "text" && x.role === "label" ? [textBounds(x)] : []));
    expect(b.x + b.w).toBeCloseTo(40 + words[0]!.x + words[0]!.w, 5);
    expect(b.y).toBeGreaterThan(30 + words[0]!.y + words[0]!.h);
    s.points = [[43, 21], [43, 22], [60, 22], [60, 43], [43, 43]];
    expect(rate(r, q).x).toBeLessThan(40);
  });

  test("a part in its way the same; one dragged stays where it was put (v0.9 E607: a fuse's under its tag either way)", () => {
    const r = rig();
    const q = r.add("fuse", 40, 30, { rating: "2A" }, "F1");
    const c = r.add("fuse", 42, 30, {}, "");
    expect(rate(r, q).x).toBeLessThan(40);
    // Dragged, from where it would print right of the fuse: it stays where it was put.
    updateElement(r.p, r.pg.id, q.id, { ratingAt: [0, 3] });
    expect(rate(r, q).x).toBeGreaterThan(40);
    updateElement(r.p, r.pg.id, q.id, { ratingAt: null });
    expect(rate(r, q).x).toBeLessThan(40);
    r.add("fuse", 38, 32, {}, "");
    expect(rate(r, q).x).toBeLessThan(40);
    expect(c.symbol).toBe("fuse");
  });

  test("dragged from there, it starts from there", () => {
    const r = rig();
    const q = r.add("fuse", 40, 30, { rating: "2A" }, "F1");
    r.add("fuse", 42, 30, {}, "");
    const g = localGeometry(q, elementTexts(q, r.p));
    const was = rate(r, q);
    updateElement(r.p, r.pg.id, q.id, { ratingAt: g.rateShift! });
    expect(rate(r, q).x).toBeCloseTo(was.x, 1);
    expect(rate(r, q).y).toBeCloseTo(was.y, 1);
  });
});

test("v0.9 E248: a new supply's arrows say L1, L2, L3, N", () => {
  const { p } = rig();
  const pg = addPage(p, "Two");
  const s = addSupply(p, { name: "Mains", voltage: 400, system: "3ph-n" });
  const inc = addElement(p, pg.id, "supply", [20, 20], { params: { supply: s.id, system: "3ph-n" } });
  expect(Object.values(elementTexts(inc, p).names ?? {})).toEqual(["L1", "L2", "L3", "N"]);
});
