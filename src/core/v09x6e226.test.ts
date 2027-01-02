/** v0.9.x6 PR 2: what's purely physical is the generic part, and a part can stand on one (E226, over v0.9 E196's metal shelf). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildPack, outlinesOf, piecesOf } from "./buildpack";
import { checkProject } from "./checks";
import { deviceRows } from "./devicerows";
import { SUITS, depthClashes, depthOf, enclosureBoxes, panelPlates, placedAs, syncDoorDevices } from "./ga";
import { newProject, type GaItem, type Page, type Project } from "./model";
import { addGaDevice, addGaItem, addPlant, addProjectDevice, deleteGaItems, dropGaDevice, ensurePanel, moveGaItems, rotateGaItems, setPanelSize, updateGaItem, updateProjectDevice } from "./ops";
import { panel3d } from "./panel3d";
import { billOfMaterials } from "./schedules";
import { SHELF, standsFor } from "./stands";
import { parseProject } from "./validate";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
/** The entry's own case: a tray, 250 wide, 20 high and 150 deep, and a UPS beside it. */
function setUp() {
  const p: Project = newProject("t");
  ensurePanel(p);
  setPanelSize(p, { w: 800, h: 1000, d: 300 });
  const pg: Page = panelPlates(p)[0]!;
  const tray = addGaDevice(p, pg.id, { name: "UPS tray", tag: "TR1", x: 175, y: 600, w: 250, h: 20, depth: 150 });
  const ups = addPlant(p, "UPS-01", "UPS", ["L", "N"], { prefix: "T" });
  ups.device = addProjectDevice(p, { name: "UPS", maker: "", part: "", kind: "plant", w: 150, h: 200, d: 120 }).id;
  const it = addGaItem(p, pg.id, { kind: "device", x: 500, y: 100, w: 150, h: 200, refs: [], module: ups.id });
  const foot = () => it.y + it.h;
  return { p, pg, tray, it, foot, stand: () => updateGaItem(p, pg.id, it.id, { stands: tray.id }) };
}
const page = (p: Project, view: string) => p.pages.find((x) => x.surface && x.ga?.view === view)!;
const said = (p: Project, it: GaItem) => checkProject(p).filter((f) => f.ids?.includes(it.id)).map((f) => f.message);

describe("v0.9 E226: the generic part", () => {
  test("a part set to stand on it: its foot on the top edge, kept there as either's sized; it goes with it, and dragged clear it's off", () => {
    const { p, pg, tray, it, foot, stand } = setUp();
    expect(standsFor(pg, it).map((x) => x.id)).toEqual([tray.id]);
    stand();
    expect([it.stands, foot(), it.x + it.w / 2 <= tray.x + tray.w]).toEqual([tray.id, tray.y, true]);
    const dx = it.x - tray.x;
    moveGaItems(p, pg.id, [tray.id], [-50, 120]);
    expect([it.x - tray.x, foot()]).toEqual([dx, tray.y]);
    // Along it, and a little off it: back on its top edge.
    moveGaItems(p, pg.id, [it.id], [-30, 12]);
    expect([it.stands, it.x - tray.x, foot()]).toEqual([tray.id, dx - 30, tray.y]);
    updateProjectDevice(p, p.plant[0]!.device!, { h: 260 });
    syncDoorDevices(p);
    expect([it.h, foot()]).toEqual([260, tray.y]);
    updateGaItem(p, pg.id, tray.id, { y: 500 });
    syncDoorDevices(p);
    expect(foot()).toBe(500);
    dropGaDevice(p, pg.id, it.id, { x: it.x, y: 20 });
    expect([it.stands, it.y]).toEqual([undefined, 20]);
  });
  test("set to nothing it stays where it is; what it stood on deleted, it's let go; only a generic part on its backplate can be stood on", () => {
    const { p, pg, tray, it, stand } = setUp();
    stand();
    const at = [it.x, it.y];
    updateGaItem(p, pg.id, it.id, { stands: undefined });
    expect([it.stands, it.x, it.y]).toEqual([undefined, ...at] as never);
    stand();
    const other = addGaItem(p, pg.id, { kind: "earthbar", x: 10, y: 900, w: 160, h: 20 });
    expect(() => updateGaItem(p, pg.id, it.id, { stands: other.id })).toThrow("Only a generic part on the same backplate");
    // Nothing stands on what stands on something, nor the other way about.
    const box = addGaDevice(p, pg.id, { name: "Box", x: 10, y: 10, w: 40, h: 40 });
    expect(() => updateGaItem(p, pg.id, box.id, { stands: it.id })).toThrow("Only a generic part");
    expect(() => updateGaItem(p, pg.id, tray.id, { stands: box.id })).toThrow("can't stand on another part");
    deleteGaItems(p, pg.id, [tray.id, box.id]);
    syncDoorDevices(p);
    expect([it.stands, it.x, it.y]).toEqual([undefined, ...at] as never);
    expect(() => updateGaItem(p, pg.id, it.id, { stands: tray.id })).toThrow("can't stand on another part");
  });
  test("its depth: typed on it, cleared by nothing, kept by a save, and only a generic part's", () => {
    const { p, pg, tray, it, stand } = setUp();
    stand();
    expect(depthOf(p, tray)).toBe(150);
    const back = parseProject(JSON.parse(JSON.stringify(p))).pages.find((x) => x.id === pg.id)!.gaItems!;
    expect([back.find((x) => x.id === tray.id)!.depth, back.find((x) => x.id === it.id)!.stands]).toEqual([150, tray.id]);
    updateGaItem(p, pg.id, tray.id, { depth: undefined });
    expect([tray.depth, depthOf(p, tray)]).toEqual([undefined, null]);
    expect(() => updateGaItem(p, pg.id, tray.id, { depth: -4 })).toThrow("more than 0");
    updateGaItem(p, pg.id, it.id, { depth: 99 });
    expect([it.depth, depthOf(p, it)]).toEqual([undefined, 120]);
    // Turned a quarter turn as any part is: it has no device to say its size.
    rotateGaItems(p, pg.id, [tray.id]);
    expect([tray.w, tray.h]).toEqual([20, 250]);
  });
  test("on the bill by its name; in the pack marked out and screwed down, and what stands on it neither, in a step after", () => {
    const { p, tray, it, stand } = setUp();
    stand();
    expect(billOfMaterials(p).find((r) => r.item === "UPS tray")).toMatchObject({ quantity: 1, tags: "TR1" });
    const steps = buildPack(p);
    const of = (id: string) => steps.filter((s) => s.items.some((x) => x.id === id && x.heavy)).map((s) => s.title);
    expect([of(tray.id), of(it.id)]).toEqual([["Screwed down"], ["On TR1: what stands on it"]]);
    const rows = steps.flatMap((s) => s.rows);
    // What it is, and its tag beside it (v0.9 E907).
    expect(rows.find((r) => r.tag === "TR1")).toMatchObject({ what: "UPS tray", across: "175 to 425 (325)", down: "600 to 620 (330)" });
    expect(rows.find((r) => r.tag === "UPS-01" && r.note)!.note).toBe("stands on TR1, not fixed");
    const marked = piecesOf(p).flatMap((pc) => outlinesOf(p, pc)).map((o) => o.what);
    expect([marked.filter((x) => x === "TR1 · UPS tray").length, marked.some((x) => x.includes("UPS-01"))]).toEqual([1, false]);
  });
  test("Check asks nothing of how a standing part's mounted", () => {
    const { p, pg, it, stand } = setUp();
    updateProjectDevice(p, p.plant[0]!.device!, { mounting: ["door"] });
    const asked = () => said(p, it).filter((m) => /screwed|ticked/.test(m)).length;
    expect([placedAs(p, pg, it), asked()]).toEqual(["backplate", 1]);
    stand();
    expect(asked()).toBe(0);
  });
  test("in 3D a block its width, height and depth, the part standing on its top; with no depth, dashed at a guess", () => {
    const { p, pg, tray, it, stand } = setUp();
    stand();
    const block = (id: string) => panel3d(p)!.blocks.find((b) => b.id === id)!;
    const [t, u] = [block(tray.id), block(it.id)];
    expect([t.x[1] - t.x[0], t.y[1] - t.y[0], t.z[1] - t.z[0], !!t.guessed]).toEqual([250, 20, 150, false]);
    expect([u.y[1], u.z[0]]).toEqual([t.y[0], t.z[0]]);
    updateGaItem(p, pg.id, tray.id, { depth: undefined });
    expect(block(tray.id).guessed).toBe(true);
  });
  test("its depth's read by the depth check: on the plate, and behind the door, and against the enclosure's; empty, passed over", () => {
    const { p, pg, tray, stand } = setUp();
    stand();
    expect(enclosureBoxes(p)!.backplate.find((b) => b.it.id === tray.id)!.z).toEqual([51, 201]);
    expect(depthClashes(p)).toEqual([]);
    // A screen on the door in front of it, 120 behind the door: 201 and 120 in 300.
    const screen = addGaDevice(p, page(p, "door-front").id, { name: "Operator screen", tag: "HMI1", x: 250, y: 560, w: 100, h: 80, depth: 120, cutout: "92 x 72" });
    expect(depthClashes(p).length).toBe(1);
    // Measured from the enclosure's depth: behind the door's inside face.
    expect(enclosureBoxes(p)!.door.find((b) => b.it.id === screen.id)!.z).toEqual([180, 300]);
    updateGaItem(p, page(p, "door-front").id, screen.id, { depth: undefined });
    expect(depthClashes(p)).toEqual([]);
  });
  test("a bracket on a side is screwed down and not asked for a cut-out; given one, it goes through; on the door it's asked", () => {
    const { p } = setUp();
    const side = p.pages.find((x) => x.ga?.view === "side-left")!;
    const bracket = addGaDevice(p, side.id, { name: "Bracket", x: 40, y: 300, w: 60, h: 30, depth: 40 });
    expect([placedAs(p, side, bracket), said(p, bracket)]).toEqual(["backplate", []]);
    expect(buildPack(p).find((s) => s.items.some((x) => x.id === bracket.id && x.heavy))!.title).toBe("Screwed down");
    updateGaItem(p, side.id, bracket.id, { cutout: "40 x 20" });
    expect([placedAs(p, side, bracket), said(p, bracket)]).toEqual(["side", []]);
    const door = page(p, "door-front");
    const screen = addGaDevice(p, door.id, { name: "Operator screen", tag: "HMI1", x: 250, y: 60, w: 100, h: 80 });
    expect(said(p, screen)).toEqual([expect.stringMatching(/HMI1 has no cut-out set: set its cut-out$/)]);
  });
  test("the metal shelf's gone: no tool, no Suits, no size, no row in Design's Parts; a library one keeps its words", () => {
    expect(SUITS.some((s) => s.key === "shelf")).toBe(false);
    expect(read("web/partkeys.ts")).not.toContain("ga-shelf");
    expect(read("web/partkeys.ts")).toContain('{ tool: "ga-device", kind: "device", name: "Generic part"');
    const { p } = setUp();
    expect(deviceRows(p).some((r) => r.tag === "TR1")).toBe(false);
  });
  // On a shelf's floor since v0.9 E931 (a tray's top edge before).
  test("KS-01, sheet 13: the second UPS on its shelf, and a bracket on the left side, with no finding of any", () => {
    const { project: p, plant } = buildKs01(null);
    const plate = panelPlates(p)[1]!;
    const shelf = plate.gaItems!.find((x) => x.tag === "SH1")!;
    const ups = plate.gaItems!.find((x) => x.module === plant.ups2!.id)!;
    const bracket = page(p, "side-left").gaItems!.find((x) => x.text === "Cable bracket")!;
    expect([ups.stands, ups.y + ups.h]).toEqual([shelf.id, shelf.y + shelf.h - SHELF.t]);
    expect([shelf, ups, bracket].flatMap((x) => said(p, x))).toEqual([]);
  });
});
