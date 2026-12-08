/** v0.8.x8 step 5a: module and plant views, one look (E144). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { updateController } from "./controllers";
import { type Element, type Project } from "./model";
import { updateElement } from "./ops";
import { parseProject } from "./validate";
import { lineUnits } from "./geometry";
import { localGeometry, textDown, viewLayout, type Prim } from "./symbols";
import { elementTexts } from "./tags";

const { project: p, parts } = buildKs01(null);
const geo = (q: Project, el: Element) => localGeometry(el, elementTexts(el, q));
const texts = (ps: Prim[]) => ps.filter((x): x is Extract<Prim, { t: "text" }> => x.t === "text");
const sheet5 = p.pages.find((x) => x.number === 5)!;
const modViews = sheet5.elements.filter((e) => e.symbol === "plant-view" && e.params.pmod);

describe("E144: a module view", () => {
  test("its terminals on its bottom edge, each in a square box 3 apart, its name small over it", () => {
    for (const v of modViews) {
      const lay = viewLayout(v);
      expect(new Set(lay.terms.map((t) => t.side))).toEqual(lay.terms.length ? new Set(["bottom"]) : new Set());
      lay.terms.forEach((t, i) => i && expect(t.x - lay.terms[i - 1]!.x).toBeGreaterThanOrEqual(3));
    }
    const di = parts.diFirst!;
    const ts = texts(geo(p, di).prims);
    const one = ts.find((x) => x.text === "1" && x.role === "term")!;
    const name = ts.find((x) => x.text === "DI")!;
    expect(name.size).toBeLessThan(one.size);
    expect(name.at[1]).toBeLessThan(one.at[1]);
  });
  test("a heavy outline, the name inside it: the tag on the left of the band on top, the channels' name on the right", () => {
    const di = parts.diFirst!;
    const g = geo(p, di);
    const lay = viewLayout(di);
    const heavy = g.prims.filter((x) => x.t === "line" && x.w === lineUnits("thick"));
    expect(heavy.length).toBe(4);
    const ts = texts(g.prims);
    const head = ts.find((x) => x.text === "DIGITAL INPUTS")!;
    const tag = ts.find((x) => x.text.startsWith(di.params.ptitle ? String(di.params.ptitle).split(" ")[0]! : "A"))!;
    // Both inside the box, in its top band.
    for (const x of [head, tag]) {
      expect(x.at[1]).toBeGreaterThan(lay.top);
      expect(x.at[1]).toBeLessThan(lay.top + lay.nameBand!.h + 0.01);
    }
    expect(head.anchor).toBe("end");
    expect(tag.at[0]).toBeLessThan(head.at[0]);
    // Nothing outside the box above it.
    expect(ts.every((x) => x.at[1] > lay.top - 0.01)).toBe(true);
  });
  test("SPARE under each channel with nothing allocated or wired; none under an allocated one", () => {
    const di = parts.diFirst!;
    const spare = elementTexts(di, p).spare ?? [];
    expect(spare).not.toContain("DI1");
    expect(spare).toContain("DI2");
    const sp = texts(geo(p, di).prims).filter((x) => x.text === "SPARE");
    expect(sp.length).toBe(spare.length);
    expect(sp.every((x) => x.vertical && x.at[1] > viewLayout(di).bottom)).toBe(true);
  });
  test("Name at the side: the controller's one choice, every view following; the box wider, the terminals where they were", () => {
    const q = parseProject(JSON.parse(JSON.stringify(p)));
    const v0 = q.pages.flatMap((pg) => pg.elements).find((e) => e.id === parts.diFirst!.id)!;
    const before = viewLayout(v0);
    updateController(q, q.controllers![0]!.id, { nameAt: "side" });
    const views = q.pages.flatMap((pg) => pg.elements).filter((e) => e.params.pmod);
    for (const v of views) expect(viewLayout(v).nameBand!.side).toBe(true);
    const after = viewLayout(v0);
    expect(after.w).toBeGreaterThan(before.w);
    expect(after.terms.map((t) => t.x)).toEqual(before.terms.map((t) => t.x));
    const ts = texts(geo(q, v0).prims);
    const head = ts.find((x) => x.text === "DIGITAL INPUTS")!;
    expect(head.anchor).toBe("start");
    expect(head.at[0]).toBeLessThan(after.terms[0]!.x);
    expect(parseProject(JSON.parse(JSON.stringify(q))).controllers![0]!.nameAt).toBe("side");
  });
});

describe("E144: a plant view takes the look; its text Under or Down", () => {
  test("a heavy outline, each terminal's number in its box on the edge and its name beside it inside", () => {
    const meter = sheet5.elements.find((e) => e.symbol === "plant-view" && e.params.pdesc === "Energy meter, every side")!;
    const g = geo(p, meter);
    expect(g.prims.filter((x) => x.t === "line" && x.w === lineUnits("thick")).length).toBe(4);
    const lay = viewLayout(meter);
    const s1 = lay.terms.find((t) => t.pinId === "S1")!;
    const name = texts(g.prims).find((x) => x.text === "S1")!;
    expect(name.size).toBeLessThan(2);
    // On the right edge: the name left of the box, inside.
    expect(name.at[0]).toBeLessThan(s1.at[0] - 2);
    // Its tag and description stay outside, under the box.
    expect(texts(g.prims).find((x) => x.text === "Energy meter, every side")!.at[1]).toBeGreaterThan(lay.bottom);
  });
  test("KS-01 sheet 3's flow switch and sensor Down: each line up the page below the box, ends against it", () => {
    for (const v of [parts.flowView!, parts.tempView!]) {
      expect(textDown(v)).toBe(true);
      const lay = viewLayout(v);
      const ts = texts(geo(p, v).prims).filter((x) => x.role === "tag" || x.text === v.params.pdesc);
      expect(ts.length).toBe(2);
      for (const x of ts) {
        expect([x.vertical, x.anchor]).toEqual([true, "end"]);
        expect(x.at[1]).toBeGreaterThan(lay.bottom);
        expect(x.at[1]).toBeLessThan(lay.bottom + 1.5);
      }
      // Side by side.
      expect(ts[0]!.at[0]).not.toBe(ts[1]!.at[0]);
    }
  });
  test("Down isn't drawn where the view has terminals on its bottom edge", () => {
    const q = parseProject(JSON.parse(JSON.stringify(p)));
    const meter = q.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "plant-view" && e.params.pdesc === "Energy meter, every side")!;
    const pg = q.pages.find((x) => x.elements.includes(meter))!.id;
    updateElement(q, pg, meter.id, { params: { ptext: "down" } });
    expect(textDown(meter)).toBe(false);
  });
});
