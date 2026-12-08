import { describe, expect, test } from "bun:test";
import { conductor } from "./testing";
import { newProject } from "./model";
import { addElement, addPage, connect, deleteSupply, distParamKeys } from "./ops";
import { renumber } from "./renumber";
import { compile, initialState, toggle } from "./sim";
import { localGeometry, requireSymbol } from "./symbols";
import { elementTexts, displayTag } from "./tags";
import { importTemplate, saveSheetTemplate, stampTemplate } from "./templates";

function project() {
  const p = newProject("t");
  return { p, pg: p.pages[0]!.id };
}

describe("distributions (design-v0.2 §2)", () => {
  test("new projects start with the Earth alone (v0.8 E149)", () => {
    expect(newProject("x").distributions).toEqual([{ id: "earth", supply: "", role: "pe", name: "E", colour: "GnYe" }]);
  });

  test("a busbar shows its distribution's name; a local one its own; control busbars carry no tag", () => {
    const { p, pg } = project();
    const l1 = conductor(p, "L1", "line", { voltage: 230, colour: "bn" });
    expect(l1.colour).toBe("Bn");
    const a = addElement(p, pg, "busbar", [10, 10], { params: { dist: l1.id, length: 30 } });
    const b = addElement(p, pg, "busbar", [10, 20], { params: { name: "La", length: 30 } });
    const c = addElement(p, pg, "rail", [10, 30], { params: { name: "LT", length: 30, bothEnds: true } });
    renumber(p);
    // With its supply's tag beside the name (v0.5 A23): L1 is the first supply, tagged 1.
    expect(elementTexts(a, p).name).toBe("L1 1");
    expect(elementTexts(b, p).name).toBe("La");
    expect(displayTag(a, p)).toMatch(/^W1-/);
    expect(displayTag(c, p)).toBe("");
    const texts = (el: typeof c) => localGeometry(el, elementTexts(el, p)).prims.filter((x) => x.t === "text").map((x) => (x.t === "text" ? x.text : ""));
    expect(texts(c).filter((t) => t === "LT")).toHaveLength(2);
    // Deleting the distribution makes its busbars local.
    deleteSupply(p, l1.supply);
    expect(a.params.dist).toBeUndefined();
  });

  test("busbars of the same name are no longer joined: only a distribution joins (testing note 73)", () => {
    const { p, pg } = project();
    const L = conductor(p, "L (grid)", "line");
    const N = conductor(p, "N (grid)", "neutral");
    const sup = addElement(p, pg, "supply", [10, 4], { params: { system: "1ph-n" } });
    const busL = addElement(p, pg, "busbar", [4, 20], { params: { dist: L.id, length: 60 } });
    const busN = addElement(p, pg, "busbar", [4, 80], { params: { dist: N.id, length: 60 } });
    connect(p, pg, [sup.id, "L"], [busL.id, "6"]);
    connect(p, pg, [sup.id, "N"], [busN.id, "9"]);
    // The changeover's output: a local busbar fed through Q1.
    const q1 = addElement(p, pg, "isolator", [20, 30], { params: { poles: 1, aux: 0 } });
    const la = addElement(p, pg, "busbar", [4, 40], { params: { name: "La", length: 60 } });
    connect(p, pg, [busL.id, "16"], [q1.id, "1"]);
    connect(p, pg, [q1.id, "2"], [la.id, "16"]);
    const h1 = addElement(p, pg, "lamp", [40, 60]);
    connect(p, pg, [la.id, "36"], [h1.id, "+V"]);
    connect(p, pg, [h1.id, "-V"], [busN.id, "36"]);
    // Another local busbar called La on another sheet, fed by nothing.
    const pg2 = addPage(p, "Two").id;
    const la2 = addElement(p, pg2, "busbar", [4, 40], { params: { name: "La", length: 60 } });
    const n2 = addElement(p, pg2, "busbar", [4, 80], { params: { dist: N.id, length: 60 } });
    const h2 = addElement(p, pg2, "lamp", [40, 60]);
    connect(p, pg2, [la2.id, "36"], [h2.id, "+V"]);
    connect(p, pg2, [h2.id, "-V"], [n2.id, "36"]);
    const c = compile(p);
    let s = initialState(c);
    // The supply feeds its distributions through the wires to their blocks, on every sheet.
    expect(s.lamps[h1.id]).toBe(true);
    expect(s.lamps[h2.id]).toBe(false);
    s = toggle(c, s, q1.id);
    expect(s.lamps[h1.id]).toBe(false);
  });

  test("two supplies feeding one conductor is a short", () => {
    const { p, pg } = project();
    const L = conductor(p, "L", "line");
    const N = conductor(p, "N", "neutral");
    const sup = addElement(p, pg, "supply", [10, 4], { params: { system: "1ph-n" } });
    const gen = addElement(p, pg, "supply", [40, 4], { params: { system: "1ph-n" } });
    const bus = addElement(p, pg, "busbar", [4, 20], { params: { dist: L.id, length: 60 } });
    const bus2 = addElement(p, pg, "busbar", [4, 60], { params: { dist: L.id, length: 60 } });
    const busN = addElement(p, pg, "busbar", [4, 80], { params: { dist: N.id, length: 60 } });
    connect(p, pg, [sup.id, "L"], [bus2.id, "6"]);
    connect(p, pg, [sup.id, "N"], [busN.id, "6"]);
    connect(p, pg, [gen.id, "L"], [bus.id, "36"]);
    expect(initialState(compile(p)).short).toBe(true);
  });

  test("a template carries its supplies, whole, into another project, matched by name (v0.6 E29)", () => {
    const { p, pg } = project();
    const cct = conductor(p, "CCT", "dc+", { voltage: 24 });
    addElement(p, pg, "rail", [0, 10], { params: { dist: cct.id, length: 100 } });
    const t = saveSheetTemplate(p, pg, "Controls");
    expect(t.supplies?.map((s) => s.name)).toEqual(["CCT supply"]);
    expect(t.distributions?.map((d) => d.name)).toEqual(["CCT", "0V"]);
    // Into a project that hasn't the supply: it's added, with its conductors.
    const q = newProject("q");
    const t2 = importTemplate(q, t);
    const r = stampTemplate(q, t2.id);
    expect(q.distributions.map((d) => d.name)).toEqual(["E", "CCT", "0V"]);
    expect(r.page.elements[0]!.params.dist).toBe(q.distributions[1]!.id);
    // Into one that has a supply of that name: its conductor of the same role is used.
    const z = newProject("z");
    const own = conductor(z, "CCT", "dc+");
    const r2 = stampTemplate(z, importTemplate(z, t).id);
    expect(z.distributions).toHaveLength(3); // the Earth, CCT and 0V
    expect(r2.page.elements[0]!.params.dist).toBe(own.id);
  });
});

describe("wire colour from the busbar", () => {
  test("a wire drawn from a busbar takes its colour, and keeps a colour set by hand (v0.6 E4)", async () => {
    const { setWireColour, updateElement } = await import("./ops");
    const { p, pg } = project();
    const n = conductor(p, "N", "neutral", { colour: "Bu" });
    const bus = addElement(p, pg, "busbar", [0, 10], { params: { dist: n.id, length: 60 } });
    // On a supply, a block has its conductor's colour and none of its own (v0.6 E29); a local one has its own.
    const own = addElement(p, pg, "busbar", [0, 20], { params: { colour: "Bk", length: 60 } });
    expect(addElement(p, pg, "busbar", [0, 30], { params: { colour: "Bk", dist: n.id, length: 60 } }).params.colour).toBeUndefined();
    const h = addElement(p, pg, "lamp", [20, 40]);
    const k = addElement(p, pg, "coil", [40, 40]);
    const w1 = connect(p, pg, [bus.id, "20"], [h.id, "+V"]);
    const colourOf = (w: { colour?: string }) => w.colour;
    expect(colourOf(w1)).toBe("Bu");
    // A local busbar's own colour.
    const w2 = connect(p, pg, [own.id, "40"], [k.id, "A1"]);
    expect(colourOf(w2)).toBe("Bk");
    // Changed by hand, it stays changed; changing the busbar later doesn't touch it.
    setWireColour(p, pg, [w1.id], "Rd");
    updateElement(p, pg, own.id, { params: { colour: "Gy" } });
    connect(p, pg, [h.id, "-V"], [k.id, "A2"]);
    expect(colourOf(w1)).toBe("Rd");
  });
});

describe("wire labels the drafter can hide", () => {
  test("Show number and Show colour per wire, back to the usual rule, kept through save and load", async () => {
    const { setWireKind } = await import("./ops");
    const { parseProject } = await import("./validate");
    const { p, pg } = project();
    const h = addElement(p, pg, "lamp", [20, 40]);
    const k = addElement(p, pg, "coil", [40, 40]);
    const w = connect(p, pg, [h.id, "-V"], [k.id, "A1"]);
    expect(w.showNumber).toBeUndefined();
    setWireKind(p, pg, [w.id], { showNumber: false, showColour: false });
    expect([w.showNumber, w.showColour]).toEqual([false, false]);
    const back = parseProject(JSON.parse(JSON.stringify(p))).pages[0]!.segments[0]!;
    expect([back.showNumber, back.showColour]).toEqual([false, false]);
    setWireKind(p, pg, [w.id], { showNumber: null, showColour: null });
    expect([w.showNumber, w.showColour]).toEqual([undefined, undefined]);
  });
});

describe("simulating with no source drawn (v0.8 E55)", () => {
  test("rails on a supply nothing feeds are dead: a lamp on them isn't lit, and a transformer with nothing on its primary feeds nothing", () => {
    const { p, pg } = project();
    const cct = conductor(p, "CCT", "line", { voltage: 24 });
    const ov = conductor(p, "0V", "neutral");
    const c = addElement(p, pg, "rail", [0, 30], { params: { dist: cct.id, length: 100 } });
    const o = addElement(p, pg, "rail", [0, 80], { params: { dist: ov.id, length: 100 } });
    const h = addElement(p, pg, "lamp", [40, 55]);
    connect(p, pg, [c.id, "40"], [h.id, "+V"]);
    connect(p, pg, [h.id, "-V"], [o.id, "40"]);
    expect(initialState(compile(p)).lamps[h.id]).toBeFalsy();
    const t = addElement(p, pg, "transformer", [10, 15]);
    connect(p, pg, [t.id, "S1"], [c.id, "10"]);
    connect(p, pg, [t.id, "S2"], [o.id, "13"]);
    const s = initialState(compile(p));
    expect(s.lamps[h.id]).toBeFalsy();
    expect(s.short).toBe(false);
  });
});

describe("an incoming supply is joined only by its wires (v0.5 A57)", () => {
  test("it has no distribution to pick: an isolator between it and its blocks switches them", () => {
    const { p, pg } = project();
    const L = conductor(p, "L1", "line");
    const N = conductor(p, "N", "neutral");
    const sup = addElement(p, pg, "supply", [10, 4], { params: { system: "1ph-n" } });
    const q = addElement(p, pg, "isolator", [10, 20], { params: { poles: 2, aux: 0 } });
    const busL = addElement(p, pg, "busbar", [4, 40], { params: { dist: L.id, length: 60 } });
    const busN = addElement(p, pg, "busbar", [4, 44], { params: { dist: N.id, length: 60 } });
    connect(p, pg, [sup.id, "L"], [q.id, "1"]);
    connect(p, pg, [sup.id, "N"], [q.id, "3"]);
    connect(p, pg, [q.id, "2"], [busL.id, "6"]);
    connect(p, pg, [q.id, "4"], [busN.id, "9"]);
    // A lamp on another block of each, on another sheet.
    const pg2 = addPage(p, "Two").id;
    const l2 = addElement(p, pg2, "busbar", [4, 10], { params: { dist: L.id, length: 60 } });
    const n2 = addElement(p, pg2, "busbar", [4, 80], { params: { dist: N.id, length: 60 } });
    const h = addElement(p, pg2, "lamp", [40, 40]);
    connect(p, pg2, [l2.id, "36"], [h.id, "+V"]);
    connect(p, pg2, [h.id, "-V"], [n2.id, "36"]);
    expect(distParamKeys(sup)).toEqual([]);
    expect(requireSymbol("supply").params.some((x) => x.key.startsWith("dist"))).toBe(false);
    const c = compile(p);
    let s = initialState(c);
    expect(s.lamps[h.id]).toBe(true);
    s = toggle(c, s, q.id);
    expect(s.lamps[h.id]).toBe(false);
  });
});
