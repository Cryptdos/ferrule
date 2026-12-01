/** v0.8 round one, step 2: marks and plant views (design-v0.8.md §4). */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addPlant, placePlantView, setGroupSide, setPlantViewTerminals, setViewSide, updateElement } from "./ops";
import { localGeometry, markOutline, markPrims, viewLayout, viewSides } from "./symbols";
import { elementTexts } from "./tags";
import { shownElsewhere } from "./modules";
import { parseProject } from "./validate";
import { addController, addModule } from "./controllers";

const texts = (prims: ReturnType<typeof localGeometry>["prims"]) => prims.flatMap((x) => (x.t === "text" ? [x] : []));

describe("v0.8 E8, E9, E13: every mark has an outline, and the outline is what's backed in white", () => {
  test("each mark's backing is its own outline: a circle, the lozenge, a box", () => {
    const span = (pts: [number, number][]) => [Math.max(...pts.map((q) => q[0])) - Math.min(...pts.map((q) => q[0])), Math.max(...pts.map((q) => q[1])) - Math.min(...pts.map((q) => q[1]))];
    for (const m of ["fan", "pump", "damper", "valve"]) expect(span(markOutline(m, 0, 0)!).map((v) => Math.round(v * 100) / 100)).toEqual([2.2, 2.2]);
    expect(span(markOutline("other", 0, 0, "RH")!).map((v) => Math.round(v * 100) / 100)).toEqual([2.2, 2.2]);
    const loz = span(markOutline("other", 0, 0, "TRH")!);
    expect(loz[1]).toBeCloseTo(2.2, 5);
    expect(loz[0]).toBeGreaterThan(2.2);
    expect(span(markOutline("meter", 0, 0)!)).toEqual([2.8, 1.8]);
    expect(span(markOutline("battery", 0, 0)!)).toEqual([2.2, 2.2]);
    expect(markOutline("other", 0, 0, "")).toBeNull();
  });

  test("on a view the white is the outline, not a box round it, on every edge", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const bat = addPlant(p, "BAT-01", "Battery", ["1", "2"], { mark: "other", markText: "TRH" } as never);
    const v = placePlantView(p, pg, bat.id, [30, 30]);
    v.params.pmark = "other";
    v.params.pmarkt = "TRH";
    for (const t of [0.5, 1.5, 2.5, 3.5]) {
      v.params.markAt = t;
      const lay = viewLayout(v);
      const prims = localGeometry(v, elementTexts(v, p)).prims;
      const back = prims.find((x) => x.t === "poly" && x.bg);
      expect(back && back.t === "poly" ? back.pts.length : 0).toBeGreaterThan(4);
      const ys = back && back.t === "poly" ? back.pts.map((q) => q[1]) : [];
      expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(2.2, 5);
      expect(lay.mark).toBeTruthy();
    }
  });

  test("the battery is in a 2.2 square; the valve in a circle with its bow-tie inside it", () => {
    const bat = markPrims("battery", 0, 0);
    const sq = bat.find((x) => x.t === "poly")!;
    expect(sq.t === "poly" && [Math.min(...sq.pts.map((q) => q[0])), Math.max(...sq.pts.map((q) => q[0]))]).toEqual([-1.1, 1.1]);
    for (const x of bat) if (x.t === "line") for (const q of x.pts) expect(Math.abs(q[0]) <= 1.1 && Math.abs(q[1]) <= 1.1).toBe(true);
    const valve = markPrims("valve", 0, 0);
    expect(valve.some((x) => x.t === "circle" && x.r === 1.1)).toBe(true);
    const tie = valve.find((x) => x.t === "line")!;
    // Its corners clear of the circle.
    if (tie.t === "line") for (const q of tie.pts) expect(Math.hypot(q[0], q[1])).toBeLessThan(1.0);
  });
});

describe("v0.8 E15: a terminal id that fits across is written across", () => {
  test("⊥ and –V across, Y40 up, on one view; the boxes as tall as Y40 needs", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const bat = addPlant(p, "BAT-01", "", ["1", "2", "3"], { pins: { "1": { id: "Y40" }, "2": { id: "⊥" }, "3": { id: "–V" } } });
    const v = placePlantView(p, pg, bat.id, [30, 30]);
    const lay = viewLayout(v);
    expect(lay.idsAcross).toBe(false);
    expect(lay.idH).toBeGreaterThan(2);
    const ts = texts(localGeometry(v, elementTexts(v, p)).prims);
    const vert = (s: string) => !!ts.find((x) => x.text === s)!.vertical;
    expect([vert("Y40"), vert("⊥"), vert("–V")]).toEqual([true, false, false]);
  });

  test("a module view with one-, two- and three-character ids together", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const ctl = addController(p);
    const m = addModule(p, ctl.id, { type: "di", channels: 8 });
    m.pins = { ...(m.pins ?? {}) };
    const [a, b, c] = m.terminals;
    m.pins[a!] = { ...(m.pins[a!] ?? {}), id: "C" };
    m.pins[b!] = { ...(m.pins[b!] ?? {}), id: "DI" };
    m.pins[c!] = { ...(m.pins[c!] ?? {}), id: "RET" };
    const v = placePlantView(p, pg, m.id, [30, 30]);
    const ts = texts(localGeometry(v, elementTexts(v, p)).prims);
    const vert = (s: string) => ts.filter((x) => x.text === s).every((x) => !!x.vertical);
    expect([vert("C"), vert("DI"), vert("RET")]).toEqual([false, false, true]);
  });
});

describe("v0.8 E25: a view's terminals face one side, or two opposite sides", () => {
  test("a group faces the view's side or the one opposite; a side that meets it is refused", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const fan = addPlant(p, "U1", "Fan", ["1", "2", "3", "4"], { pins: { "1": { group: "IN" }, "2": { group: "IN" }, "3": { group: "OUT" }, "4": { group: "OUT" } } });
    const v = placePlantView(p, pg, fan.id, [30, 30]);
    setGroupSide(p, pg, v.id, "OUT", "bottom");
    expect(viewSides(v).groups).toEqual({ OUT: "bottom" });
    expect(() => setGroupSide(p, pg, v.id, "OUT", "right")).toThrow("A group faces the view's side or the one opposite");
    // The view turned to the left: the group on the opposite side goes to the new opposite.
    setViewSide(p, pg, v.id, "left");
    expect(viewSides(v)).toEqual({ view: "left", groups: { OUT: "right" } });
    // A file with a group on a side that meets the view's: read with it on the view's side.
    v.params.sides = JSON.stringify({ OUT: "top" });
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    const bv = back.pages[0]!.elements.find((e) => e.id === v.id)!;
    expect(viewSides(bv).groups).toEqual({});
    expect(bv.params.sides).toBeUndefined();
  });
});

describe("v0.8 E24: a plant's terminal can't be ticked onto a second view", () => {
  test("one function says where else each terminal is shown; ticking one there is refused", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const fan = addPlant(p, "U1", "Fan", ["1", "2", "3", "4", "5"]);
    const a = placePlantView(p, pg, fan.id, [20, 30]);
    setPlantViewTerminals(p, pg, a.id, ["1", "2", "3"]);
    const b = placePlantView(p, pg, fan.id, [60, 30]);
    setPlantViewTerminals(p, pg, b.id, ["4", "5"]);
    const elsewhere = shownElsewhere(p, b);
    expect([...elsewhere.keys()]).toEqual(["1", "2", "3"]);
    expect(elsewhere.get("1")!.el.id).toBe(a.id);
    expect(elsewhere.get("1")!.address).toMatch(/^1-\d+$/);
    expect(() => setPlantViewTerminals(p, pg, b.id, ["3", "4", "5"])).toThrow(/^Terminal 3 is shown on 1-\d+: untick it there first$/);
    // Unticked there, it can be ticked here.
    setPlantViewTerminals(p, pg, a.id, ["1", "2"]);
    setPlantViewTerminals(p, pg, b.id, ["3", "4", "5"]);
    expect(b.params.show).toBe("3,4,5");
    // One already on both (pasted in) stays while others change; Check still has it.
    a.params.show = "1,2,3";
    setPlantViewTerminals(p, pg, b.id, ["3", "4"]);
    expect(b.params.show).toBe("3,4");
  });

  test("a module's channels: the same code", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const c = addController(p);
    const m = addModule(p, c.id, { type: "di", channels: 8 });
    const a = placePlantView(p, pg, m.id, [20, 30]);
    const half = m.terminals.slice(0, Math.floor(m.terminals.length / 2));
    setPlantViewTerminals(p, pg, a.id, half);
    const b = placePlantView(p, pg, m.id, [80, 30]);
    setPlantViewTerminals(p, pg, b.id, m.terminals.filter((t) => !half.includes(t)));
    expect([...shownElsewhere(p, b).keys()].sort()).toEqual([...half].sort());
    expect(() => setPlantViewTerminals(p, pg, b.id, m.terminals)).toThrow(/is shown on/);
    void updateElement;
  });
});
