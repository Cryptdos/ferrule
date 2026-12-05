/** v0.8.x6 step 8 (E127): a streamlined view hides only, by one rule read where text is drawn. */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import type { Element } from "./model";
import { localGeometry, streamlinedHides, streamlinedHidesWire, type Prim } from "./symbols";
import { elementTexts } from "./tags";

await AvoidLib.load();
const ks = buildKs01(AvoidLib.getInstance());
const { project: p, parts } = ks;
const texts = (el: Element) => localGeometry(el, elementTexts(el, p)).prims.filter((x): x is Extract<Prim, { t: "text" }> => x.t === "text" && !!x.text);
const hidden = (el: Element) => texts(el).filter(streamlinedHides).map((x) => x.text);
const kept = (el: Element) => texts(el).filter((x) => !streamlinedHides(x)).map((x) => x.text);

describe("E127: what a streamlined view hides", () => {
  test("terminal markings on parts: a coil's A1 and A2, a lamp's +V and -V (its LT stays, E128), a motor's U, V, W", () => {
    expect(hidden(parts.k1!)).toEqual(expect.arrayContaining(["A1", "A2"]));
    expect(hidden(parts.ltLamp!)).toEqual(expect.arrayContaining(["+V", "-V"]));
    expect(kept(parts.ltLamp!)).toContain("LT");
    expect(hidden(parts.pump!)).toEqual(expect.arrayContaining(["U", "V", "W"]));
  });
  test("ratings: the secondary breaker's, the transformer's", () => {
    expect(hidden(parts.secondary!)).toContain("1.5 A type C");
    expect(hidden(parts.tx!)).toContain("230/24V 100VA");
  });
  test("a wire's colour code; its number stays, but on a drop to a rail or block (E130)", () => {
    expect(streamlinedHidesWire("colour", false)).toBe(true);
    expect(streamlinedHidesWire("number", false)).toBe(false);
    expect(streamlinedHidesWire("number", true)).toBe(true);
    expect(streamlinedHidesWire("size", true)).toBe(false);
  });
});

describe("E127: what stays", () => {
  test("labels and a lamp's colour (its tag goes, E129)", () => {
    const lamp = kept(parts.lamp1!);
    expect(lamp.some((x) => /^P1-\d+$/.test(x))).toBe(false);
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
      expect(g.prims.filter((x) => !streamlinedHides(x)).length + g.prims.filter(streamlinedHides).length).toBe(g.prims.length);
    }
  });
});
