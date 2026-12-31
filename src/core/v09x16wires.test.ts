/**
 * v0.9.x16: a wire's own (E680, E681, E683, E684, E687, E768), on the kitchen sink's *Earth wires* (45) and *Cables and
 * pieces* (46): ruled 30 Dec 2026, 06:24 to 07:41 and 16:17.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { earthPath } from "./earthdash";
import type { Page, Project, Segment } from "./model";
import { newProject } from "./model";
import { addElement, addPlant, connect, placePlantView, setWires, updateElement } from "./ops";
import { conductor } from "./testing";
import { wireRows } from "./wirepage";
import { cableCores, isEarthEnd, isEarthWire, legLabels, legWire, ownKind, wireTexts } from "./wires";
import { displayTag } from "./tags";

const k = buildKs01(null);
const p: Project = k.project;
const earthSheet = k.sheets.earthWires as Page;
const cables = k.sheets.cables as Page;
const label = (pg: Page, s: Segment) => legLabels(p, pg).get(s.id);
const row = (pg: Page, s: Segment, id: string) => wireRows(p, pg, s).find((r) => r.id === id);

describe("v0.9 E680: an earth wire is a wire of its own where it meets another", () => {
  test("its cable and size are its own, printed beside it; the wire it's teed off has neither", () => {
    expect(ownKind(p, earthSheet, k.wires.bond2!)).toBe("earth");
    expect(legWire(p, earthSheet, k.wires.bond2!)).toMatchObject({ own: true, cable: "Tri-rated", size: "2.5" });
    expect(label(earthSheet, k.wires.bond2!)).toMatchObject({ cable: "Tri-rated", size: "2.5mm²" });
    // The lamp's 0 V, teed off it: one conductor, two wires.
    const white = earthSheet.segments.filter((s) => s.conductor === k.wires.bond2!.conductor && !isEarthWire(p, earthSheet, s));
    expect(white.length).toBeGreaterThan(0);
    for (const s of white) {
      expect(legWire(p, earthSheet, s)).toMatchObject({ own: false, cable: "", size: "" });
      expect(label(earthSheet, s)?.size).toBeUndefined();
      expect(label(earthSheet, s)?.cable).toBeUndefined();
    }
  });
  test("its number's greyed, none of its own; one given no size has none, never the 0 V's or its supply's", () => {
    expect(row(earthSheet, k.wires.bond2!, "number")).toMatchObject({ shown: "None", off: expect.any(String) });
    expect(legWire(p, earthSheet, k.wires.bond3!)).toMatchObject({ own: true, size: "", printed: "" });
    expect(row(earthSheet, k.wires.bond3!, "size")!.editor).toMatchObject({ placeholder: "None given" });
  });
});

describe("v0.9 E681: every earth in one dash of its own", () => {
  test("a bond, a PE, a screen's drain: each an earth end; a cable's screen counts as one", () => {
    for (const s of [k.wires.bond2!, k.wires.bond3!, k.wires.fanLoop!, k.wires.fanEarth!]) expect(isEarthWire(p, earthSheet, s)).toBe(true);
    const t = newProject("t");
    const scr = addElement(t, t.pages[0]!.id, "screen", [20, 40], { params: { span: 3, screened: true } });
    const term = addElement(t, t.pages[0]!.id, "terminal", [40, 40]);
    const drain = connect(t, t.pages[0]!.id, [scr.id, "E"], [term.id, "2"]);
    expect(isEarthEnd(scr, "E")).toBe(true);
    expect(isEarthWire(t, t.pages[0]!, drain)).toBe(true);
  });
  test("its dashes: solid at each end and black at a corner, whole dashes between; too short for that, solid", () => {
    const U = 277 / 150;
    const shapes = (pts: [number, number][]) => earthPath(pts).split("Z").filter(Boolean).length;
    // 31 mm straight: two ends and, in the 28 mm between, 1.8 mm a dash and its gap.
    expect(shapes([[0, 0], [31 / U, 0]])).toBe(2 + 15);
    expect(shapes([[0, 0], [3.4 / U, 0]])).toBe(1);
    // A corner is black: each run ends on its own.
    expect(shapes([[0, 0], [10, 0], [10, 10]])).toBeGreaterThan(4);
  });
  test("a DXF takes it as its route on the dashed line type, as a field wire", () => {
    expect(readFileSync(new URL("../web/components/Sheet.svelte", import.meta.url), "utf8")).toContain("data-route={drawn} d={earthPath(");
    expect(readFileSync(new URL("../web/dxf.ts", import.meta.url), "utf8")).toContain('el.getAttribute("data-route")');
  });
});

describe("v0.9 E684: cable, size, colour on the colour's side; Show size a leg's", () => {
  const info = { number: "8-12", colour: "Rd", size: "16mm²", cable: "Tri-rated" };
  test("up a run: the number on its left, the rest stacked on its right in the order a cable's chosen", () => {
    const t = wireTexts([[10, 10], [10, 50]], { ...info } as never);
    const [n, c, s, col] = ["number", "cable", "size", "colour"].map((r) => t.find((x) => x.role === r)!);
    expect(n!.at[0]).toBeLessThan(10);
    for (const x of [c, s, col]) expect(x!.at[0]).toBeGreaterThan(10);
    expect(c!.at[1]).toBeLessThan(s!.at[1]);
    expect(s!.at[1]).toBeLessThan(col!.at[1]);
  });
  test("along one: in a line under it, in the same order", () => {
    const t = wireTexts([[10, 10], [70, 10]], { ...info } as never).filter((x) => x.role !== "number");
    expect(t.map((x) => x.role)).toEqual(["cable", "size", "colour"]);
    expect(t[0]!.at[0]).toBeLessThan(t[1]!.at[0]);
    expect(t[1]!.at[0]).toBeLessThan(t[2]!.at[0]);
    expect(new Set(t.map((x) => x.at[1])).size).toBe(1);
  });
  test("no room across: the cable's turned along the wire, then the size", () => {
    const tight = wireTexts([[10, 10], [10, 50]], { ...info, room: (b: { x: number; w: number }) => b.x + b.w < 13 } as never);
    expect(tight.find((x) => x.role === "cable")!.vertical).toBe(true);
    expect(tight.find((x) => x.role === "size")!.vertical).toBe(true);
    expect(tight.find((x) => x.role === "colour")!.vertical).toBe(false);
  });
  test("Show size: on for the leg it prints on, greyed where there's none to print, saying what would", () => {
    expect(row(earthSheet, k.wires.bond2!, "showSize")).toMatchObject({ value: "1", editor: { kind: "tick" } });
    expect(row(earthSheet, k.wires.bond3!, "showSize")!.off).toBe("It has no size: given one, it prints");
  });
});

describe("v0.9 E683: a tick that can't show says why", () => {
  test("onto a rail, its colour and its number are the rail's; a field core's colour is the installer's", () => {
    const rail = cables.elements.find((e) => e.symbol === "rail" && e.pos[0] === 6)!;
    const drop = cables.segments.find((s) => s.from[0] === rail.id || s.to[0] === rail.id)!;
    expect(row(cables, drop, "showColour")!.off).toBe("Onto a rail, its colour is the rail's: given one of its own, it prints");
    expect(row(cables, drop, "showNumber")!.off).toBe("Onto a rail, its number is the rail's");
    const core = cables.segments.find((s) => ownKind(p, cables, s) === "field" && !isEarthWire(p, cables, s))!;
    expect(row(cables, core, "showColour")!.off).toBe("A field core's colour is the installer's: given one, it prints");
  });
});

describe("v0.9 E687: a field cable marked across its cores", () => {
  test("its words, its cores counted, its size; one mark over two plants", () => {
    expect(cableCores(p, cables, k.parts.cable!)).toBe(3);
    expect(cableCores(p, cables, k.parts.multicore!)).toBe(4);
    expect(displayTag(k.parts.cable!, p)).toBe("");
  });
  test("a core's size is its mark's, unless it has its own, which it prints; its cable's changed at the mark", () => {
    const core = cables.segments.find((s) => ownKind(p, cables, s) === "field" && legWire(p, cables, s).mark?.id === k.parts.cable!.id)!;
    expect(legWire(p, cables, core)).toMatchObject({ own: true, size: "4", printed: "" });
    expect(label(cables, core)?.size).toBeUndefined();
    expect(row(cables, core, "cable")).toMatchObject({ shown: "SWA", off: "Its cable's mark says it: change it there" });
    expect(row(cables, core, "showSize")!.off).toBe("Its cable's mark says it");
    expect(legWire(p, cables, k.wires.cableEarth!)).toMatchObject({ size: "2.5", printed: "2.5mm²" });
  });
  test("an earth joined to a cable's screen is the screen, not a core; unticked, it's no screen and has no drain", () => {
    const t = newProject("t");
    const pg = t.pages[0]!;
    const it = addPlant(t, "B-01", "Sensor", ["1", "2", "FE"], { points: [{ name: "Value", form: "analogue-out", pins: ["1", "2", "FE"], roles: { "1": "signal", "2": "return", FE: "fe" } }] });
    const v = placePlantView(t, pg.id, it.id, [20, 60]);
    const terms = v.params.show!.toString().split(",").map((key, i) => ({ key, el: addElement(t, pg.id, "terminal", [20 + 3 * i, 30], i === 2 ? { params: { function: "earth" } } : {}) }));
    for (const x of terms) connect(t, pg.id, [x.el.id, "2"], [v.id, x.key]);
    const scr = addElement(t, pg.id, "screen", [20, 45], { params: { span: 6, screened: true, cable: "2C", size: "0.75" } });
    expect(cableCores(t, pg, scr)).toBe(3);
    // Its drain onto the FE's line: one screen.
    const fe = pg.segments.find((s) => s.to[1] === terms[2]!.key || s.from[1] === terms[2]!.key)!;
    connect(t, pg.id, [scr.id, "E"], [terms[2]!.el.id, "2"]);
    expect(isEarthWire(t, pg, fe)).toBe(true);
    updateElement(t, pg.id, scr.id, { params: { screened: false } });
    expect(pg.elements.find((e) => e.id === scr.id)!.params.screened).toBe(false);
  });
  test("a size set on a panel wire stays the panel's: the core past its terminal has its own", () => {
    const t = newProject("t");
    const pg = t.pages[0]!;
    pg.boundaryY = 40;
    const live = conductor(t, "L", "line", { colour: "Bn" });
    const rail = addElement(t, pg.id, "rail", [4, 10], { params: { dist: live.id, length: 60 } });
    const term = addElement(t, pg.id, "terminal", [20, 40]);
    const it = addPlant(t, "E-01", "Heater", ["L"], { points: [{ name: "Power", form: "supply-in", pins: ["L"], roles: { L: "line" } }] });
    const v = placePlantView(t, pg.id, it.id, [20, 60]);
    const inside = connect(t, pg.id, [rail.id, "16"], [term.id, "1"]);
    const core = connect(t, pg.id, [term.id, "2"], [v.id, String(v.params.show)]);
    setWires(t, pg.id, [inside.id], { size: "2.5" });
    expect(legWire(t, pg, core)).toMatchObject({ own: true, size: "" });
    setWires(t, pg.id, [core.id], { size: "6" });
    expect(legWire(t, pg, inside).size).toBe("2.5");
    expect(legWire(t, pg, core)).toMatchObject({ size: "6", printed: "6mm²" });
  });
});

describe("v0.9 E768: a data cable doesn't print its number", () => {
  test("Ethernet, fibre and USB: off to start, on where it's ticked", () => {
    const net = k.sheets.network as Page;
    const data = net.segments.filter((s) => net.elements.some((e) => e.symbol === "plant-view" && (e.id === s.from[0] || e.id === s.to[0])) && row(net, s, "showNumber")?.why?.startsWith("A network or USB cable"));
    expect(data.length).toBeGreaterThan(3);
    for (const s of data) expect(label(net, s)?.number).toBeUndefined();
  });
});
