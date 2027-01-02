/**
 * The largest panel the build pack is held to (v0.9 E932, ruled 1 Jan 2027, 20:45), for its tests and to look at, never one
 * of the examples: a modular enclosure 2200 high, a section 1000 wide with one door beside one 1600 wide with a door of two
 * leaves, a backplate in each. CP-02's drawing and its door and plate are the first section's; the second's are filled from
 * corner to corner, so a page that draws it too small, or runs a list into it, shows.
 */
import { panelPlates, plateRect } from "../core/ga";
import type { Project } from "../core/model";
import { addGaItem, setPanelSize, splitDoor, splitPlate } from "../core/ops";
import { buildCp02 } from "./cp02";

export function buildLargest(): Project {
  const { project: p } = buildCp02(null);
  p.project = { ...p.project, title: "Largest panel", panelName: "LARGEST PANEL" };
  setPanelSize(p, { w: 2600, h: 2200, d: 400 });
  const front = p.pages.find((x) => x.surface && x.ga?.view === "door-front")!;
  splitDoor(p, front.id, 0, 0, "down", 1000);
  splitDoor(p, front.id, 1, 0, "down", 800);
  splitPlate(p, panelPlates(p)[0]!.id, "down", 1000);
  // The two leaves: rows of engraved plates, each with its lamps and its switch through it, and meters at the top.
  for (const x0 of [1000, 1800]) {
    for (let i = 0; i < 3; i++) addGaItem(p, front.id, { kind: "device", x: x0 + 110 + i * 220, y: 300, w: 96, h: 96, text: `METER ${i + 1}`, cutout: "92 x 92" });
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 4; c++) {
        const [x, y] = [x0 + 60 + c * 175, 620 + r * 200];
        addGaItem(p, front.id, { kind: "label", x, y, w: 155, h: 170, text: `PUMP ${r * 4 + c + 1}` });
        for (const [dx, dy, what] of [[40, 45, "RUN"], [115, 45, "FAULT"], [77.5, 115, "HAND-OFF-AUTO"]] as const) addGaItem(p, front.id, { kind: "device", x: x + dx - 15, y: y + dy - 15, w: 30, h: 30, text: `PUMP ${r * 4 + c + 1} ${what}`, cutout: "Ø22.5" });
      }
    // One right in the bottom corner, and a plate that's stuck on.
    addGaItem(p, front.id, { kind: "label", x: x0 + 560, y: 2080, w: 200, h: 80, text: "MADE BY", fixing: "adhesive" } as never);
  }
  const plate = panelPlates(p)[1]!;
  // The plate itself, short of its section all round.
  const { w: W, h: H } = plateRect(plate.ga!, p.panel);
  const put = (item: Record<string, unknown>) => addGaItem(p, plate.id, item as never);
  for (const x of [40, W / 2 - 30, W - 100]) put({ kind: "trunking", x, y: 40, w: 60, h: H - 80, depth: 80 });
  for (let r = 0; r < 6; r++) for (const [x, w] of [[100, W / 2 - 130], [W / 2 + 30, W / 2 - 130]] as const) put({ kind: "trunking", x, y: 40 + r * 320, w, h: 60, depth: 80 });
  for (let r = 0; r < 3; r++) for (const [x, w] of [[120, W / 2 - 170], [W / 2 + 50, W / 2 - 170]] as const) put({ kind: "rail", x, y: 240 + r * 320, w, h: 35 });
  for (let i = 0; i < 6; i++) put({ kind: "device", x: 130 + (i % 3) * 190 + (i > 2 ? W / 2 - 70 : 0), y: 1090, w: 150, h: 220, text: `DRIVE ${i + 1}` });
  for (let i = 0; i < 4; i++) put({ kind: "device", x: 140 + (i % 2) * 260 + (i > 1 ? W / 2 - 70 : 0), y: 1420, w: 180, h: 190, text: `TRANSFORMER ${i + 1}` });
  put({ kind: "earthbar", x: 130, y: 1760, w: 500, h: 20, hole: "M6", points: 20 });
  put({ kind: "earthbar", x: W / 2 + 60, y: 1760, w: 500, h: 15, hole: "M5", points: 20 });
  for (const x of [W / 2 - 250, W - 260]) put({ kind: "device", x, y: 1820, w: 60, h: 60, text: "TO THE DOOR", cutout: "Ø50" });
  for (let i = 0; i < 6; i++) put({ kind: "label", x: 130 + (i % 3) * 190 + (i > 2 ? W / 2 - 70 : 0), y: 1320, w: 120, h: 30, text: `DRIVE ${i + 1}` });
  return p;
}
