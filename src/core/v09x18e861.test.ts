/**
 * v0.9 E861: a link arrow's text on end, as a plant view's *Down* is: *Text*, *Level* or *On end*, reading up the page past
 * the arrow's tip, for one or as many as are picked.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import type { Element, Project } from "./model";
import { setRotation, updateElement } from "./ops";
import { arrowOnEnd, localGeometry, textBounds, type Prim } from "./symbols";
import { setColumn, tableCell } from "./tablegrid";
import { elementTexts } from "./tags";

type Text = Extract<Prim, { t: "text" }>;
const sheetOf = (p: Project, el: Element) => p.pages.find((pg) => pg.elements.includes(el))!;
/** An arrow's own words as they're printed, from where its wire ends. */
const words = (p: Project, el: Element): Text[] => {
  const t = elementTexts(el, p);
  const said = `${t.label || t.own} ${t.xref}`.trim();
  return localGeometry(el, t).prims.filter((q): q is Text => q.t === "text" && !!q.text && said.includes(q.text));
};
const turned = (p: Project, el: Element, way: "level" | "down", rest: Parameters<typeof updateElement>[3] = {}) =>
  updateElement(p, sheetOf(p, el).id, el.id, { ...rest, params: { ptext: way === "down" ? "down" : "", ...rest.params } });

describe("v0.9 E861: a link arrow's text on end", () => {
  test("past its tip, reading up the page, whichever way it points", () => {
    const { project: p, parts } = buildKs01(null);
    const el = parts.arrowLamp!;
    for (const [rot, side] of [[0, "below"], [180, "above"], [90, "left"], [270, "right"]] as const) {
      setRotation(p, sheetOf(p, el).id, [el.id], rot);
      turned(p, el, "level");
      expect(words(p, el).map((t) => !!t.vertical)).toEqual([false]);
      turned(p, el, "down");
      expect(arrowOnEnd(el)).toBe(true);
      const [t, ...more] = words(p, el);
      expect(more).toEqual([]);
      expect(t!.vertical).toBe(true);
      const b = textBounds(t!);
      expect(b.h).toBeGreaterThan(b.w);
      // In line with an upright end, clear of its head; beside a level one, past it.
      if (side === "below") expect([b.y > 0.6, Math.abs(b.x + b.w / 2) < 0.3]).toEqual([true, true]);
      if (side === "above") expect([b.y + b.h < -0.6, Math.abs(b.x + b.w / 2) < 0.3]).toEqual([true, true]);
      if (side === "left") expect([b.x + b.w < -0.6, b.y < 0 && b.y + b.h > 0]).toEqual([true, true]);
      if (side === "right") expect([b.x > 0.6, b.y < 0 && b.y + b.h > 0]).toEqual([true, true]);
    }
  });

  test("on two lines side by side, the first left; its wire's own label, where the end carries it, left of them both", () => {
    const { project: p, parts } = buildKs01(null);
    const el = parts.arrowLamp!;
    turned(p, el, "down", { params: { labelWidth: 3 } });
    const two = words(p, el);
    expect(two.length).toBeGreaterThan(1);
    const xs = two.map((t) => textBounds(t).x);
    expect([...xs].sort((a, b) => a - b)).toEqual(xs);
    // Side by side, none over another.
    for (let i = 1; i < two.length; i++) expect(textBounds(two[i]!).x).toBeGreaterThan(textBounds(two[i - 1]!).x + textBounds(two[i - 1]!).w - 0.05);
    const t = { ...elementTexts(el, p), wireLabel: { number: "47-18", colour: "", size: "", cable: "" } };
    const all = localGeometry(el, t as never).prims.filter((q): q is Text => q.t === "text" && !!q.text);
    const number = textBounds(all.find((q) => q.text === "47-18")!);
    for (const w of all.filter((q) => q.text !== "47-18")) expect(textBounds(w).x).toBeGreaterThan(number.x + number.w - 0.05);
  });

  test("dragged clear, then turned: it keeps the place it was dragged to, from where it stands now", () => {
    const { project: p, parts } = buildKs01(null);
    const el = parts.arrowDragged!;
    const at = (x: Element) => textBounds(words(p, x)[0]!);
    const dragged = at(el);
    turned(p, el, "down", { labelAt: [0, 0] });
    const own = at(el);
    expect([dragged.x - own.x, dragged.y - own.y].map((v) => Math.round(v * 10) / 10)).toEqual([2.5, 2]);
  });

  test("in Table a column like any other: Level or On end, set down as many as are picked; a plant view's is its own", () => {
    const { project: p, parts } = buildKs01(null);
    const pg = p.pages.find((x) => x.title === "Link arrows")!;
    const t = (el: Element) => ({ kind: "el" as const, page: pg, el });
    expect(tableCell(p, t(parts.arrowLamp!), "ptext")).toMatchObject({ text: "Level", value: "level" });
    expect(tableCell(p, t(parts.arrowLevel!), "ptext")).toMatchObject({ text: "On end", value: "down" });
    const both = [parts.arrowLamp!, parts.arrowEarth!];
    setColumn(p, both.map(t), "ptext", "down");
    expect(both.map(arrowOnEnd)).toEqual([true, true]);
    setColumn(p, both.map(t), "ptext", "level");
    expect(both.map(arrowOnEnd)).toEqual([false, false]);
    expect(both.map((e) => e.params.ptext ?? "")).toEqual(["", ""]);
    // A lamp has none.
    const lamp = pg.elements.find((e) => e.symbol === "lamp")!;
    expect(tableCell(p, t(lamp), "ptext")).toMatchObject({ dead: true });
  });

  test("in Properties it's in Look, one or as many as are picked, as a plant's is", () => {
    const src = readFileSync(new URL("../web/components/Props.svelte", import.meta.url), "utf8");
    expect(src).toContain('if (list.every((e) => e.symbol === "link")) {');
    expect(src).toContain('chooserFor([opt("level", "Level"), opt("down", "On end")])');
  });
});
