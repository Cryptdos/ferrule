/** v0.8.x9 step 2: a group's line flat (E215); a lamp's code in one place (E218); a feed's name away from its wire (E233). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { groupBracket, localGeometry, PLANT, type Prim } from "./symbols";
import { elementTexts, feedSide } from "./tags";

const texts = (prims: Prim[]) => prims.filter((p): p is Extract<Prim, { t: "text" }> => p.t === "text");

describe("E215: a group's line is flat", () => {
  test("from the outside edge of its first box to the outside edge of its last, no ends turned back, its gap as before", () => {
    const g = groupBracket(0, 6, 10, 1, true) as Extract<Prim, { t: "line" }>;
    expect(g.pts).toEqual([
      [-PLANT.box / 2, 10 + PLANT.bracketGap],
      [6 + PLANT.box / 2, 10 + PLANT.bracketGap],
    ]);
    const side = groupBracket(0, 3, 4, -1, false) as Extract<Prim, { t: "line" }>;
    expect(side.pts.length).toBe(2);
    expect(side.pts.every((q) => q[0] === 4 - PLANT.bracketGap)).toBe(true);
  });
});

describe("E218: a lamp's colour code sits in one place", () => {
  const { project: p, parts } = buildKs01(null);
  const code = (tag: string) => {
    const el = p.pages.flatMap((pg) => pg.elements).find((e) => e.tag === tag)!;
    return texts(localGeometry(el, elementTexts(el, p)).prims).find((t) => t.text === String(el.params.colour ?? "Wh"))!;
  };
  test("below right, test terminal or not: TESTED and FUSED alike", () => {
    expect(code("P1-46A").at).toEqual(code("P1-68").at);
  });
  test("a rail-fed test terminal's rail name starts clear of the circle and runs out to the right", () => {
    const el = parts.railFedLamp!;
    const t = texts(localGeometry(el, elementTexts(el, p)).prims).find((x) => x.text === "24V")!;
    expect(t.anchor).toBe("start");
    expect(t.at[0]).toBeGreaterThan(1);
  });
});

describe("E233: a feed's name and bracket on the side away from its wire", () => {
  const { project: p, parts } = buildKs01(null);
  const page = p.pages.find((pg) => pg.number === 11)!;
  const g = (el: typeof parts.feed24) => localGeometry(el!, elementTexts(el!, p));
  const name = (el: typeof parts.feed24) => texts(g(el).prims)[0]!;
  test("wires down: names above, as before; the pair under one bracket", () => {
    expect(feedSide(page, parts.feed24!)).toBe("above");
    expect(name(parts.feed24).at[1]).toBeLessThan(0);
    expect(texts(g(parts.feed24).prims).some((t) => t.text === "CONTROLS")).toBe(true);
  });
  test("wires up: names below, the bracket and CONTROLS below them", () => {
    expect(feedSide(page, parts.feedUp24!)).toBe("below");
    expect(name(parts.feedUp24).at[1]).toBeGreaterThan(0);
    const sup = texts(g(parts.feedUp24).prims).find((t) => t.text === "CONTROLS")!;
    expect(sup.at[1]).toBeGreaterThan(name(parts.feedUp24).at[1]);
    // The second of the pair carries no bracket.
    expect(texts(g(parts.feedUp0).prims).some((t) => t.text === "CONTROLS")).toBe(false);
  });
  test("one above the other, wires to the right: names at the left, the bracket down their left, CONTROLS written up the page", () => {
    expect(feedSide(page, parts.feedSide24!)).toBe("left");
    expect(feedSide(page, parts.feedSide0!)).toBe("left");
    const n = name(parts.feedSide24);
    expect(n.at[0]).toBeLessThan(0);
    const sup = texts(g(parts.feedSide24).prims).find((t) => t.text === "CONTROLS")!;
    expect(sup.vertical).toBe(true);
    expect(sup.at[0]).toBeLessThan(n.at[0]);
    expect(sup.size).toBeCloseTo(1.8 / 1.847, 2);
  });
  test("no wire of a group runs through its own feed's name", () => {
    for (const f of [parts.feed24!, parts.feedUp24!, parts.feedSide24!]) {
      const b = g(f).body;
      // The wire leaves the point (0, 0) on the side opposite the name: the name's box doesn't straddle that way.
      const side = feedSide(page, f);
      if (side === "above") expect(b.y + b.h).toBeLessThanOrEqual(0.01);
      if (side === "below") expect(b.y).toBeLessThanOrEqual(0);
      if (side === "left") expect(b.x).toBeLessThan(0);
    }
  });
});
