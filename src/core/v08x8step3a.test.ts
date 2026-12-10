/** v0.8.x8 step 3a: a smaller earth, a network port as a socket, dotted data cables, a lighter link end (E145 to E148). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { buildCp01 } from "../bench/cp01";
import { UNIT_MM } from "./geometry";
import { getSymbol, localGeometry, portPrims, type Prim } from "./symbols";
import { elementTexts } from "./tags";
import { isDataCable, isFieldWire } from "./wires";
import type { Element } from "./model";

const el = (symbol: string, params: Record<string, string> = {}): Element => ({ id: "e", symbol, tag: "", label: "", pos: [0, 0], rot: 0, zone: "internal", params, links: [] });
const xs = (ps: Prim[]) => ps.flatMap((p) => (p.t === "line" || p.t === "poly" ? p.pts.map((q) => q[0]) : p.t === "circle" ? [p.c[0] - p.r, p.c[0] + p.r] : []));

describe("E145: a smaller earth", () => {
  test("the general earth: about 2.6 mm wide on a 1.8 mm stem, bars 1.4, 0.9 and 0.4 units, 0.3 apart", () => {
    const g = getSymbol("earth")!.draw(el("earth"));
    expect(g.terminals[0]!.at).toEqual([0, -1]);
    const w = Math.max(...xs(g.prims)) - Math.min(...xs(g.prims));
    expect(w * UNIT_MM).toBeCloseTo(2.6, 0);
    const bars = g.prims.filter((p): p is Extract<Prim, { t: "line" }> => p.t === "line" && p.pts[0]![1] === p.pts[1]![1]);
    expect(bars.map((b) => +(b.pts[1]![0] - b.pts[0]![0]).toFixed(2))).toEqual([1.4, 0.9, 0.4]);
    expect(bars.map((b) => b.pts[0]![1])).toEqual([0, 0.3, 0.6]);
  });
  test("every type by the same measure: none wider than 2 units, all on a 1 unit stem", () => {
    for (const type of ["earth", "protective", "functional", "chassis", "equipotential"]) {
      const g = getSymbol("earth")!.draw(el("earth", { type }));
      expect(g.terminals[0]!.at).toEqual([0, -1]);
      expect(Math.max(...xs(g.prims)) - Math.min(...xs(g.prims))).toBeLessThanOrEqual(2);
    }
  });
});

describe("E146: a network port reads as a socket", () => {
  test("its outline the size it was (1.6 across, 0.3 to 1.9 in), a latch's step at the edge, a row of pins", () => {
    const ps = portPrims("ethernet", [0, 0], "up");
    const lines = ps.filter((p): p is Extract<Prim, { t: "line" }> => p.t === "line");
    const all = lines.flatMap((l) => l.pts);
    expect(Math.min(...all.map((q) => q[0]))).toBeCloseTo(-0.8, 5);
    expect(Math.max(...all.map((q) => q[0]))).toBeCloseTo(0.8, 5);
    expect(Math.min(...all.map((q) => q[1]))).toBeCloseTo(0.3, 5);
    expect(Math.max(...all.map((q) => q[1]))).toBeCloseTo(1.9, 5);
    // Seven pins at the far side.
    expect(lines.filter((l) => l.pts.length === 2 && l.pts[0]![0] === l.pts[1]![0] && l.pts[0]![1] === 1.9).length).toBe(7);
  });
});

describe("E147: data cables are dotted, field wires dashed", () => {
  test("CP-01: the wires to its controller's ports are data cables", () => {
    const { project: p } = buildCp01(null);
    let data = 0;
    for (const pg of p.pages)
      for (const s of pg.segments) {
        if (!isDataCable(p, pg, s)) continue;
        data++;
        const ends = [s.from, s.to].map(([id, t]) => {
          const e = pg.elements.find((x) => x.id === id)!;
          return p.plant.find((x) => x.id === e.params.plant)?.pins?.[t]?.shownAs;
        });
        expect(ends.some(Boolean)).toBe(true);
      }
    expect(data).toBeGreaterThan(0);
  }, 30_000);
  test("KS-01's field wires (no port at either end) aren't data cables", () => {
    const { project: p } = buildKs01(null);
    const field = p.pages.flatMap((pg) => pg.segments.filter((s) => isFieldWire(pg, s)).map((s) => ({ pg, s })));
    expect(field.length).toBeGreaterThan(0);
    for (const { pg, s } of field) if (!pg.elements.some((e) => e.symbol === "plant-view" && [s.from[0], s.to[0]].includes(e.id) && p.plant.find((x) => x.id === e.params.plant)?.pins)) expect(isDataCable(p, pg, s)).toBe(false);
  });
});

describe("E148: a lighter link end", () => {
  const { project: p } = buildKs01(null);
  const links = p.pages.flatMap((pg) => pg.elements.filter((e) => e.symbol === "link"));
  test("a small open arrowhead, a third of the old arrow's 1.8 units", () => {
    const g = localGeometry(links[0]!, elementTexts(links[0]!, p));
    expect(g.body.h).toBeCloseTo(0.6, 5);
  });
  test("one line of text beside it: what it goes to, then its partner's place, in brackets", () => {
    let seen = 0;
    // One line unless it's given a *Label width* (v0.8 E235): KS-01's three wrapped ones (v0.8.x11 E285) read here
    // with their width and drag taken off.
    for (const l0 of links) {
      const l = { ...l0, params: { ...l0.params, labelWidth: 0 }, labelAt: undefined };
      const t = elementTexts(l, p);
      const texts = localGeometry(l, t).prims.filter((x): x is Extract<Prim, { t: "text" }> => x.t === "text" && !!x.block);
      expect(texts.length).toBeLessThanOrEqual(1);
      if (t.label && t.xref) {
        expect(texts[0]!.text).toBe(`${t.label.replace(/\s*\n\s*/g, " ").trim()} ${t.xref}`);
        seen++;
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
  test("its terminal stays where it was, so no wire moves", () => {
    for (const l of links) for (const v of localGeometry(l, elementTexts(l, p)).terminals[0]!.at) expect(Math.abs(v)).toBe(0);
  });
});
