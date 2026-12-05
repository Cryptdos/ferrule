/** v0.8.x7 step 1: the Streamlined view (E128 to E130). */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import type { Element } from "./model";
import { localGeometry, streamlinedHides, streamlinedHidesWire, type Prim } from "./symbols";
import { elementTexts } from "./tags";

await AvoidLib.load();
const { project: p, parts } = buildKs01(AvoidLib.getInstance());
const texts = (el: Element) => localGeometry(el, elementTexts(el, p)).prims.filter((x): x is Extract<Prim, { t: "text" }> => x.t === "text" && !!x.text);
const hidden = (el: Element) => texts(el).filter(streamlinedHides).map((x) => x.text);
const kept = (el: Element) => texts(el).filter((x) => !streamlinedHides(x)).map((x) => x.text);
const tagOf = (el: Element) => elementTexts(el, p).tag;

describe("E128: a plant's and module's terminals, and a lamp's LT, stay", () => {
  test("the supply fan's Power cells: its numbers and ids", () => {
    expect(kept(parts.fanPower!)).toEqual(expect.arrayContaining(["5", "6", "7", "8", "U", "V", "W", "PE"]));
  });
  test("the UIO's numbers and ids", () => {
    expect(hidden(parts.uioA!).filter((x) => /^\d+$|^IO$|^C$/.test(x))).toEqual([]);
  });
  test("a lamp's LT stays; +V and -V go", () => {
    expect(kept(parts.ltLamp!)).toContain("LT");
    expect(hidden(parts.ltLamp!)).toEqual(expect.arrayContaining(["+V", "-V"]));
  });
});

describe("E129: only coils and the contacts they work keep their tags", () => {
  test("a coil keeps its tag", () => {
    expect(kept(parts.k1!)).toContain(tagOf(parts.k1!));
    expect(kept(parts.runCoil!)).toContain(tagOf(parts.runCoil!));
  });
  test("a contactor's poles, worked by RUN, keep theirs", () => {
    expect(kept(parts.pumpContactor!)).toContain(tagOf(parts.pumpContactor!));
  });
  test("a lamp, a breaker, a transformer, a motor and a plant view lose theirs; their names stay", () => {
    for (const el of [parts.lamp1!, parts.incomer!, parts.tx2!, parts.pump!, parts.fanPower!]) {
      expect(hidden(el)).toContain(tagOf(el));
      expect(kept(el)).not.toContain(tagOf(el));
    }
    expect(kept(parts.lamp1!)).toContain("LAMP 1");
    expect(kept(parts.fanPower!)).toContain("Supply fan");
  });
  test("a part with no label loses its tag too: T1-16, and a lamp with its label taken away", () => {
    expect(hidden(parts.tx!)).toContain(tagOf(parts.tx!));
    const bare = { ...parts.lamp1!, label: "" };
    expect(hidden(bare)).toContain(tagOf(bare));
  });
  test("a terminal keeps its tag: its number in the block, what's wired", () => {
    const tm = p.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "terminal")!;
    expect(kept(tm)).toContain(tagOf(tm));
  });
  test("a module view's title row stays: it's its name", () => {
    expect(hidden(parts.uioA!).filter((x) => x.includes(tagOf(parts.uioA!)))).toEqual([]);
  });
  test("it hides only: the tag's text is drawn as before when not streamlined", () => {
    const g = localGeometry(parts.lamp1!, elementTexts(parts.lamp1!, p));
    const plain = localGeometry(parts.lamp1!, tagOf(parts.lamp1!));
    expect(g.prims.map((x) => (x.t === "text" ? [x.text, x.at] : x.t))).toEqual(plain.prims.map((x) => (x.t === "text" ? [x.text, x.at] : x.t)));
  });
});

describe("E130: a drop onto a rail or block prints no number", () => {
  test("its number goes on a leg with an end on a busbar; elsewhere it stays", () => {
    expect(streamlinedHidesWire("number", true)).toBe(true);
    expect(streamlinedHidesWire("number", false)).toBe(false);
  });
});
