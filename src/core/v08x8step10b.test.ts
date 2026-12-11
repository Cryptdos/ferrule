/** v0.8.x8 step 10b: a selector's legend names its positions, on a plate the switch goes through (E192). */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { doorLegendBox, selectorPlate, selectorWords } from "./ga";
import { newProject } from "./model";
import { addElement, addGaItem, addGaPage } from "./ops";

await AvoidLib.load();

const door = () => {
  const p = newProject("x");
  const ga = addGaPage(p, "Door", { scale: 5, enclosure: { w: 400, h: 500 }, view: "door-front" });
  return { p, pg: p.pages[0]!.id, ga, page: () => p.pages.find((x) => x.id === ga.id)! };
};

describe("E192: a selector's plate", () => {
  test("its positions left to right: HAND, OFF, AUTO; 0 and I; a position with no name has a tick and no word", () => {
    const { p, pg } = door();
    const three = addElement(p, pg, "selector", [10, 10], { label: "MODE", params: { positions: "3", pos1: "HAND", pos0: "OFF", pos2: "AUTO" } });
    expect(selectorWords(three)).toEqual(["HAND", "OFF", "AUTO"]);
    const two = addElement(p, pg, "selector", [20, 10], { params: { pos0: "", pos1: "ON" } });
    expect(selectorWords(two)).toEqual(["", "ON"]);
  });
  test("a square round the switch, the words over its top turned along their directions, its label under it", () => {
    const { p, pg, ga, page } = door();
    const sel = addElement(p, pg, "selector", [10, 10], { label: "MODE", params: { positions: "3", pos1: "HAND", pos0: "OFF", pos2: "AUTO" } });
    const it = addGaItem(p, ga.id, { kind: "device", x: 100, y: 100, w: 22, h: 22, refs: [sel.id] });
    const sp = selectorPlate(p, page(), it)!;
    expect(sp.w).toBe(sp.h);
    // Level (v0.8 E310 turns round E192's words along their directions); the ticks keep the directions.
    expect(sp.words.map((w) => [w.text, w.angle])).toEqual([["HAND", 0], ["OFF", 0], ["AUTO", 0]]);
    expect(sp.ticks.map((t) => t.angle)).toEqual([-45, 0, 45]);
    expect(sp.words.every((w) => w.at[1] < it.y)).toBe(true);
    expect(sp.labels).toEqual(["MODE"]);
    expect(sp.labelAt[1]).toBeGreaterThan(it.y + it.h);
    expect(sp.onPlate).toBe(false);
    // Its size is no part of the switch's (E189); Check reads it as its legend.
    expect([it.w, it.h]).toEqual([22, 22]);
    expect(doorLegendBox(p, it, 5, page())).toEqual({ x: sp.x, y: sp.y, w: sp.w, h: sp.h });
  });
  test("on a label plate: no plate of its own, the words on that one", () => {
    const { p, pg, ga, page } = door();
    const sel = addElement(p, pg, "selector", [10, 10], { label: "MODE" });
    addGaItem(p, ga.id, { kind: "label", x: 50, y: 50, w: 200, h: 120, text: "CONTROLS" });
    const it = addGaItem(p, ga.id, { kind: "device", x: 100, y: 100, w: 22, h: 22, refs: [sel.id] });
    expect(selectorPlate(p, page(), it)!.onPlate).toBe(true);
    expect(doorLegendBox(p, it, 5, page())).toBeNull();
  });
  test("running onto a neighbour: Check says so, naming its plate", () => {
    const { p, pg, ga } = door();
    const sel = addElement(p, pg, "selector", [10, 10], { label: "MODE", params: { positions: "3", pos1: "HAND", pos0: "OFF", pos2: "AUTO" } });
    const lamp = addElement(p, pg, "lamp", [20, 10], { label: "X" });
    addGaItem(p, ga.id, { kind: "device", x: 100, y: 100, w: 22, h: 22, refs: [sel.id] });
    addGaItem(p, ga.id, { kind: "device", x: 125, y: 100, w: 22, h: 22, refs: [lamp.id] });
    expect(checkProject(p).some((f) => /'s plate runs onto/.test(f.message))).toBe(true);
  });
});

describe("KS-01's door: MODE with its plate; INHIBIT on the PHASES plate", () => {
  const { project: p, ga } = buildKs01(AvoidLib.getInstance());
  const front = p.pages.find((x) => x.ga?.view === "door-front")!;
  test("MODE: HAND, OFF and AUTO round it, its own plate", () => {
    const sp = selectorPlate(p, front, ga.mode!)!;
    expect(sp.words.map((w) => w.text)).toEqual(["HAND", "OFF", "AUTO"]);
    expect(sp.onPlate).toBe(false);
  });
  test("INHIBIT: on the PHASES plate, no plate of its own; no names, so ticks and no words", () => {
    const sp = selectorPlate(p, front, ga.inhibit!)!;
    expect(sp.onPlate).toBe(true);
    expect(sp.words.every((w) => !w.text)).toBe(true);
    expect(sp.ticks).toHaveLength(2);
  });
});
