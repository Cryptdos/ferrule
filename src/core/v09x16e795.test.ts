/** E795 (ruled 30 Dec 2026, 19:20): the words beside a break read up the page, so the next plant can stand close; more than one point in a place is *OTHERS*. */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addPage, addPlant, placePlantView, setQuickEntry } from "./ops";
import { localGeometry, textBounds } from "./symbols";
import { elementTexts } from "./tags";

const words = (p: ReturnType<typeof newProject>, el: Parameters<typeof elementTexts>[0]) => localGeometry(el, elementTexts(el, p)).prims.flatMap((x) => (x.t === "text" && x.breakWords ? [x] : []));

describe("E795: a break's words, up the page", () => {
  test("two points elsewhere are OTHERS, one is named; each takes one line's width, within the box's height", () => {
    const p = newProject("t");
    const [a, b] = [p.pages[0]!, addPage(p)];
    const f = addPlant(p, "EF-01", "Extract fan");
    setQuickEntry(p, f.id, "enable: 1 2 | test: 3 4 | fault: 5 6");
    const fault = placePlantView(p, a.id, f.id, [20, 40], undefined, [f.points![2]!.name]);
    const rest = placePlantView(p, b.id, f.id, [40, 40]);
    const w = words(p, fault);
    expect(w.map((x) => x.text).join(" ")).toMatch(/^OTHERS ON 2-\d+$/);
    expect(words(p, rest).map((x) => x.text).join(" ")).toMatch(/^FAULT ON 1-\d+$/);
    expect(w).toHaveLength(1);
    const g = localGeometry(fault, elementTexts(fault, p));
    for (const x of w) {
      const r = textBounds(x);
      expect(x.vertical).toBe(true);
      expect(r.w).toBeLessThan(1.5);
      expect(r.x).toBeGreaterThan(g.body.x + g.body.w - 0.01);
      expect(r.y).toBeGreaterThan(g.body.y - 0.8);
      expect(r.y + r.h).toBeLessThan(g.body.y + g.body.h + 0.8);
    }
  });
  test("a name longer than the box is high is OTHER", () => {
    const p = newProject("t");
    const [a, b] = [p.pages[0]!, addPage(p)];
    const f = addPlant(p, "EF-01", "Extract fan");
    setQuickEntry(p, f.id, "enable: 1 2 | thermal overload and airflow proven: 3 4");
    const one = placePlantView(p, a.id, f.id, [20, 40], undefined, [f.points![0]!.name]);
    placePlantView(p, b.id, f.id, [40, 40]);
    expect(words(p, one).map((x) => x.text).join(" ")).toMatch(/^OTHER ON 2-\d+$/);
  });
});
