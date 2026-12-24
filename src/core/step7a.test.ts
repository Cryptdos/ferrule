/** v0.2 step 7a: GA and simulation. */
import { describe, expect, test } from "bun:test";
import { controlBusbars } from "./testing";
import { newProject } from "./model";
import { addElement, addGaItem, addGaPage, addPage, connect, layStrip, setPageType } from "./ops";
import { compile, initialState, toggle } from "./sim";
import { fitScale, gaCandidates, scaleText, suitsKey } from "./ga";
import { levelNumbers, placedStrips, syncStripNumbers } from "./strips";
import { parseProject } from "./validate";
import { localGeometry } from "./symbols";

describe("simulation", () => {
  test("click a fuse to blow it, again to replace it; it's drawn broken while blown (49)", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const { cct, ov } = controlBusbars(p, pg, 10, 80);
    const f = addElement(p, pg, "fuse", [20, 30]);
    const h = addElement(p, pg, "lamp", [20, 60]);
    connect(p, pg, [cct.id, "20"], [f.id, "1"]);
    connect(p, pg, [f.id, "2"], [h.id, "+V"]);
    connect(p, pg, [h.id, "-V"], [ov.id, "20"]);
    const c = compile(p);
    let s = initialState(c);
    expect(s.lamps[h.id]).toBe(true);
    s = toggle(c, s, f.id);
    expect(s.lamps[h.id]).toBe(false);
    const blown = localGeometry({ ...f, params: { ...f.params, __op: true } }, "F1");
    const whole = localGeometry(f, "F1");
    expect(blown.prims.filter((x) => x.t === "line").length).toBeGreaterThan(whole.prims.filter((x) => x.t === "line").length);
    s = toggle(c, s, f.id);
    expect(s.lamps[h.id]).toBe(true);
  });
});

describe("GA sheets", () => {
  test("Fit gives the largest scale that fits, to one decimal place (v0.5 A60), never larger than 1:1", () => {
    expect(fitScale(1000, 1600)).toBe(12.2);
    expect(fitScale(800, 1200)).toBe(9.2);
    expect(fitScale(100, 100)).toBe(1);
    // What it gives fits; a tenth less wouldn't.
    for (const [w, h] of [[1000, 1600], [800, 1200], [400, 500], [2400, 1000]] as const) {
      const s = fitScale(w, h);
      expect(Math.round(s * 10)).toBe(s * 10);
      expect(fitScale(w / (s / (s - 0.1)), h / (s / (s - 0.1)))).toBeLessThanOrEqual(s - 0.1 + 1e-9);
    }
    expect(scaleText(7.5)).toBe("1:7.5");
    expect(scaleText(12)).toBe("1:12");
  });

  test("sheet type: a sheet with nothing drawn becomes a layout sheet and back; a drawn one doesn't (12)", () => {
    const p = newProject("t");
    const pg = addPage(p, "Two");
    setPageType(p, pg.id, "layout");
    // A layout sheet (v0.9 E1): a backplate is a surface of the panel, made apart from the sheets.
    expect(pg.ga?.view).toBe("detail");
    setPageType(p, pg.id, "schematic");
    expect(pg.ga).toBeUndefined();
    // Its annotations stay (v0.9 E119); what's drawn doesn't go on one.
    addElement(p, pg.id, "text", [10, 10]);
    setPageType(p, pg.id, "layout");
    expect(pg.elements.length).toBe(1);
    addElement(p, p.pages[0]!.id, "coil", [20, 20]);
    expect(() => setPageType(p, p.pages[0]!.id, "layout")).toThrow();
  });

  test("a GA note from a test build becomes a Text annotation (46)", () => {
    const p = newProject("t");
    const ga = addGaPage(p, "", { scale: 10, enclosure: { w: 600, h: 800 }, view: "backplate" });
    const raw = JSON.parse(JSON.stringify(p));
    raw.pages[1].gaItems.push({ id: "g_note", kind: "note", x: 100, y: 700, w: 100, h: 10, text: "RAIL 35 MM" });
    const back = parseProject(raw);
    const page = back.pages.find((x) => x.id === ga.id)!;
    expect(page.gaItems!.length).toBe(0);
    expect(page.elements.find((e) => e.id === "g_note")?.label).toBe("RAIL 35 MM");
  });

  test("a strip on its rail doesn't grow by itself with the schematic (v0.9 E397, R31: note 45 gone); it's never a part to place", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const t1 = addElement(p, pg, "terminal", [20, 30]);
    const t2 = addElement(p, pg, "terminal", [24, 30]);
    const ga = addGaPage(p, "", { scale: 10, enclosure: { w: 600, h: 800 }, view: "backplate" });
    expect(gaCandidates(p, () => "").some((c) => c.refs.includes(t1.id))).toBe(false);
    const rail = addGaItem(p, ga.id, { kind: "rail", x: 50, y: 50, w: 300, h: 35 });
    layStrip(p, ga.id, rail.id, "X1", [t1.id, t2.id]);
    const blocks = () => placedStrips(p)[0]!.rs.pieces.filter((q) => q.kind === "block");
    addElement(p, pg, "terminal", [28, 30]);
    expect(syncStripNumbers(p)).toBe(false);
    expect(blocks().map((b) => levelNumbers(b.levels[0]!))).toEqual([[t1.id], [t2.id]]);
  });

  test("a device suits schematic parts: lamps and push buttons apart; a terminal none (v0.9 E397)", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    expect(suitsKey(p, addElement(p, pg, "lamp", [10, 10]))).toBe("lamp");
    expect(suitsKey(p, addElement(p, pg, "pushbutton", [20, 10]))).toBe("pushbutton");
    expect(suitsKey(p, addElement(p, pg, "terminal", [30, 10], { params: { function: "earth" } }))).toBe("");
    expect(suitsKey(p, addElement(p, pg, "fuse", [40, 10]))).toBe("fuse");
  });
});
