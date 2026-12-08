/** v0.8.x8 step 8a: CP-01's Modbus bus out once, device to device in the field, and back to the panel to end (E205). */
import { describe, expect, test } from "bun:test";
import { partnerOf } from "../core/xref";
import { buildCp01 } from "./cp01";
import type { Element, Page } from "../core/model";

const { project: p } = buildCp01(null);
const titled = (re: RegExp) => p.pages.find((pg) => re.test(pg.title) || p.plant.some((it) => pg.title.includes(`{plant:${it.id}.`) && re.test(it.tag)))!;
const view = (pg: Page, tag: string) => pg.elements.find((e) => e.symbol === "plant-view" && p.plant.find((x) => x.id === e.params.plant)?.tag === tag)!;
/** What a plant view's pin is wired to on its sheet: each other end's symbol. */
const ends = (pg: Page, v: Element, pin: string) =>
  pg.segments.flatMap((s) => (s.from[0] === v.id && s.from[1] === pin ? [s.to] : s.to[0] === v.id && s.to[1] === pin ? [s.from] : [])).map(([id]) => pg.elements.find((e) => e.id === id)!);

describe("E205: CP-01's fans' bus", () => {
  const sf = titled(/AHU-01-SF$/);
  const ef = titled(/AHU-01-EF$/);
  const tw = titled(/AHU-01-TW$/);
  test("out once from the controller, through three terminals to the supply fan", () => {
    const v = view(sf, "AHU-01-SF");
    for (const pin of ["5", "6", "7"]) {
      const on = ends(sf, v, pin).map((e) => e.symbol).sort();
      // Its terminal from the controller, and the link end on to the extract fan.
      expect(on).toEqual(["link", "terminal"]);
    }
  });
  test("fan to fan in the field: the extract fan has no terminals for it, only link ends in and on", () => {
    const v = view(ef, "AHU-01-EF");
    for (const pin of ["5", "6", "7"]) {
      const on = ends(ef, v, pin);
      expect(on.map((e) => e.symbol)).toEqual(["link", "link"]);
      // Below the boundary: field link ends.
      expect(on.every((e) => e.pos[1] > ef.boundaryY!)).toBe(true);
      // One from the supply fan's sheet, one to the wheel's.
      const to = on.map((e) => p.pages.find((pg) => pg.elements.some((x) => x.id === partnerOf(p, e)?.el.id))!.id);
      expect(new Set(to)).toEqual(new Set([sf.id, tw.id]));
    }
  });
  test("back from the wheel through three terminals of its own, nothing else on them: the end of the line", () => {
    const v = view(tw, "AHU-01-TW");
    for (const pin of ["7", "8", "9"]) {
      const on = ends(tw, v, pin);
      expect(on.map((e) => e.symbol).sort()).toEqual(["link", "terminal"]);
      const t = on.find((e) => e.symbol === "terminal")!;
      // Its panel side has nothing on it.
      expect(tw.segments.filter((s) => (s.from[0] === t.id && s.from[1] === "1") || (s.to[0] === t.id && s.to[1] === "1"))).toEqual([]);
    }
    expect(tw.elements.some((e) => e.symbol === "text" && /END OF LINE/.test(e.label))).toBe(true);
  });
});
