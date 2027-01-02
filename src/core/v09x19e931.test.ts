import { readFileSync } from "node:fs";
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { checkProject } from "./checks";
import { deviceLabels, labelPlaces } from "./devicelabels";
import { drawnGaItems, panelPlates, pickOrder, syncDoorDevices } from "./ga";
import { inventory } from "./inventory";
import { clone, FORMAT_VERSION, GENERIC_SHAPES, newProject, SHAPE_NAMES, type Project } from "./model";
import { oneLabel } from "./onelabel.testkit";
import { addGaDevice, ensurePanel, moveGaItems, setGenericShape, setPanelSize, SLED_D, updateGaItem } from "./ops";
import { panel3d } from "./panel3d";
import { shelfModel } from "./partmodels";
import { billOfMaterials } from "./schedules";
import { bounds } from "./solids";
import { SHELF, standsFor } from "./stands";
import { parseProject } from "./validate";

// v0.9 E931 (ruled 1 Jan 2027, 20:22, on a picture of a steel shelf: "How are we handling the vertical component of it. or
// would you just make a box up for it's entire dimension, then place the UPS inside this box?"): a generic part's shape,
// Shelf, drawn at its full size from the front, its width by the height of its back; what stands on it stands on its floor,
// inside that outline. So its back is what's marked out and screwed down, and nothing's put behind what's on it. Found on a
// print of the pack: a tray was drawn as high as it's thick, and the UPS stood on its top edge.
function panel(shelfAt = { x: 100, y: 500, w: 300, h: 250 }) {
  const p: Project = newProject("t");
  ensurePanel(p);
  setPanelSize(p, { w: 800, h: 1000, d: 300 });
  const plate = panelPlates(p)[0]!;
  const shelf = addGaDevice(p, plate.id, { name: "Generic part", tag: "SH1", ...shelfAt });
  setGenericShape(p, plate.id, shelf.id, "shelf");
  const ups = addGaDevice(p, plate.id, { name: "UPS", tag: "UPS-01", x: 150, y: 100, w: 140, h: 200, depth: 180 });
  return { p, plate, shelf, ups, stand: () => updateGaItem(p, plate.id, ups.id, { stands: shelf.id }), foot: () => ups.y + ups.h, floor: () => shelf.y + shelf.h - SHELF.t };
}
const ks = buildKs01(null);

describe("v0.9 E931: a shelf, as a shape for the generic part", () => {
  test("beside UPS sled: it takes the shape's name, and 200 deep where it has none; kept by a save", () => {
    expect([...GENERIC_SHAPES]).toEqual(["pocket", "sled", "shelf", "louvre"]);
    const { p, plate, shelf } = panel();
    expect([shelf.shape, shelf.text, shelf.w, shelf.h, shelf.depth]).toEqual(["shelf", SHAPE_NAMES.shelf, 300, 250, SLED_D]);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.pages.find((x) => x.id === plate.id)!.gaItems!.find((x) => x.id === shelf.id)!.shape).toBe("shelf");
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(143);
  });
  test("what stands on it stands on its floor, inside its outline, between its sides; it goes with it, and is off it dragged clear", () => {
    const { p, plate, shelf, ups, stand, foot, floor } = panel();
    expect(standsFor(plate, ups).map((x) => x.id)).toEqual([shelf.id]);
    stand();
    expect([foot(), ups.x]).toEqual([floor(), 150]);
    // Inside it: its top under the back's top, its sides between the shelf's.
    expect([ups.y > shelf.y, ups.x >= shelf.x + SHELF.t, ups.x + ups.w <= shelf.x + shelf.w - SHELF.t]).toEqual([true, true, true]);
    moveGaItems(p, plate.id, [shelf.id], [40, -60]);
    expect([foot(), ups.x]).toEqual([floor(), 190]);
    // Along it as far as its side, and no further.
    moveGaItems(p, plate.id, [ups.id], [120, 0]);
    expect([ups.stands, ups.x + ups.w]).toEqual([shelf.id, shelf.x + shelf.w - SHELF.t]);
    updateGaItem(p, plate.id, shelf.id, { h: 300 });
    syncDoorDevices(p);
    expect(foot()).toBe(floor());
    moveGaItems(p, plate.id, [ups.id], [0, -60]);
    expect(ups.stands).toBeUndefined();
  });
  test("one wider than it is stands in its middle; its shape changed, what's on it goes to the tray's top edge and back", () => {
    const { p, plate, shelf, ups, stand, foot, floor } = panel({ x: 100, y: 500, w: 120, h: 250 });
    stand();
    expect(ups.x + ups.w / 2).toBe(shelf.x + shelf.w / 2);
    setGenericShape(p, plate.id, shelf.id, "sled");
    expect(foot()).toBe(shelf.y);
    setGenericShape(p, plate.id, shelf.id, "shelf");
    expect(foot()).toBe(floor());
    setGenericShape(p, plate.id, shelf.id, null);
    expect(foot()).toBe(shelf.y);
  });
  test("drawn behind what's on it and picked after it, whichever was added first; its lip over its foot, its name on it", () => {
    const { p, plate, shelf, ups, stand } = panel();
    stand();
    plate.gaItems!.reverse();
    const order = drawnGaItems(p, plate).map((d) => d.it.id);
    expect(order.indexOf(shelf.id)).toBeLessThan(order.indexOf(ups.id));
    const picks = pickOrder(plate.gaItems!).map((it) => it.id);
    expect(picks.indexOf(ups.id)).toBeLessThan(picks.indexOf(shelf.id));
    const layer = readFileSync(new URL("../web/components/GaLayer.svelte", import.meta.url), "utf8");
    expect(layer).toContain('{#each drawn.filter((d) => isShelf(d.it)) as d (d.it.id + (d.own ? "" : "~") + "lip")}');
    expect(layer).toContain("{#if !sp?.length && !isShelf(it)}");
  });
  test("in 3D: its back the part's size, its floor as deep, two sides sloping down to a lip along its front", () => {
    const m = shelfModel({ w: 300, h: 250, d: 200 });
    const b = bounds(m);
    expect([b.x, b.y, b.z]).toEqual([[0, 300], [0, 250], [0, 200]]);
    const boxes = m.flatMap((s) => (s.t === "box" ? [[s.x, s.y, s.z]] : []));
    expect(boxes).toContainEqual([[0, 300], [0, 250], [0, SHELF.t]]);
    expect(boxes).toContainEqual([[0, 300], [250 - SHELF.t, 250], [0, 200]]);
    expect(boxes).toContainEqual([[0, 300], [250 - SHELF.lip, 250], [200 - SHELF.t, 200]]);
    expect(m.filter((s) => s.t === "prism")).toHaveLength(2);
  });
  test("the pack: its back marked out and screwed down, its size in its line; what's on it has no marks, and a step of its own", () => {
    const { p, shelf, ups, stand } = panel();
    stand();
    const pack = buildPack(p);
    const outlines = pack.flatMap((q) => q.outlines ?? []);
    expect(outlines.map((o) => [o.what, o.size, o.across, o.down])).toEqual([["SH1 · Shelf, 300 × 250 × 200", "300 × 250", [100, 400], [500, 750]]]);
    expect(outlines.some((o) => o.id === ups.id)).toBe(false);
    const on = pack.find((q) => q.title === "On SH1: what stands on it")!;
    expect(on.rows.map((r) => r.tag)).toEqual(["UPS-01"]);
    // The shelf fitted already, light, round it.
    expect(on.items.filter((i) => [shelf.id, ups.id].includes(i.id)).map((i) => i.heavy)).toEqual([false, true]);
    expect(billOfMaterials(p).find((r) => r.tags === "SH1")).toMatchObject({ item: "Shelf, 300 × 250 × 200", quantity: 1 });
    expect(inventory(p).parts.map((r) => r.what)).toContain("Shelf, 300 × 250 × 200");
  });
  test("labels: its own over it; what's on it, on the shelf's back above it. One with a terminal strip between it and the run above isn't on that run", () => {
    const { plant } = ks;
    const p = oneLabel(clone(ks.project));
    const plate = panelPlates(p)[1]!;
    const shelf = plate.gaItems!.find((x) => x.tag === "SH1")!;
    const ups = plate.gaItems!.find((x) => x.module === plant.ups2!.id)!;
    const at = (id: string) => labelPlaces(p, plate).find((l) => l.id === id)!;
    const [s, u] = [at(shelf.id), at(ups.id)];
    // Both on the run at the plate's top before, on one spot, over the strips between.
    expect([s.run, u.run]).toEqual([undefined, undefined]);
    expect([s.y + s.h, u.y + u.h]).toEqual([shelf.y - 2, ups.y - 2]);
    expect(u.y).toBeGreaterThan(shelf.y);
    const where = (id: string) => deviceLabels(p).find((l) => l.id === id)!.where;
    expect([where(shelf.id), where(ups.id)]).toEqual(["Backplate C2; no trunking above it: on the backplate above it", "Backplate C2; on its shelf's back, above it"]);
  });
  test("KS-01's: the second UPS on its floor, in 3D too, and Check with nothing to say of either", () => {
    const { project: p, plant } = ks;
    const plate = panelPlates(p)[1]!;
    const shelf = plate.gaItems!.find((x) => x.tag === "SH1")!;
    const ups = plate.gaItems!.find((x) => x.module === plant.ups2!.id)!;
    expect([shelf.shape, ups.stands, ups.y + ups.h]).toEqual(["shelf", shelf.id, shelf.y + shelf.h - SHELF.t]);
    const down = buildPack(p).filter((q) => q.title === "Screwed down").flatMap((q) => q.rows.map((r) => r.tag));
    expect([down.includes("SH1"), down.includes("T14-23")]).toEqual([true, false]);
    expect(checkProject(p).filter((m) => (m.ids ?? []).some((id) => id === shelf.id || id === ups.id)).map((m) => m.message)).toEqual([]);
    const v = panel3d(p)!;
    const [s, u] = [v.blocks.find((x) => x.name === "SH1")!, v.blocks.find((x) => x.name.includes("T14-23"))!];
    expect(u.y[1]).toBe(s.y[1] - SHELF.t);
    expect([u.x[0] > s.x[0], u.x[1] < s.x[1], u.z[1] <= s.z[1]]).toEqual([true, true, true]);
  });
});
