/** v0.9.x7 PR 6: shapes for the generic part, a drawing pocket and a UPS sled (v0.9 E285). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { panelPlates } from "./ga";
import { newProject, SHAPE_NAMES, type Project } from "./model";
import { addGaDevice, addGaItem, ensurePanel, POCKET, SLED_D, setGenericShape, setPanelSize, setPocketPaper, updateGaItem } from "./ops";
import { panel3d } from "./panel3d";
import { pocketModel, sledModel } from "./partmodels";
import { bounds } from "./solids";
import { parseProject } from "./validate";

function panel() {
  const p: Project = newProject("t");
  ensurePanel(p);
  setPanelSize(p, { w: 800, h: 1000, d: 300 });
  const plate = panelPlates(p)[0]!;
  const back = p.pages.find((x) => x.ga?.view === "door-back")!;
  return { p, plate, back };
}

describe("v0.9 E285: shapes for the generic part", () => {
  test("Shape, a box to start: a drawing pocket starts A4 portrait about its middle, and takes the shape's name; its paper turned", () => {
    const { p, back } = panel();
    const it = addGaDevice(p, back.id, { name: "Generic part", x: 300, y: 300, w: 100, h: 80 });
    expect(it.shape).toBeUndefined();
    setGenericShape(p, back.id, it.id, "pocket");
    expect([it.shape, it.text, it.w, it.h, it.depth, it.x + it.w / 2, it.y + it.h / 2]).toEqual(["pocket", "Drawing pocket", 240, 320, 30, 350, 340]);
    setPocketPaper(p, back.id, it.id, "landscape");
    expect([it.w, it.h]).toEqual([POCKET.landscape.w, POCKET.landscape.h]);
    // Its size its own after.
    updateGaItem(p, back.id, it.id, { w: 250 });
    expect(it.w).toBe(250);
    setGenericShape(p, back.id, it.id, null);
    expect(it.shape).toBeUndefined();
    expect(it.text).toBe("Drawing pocket");
  });
  test("a UPS sled: 200 deep where it has none, its size and name kept; only a generic part has a shape", () => {
    const { p, plate } = panel();
    const sled = addGaDevice(p, plate.id, { name: "Tray", x: 50, y: 600, w: 300, h: 120 });
    setGenericShape(p, plate.id, sled.id, "sled");
    expect([sled.shape, sled.text, sled.w, sled.h, sled.depth]).toEqual(["sled", "Tray", 300, 120, SLED_D]);
    const deep = addGaDevice(p, plate.id, { name: "Generic part", x: 400, y: 600, w: 200, h: 100, depth: 150 });
    setGenericShape(p, plate.id, deep.id, "sled");
    expect([deep.text, deep.depth]).toEqual([SHAPE_NAMES.sled, 150]);
    const rail = addGaItem(p, plate.id, { kind: "rail", x: 20, y: 20, w: 200, h: 35 });
    expect(() => setGenericShape(p, plate.id, rail.id, "sled")).toThrow("Only a generic part has a shape");
  });
  test("kept by a save; anything else read back is a box", () => {
    const { p, plate } = panel();
    const a = addGaDevice(p, plate.id, { name: "Generic part", x: 50, y: 600, w: 300, h: 120 });
    setGenericShape(p, plate.id, a.id, "sled");
    const b = addGaDevice(p, plate.id, { name: "Odd", x: 400, y: 600, w: 100, h: 100 });
    (b as { shape?: string }).shape = "teapot";
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    const items = back.pages.find((x) => x.id === plate.id)!.gaItems!;
    expect(items.find((x) => x.id === a.id)!.shape).toBe("sled");
    expect(items.find((x) => x.id === b.id)!.shape).toBeUndefined();
  });
  test("in 3D: a pocket a grey tray open at its top with drawings in it; a sled a tray along its top edge, braced to the plate", () => {
    const pocket = pocketModel({ w: 240, h: 320, d: 30 });
    const b = bounds(pocket);
    expect([b.x[0], b.x[1], b.y[0], b.y[1]]).toEqual([0, 240, 0, 320]);
    // Its front two thirds of its height, its drawings' tops above it, and DRAWINGS on it.
    expect(pocket.some((s) => s.t === "box" && Math.abs(s.y[0] - 320 / 3) < 0.01 && s.z[1] === 30)).toBe(true);
    expect(pocket.some((s) => s.t === "box" && s.c === "#f1f1ec" && s.y[0] < 320 / 3)).toBe(true);
    expect(pocket.some((s) => s.t === "text" && s.s === "DRAWINGS")).toBe(true);
    const sled = sledModel({ w: 300, h: 120, d: 200 });
    const t = bounds(sled);
    // Its tray along its top edge, its lips above it, as deep as the part; its braces' feet on the plate.
    expect([t.x, t.y, t.z]).toEqual([[0, 300], [-15, 120], [0, 200]]);
    expect(sled.filter((s) => s.t === "prism")).toHaveLength(2);
  });
  // KS-01's tray was one till v0.9 E931, a shelf since (v09x19e931.test.ts).
  test("KS-01's pocket inside the door, in 3D; a part standing on a sled has its foot on the sled's top edge", () => {
    const pocket = panel3d(buildKs01(null).project)!.blocks.find((x) => x.name === "Drawing pocket")!;
    expect(pocket.door).toBe(true);
    expect(pocket.model!.some((s) => s.t === "text" && s.s === "DRAWINGS")).toBe(true);
    const { p, plate } = panel();
    const sled = addGaDevice(p, plate.id, { name: "Tray", tag: "TR1", x: 50, y: 600, w: 300, h: 120 });
    setGenericShape(p, plate.id, sled.id, "sled");
    const box = addGaDevice(p, plate.id, { name: "Box", tag: "BX1", x: 100, y: 200, w: 60, h: 90, depth: 60 });
    updateGaItem(p, plate.id, box.id, { stands: sled.id });
    const v = panel3d(p)!;
    const [tray, on] = ["TR1", "BX1"].map((n) => v.blocks.find((x) => x.name === n)!);
    expect(tray!.model!.filter((s) => s.t === "prism")).toHaveLength(2);
    expect(on!.y[1]).toBe(tray!.y[0]);
  });
  test("its Properties: Shape, and a pocket's paper", () => {
    const g = readFileSync("src/web/components/GaProps.svelte", "utf8");
    // Rows of the grid (v0.9 E414): its shape, and a pocket's paper a drop-down (ruled 08:24).
    expect(g).toContain("return setGenericShape(p, pid, it.id, (value || null) as GenericShape | null);");
    expect(g).toContain('add({ id: "paper", category: c, label: "Its paper", value: it.h >= it.w ? "portrait" : "landscape", editor: dd([gopt("portrait", "A4 portrait"), gopt("landscape", "A4 landscape")])');
    expect(g).toContain('return setPocketPaper(p, pid, it.id, value as "portrait" | "landscape");');
  });
});
