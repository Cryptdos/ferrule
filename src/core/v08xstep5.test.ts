/**
 * v0.8.x step 5: text on the sheet. A part's label at 1.8 mm under its tag
 * (E41).
 */
import { describe, expect, test } from "bun:test";
import { textUnits } from "./geometry";
import { newProject } from "./model";
import { addElement } from "./ops";
import { localGeometry } from "./symbols";
import { CAP_HEIGHT, textWidth } from "./textwidth";

const TAG = textUnits("tag");
const DETAIL = textUnits("detail");
const texts = (g: ReturnType<typeof localGeometry>) => g.prims.flatMap((x) => (x.t === "text" && x.text ? [x] : []));

function geo(symbol: string, params: Record<string, string | number | boolean> = {}, label = "PANEL LIVE", xref?: string) {
  const p = newProject("t");
  const el = addElement(p, p.pages[0]!.id, symbol, [40, 40], { label, params });
  return { el, g: localGeometry(el, { tag: "P1-1", label, ...(xref ? { xref } : {}) }) };
}

describe("v0.8 E41: a part's label prints at 1.8 mm under its tag, both right-justified", () => {
  // A coil's tag is in its box now (v0.8 E136): tested in v08x7step4.
  for (const symbol of ["lamp", "contact", "pushbutton", "selector", "isolator", "fuse", "motor", "transformer"]) {
    test(`${symbol}: the tag 2.5 mm, the label 1.8 mm, both ending at one x, the label closed up`, () => {
      const { g } = geo(symbol);
      const tag = texts(g).find((x) => x.role === "tag")!;
      const label = texts(g).find((x) => x.role === "label")!;
      expect(tag.size).toBe(TAG);
      expect(label.size).toBe(DETAIL);
      expect(label.anchor).toBe("end");
      expect(tag.anchor).toBe("end");
      expect(label.at[0]).toBe(tag.at[0]);
      // With no cross-reference, the label's top sits as far under the tag as a 2.5 mm label's did.
      const gap = label.at[1] - DETAIL * CAP_HEIGHT - tag.at[1];
      expect(gap).toBeCloseTo(3.0 - 1.25 - TAG * CAP_HEIGHT - 0.5, 6);
    });
  }

  test("a timer coil's label the same, under its function", () => {
    const { g } = geo("coil", { type: "timer", timer: "TON", time: "5s" });
    expect(texts(g).find((x) => x.role === "label")!.size).toBe(DETAIL);
  });

  test("a wrapped label wraps at the smaller size", () => {
    const p = newProject("t");
    const el = addElement(p, p.pages[0]!.id, "lamp", [40, 40], { label: "CONTROL CIRCUIT HEALTHY", params: { labelWidth: 8 } });
    const lines = texts(localGeometry(el, { tag: "P1-1", label: el.label })).filter((x) => x.role === "label");
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.every((x) => x.size === DETAIL)).toBe(true);
    expect(lines[1]!.at[1] - lines[0]!.at[1]).toBeCloseTo(DETAIL * 1.25, 6);
  });

  test("the earth block: its label 1.8 mm under its tag, closed up; the cable screen's label 1.8 mm, its cable under it", () => {
    const { g } = geo("connector-block", { terminals: 6 }, "EARTH");
    const tag = texts(g).find((x) => x.role === "tag")!;
    const label = texts(g).find((x) => x.role === "label")!;
    expect([tag.size, label.size]).toEqual([TAG, DETAIL]);
    expect(label.at[1] - tag.at[1]).toBeCloseTo(TAG * 1.25 - (TAG - DETAIL) * CAP_HEIGHT, 6);
    const s = geo("screen", { cable: "CY 2x1.0" }, "SCREEN");
    const sl = texts(s.g).find((x) => x.role === "label")!;
    const note = texts(s.g).find((x) => x.text === "CY 2x1.0")!;
    expect(sl.size).toBe(DETAIL);
    expect(note.at[1] - sl.at[1]).toBeCloseTo(DETAIL * 1.25, 6);
  });

  test("left as it is: a socket outlet's label, centred under it at 2.5 mm", () => {
    expect(texts(geo("socket").g).find((x) => x.role === "label")!.size).toBe(TAG);
  });
});

describe("v0.8 E44: a lamp's test terminal is on its right", () => {
  test("LT 2 units right of +V, entering the bulb from the right; the tag and label where a plain lamp has them; +V's name clear of LT's line", () => {
    const withLt = geo("lamp", { testPin: true });
    const plain = geo("lamp");
    const lt = withLt.g.terminals.find((t) => t.name === "LT")!;
    expect(lt.at).toEqual([2, -2]); // in line with +V, 2 units up (v0.8 E95)
    expect(lt.dir).toBe("up");
    const ltName = texts(withLt.g).find((x) => x.text === "LT")!;
    expect(ltName.anchor).toBe("start");
    expect(ltName.at[0]).toBeGreaterThan(2);
    const pos = (g: typeof plain.g) => texts(g).filter((x) => x.role === "tag" || x.role === "label").map((x) => [x.at[0], x.at[1]]);
    expect(pos(withLt.g)).toEqual(pos(plain.g));
    // +V's name, from 0.45, ends before LT's line at 2.
    const pv = texts(withLt.g).find((x) => x.text === "+V")!;
    expect(pv.at[0] + textWidth("+V", pv.size)).toBeLessThan(2);
    expect(withLt.g.body.x).toBe(plain.g.body.x);
  });
});

describe("v0.8 E39: a block's or rail's name at its left end, the conductor's name in brackets then the number", () => {
  test("a stack of rails with names of different lengths: the numbers in a column against the rails' left ends", async () => {
    const { controlBusbars } = await import("./testing");
    const { elementTexts } = await import("./tags");
    const { textWidth: tw } = await import("./textwidth");
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const rails = Object.values(controlBusbars(p, pg));
    const ends = rails.map((r) => {
      const left = texts(localGeometry(r, elementTexts(r, p))).filter((x) => x.endName === "left");
      const num = left[left.length - 1]!;
      return { first: left[0]!.text, numEnd: num.at[0] + tw(num.text, num.size) };
    });
    for (const e of ends) expect(e.first).toMatch(/^\(.+\)$/);
    // Every number ends the same distance from its rail's left end.
    for (const e of ends) expect(e.numEnd).toBeCloseTo(-0.8, 6);
  });

  test("a block with a tag: the tag, then (L), then the number; the right end stays number first; a dragged end keeps its order", async () => {
    const { conductor } = await import("./testing");
    const { elementTexts } = await import("./tags");
    const { updateElement } = await import("./ops");
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const d = conductor(p, "Mains", "line");
    const blk = addElement(p, pg, "busbar", [20, 20], { params: { dist: d.id, bothEnds: true } });
    updateElement(p, pg, blk.id, { nameAt: { end: "left", at: [-1, 2] } });
    const g = texts(localGeometry(blk, elementTexts(blk, p)));
    const tag = g.find((x) => x.role === "tag")!;
    const left = g.filter((x) => x.endName === "left");
    const right = g.filter((x) => x.endName === "right");
    expect(left.map((x) => x.text)).toEqual([`(${d.name})`, String(d.tag)]);
    expect(right.map((x) => x.text)).toEqual([String(d.tag), `(${d.name})`]);
    expect(left[0]!.at[0]).toBeLessThan(left[1]!.at[0]);
    expect(tag.at[0]).toBeLessThan(left[0]!.at[0] + 1);
  });
});
