/** v0.8.x8 step 11c: trunking in standard widths, its length dragged; Ctrl+D on a layout (E190, E191). */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { TRUNKING_WIDTHS, duplicable, trunkingSize } from "./ga";
import { newProject } from "./model";
import { addGaItem, addGaPage, duplicateGaItems, rotateGaItems, setTrunkingWidth, updateGaItem } from "./ops";
import { parseProject } from "./validate";

await AvoidLib.load();
const ks = buildKs01(AvoidLib.getInstance());

function setup() {
  const p = newProject("T");
  const back = addGaPage(p, "Back", { scale: 5, enclosure: { w: 600, h: 800 }, view: "backplate" });
  return { p, back };
}

describe("E190: trunking comes in standard widths, and only its length is dragged", () => {
  test("the widths, in order", () => {
    expect(TRUNKING_WIDTHS).toEqual([15, 25, 40, 60, 80, 100, 120, 150]);
  });
  test("drawn across or up and down, its width and length read the same way", () => {
    const { p, back } = setup();
    const across = addGaItem(p, back.id, { kind: "trunking", x: 0, y: 0, w: 300, h: 40 });
    const up = addGaItem(p, back.id, { kind: "trunking", x: 0, y: 0, w: 60, h: 500 });
    expect(across.upright).toBeUndefined();
    expect(up.upright).toBe(true);
    expect(trunkingSize(across)).toEqual({ width: 40, length: 300 });
    expect(trunkingSize(up)).toEqual({ width: 60, length: 500 });
  });
  test("its width is picked from the list, about its centre line; nothing else is taken", () => {
    const { p, back } = setup();
    const t = addGaItem(p, back.id, { kind: "trunking", x: 0, y: 100, w: 300, h: 40 });
    setTrunkingWidth(p, back.id, t.id, 80);
    expect([t.y, t.h, t.w]).toEqual([80, 80, 300]);
    expect(() => setTrunkingWidth(p, back.id, t.id, 50)).toThrow(/15, 25, 40, 60, 80, 100, 120 or 150 mm wide/);
  });
  test("a size typed or dragged changes its length only", () => {
    const { p, back } = setup();
    const across = addGaItem(p, back.id, { kind: "trunking", x: 0, y: 0, w: 300, h: 40 });
    updateGaItem(p, back.id, across.id, { w: 250, h: 90 });
    expect([across.w, across.h]).toEqual([250, 40]);
    const up = addGaItem(p, back.id, { kind: "trunking", x: 0, y: 0, w: 60, h: 500 });
    updateGaItem(p, back.id, up.id, { w: 90, h: 400 });
    expect([up.w, up.h]).toEqual([60, 400]);
  });
  test("turned, it keeps its width and its length", () => {
    const { p, back } = setup();
    const t = addGaItem(p, back.id, { kind: "trunking", x: 0, y: 0, w: 300, h: 40 });
    rotateGaItems(p, back.id, [t.id]);
    expect(t.upright).toBe(true);
    expect(trunkingSize(t)).toEqual({ width: 40, length: 300 });
    rotateGaItems(p, back.id, [t.id]);
    expect(t.upright).toBeUndefined();
    expect(trunkingSize(t)).toEqual({ width: 40, length: 300 });
  });
  test("a run at another width keeps it, in the file too", () => {
    const { trunk2 } = ks.ga;
    expect(trunkingSize(trunk2!)).toEqual({ width: 30, length: 180 });
    const back = parseProject(JSON.parse(JSON.stringify(ks.project)));
    const t = back.pages.flatMap((pg) => pg.gaItems ?? []).find((i) => i.id === trunk2!.id)!;
    expect(t.upright).toBe(true);
    expect(trunkingSize(t)).toEqual({ width: 30, length: 180 });
  });
});

describe("E191: Ctrl+D duplicates trunking, rails and the like", () => {
  test("rails, trunking, plates, dimensions and earth bars are copied; devices, details and frames aren't", () => {
    for (const kind of ["rail", "trunking", "label", "dim", "earthbar"] as const) expect(duplicable({ kind })).toBe(true);
    for (const kind of ["device", "detail", "frame"] as const) expect(duplicable({ kind })).toBe(false);
  });
  test("a copy a step down and across; a plate's copy takes the next tag", () => {
    const p = newProject("T");
    const door = addGaPage(p, "Door", { scale: 5, enclosure: { w: 400, h: 500 }, view: "door-front" });
    const plate = addGaItem(p, door.id, { kind: "label", x: 20, y: 30, w: 80, h: 20, text: "PUMP" });
    const dev = addGaItem(p, door.id, { kind: "device", x: 200, y: 30, w: 22, h: 22, tag: "SCREEN" });
    const ids = duplicateGaItems(p, door.id, [plate.id, dev.id], [5, 5]);
    expect(ids).toHaveLength(1);
    const c = door.gaItems!.find((i) => i.id === ids[0])!;
    expect([c.x, c.y, c.w, c.h, c.text, c.plateNo]).toEqual([25, 35, 80, 20, "PUMP", 2]);
  });
  test("trunking's copy keeps its width and the way it lies", () => {
    const { p, back } = setup();
    const t = addGaItem(p, back.id, { kind: "trunking", x: 0, y: 0, w: 60, h: 500 });
    const [id] = duplicateGaItems(p, back.id, [t.id], [5, 5]);
    const c = back.gaItems!.find((i) => i.id === id)!;
    expect(c.upright).toBe(true);
    expect(trunkingSize(c)).toEqual({ width: 60, length: 500 });
  });
  test("a dimension copied with what it measures measures the copies; alone, the same things further out", () => {
    const { p, back } = setup();
    const a = addGaItem(p, back.id, { kind: "rail", x: 0, y: 100, w: 300, h: 35 });
    const dim = addGaItem(p, back.id, { kind: "dim", x: 0, y: 0, w: 0, h: 0, dim: { axis: "h", style: "chain", at: 50, points: [{ v: 0, item: a.id, edge: "start" }, { v: 300, item: a.id, edge: "end" }] } });
    const both = duplicateGaItems(p, back.id, [a.id, dim.id], [5, 5]);
    const rail2 = both[0]!;
    const d2 = back.gaItems!.find((i) => i.id === both[1])!;
    expect(d2.dim!.points.map((q) => q.item)).toEqual([rail2, rail2]);
    expect(d2.dim!.at).toBe(55);
    const [alone] = duplicateGaItems(p, back.id, [dim.id], [5, 5]);
    const d3 = back.gaItems!.find((i) => i.id === alone)!;
    expect(d3.dim!.points.map((q) => q.item)).toEqual([a.id, a.id]);
    expect(d3.dim!.at).toBe(55);
  });
});
