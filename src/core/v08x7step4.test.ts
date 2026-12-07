/** v0.8.x7 steps 4 to 7: rails in colour (E132, E133), colour print (E131), Go to device (E134), a transformer's rating (E135), the coil (E136). */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { UNIT_MM } from "./geometry";
import { addElement, updateElement } from "./ops";
import { newProject } from "./model";
import { parseProject } from "./validate";
import { inLabelBlock, localGeometry, streamlinedHides, tagBlockRect, type Prim } from "./symbols";
import { elementTexts } from "./tags";
import { transformerRatingText } from "./devices";

await AvoidLib.load();
const { project: p, parts } = buildKs01(AvoidLib.getInstance());
type T = Extract<Prim, { t: "text" }>;
const texts = (el: Parameters<typeof elementTexts>[0]) => localGeometry(el, elementTexts(el, p)).prims.filter((x): x is T => x.t === "text" && !!x.text);

describe("E132: a rail's name prints its colour", () => {
  const rails = p.pages.flatMap((pg) => pg.elements).filter((e) => e.symbol === "rail" && e.params.dist);
  test("a rail on a coloured conductor: its code after its number, hidden when streamlined", () => {
    const coloured = rails.find((r) => elementTexts(r, p).barColour)!;
    expect(coloured).toBeDefined();
    const code = elementTexts(coloured, p).barColour!;
    const t = texts(coloured);
    const c = t.find((x) => x.text === code)!;
    expect(c).toBeDefined();
    expect(streamlinedHides(c)).toBe(true);
    // At the left end: after the number, next to the bar.
    const n = t.find((x) => x.text === elementTexts(coloured, p).barName!.number)!;
    expect(c.at[0]).toBeGreaterThan(n.at[0]);
  });
});

describe("E135: a transformer's rating from its device", () => {
  test("T1-62 reads 400/24V 50VA", () => {
    expect(texts(parts.tx2!).some((x) => x.text === "400/24V 50VA")).toBe(true);
  });
  test("its text: takes/gives and VA; VA alone without volts; nothing without a rating", () => {
    expect(transformerRatingText({ takes: { v: 230 }, gives: { v: 24 }, ratingVa: 100 })).toBe("230/24V 100VA");
    expect(transformerRatingText({ ratingVa: 60 })).toBe("60VA");
    expect(transformerRatingText({})).toBeUndefined();
  });
  test("T1-16, with no rated device, keeps its typed rating", () => {
    expect(texts(parts.tx!).some((x) => x.text === "230/24V 100VA")).toBe(true);
  });
});

describe("E136: the coil, a 2:1 box with its tag inside", () => {
  const pr = newProject("c");
  const pg = pr.pages[0]!.id;
  const k = addElement(pr, pg, "coil", [20, 20], { label: "RUN" });
  const g = () => localGeometry(k, { tag: "K99-99", label: "RUN" });
  test("8.65 by 4.33 mm, 4 units from terminal to terminal", () => {
    expect(g().body.w * UNIT_MM).toBeCloseTo(8.65, 2);
    expect(g().body.h * UNIT_MM).toBeCloseTo(4.33, 2);
    expect(g().terminals.map((t) => t.at[1])).toEqual([-2, 2]);
  });
  test("its tag inside the box, K99-99 fitting; its label to the left", () => {
    const tag = g().prims.find((x): x is T => x.t === "text" && x.text === "K99-99")!;
    const b = g().body;
    const r = tagBlockRect(k, g())!;
    expect(r.x - k.pos[0]).toBeGreaterThan(b.x);
    expect(r.x - k.pos[0] + r.w).toBeLessThan(b.x + b.w);
    expect(tag.ownTag).toBe(true);
    expect(inLabelBlock(tag)).toBe(false);
    const label = g().prims.find((x): x is T => x.t === "text" && x.text === "RUN")!;
    expect(label.at[0]).toBeLessThan(b.x);
  });
  test("the tag drags by itself, kept in the file", () => {
    updateElement(pr, pg, k.id, { tagAt: [5, -3] });
    const tag = g().prims.find((x): x is T => x.t === "text" && x.text === "K99-99")!;
    expect(tag.at[0]).toBeCloseTo(5, 6);
    const label = g().prims.find((x): x is T => x.t === "text" && x.text === "RUN")!;
    expect(label.at[0]).toBeLessThan(g().body.x);
    expect(parseProject(JSON.parse(JSON.stringify(pr))).pages[0]!.elements.find((e) => e.id === k.id)!.tagAt).toEqual([5, -3]);
    updateElement(pr, pg, k.id, { tagAt: null });
    expect(k.tagAt).toBeUndefined();
  });
});
