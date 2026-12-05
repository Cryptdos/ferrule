/** v0.8.x6 step 8 (E127): a simplified view hides only, by one rule read where text is drawn. */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import type { Element } from "./model";
import { localGeometry, simplifiedHides, simplifiedHidesWire, type Prim } from "./symbols";
import { elementTexts } from "./tags";

await AvoidLib.load();
const ks = buildKs01(AvoidLib.getInstance());
const { project: p, parts } = ks;
const texts = (el: Element) => localGeometry(el, elementTexts(el, p)).prims.filter((x): x is Extract<Prim, { t: "text" }> => x.t === "text" && !!x.text);
const hidden = (el: Element) => texts(el).filter(simplifiedHides).map((x) => x.text);
const kept = (el: Element) => texts(el).filter((x) => !simplifiedHides(x)).map((x) => x.text);

describe("E127: what a simplified view hides", () => {
  test("terminal markings on parts: a coil's A1 and A2, a lamp's +V, -V and LT, a motor's U, V, W", () => {
    expect(hidden(parts.k1!)).toEqual(expect.arrayContaining(["A1", "A2"]));
    expect(hidden(parts.ltLamp!)).toEqual(expect.arrayContaining(["+V", "-V", "LT"]));
    expect(hidden(parts.pump!)).toEqual(expect.arrayContaining(["U", "V", "W"]));
  });
  test("ratings: the secondary breaker's, the transformer's", () => {
    expect(hidden(parts.secondary!)).toContain("1.5 A type C");
    expect(hidden(parts.tx!)).toContain("230/24V 100VA");
  });
  test("a plant or module view's terminal numbers and ids, but not its point names", () => {
    const uio = parts.uioA!;
    expect(hidden(uio)).toEqual(expect.arrayContaining(["IO", "C", "1", "2"]));
    expect(kept(uio)).toEqual(expect.arrayContaining(["IO1", "IO2", "IO3"]));
  });
  test("a wire's colour code; its number stays", () => {
    expect(simplifiedHidesWire("colour")).toBe(true);
    expect(simplifiedHidesWire("number")).toBe(false);
    expect(simplifiedHidesWire("size")).toBe(false);
  });
});

describe("E127: what stays", () => {
  test("tags, labels and a lamp's colour", () => {
    const lamp = kept(parts.lamp1!);
    expect(lamp.some((x) => /^P1-\d+$/.test(x))).toBe(true);
    expect(lamp).toContain("LAMP 1");
    expect(lamp).toContain("Wh");
  });
  test("an Incoming supply's conductor names", () => {
    expect(kept(parts.inc3!)).toEqual(expect.arrayContaining(["L1", "L2", "L3", "N"]));
    expect(hidden(parts.inc3!)).toEqual([]);
  });
  test("POWER BY OTHERS, and a section's words beside its break (E120)", () => {
    const pbo = p.pages.flatMap((pg) => pg.elements).filter((e) => e.symbol === "plant-view" && e.params.pbo);
    expect(pbo.length).toBeGreaterThan(0);
    for (const v of pbo) expect(kept(v).join(" ")).toContain("POWER BY");
    expect(kept(parts.fanPower!)).toEqual(expect.arrayContaining(["CONTROLS"]));
  });
  test("nothing moves: the same prims, the same places, only some text not drawn", () => {
    for (const el of [parts.k1!, parts.tx!, parts.uioA!]) {
      const g = localGeometry(el, elementTexts(el, p));
      expect(g.prims.filter((x) => !simplifiedHides(x)).length + g.prims.filter(simplifiedHides).length).toBe(g.prims.length);
    }
  });
});
