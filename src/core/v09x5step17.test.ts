/** v0.9.x5 step 17: a metal shelf, and a part standing on it (E196). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildPack, marksOf, piecesOf } from "./buildpack";
import { checkProject } from "./checks";
import { deviceRows, rowPlaced, rowTarget } from "./devicerows";
import { depthClashes, enclosureBoxes, gaItemName, panelPlates, placedAs } from "./ga";
import { newProject, type GaItem, type Page, type Project } from "./model";
import { addGaItem, addPlant, addProjectDevice, addShelf, deleteGaItems, dropGaDevice, ensurePanel, moveGaItems, rotateGaItems, setDevices, setPanelSize, updateGaItem, updateProjectDevice } from "./ops";
import { panel3d } from "./panel3d";
import { billOfMaterials } from "./schedules";
import { SHELF_SHEET, SHELF_START } from "./shelf";
import { bounds } from "./solids";
import { syncDoorDevices } from "./ga";
import { parseProject } from "./validate";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
/** A panel with a shelf and a UPS beside it. */
function setUp() {
  const p: Project = newProject("t");
  ensurePanel(p);
  setPanelSize(p, { w: 800, h: 1000, d: 300 });
  const pg: Page = panelPlates(p)[0]!;
  const shelf = addShelf(p, pg.id, [300, 600]);
  const ups = addPlant(p, "UPS-01", "UPS", ["L", "N"], { prefix: "T" });
  ups.device = addProjectDevice(p, { name: "UPS", maker: "", part: "", kind: "plant", w: 150, h: 200, d: 120 }).id;
  const it = addGaItem(p, pg.id, { kind: "device", x: 500, y: 100, w: 150, h: 200, refs: [], module: ups.id });
  const foot = () => it.y + it.h;
  const tray = () => shelf.y + shelf.h - SHELF_SHEET;
  return { p, pg, shelf, it, foot, tray, stand: () => updateGaItem(p, pg.id, it.id, { stands: shelf.id }) };
}

describe("v0.9 E196: a metal shelf", () => {
  test("placed on a backplate alone, of a device with its three sizes, tagged SH1 on; the next one the same device", () => {
    const { p, pg, shelf } = setUp();
    expect([shelf.kind, shelf.tag, shelf.w, shelf.h, p.devices!.find((d) => d.id === shelf.device)!.d]).toEqual(["shelf", "SH1", SHELF_START.w, SHELF_START.h, SHELF_START.d]);
    const two = addShelf(p, pg.id, [300, 800]);
    expect([two.tag, two.device === shelf.device]).toEqual(["SH2", true]);
    expect(() => addShelf(p, p.pages.find((x) => x.surface && x.ga?.view === "door-front")!.id, [100, 100])).toThrow("A shelf doesn't go on a door front");
    expect(gaItemName(p, two)).toBe("SH2");
    // Its size is its device's: never sized or turned on the layout.
    expect(() => updateGaItem(p, pg.id, shelf.id, { w: 400 })).toThrow("change it in Devices");
    rotateGaItems(p, pg.id, [shelf.id]);
    expect([shelf.w, shelf.h]).toEqual([250, 60]);
    updateProjectDevice(p, shelf.device!, { w: 320, h: 80 });
    syncDoorDevices(p);
    expect([shelf.w, shelf.h, two.w]).toEqual([320, 80, 320]);
    // A device made a shelf starts with one's sizes.
    const d = addProjectDevice(p, { name: "S", maker: "", part: "", kind: "", w: 20, h: 40, d: 0 });
    updateProjectDevice(p, d.id, { kind: "shelf" });
    expect([d.w, d.h, d.d]).toEqual([250, 60, 150]);
  });
  test("a part set to stand on it: its foot on the tray, kept there as either's sized; it goes with the shelf, and dragged clear it's off", () => {
    const { p, pg, shelf, it, foot, tray, stand } = setUp();
    stand();
    expect([it.stands, foot(), it.x + it.w / 2 <= shelf.x + shelf.w]).toEqual([shelf.id, tray(), true]);
    const dx = it.x - shelf.x;
    moveGaItems(p, pg.id, [shelf.id], [-50, 120]);
    expect([it.x - shelf.x, foot()]).toEqual([dx, tray()]);
    // Along it, and a little off it: back on its tray.
    moveGaItems(p, pg.id, [it.id], [-30, 12]);
    expect([it.stands, it.x - shelf.x, foot()]).toEqual([shelf.id, dx - 30, tray()]);
    updateProjectDevice(p, p.plant[0]!.device!, { h: 260 });
    syncDoorDevices(p);
    expect([it.h, foot()]).toEqual([260, tray()]);
    updateGaItem(p, pg.id, shelf.id, { y: 500 });
    syncDoorDevices(p);
    expect(foot()).toBe(tray());
    dropGaDevice(p, pg.id, it.id, { x: it.x, y: 20 });
    expect([it.stands, it.y]).toEqual([undefined, 20]);
  });
  test("set to nothing it stays where it is; its shelf deleted, it's let go; a strip, a handle and a part on no shelf's layout can't", () => {
    const { p, pg, shelf, it, stand } = setUp();
    stand();
    const at = [it.x, it.y];
    updateGaItem(p, pg.id, it.id, { stands: undefined });
    expect([it.stands, it.x, it.y]).toEqual([undefined, ...at] as never);
    stand();
    deleteGaItems(p, pg.id, [shelf.id]);
    syncDoorDevices(p);
    expect([it.stands, it.x, it.y]).toEqual([undefined, ...at] as never);
    expect(() => updateGaItem(p, pg.id, it.id, { stands: shelf.id })).toThrow("can't stand on a shelf");
  });
  test("kept by a save", () => {
    const { p, pg, shelf, it, stand } = setUp();
    stand();
    const back = parseProject(JSON.parse(JSON.stringify(p))).pages.find((x) => x.id === pg.id)!.gaItems!;
    const get = (id: string) => back.find((x) => x.id === id)!;
    expect([get(shelf.id).kind, get(shelf.id).device, get(shelf.id).tag, get(it.id).stands]).toEqual(["shelf", shelf.device, "SH1", shelf.id]);
  });
  test("on the bill with its sizes; in the pack marked out and screwed down, and what stands on it neither, in a step after", () => {
    const { p, shelf, it, stand } = setUp();
    stand();
    expect(billOfMaterials(p).find((r) => /shelf/i.test(r.item))).toMatchObject({ item: "Metal shelf, 250 wide, 60 up the plate, 150 out", quantity: 1, tags: "SH1" });
    const steps = buildPack(p);
    const of = (id: string) => steps.filter((s) => s.items.some((x) => x.id === id && x.heavy)).map((s) => s.title);
    expect([of(shelf.id), of(it.id)]).toEqual([["Screwed down"], ["On SH1: what stands on it"]]);
    const row = steps.flatMap((s) => s.rows).find((r) => r.what.startsWith("SH1"))!;
    expect([row.what, row.size, row.note]).toEqual(["SH1 · Metal shelf", "250 × 60", "bent to an L, its tray 150 out from its foot"]);
    const marked = piecesOf(p).flatMap((pc) => marksOf(p, pc)).map((m) => m.of);
    expect([marked.filter((x) => x === "SH1").length, marked.includes("UPS-01")]).toEqual([2, false]);
  });
  test("Check asks nothing of how a standing part's mounted", () => {
    const { p, pg, it, stand } = setUp();
    updateProjectDevice(p, p.plant[0]!.device!, { mounting: ["door"] });
    const said = () => checkProject(p).filter((f) => f.message.includes("UPS-01") && /screwed|ticked/.test(f.message)).length;
    expect([placedAs(p, pg, it), said()]).toEqual(["backplate", 1]);
    stand();
    expect(said()).toBe(0);
  });
  test("in 3D an L: its upright on the plate, its tray out from its foot; what stands on it on the tray, in front of the upright", () => {
    const { p, shelf, it, stand } = setUp();
    stand();
    const [s, u] = [shelf, it].map((x: GaItem) => panel3d(p)!.blocks.find((b) => b.id === x.id)!) as [ReturnType<typeof block>, ReturnType<typeof block>];
    const b = bounds(s.model!);
    expect([b.x, b.y, b.z]).toEqual([[0, 250], [0, 60], [0, 150]]);
    const boxes = s.model!.filter((x) => x.t === "box") as Extract<NonNullable<typeof s.model>[number], { t: "box" }>[];
    expect(boxes.map((x) => [x.y, x.z])).toContainEqual([[0, 60], [0, SHELF_SHEET]]);
    expect(boxes.map((x) => [x.y, x.z])).toContainEqual([[60 - SHELF_SHEET, 60], [SHELF_SHEET, 150]]);
    expect(u.y[1]).toBe(s.y[1] - SHELF_SHEET);
    expect(u.z[0]).toBe(s.z[0] + SHELF_SHEET);
  });
  test("the depth check has its tray alone, and what stands on it as far out as it is", () => {
    const { p, shelf, it, stand } = setUp();
    stand();
    const boxes = enclosureBoxes(p)!.backplate;
    const tray = boxes.find((b) => b.it.id === shelf.id)!;
    expect([tray.y[1] - tray.y[0], tray.z]).toEqual([SHELF_SHEET, [51, 201]]);
    expect(boxes.find((b) => b.it.id === it.id)!.z).toEqual([51 + SHELF_SHEET, 51 + SHELF_SHEET + 120]);
    expect(depthClashes(p)).toEqual([]);
  });
  test("a row of its own in Design's Parts, its device picked there as any part's is", () => {
    const { p, shelf } = setUp();
    const row = deviceRows(p).find((r) => r.key === `shelf:${shelf.id}`)!;
    expect([row.tag, row.type, row.what, row.suits, rowPlaced(p, row.key), rowTarget(p, row.key)]).toEqual(["SH1", "Metal shelf", "Metal shelf · 250 wide, 60 up the plate, 150 out", ["shelf"], true, shelf.id]);
    const other = addProjectDevice(p, { name: "Deep shelf", maker: "", part: "", kind: "shelf", w: 300, h: 80, d: 200 });
    setDevices(p, [row.key], other.id);
    syncDoorDevices(p);
    expect([shelf.device, shelf.w, shelf.h]).toEqual([other.id, 300, 80]);
    expect(() => setDevices(p, [row.key], p.plant[0]!.device!)).toThrow("doesn't suit SH1");
  });
  test("KS-01, sheet 13: the second UPS on a shelf, with no finding of either", () => {
    const { project: p, plant } = buildKs01(null);
    const plate = panelPlates(p)[1]!;
    const shelf = plate.gaItems!.find((x) => x.kind === "shelf")!;
    const ups = plate.gaItems!.find((x) => x.module === plant.ups2!.id)!;
    expect([ups.stands, ups.y + ups.h]).toEqual([shelf.id, shelf.y + shelf.h - SHELF_SHEET]);
    expect(checkProject(p).filter((f) => f.ids?.some((i) => i === shelf.id || i === ups.id))).toEqual([]);
  });
  test("its tool, its drawing and *Stands on*", () => {
    expect(read("web/partkeys.ts")).toContain('{ tool: "ga-shelf", kind: "shelf", name: "Metal shelf"');
    expect(read("web/components/GaLayer.svelte")).toContain('it.kind === "shelf"');
    expect(read("web/components/GaProps.svelte")).toContain("Stands on");
  });
});
const block = (b: NonNullable<ReturnType<typeof panel3d>>["blocks"][number]) => b;
