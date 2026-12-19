/**
 * v0.8.x10 step 5a: the layout. A DIN rail is 35 mm (E251); rails and trunking under devices (E252); a rail carries
 * its kit (E253); a legend loses its box only wholly on a plate (E243). E257 (distances through a detail) is the
 * canvas's, checked in a browser.
 */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { drawnGaItems, plateUnder, railFill, withRailKit, DIN_RAIL_MM } from "./ga";
import { moveGaItems, nudgeGaItems, updateGaItem } from "./ops";
import type { Project } from "./model";

const fresh = () => buildKs01(null);

describe("E251: a DIN rail is 35 mm", () => {
  test("its width across can't be typed; its length can", () => {
    const { project: p, sheets } = fresh();
    const plate = sheets.doorPlate;
    const rail = plate.gaItems!.find((i) => i.kind === "rail")!;
    updateGaItem(p, plate.id, rail.id, { h: 50, w: 200 });
    expect(rail.h).toBe(DIN_RAIL_MM);
    expect(rail.w).toBe(200);
  });
});

describe("E253: moving a DIN rail moves what's on it", () => {
  const setup = () => {
    const { project: p, sheets } = fresh();
    const plate = sheets.doorPlate;
    const f = railFill(plate).find((x) => x.devices.length)!;
    return { p, plate, rail: f.rail, on: f.devices.map((d) => ({ id: d.id, x: d.x, y: d.y })) };
  };
  test("dragged or typed, its devices and strips come with it", () => {
    const { p, plate, rail, on } = setup();
    expect(withRailKit(plate, [rail.id]).length).toBe(on.length + 1);
    moveGaItems(p, plate.id, [rail.id], [10, -20]);
    for (const o of on) {
      const d = plate.gaItems!.find((i) => i.id === o.id)!;
      expect([d.x, d.y]).toEqual([o.x + 10, o.y - 20]);
    }
  });
  test("nudged up, they come too: not held to a rail that moves with them", () => {
    const { p, plate, rail, on } = setup();
    nudgeGaItems(p, plate.id, [rail.id], [0, -5]);
    for (const o of on) expect(plate.gaItems!.find((i) => i.id === o.id)!.y).toBe(o.y - 5);
  });
  test("Alt and a drag moves the rail alone", () => {
    const { p, plate, rail, on } = setup();
    moveGaItems(p, plate.id, [rail.id], [10, 0], { alone: true });
    for (const o of on) expect(plate.gaItems!.find((i) => i.id === o.id)!.x).toBe(o.x);
  });
});

describe("E252: a layout draws in a set order", () => {
  test("plates, then trunking, rails and earth bars, then devices, then the rest, whatever was added first", () => {
    const { project: p, sheets } = fresh();
    const plate = sheets.doorPlate;
    // A rail added last still draws before the devices.
    const rail = plate.gaItems!.find((i) => i.kind === "rail")!;
    plate.gaItems = [...plate.gaItems!.filter((i) => i !== rail), rail];
    const kinds = drawnGaItems(p as Project, plate).map((d) => d.it.kind);
    const rank = (k: string) => (k === "label" ? 0 : k === "trunking" || k === "rail" || k === "earthbar" || k === "shelf" ? 1 : k === "device" ? 2 : 3);
    const ranks = kinds.map(rank);
    expect([...ranks].sort((a, b) => a - b)).toEqual(ranks);
  });
});

describe("E243: a legend loses its box only where a plate covers the device and its legend wholly", () => {
  test("the device's middle on a plate isn't enough; device and legend inside it are", () => {
    const page = { gaItems: [{ id: "lp", kind: "label", x: 0, y: 0, w: 50, h: 30 }] } as never;
    const dev = { x: 10, y: 10, w: 20, h: 20 };
    expect(plateUnder(page, dev)).toBeDefined();
    expect(plateUnder(page, { x: 40, y: 10, w: 20, h: 10 })).toBeUndefined();
    expect(plateUnder(page, dev, { x: 10, y: 22, w: 20, h: 12 })).toBeUndefined();
    expect(plateUnder(page, dev, { x: 10, y: 20, w: 20, h: 8 })).toBeDefined();
  });
});
