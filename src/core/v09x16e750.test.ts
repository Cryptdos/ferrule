/** E750: a wire lands on a rail where it's put, not always straight under its other end. */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addElement, addPlant, keepLanding, moveElements, placePlantView, resetRoute, setQuickEntry, setTapRoute, wire } from "./ops";
import { slideRailTaps } from "./routing";
import { dragTapLeg } from "./wires";
import { parseProject } from "./validate";

function sheet() {
  const p = newProject("t");
  const pg = p.pages[0]!;
  const rail = addElement(p, pg.id, "rail", [4, 50], { params: { length: 60 } });
  const it = addPlant(p, "M-01", "");
  setQuickEntry(p, it.id, "a: 1 2");
  const v = placePlantView(p, pg.id, it.id, [20, 20]);
  v.params.termsOn = "bottom"; v.params.side = "bottom";
  return { p, pg, rail, v };
}
describe("E750: where a wire lands on a rail", () => {
  test("drawn a few units along it stays there, and goes with its other end as far along; within one it's straight", () => {
    const { p, pg, rail } = sheet();
    const t = addElement(p, pg.id, "terminal", [20, 30], {});
    const s = wire(p, pg.id, { terminal: [t.id, "2"] }, { terminal: [rail.id, "19"] });
    keepLanding(p, pg.id, s.id);
    expect(s.tapBy).toBe(3);
    slideRailTaps(pg);
    expect(s.to[1]).toBe("19");
    moveElements(p, pg.id, [t.id], [5, 0]);
    slideRailTaps(pg);
    expect(s.to[1]).toBe("24");
    const q = parseProject(JSON.parse(JSON.stringify(p)));
    expect(q.pages[0]!.segments[0]!.tapBy).toBe(3);
    resetRoute(p, pg.id, [s.id]);
    slideRailTaps(pg);
    expect(s.to[1]).toBe("21");
    s.to[1] = "22";
    keepLanding(p, pg.id, s.id);
    expect(s.tapBy).toBeUndefined();
  });
  test("one drawn by a script is straight, as it was", () => {
    const { p, pg, rail } = sheet();
    const t = addElement(p, pg.id, "terminal", [20, 30], {});
    const s = wire(p, pg.id, { terminal: [t.id, "2"] }, { terminal: [rail.id, "0"] });
    slideRailTaps(pg);
    expect(s.to[1]).toBe("16");
  });
  test("its leg dragged sideways takes its landing with it, jogging by its other end", () => {
    expect(dragTapLeg([[20, 31], [20, 50]], true, [3, 0])).toEqual([[20, 31], [20, 33], [23, 33], [23, 50]]);
    expect(dragTapLeg([[20, 31], [20, 33], [23, 33], [23, 50]], true, [-1, 4])).toEqual([[20, 31], [20, 33], [22, 33], [22, 50]]);
    expect(dragTapLeg([[20, 50], [20, 31]], false, [3, 0])).toEqual([[23, 50], [23, 33], [20, 33], [20, 31]]);
    const { p, pg, rail } = sheet();
    const t = addElement(p, pg.id, "terminal", [20, 30], {});
    const s = wire(p, pg.id, { terminal: [t.id, "2"] }, { terminal: [rail.id, "16"] });
    const [a, b] = [s.from, s.to];
    void a; void b;
    slideRailTaps(pg);
    const y = 31;
    setTapRoute(p, pg.id, s.id, dragTapLeg([[20, y], [20, 50]], true, [4, 0]));
    expect(s.to[1]).toBe("20");
    expect(s.route).toBe("manual");
    expect(() => setTapRoute(p, pg.id, s.id, dragTapLeg([[20, y], [20, 50]], true, [90, 0]))).toThrow("past the end of its rail");
  });
});
