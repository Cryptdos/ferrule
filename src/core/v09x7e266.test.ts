/** v0.9 E266: a framed enclosure's backplate is 106 mm smaller each way. */
import { describe, expect, test } from "bun:test";
import { FRAME_ROOM, panelPlates, plateRect } from "./ga";
import { newProject, type Project } from "./model";
import { ensurePanel, setGaSettings, setPanelFrame, setPanelSize, splitPlate } from "./ops";

const fresh = (w: number, h: number) => {
  const p = newProject("t");
  ensurePanel(p);
  setPanelSize(p, { w, h, d: 400 });
  setPanelFrame(p, true);
  return p;
};
const rect = (p: Project, i = 0) => plateRect(panelPlates(p)[i]!.ga!, p.panel);

describe("E266: 53 mm each way inside a frame", () => {
  test("the three sizes looked at: 600 × 1400, 800 × 1200 and 1000 × 2000", () => {
    expect(FRAME_ROOM).toEqual({ side: 53, end: 53 });
    for (const [w, h, pw, ph] of [
      [600, 1400, 494, 1294],
      [800, 1200, 694, 1094],
      [1000, 2000, 894, 1894],
    ] as const)
      expect(rect(fresh(w, h))).toEqual({ x: 53, y: 53, w: pw, h: ph });
  });
  test("split in two, 53 from the enclosure's own edges and 25 from the line between", () => {
    const p = fresh(800, 1200);
    splitPlate(p, panelPlates(p)[0]!.id, "down");
    const [a, b] = [rect(p, 0), rect(p, 1)];
    expect([a.x, a.y, a.w, a.h]).toEqual([53, 53, 400 - 78, 1094]);
    expect([b.x, b.y, b.w, b.h]).toEqual([25, 53, 400 - 78, 1094]);
  });
  test("a plate with its size typed keeps it; with no frame nothing changes", () => {
    const p = fresh(800, 1200);
    setGaSettings(p, panelPlates(p)[0]!.id, { plate: { w: 600, h: 900 } });
    expect(rect(p)).toEqual({ x: 100, y: 150, w: 600, h: 900 });
    const q = fresh(800, 1200);
    setPanelFrame(q, false);
    expect(rect(q)).toEqual({ x: 25, y: 25, w: 750, h: 1150 });
  });
});
