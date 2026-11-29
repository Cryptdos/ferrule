/** Fixes and changes after the v0.6 sprint, from use (design-v0.6.md §6, After step 7). */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addElement, addPlant, placePlantView } from "./ops";
import { localGeometry, PLANT, plantViewLayout, viewTextWidth } from "./symbols";
import { elementTexts } from "./tags";
import { textUnits } from "./geometry";
import { buildCp01 } from "../bench/cp01";
import { displayTag } from "./tags";
import { renumber } from "./renumber";
import { groupMarkers, wireMarkers } from "./schedules";

const textsOf = (p: ReturnType<typeof newProject>, el: Parameters<typeof localGeometry>[0]) =>
  localGeometry(el, elementTexts(el, p)).prims.filter((x): x is Extract<typeof x, { t: "text" }> => x.t === "text");

describe("after v0.6: plant views", () => {
  test("the box's gaps either side of its terminals match, the whole-unit rounding shared", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const dps = addPlant(p, "DPS1", "Airflow switch", ["C", "NO"], { pins: { C: { group: "AIRFLOW PROVEN" }, NO: { group: "AIRFLOW PROVEN" } } });
    const lay = plantViewLayout(placePlantView(p, pg, dps.id, [20, 76]));
    const first = lay.terms[0]!.x;
    const last = lay.terms[lay.terms.length - 1]!.x;
    expect(first - lay.left).toBeCloseTo(lay.right - last, 6);
    expect(Number.isInteger(Math.round((lay.right - lay.left) * 1e6) / 1e6)).toBe(true);
  });

  test("the description and information print at 1.8 mm, the tag at 2.5; a Text width wraps them wider than the box", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const it = addPlant(p, "TT1", "Supply air temperature sensor in the duct after the cooling coil", ["S", "C"], { info: "Duct sensor, 150 mm probe" });
    const v = placePlantView(p, pg, it.id, [20, 76]);
    const lay = plantViewLayout(v);
    const under = () => textsOf(p, v).filter((t) => t.at[1] > lay.h);
    expect(under().filter((t) => t.role === "note").every((t) => Math.abs(t.size - textUnits("detail")) < 1e-9)).toBe(true);
    expect(under().find((t) => t.role === "tag")?.size).toBeCloseTo(textUnits("tag"), 9);
    const narrow = under().filter((t) => t.role === "note").length;
    expect(viewTextWidth(v, lay.right - lay.left)).toBe(Math.max(lay.right - lay.left + 3, 12));
    v.params.labelWidth = 60;
    expect(viewTextWidth(v, lay.right - lay.left)).toBe(60);
    expect(under().filter((t) => t.role === "note").length).toBeLessThan(narrow);
  });

  test("a group's bracket sits a clear unit below its boxes", () => {
    expect(PLANT.bracketGap).toBe(1);
    expect(PLANT.bracketRoom).toBeGreaterThan(PLANT.bracketGap);
  });
});

describe("after v0.6: parts", () => {
  test("an Incoming supply with no supply picked names its arrows L1, L2, L3, N", () => {
    const p = newProject("t");
    const el = addElement(p, p.pages[0]!.id, "supply", [20, 20]);
    const names = textsOf(p, el).map((t) => t.text);
    expect(names).toEqual(expect.arrayContaining(["L1", "L2", "L3", "N"]));
    expect(names).not.toContain("Neutral");
  });

  test("a timer's function and maker's code move with its label when the label is dragged", () => {
    const p = newProject("t");
    const k = addElement(p, p.pages[0]!.id, "coil", [20, 20], { params: { type: "timer", mode: "on", time: "10s", code: "A" } });
    k.label = "FAIL TIMER";
    const at = () => textsOf(p, k).find((t) => t.text.startsWith("TON"))!.at;
    const before = at();
    k.labelAt = [4, 2];
    expect(at()).toEqual([before[0] + 4, before[1] + 2]);
  });
});

describe("after v0.6: markers", () => {
  test("a wire through a boundary terminal to the field: four markers, each the terminal's number", () => {
    const p = buildCp01(null).project;
    renumber(p);
    // The supply fan's enable: the run relay's contact to a boundary terminal, on to the fan.
    const page = p.pages[11]!;
    const t = displayTag(page.elements.filter((e) => e.symbol === "terminal").sort((a, b) => a.pos[0] - b.pos[0])[0]!, p);
    const rows = wireMarkers(p).filter((r) => r.text === t);
    expect(rows.map((r) => r.what).sort()).toEqual(["core, field end", "core, panel end", "wire", "wire"]);
    expect(groupMarkers(wireMarkers(p)).find((g) => g.text === t)).toEqual({ text: t, what: "wire, core", count: 4 });
    expect(wireMarkers(p).some((r) => r.text === "AHU-01-SF")).toBe(false);
  });
});

describe("after v0.6: switched lines (E49)", () => {
  /**
   * The lamp test: Controls 24 V AC, CCT and 0V; LT switched from CCT through
   * a push button, a lamp from LT to 0V. Drawn with an Incoming supply, so the
   * rails aren't sources of their own.
   */
  async function lampTest(wire: "button" | "straight" | "none" = "button") {
    const { addSupply, addSwitchedLine, conductorsOf, connect } = await import("./ops");
    const { refreshConductors } = await import("./conductors");
    const p = newProject("lt");
    const s = addSupply(p, { name: "Controls", voltage: 24, system: "1ph", conductors: [{ name: "CCT", colour: "Rd", tag: 5 }, { name: "0V", colour: "Wh", tag: 6 }] });
    const [cct, ov] = conductorsOf(p, s.id);
    const lt = addSwitchedLine(p, cct!.id, { name: "LT", tag: 7 });
    const pg = p.pages[0]!;
    const inc = addElement(p, pg.id, "supply", [10, 4], { params: { supply: s.id } });
    const rc = addElement(p, pg.id, "rail", [6, 10], { params: { dist: cct!.id, length: 60 } });
    const r0 = addElement(p, pg.id, "rail", [6, 60], { params: { dist: ov!.id, length: 60 } });
    connect(p, pg.id, [inc.id, "L"], [rc.id, "4"]);
    connect(p, pg.id, [inc.id, "N"], [r0.id, "7"]);
    const rl = addElement(p, pg.id, "rail", [30, 30], { params: { dist: lt.id, length: 20 } });
    const sw = addElement(p, pg.id, "pushbutton", [30, 20], { label: "LAMP TEST" });
    if (wire === "button") {
      connect(p, pg.id, [rc.id, "24"], [sw.id, "13"]);
      connect(p, pg.id, [sw.id, "14"], [rl.id, "0"]);
    } else if (wire === "straight") connect(p, pg.id, [rc.id, "24"], [rl.id, "0"]);
    const lamp = addElement(p, pg.id, "lamp", [40, 45]);
    connect(p, pg.id, [rl.id, "10"], [lamp.id, "+V"]);
    connect(p, pg.id, [lamp.id, "-V"], [r0.id, "34"]);
    refreshConductors(p);
    return { p, s, cct: cct!, ov: ov!, lt, sw, lamp, rl };
  }

  test("a switched line is its supply's, under the line it's switched from, with its own name, tag and colour", async () => {
    const { supplyTree, conductorLabel, switchableFrom, addSwitchedLine, setSwitchedFrom } = await import("./ops");
    const { p, s, cct, ov, lt } = await lampTest();
    expect([lt.supply, lt.role, lt.from, lt.name, lt.tag, lt.colour]).toEqual([s.id, cct.role, cct.id, "LT", 7, "Rd"]);
    expect(conductorLabel(p, lt)).toBe("Controls: LT (switched from CCT)");
    // Switched from a switched line too (PCCT from FCCT): listed as a tree.
    const fcct = addSwitchedLine(p, cct.id, { name: "FCCT" });
    const pcct = addSwitchedLine(p, fcct.id, { name: "PCCT" });
    expect(supplyTree(p, s.id).map((x) => `${"  ".repeat(x.depth)}${x.d.name}`)).toEqual(["CCT", "  LT", "  FCCT", "    PCCT", "0V"]);
    // Never a return, itself or something switched from it.
    expect(switchableFrom(p, s.id, fcct.id).map((d) => d.name)).toEqual(["CCT", "LT"]);
    expect(() => addSwitchedLine(p, ov.id)).toThrow(/a return/);
    expect(() => setSwitchedFrom(p, fcct.id, pcct.id)).toThrow();
    setSwitchedFrom(p, pcct.id, lt.id);
    expect(supplyTree(p, s.id).map((x) => x.d.name)).toEqual(["CCT", "LT", "PCCT", "FCCT", "0V"]);
  });

  test("what switches it is read from the drawing; Simulate feeds it only while the button's held", async () => {
    const { switchings } = await import("./supplies");
    const { compile, initialState, hold } = await import("./sim");
    const { checkProject } = await import("./checks");
    const { p, lt, sw, lamp } = await lampTest();
    expect(switchings(p).get(lt.id)).toEqual({ drawn: true, reached: true, straight: false, switches: [sw.id] });
    const c = compile(p);
    expect(initialState(c).lamps[lamp.id]).toBeFalsy();
    expect(hold(c, initialState(c), sw.id, true).lamps[lamp.id]).toBe(true);
    // Every wire on LT carries its tag: the lamp's feed is wire 7.
    renumber(p);
    expect(p.conductors.find((x) => x.terminals.some(([id, t]) => id === lamp.id && t === "+V"))?.number).toBe("7");
    const msgs = checkProject(p).map((m) => m.message);
    expect(msgs.filter((m) => /switched|straight|joined/.test(m))).toEqual([]);
  });

  test("Check: nothing switches it (CK-63), or it's wired straight to its line (CK-64), not as supplies joined", async () => {
    const { checkProject } = await import("./checks");
    const none = (await lampTest("none")).p;
    expect(checkProject(none).filter((m) => /LT/.test(m.message)).map((m) => [m.level, m.message])).toEqual([["warning", "Controls LT is switched from CCT, but nothing on the drawing switches it"]]);
    const straight = (await lampTest("straight")).p;
    expect(checkProject(straight).filter((m) => /LT|joined/.test(m.message)).map((m) => [m.level, m.message])).toEqual([["warning", "Sheet 1: Controls LT is wired straight to CCT: nothing switches it"]]);
  });

  test("not a source with no Incoming supply drawn; deleted, its rails go local; a system change keeps it on its line", async () => {
    const { deleteSwitchedLine, deleteElements, updateSupply, supplyTree, addSwitchedLine } = await import("./ops");
    const { compile, initialState, hold } = await import("./sim");
    const { p, s, lt, sw, lamp, rl, cct } = await lampTest();
    const inc = p.pages[0]!.elements.find((e) => e.symbol === "supply")!;
    deleteElements(p, p.pages[0]!.id, [inc.id]);
    const c = compile(p);
    expect(initialState(c).lamps[lamp.id]).toBeFalsy();
    expect(hold(c, initialState(c), sw.id, true).lamps[lamp.id]).toBe(true);
    // Single phase to three phase + N: LT stays switched from L1, CCT's place; a line switched from L2 goes with L2 to single phase.
    updateSupply(p, s.id, { system: "3ph-n" });
    expect(supplyTree(p, s.id).map((x) => x.d.name)).toEqual(["CCT", "LT", "L2", "L3", "0V"]);
    expect(lt.role).toBe("l1");
    const l2 = p.distributions.find((d) => d.supply === s.id && d.name === "L2")!;
    const x2 = addSwitchedLine(p, l2.id, { name: "X2" });
    updateSupply(p, s.id, { system: "1ph" });
    expect(supplyTree(p, s.id).map((x) => x.d.name)).toEqual(["CCT", "LT", "0V"]);
    expect(p.distributions.some((d) => d.id === x2.id)).toBe(false);
    expect(lt.role).toBe("line");
    deleteSwitchedLine(p, lt.id);
    expect(rl.params.dist).toBeUndefined();
    expect(() => deleteSwitchedLine(p, cct.id)).toThrow();
  });

  test("saved and opened again, a switched line keeps its line; a template brings it to a project without it", async () => {
    const { parseProject } = await import("./validate");
    const { saveSheetTemplate, stampTemplate } = await import("./templates");
    const { p, lt } = await lampTest();
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.distributions).toEqual(p.distributions);
    const t = saveSheetTemplate(p, p.pages[0]!.id, "Lamp test");
    const q = newProject("q");
    q.templates.push(t);
    stampTemplate(q, t.id);
    const ltq = q.distributions.find((d) => d.name === "LT")!;
    expect(ltq.from).toBe(q.distributions.find((d) => d.name === "CCT")!.id);
    expect(q.pages.flatMap((pg) => pg.elements).some((e) => e.params.dist === ltq.id)).toBe(true);
    void lt;
  });
});
