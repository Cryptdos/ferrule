import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { newProject } from "./model";
import { addElement, updateElement } from "./ops";
import { localGeometry, textBounds } from "./symbols";
import { elementTexts } from "./tags";
import { textWidth } from "./textwidth";

// v0.9 E607 (ruled 29 Dec 2026, 01:17, as drafted): a part's rating starts under its tag at its left, ending against the
// part as its tag and label do (DR-16), under its label where it has one: an isolator or MCB, an overload and a fuse.
// Where it started, 1.2 units right of its last pole, it landed on the wire drawn the next pole pitch along.
const words = (el: Parameters<typeof localGeometry>[0], p: Parameters<typeof elementTexts>[1]) => {
  const g = localGeometry(el, elementTexts(el, p));
  const text = (pred: (q: Extract<(typeof g.prims)[number], { t: "text" }>) => boolean) => g.prims.find((q) => q.t === "text" && !!q.text && pred(q)) as Extract<(typeof g.prims)[number], { t: "text" }> | undefined;
  return { rating: text((q) => !!q.rating), tag: text((q) => q.role === "tag"), label: text((q) => q.role === "label") };
};

describe("v0.9 E607: a rating under its tag", () => {
  test("fail first: an MCB's rating ends where its tag ends, under its label, clear of its poles", () => {
    const p = newProject("T");
    const pg = p.pages[0]!.id;
    const f = addElement(p, pg, "isolator", [40, 20], { label: "LIGHTS", params: { function: "breaker", poles: 1, rating: "B6A" } });
    const w = words(f, p);
    const end = w.rating!.at[0] + textWidth(w.rating!.text, w.rating!.size);
    expect(end).toBeCloseTo(w.tag!.at[0], 6);
    expect(w.rating!.at[1]).toBeGreaterThan(w.label!.at[1]);
    // Left of the part, nowhere near its pole (at x 0) or the next pole pitch along.
    expect(end).toBeLessThan(0);
  });
  test("with no label, under its tag; a three-pole isolator, an overload and a fuse the same", () => {
    const p = newProject("T");
    const pg = p.pages[0]!.id;
    const cases = [
      addElement(p, pg, "isolator", [20, 20], { params: { function: "isolator", poles: 3, rating: "20 A" } }),
      addElement(p, pg, "isolator", [60, 20], { params: { function: "overload", poles: 3, rating: "2.5 to 4 A" } }),
      addElement(p, pg, "fuse", [100, 20], { params: { rating: "2A" } }),
    ];
    for (const el of cases) {
      const w = words(el, p);
      expect(w.label).toBeUndefined();
      expect(w.rating!.at[0] + textWidth(w.rating!.text, w.rating!.size)).toBeCloseTo(w.tag!.at[0], 6);
      expect(w.rating!.at[1]).toBeGreaterThan(w.tag!.at[1]);
      expect(textBounds(w.rating!).x + textBounds(w.rating!).w).toBeLessThanOrEqual(0);
    }
  });
  test("a rating dragged before stays where it was dragged: KS-01's F7-7", () => {
    const { project, parts } = buildKs01(null);
    const fuse = parts.fuse!;
    expect(fuse.ratingAt).toEqual([0, 3]);
    // Where it was dragged from: right of the fuse, as before (1 unit right of its pole, 0.45 down), 3 units lower.
    expect(words(fuse, project).rating!.at).toEqual([1, 3.45]);
  });
  test("dragged again and put back, it goes under its tag", () => {
    const p = newProject("T");
    const pg = p.pages[0]!.id;
    const f = addElement(p, pg, "isolator", [40, 20], { params: { function: "breaker", poles: 2, rating: "C10A" } });
    const home = words(f, p).rating!.at;
    updateElement(p, pg, f.id, { ratingAt: [4, 1] });
    expect(words(f, p).rating!.at).not.toEqual(home);
    updateElement(p, pg, f.id, { ratingAt: null });
    expect(words(f, p).rating!.at).toEqual(home);
  });
  test("KS-01's MCBs, isolators and fuses: each rating under its tag, ending where it ends", () => {
    const { project } = buildKs01(null);
    let n = 0;
    for (const pg of project.pages)
      for (const el of pg.elements) {
        if ((el.symbol !== "isolator" && el.symbol !== "fuse") || (el.ratingAt && (el.ratingAt[0] || el.ratingAt[1]))) continue;
        const w = words(el, project);
        if (!w.rating) continue;
        n++;
        expect(w.rating.at[0] + textWidth(w.rating.text, w.rating.size)).toBeCloseTo(w.tag!.at[0], 6);
      }
    expect(n).toBeGreaterThan(10);
  });
});
