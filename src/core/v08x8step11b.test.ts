/** v0.8.x8 step 11b: details: a click makes one, a frame turns, Place detail… a table (E185, E187, E193). */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { CAPTION_MM, DETAIL_MARGIN_MM, detailAround, doorLegendBox, detailSpace, fitZoom, frameCaption, frameView, syncDetailFrames, toFrameMm, toSourceMm } from "./ga";
import { newProject } from "./model";
import { addGaItem, addGaPage, rotateGaItems, updateGaItem } from "./ops";
import { parseProject } from "./validate";

await AvoidLib.load();
const ks = buildKs01(AvoidLib.getInstance());

function setup() {
  const p = newProject("T");
  const door = addGaPage(p, "Door", { scale: 5, enclosure: { w: 400, h: 500 }, view: "door-front" });
  const det = addGaItem(p, door.id, { kind: "detail", x: 40, y: 100, w: 50, h: 160, text: "Tall" });
  const sheet = addGaPage(p, "Details", { scale: 1, enclosure: { w: 1, h: 1 }, view: "detail" }, door.id);
  return { p, door, det, sheet };
}

describe("E185: a click with the Detail tool makes a detail round what it's on", () => {
  test("round a label plate, 5 mm clear each side", () => {
    const { p, door } = setup();
    const it = addGaItem(p, door.id, { kind: "label", x: 60, y: 375, w: 280, h: 70, text: "PLATE" });
    expect(detailAround(p, door, it)).toEqual({ x: 55, y: 370, w: 290, h: 80 });
    expect(DETAIL_MARGIN_MM).toBe(5);
  });
  test("none round a dimension, a detail or a frame", () => {
    const { p, door } = setup();
    for (const kind of ["dim", "detail", "frame"] as const) expect(detailAround(p, door, { id: "x", kind, x: 0, y: 0, w: 10, h: 10 })).toBeNull();
  });
  test("round a door device and its legend, and a selector and its plate (KS-01's C and D)", () => {
    const { estop, mode, detC, detD } = ks.ga;
    const door = ks.sheets.doorFront;
    for (const [it, det] of [[estop!, detD!], [mode!, detC!]] as const) {
      const lg = doorLegendBox(ks.project, it, door.ga!.scale, door)!;
      expect(det.y).toBeLessThanOrEqual(Math.min(it.y, lg.y) - 4.5);
      expect(det.y + det.h).toBeGreaterThanOrEqual(Math.max(it.y + it.h, lg.y + lg.h) + 4.5);
      expect(det.x).toBeLessThanOrEqual(Math.min(it.x, lg.x) - 4.5);
    }
  });
  test("KS-01's detail A is the PHASES plate's, as a click on it makes it", () => {
    const { phasePlate, detA } = ks.ga;
    expect([detA!.x, detA!.y, detA!.w, detA!.h]).toEqual([phasePlate!.x - 5, phasePlate!.y - 5, phasePlate!.w + 10, phasePlate!.h + 10]);
  });
});

describe("E187: a frame turns a quarter turn", () => {
  test("placed turned, its size is its detail's turned, at its scale", () => {
    const { p, det, sheet } = setup();
    const f = addGaItem(p, sheet.id, { kind: "frame", detail: det.id, x: 0, y: 0, w: 1, h: 1, zoom: 1, turned: true });
    expect([f.w, f.h]).toEqual([160, 50]);
    expect(syncDetailFrames(p)).toBe(false);
  });
  test("Rotate turns it and turns it back, about its middle; the detail itself never turns", () => {
    const { p, det, door, sheet } = setup();
    const f = addGaItem(p, sheet.id, { kind: "frame", detail: det.id, x: 0, y: 0, w: 1, h: 1, zoom: 0.5 });
    const mid = [f.x + f.w / 2, f.y + f.h / 2];
    rotateGaItems(p, sheet.id, [f.id]);
    expect(f.turned).toBe(true);
    expect([f.w, f.h]).toEqual([80, 25]);
    expect([f.x + f.w / 2, f.y + f.h / 2]).toEqual(mid);
    rotateGaItems(p, sheet.id, [f.id]);
    expect(f.turned).toBeUndefined();
    expect([f.w, f.h]).toEqual([25, 80]);
    rotateGaItems(p, door.id, [det.id]);
    expect([det.w, det.h]).toEqual([50, 160]);
  });
  test("a scale changed on a turned frame keeps it turned", () => {
    const { p, det, sheet } = setup();
    const f = addGaItem(p, sheet.id, { kind: "frame", detail: det.id, x: 0, y: 0, w: 1, h: 1, zoom: 1, turned: true });
    updateGaItem(p, sheet.id, f.id, { zoom: 0.5 });
    syncDetailFrames(p);
    expect([f.w, f.h]).toEqual([80, 25]);
  });
  test("through a turned frame: the detail's top left is the frame's top right, and back", () => {
    const { p, det, sheet } = setup();
    const f = addGaItem(p, sheet.id, { kind: "frame", detail: det.id, x: 10, y: 20, w: 1, h: 1, zoom: 1, turned: true });
    const v = frameView(p, f)!;
    expect(v.turn).toBeDefined();
    const r = toFrameMm(v, { x: det.x, y: det.y, w: 10, h: 4 });
    expect(r).toEqual({ x: 10 + 160 - 4, y: 20, w: 4, h: 10 });
    const back = toSourceMm(v, [r.x + r.w, r.y]);
    expect(back).toEqual([det.x, det.y]);
    const mid = toSourceMm(v, [f.x + f.w / 2, f.y + f.h / 2]);
    expect(mid).toEqual([det.x + det.w / 2, det.y + det.h / 2]);
  });
  test("its caption stays as it is, saying nothing of the turn", () => {
    const { p, det, sheet } = setup();
    const f = addGaItem(p, sheet.id, { kind: "frame", detail: det.id, x: 0, y: 0, w: 1, h: 1, zoom: 1, turned: true });
    expect(frameCaption(p, f)).toBe("DETAIL A: TALL, 1:1 (DOOR)");
  });
  test("it's kept in the file", () => {
    const { p, det, sheet } = setup();
    addGaItem(p, sheet.id, { kind: "frame", detail: det.id, x: 0, y: 0, w: 1, h: 1, zoom: 1, turned: true });
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    const f = back.pages.find((x) => x.title === "Details")!.gaItems!.find((i) => i.kind === "frame")!;
    expect(f.turned).toBe(true);
    expect([f.w, f.h]).toEqual([160, 50]);
  });
  test("KS-01: B fits at 1:1 only on its side, and C fits beside it", () => {
    const { detB, frameB, frameC, frameA, frameD } = ks.ga;
    const sp = detailSpace();
    expect(detB!.h + CAPTION_MM).toBeGreaterThan(sp.h - 10);
    expect(fitZoom(detB!.w, detB!.h)).toBeLessThan(1);
    expect(frameB!.turned).toBe(true);
    expect([frameB!.w, frameB!.h]).toEqual([detB!.h, detB!.w]);
    for (const f of [frameA!, frameB!, frameC!, frameD!]) {
      expect(f.x).toBeGreaterThanOrEqual(sp.x);
      expect(f.x + f.w).toBeLessThanOrEqual(sp.x + sp.w);
      expect(f.y + f.h + CAPTION_MM).toBeLessThanOrEqual(sp.y + sp.h);
    }
    expect(frameC!.x).toBeGreaterThan(frameB!.x + frameB!.w);
    expect(frameC!.y).toBe(frameB!.y);
  });
});

describe("E193: Place detail… holds what the detail's and the frame's Properties hold", () => {
  test("a name changed on the detail is its frame's caption; a scale on the frame is its size", () => {
    const { p, door, det, sheet } = setup();
    const f = addGaItem(p, sheet.id, { kind: "frame", detail: det.id, x: 0, y: 0, w: 1, h: 1, zoom: 0.5 });
    updateGaItem(p, door.id, det.id, { text: "Lamp column" });
    updateGaItem(p, sheet.id, f.id, { zoom: 0.2 });
    syncDetailFrames(p);
    expect(frameCaption(p, f)).toBe("DETAIL A: LAMP COLUMN, 1:5 (DOOR)");
    expect([f.w, f.h]).toEqual([10, 32]);
  });
  test("KS-01: five details, E not shown yet, and Check says so (and since v0.8.x12, F round the FILTERS plate; since v0.8.x16, G round WIDENED)", async () => {
    const { allDetails, frameOf } = await import("./ga");
    const { checkProject } = await import("./checks");
    const ds = allDetails(ks.project);
    // H since v0.9 E85: the label plates, on the panel's door; I since v0.9 E153: the board, on backplate C1; J since v0.9
    // E479: two upright strips back to back on the internal wall's right face; K since v0.9 E453: every block family on
    // backplate C1's rail, on sheet 43.
    expect(ds.map((d) => d.it.letter).sort()).toEqual(["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K"]);
    expect(ds.filter((d) => !frameOf(ks.project, d.it.id)).map((d) => d.it.letter)).toEqual(["E"]);
    expect(checkProject(ks.project).some((f) => /detail E isn't shown/.test(f.message))).toBe(true);
  });
});
