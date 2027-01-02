/** v0.9 E926 (ruled 1 Jan 2027, 09:31): a label plate shown on a schematic sheet, or a layout. */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { paletteItems } from "../web/partkeys";
import { sheetMenu } from "../web/sheetmenu";
import { buildPack } from "./buildpack";
import { checkProject } from "./checks";
import { clipOf, pasteClip } from "./copy";
import { syncDetailFrames } from "./ga";
import { UNIT_MM } from "./geometry";
import { newProject, type Element, type GaItem, type Project } from "./model";
import { addElement, addGaPage, addGaItem, addPage, deleteGaItems, updateElement, updateGaItem } from "./ops";
import { labelPlate, platesToMake } from "./platemake";
import { billOfMaterials, cableSchedule, pointsSchedule, terminalSchedule, wireMarkerExport } from "./schedules";
import { plateChoices, plateWords, SHOWN_PLATE, shownPlate, shownStart, shownWidth } from "./shownplate";
import { benchOf, localGeometry, requireSymbol } from "./symbols";
import { takesLabel } from "./tablegrid";
import { elementTexts } from "./tags";
import { parseProject } from "./validate";
import { linkedTarget } from "./xref";

await AvoidLib.load();
const avoid = AvoidLib.getInstance();
const src = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const read = (p: Project) => parseProject(JSON.parse(JSON.stringify(p)));
/** As it's drawn, in units. */
const size = (p: Project, el: Element) => {
  const b = localGeometry(el, elementTexts(el, p)).body;
  return [b.w, b.h].map((v) => Math.round(v * 1000) / 1000);
};

/** CP-01 with one of its plates put on a schematic sheet. */
function rig() {
  const p = buildCp01(avoid).project;
  const sheet = p.pages.find((pg) => !pg.ga)!;
  const door = p.pages.find((pg) => (pg.gaItems ?? []).some((it) => it.kind === "label"))!;
  const plate = door.gaItems!.find((it) => it.kind === "label" && it.text!.startsWith("DANGER"))!;
  const put = (params: Record<string, number> = {}) => addElement(p, sheet.id, SHOWN_PLATE, [20, 20], { params: { plate: plate.id, ...params } });
  return { p, sheet, door, plate: () => door.gaItems!.find((it) => it.id === plate.id)!, put };
}

describe("v0.9 E926: a label plate shown on a sheet", () => {
  test("any size, its shape the plate's own: changed on the panel, its shape and its words follow, as wide as it was", () => {
    const { p, sheet, door, plate, put } = rig();
    const el = put({ w: 38 });
    expect([plate().w, plate().h]).toEqual([380, 50]);
    expect(size(p, el)).toEqual([38, 5]);
    for (const w of [4, 20, 61, 140]) {
      updateElement(p, sheet.id, el.id, { params: { w } });
      expect(size(p, sheet.elements.find((x) => x.id === el.id)!)).toEqual([w, Math.round(w * 5000 / 38) / 1000]);
    }
    updateElement(p, sheet.id, el.id, { params: { w: 38 } });
    updateGaItem(p, door.id, plate().id, { w: 200, h: 80, text: "TWO\nSUPPLIES" });
    const now = sheet.elements.find((x) => x.id === el.id)!;
    expect(size(p, now)).toEqual([38, 15.2]);
    const at = shownPlate(p, now)!;
    expect([at.page.id, at.it.id, plateWords(p, at.page, at.it)]).toEqual([door.id, plate().id, "TWO SUPPLIES"]);
  });

  test("it starts with its words the size a part's tag is, however big they're engraved, and no wider than a third of the sheet", () => {
    // 2.3 mm on paper: words of 5 mm at 0.46 of their size, of 10 mm at 0.23.
    expect(shownStart({ w: 145, textMm: 5 })).toBe(Math.round((145 * 0.46) / UNIT_MM));
    expect(shownStart({ w: 380, textMm: 10 })).toBe(Math.round((380 * 0.23) / UNIT_MM));
    // None set is a plate's 5; a small one is never lost, nor a great one the whole sheet.
    expect(shownStart({ w: 100 })).toBe(shownStart({ w: 100, textMm: 5 }));
    expect([shownStart({ w: 20, textMm: 8 }), shownStart({ w: 600, textMm: 4 })]).toEqual([8, 50]);
    expect(src("PlatesWindow.svelte")).toContain("w: shownStart(");
  });

  test("its corner dragged keeps its shape: along its diagonal, to where the pointer's nearest it, in whole units", () => {
    // Along the diagonal it's where the pointer is; square to it, it doesn't move.
    expect(shownWidth([40, 10], [20, 5])).toBe(60);
    expect(shownWidth([40, 10], [-20, -5])).toBe(20);
    expect(shownWidth([40, 10], [-2, 8])).toBe(40);
    // Straight across or straight down as well, each as far as the diagonal goes that way.
    expect(shownWidth([30, 30], [10, 0])).toBe(35);
    expect(shownWidth([30, 30], [0, 10])).toBe(35);
    // Never turned inside out, nor off the sheet.
    expect([shownWidth([40, 10], [-90, -40]), shownWidth([40, 10], [400, 100])]).toEqual([4, 140]);
    // By any size it was, it comes back to where it was.
    for (const [w, h] of [[38, 5], [20, 20], [13, 7.3]] as const) expect(shownWidth([w, h], [0, 0])).toBe(w);
    // Only its width is kept: its height is its plate's.
    expect(src("Canvas.svelte")).toContain("{ params: g.plate ? { w } : { w, h } }");
  });

  test("SOURCE: one drawing of a plate, for its surface and for a sheet it's shown on", () => {
    expect(src("ElementView.svelte")).toContain("<PlateFace {project} page={plate.page} it={plate.it}");
    expect(src("GaLayer.svelte")).toContain('k={u(1)} part="face" />');
    expect(src("GaLayer.svelte")).toContain('k={u(1)} part="words" />');
    expect(src("GaLayer.svelte")).not.toContain("fitPlateWords");
  });

  test("by itself it has the legends engraved on it for what goes through it, and their holes, as it's made", () => {
    const p = buildKs01(avoid).project;
    const door = p.pages.find((pg) => pg.gaItems?.some((it) => it.kind === "label" && it.text === "FILTERS"))!;
    const made = labelPlate(p, door, door.gaItems!.find((it) => it.kind === "label" && it.text === "FILTERS")!);
    expect(made.captions.map((c) => c.text)).toEqual(expect.arrayContaining(["PRE FILTER", "BAG FILTER", "HEPA FILTER", "OFF", "ON", "FANS"]));
    expect(made.cutouts).toHaveLength(4);
    expect(platesToMake(p).find((x) => x.item === made.item)).toEqual(made);
    // Drawn only where it's by itself: on its surface, each part draws its own.
    expect(src("PlateFace.svelte")).toContain("const own = $derived(part ? null : labelPlate(project, page, it));");
  });

  test("it's that plate, not another: the plates to make, the bill, the pack, the schedules and Check are as they were", () => {
    const { p, put } = rig();
    const counts = () => ({
      plates: platesToMake(p),
      bill: billOfMaterials(p),
      pack: JSON.stringify(buildPack(p)),
      terminals: terminalSchedule(p),
      cables: cableSchedule(p),
      points: pointsSchedule(p),
      markers: wireMarkerExport(p),
      check: checkProject(p).map((f) => f.message),
    });
    const was = JSON.stringify(counts());
    put();
    put({ w: 90 });
    expect(JSON.stringify(counts())).toBe(was);
  });

  test("nothing to tag, label, wire or turn: an annotation, saved and opened again as it was", () => {
    const { p, sheet, put } = rig();
    const el = put({ w: 24 });
    const def = requireSymbol(SHOWN_PLATE);
    expect([def.kind(el), benchOf(el), takesLabel(el), !!def.noRotate, el.tag]).toEqual([null, "annotate", false, true, ""]);
    expect(localGeometry(el, elementTexts(el, p)).terminals).toEqual([]);
    const again = read(p);
    expect(again.pages.find((pg) => pg.id === sheet.id)!.elements.find((x) => x.id === el.id)).toEqual(el);
  });

  test("gone with its plate, deleted or its surface gone; only its own", () => {
    const { p, sheet, door, plate, put } = rig();
    const el = put();
    const other = door.gaItems!.find((it) => it.kind === "label" && it.id !== plate().id)!;
    const second = addElement(p, sheet.id, SHOWN_PLATE, [20, 60], { params: { plate: other.id } });
    const shown = () => sheet.elements.filter((x) => x.symbol === SHOWN_PLATE).map((x) => x.id);
    deleteGaItems(p, door.id, [plate().id]);
    expect(shown()).toEqual([second.id]);
    expect(el.params.plate).toBeDefined();
    // Its surface gone: an edit that leaves it without its plate takes it, as a detail's frame.
    p.pages = p.pages.filter((pg) => pg !== door);
    syncDetailFrames(p);
    expect(shown()).toEqual([]);
  });

  test("copied to another sheet it's shown there too; into a project without the plate, it isn't put there", () => {
    const { p, sheet, plate, put } = rig();
    const el = put();
    const to = addPage(p, "Another");
    const clip = clipOf(p, sheet, [el.id]);
    pasteClip(p, to.id, clip, [0, 0]);
    syncDetailFrames(p);
    expect(to.elements.map((x) => [x.symbol, x.params.plate])).toEqual([[SHOWN_PLATE, plate().id]]);
    const q = newProject("Elsewhere");
    pasteClip(q, q.pages[0]!.id, clip, [0, 0]);
    syncDetailFrames(q);
    expect(q.pages[0]!.elements).toEqual([]);
  });

  test("the list: every plate by its tag, its words on one line, where it is, and where it's shown already", () => {
    const { p, sheet, plate, put } = rig();
    put();
    const list = plateChoices(p);
    expect(list.map((c) => c.tag)).toEqual(["LP1", "LP2", "LP3", "LP4", "LP5", "LP6"]);
    expect(list.find((c) => c.id === plate().id)).toEqual({ id: plate().id, tag: "LP2", words: "DANGER 230 VOLTS ISOLATE AT SOURCE BEFORE OPENING", where: "Door", w: 380, h: 50, on: [sheet.number] });
    // CP-01 shows one itself, the plate by its isolator (v0.9 E913).
    expect(list.filter((c) => c.on.length).map((c) => [c.tag, c.on])).toEqual([["LP2", [sheet.number]], ["LP6", [8]]]);
    // A project with no plate: none, and the window says so.
    expect(plateChoices(newProject("t"))).toEqual([]);
    expect(src("PlatesWindow.svelte")).toContain("No label plate on the panel yet");
  });

  test("tags run in number order, past nine; a plate with no words is listed by its tag", () => {
    const p = newProject("t");
    const back = addGaPage(p, "Backplate", { scale: 5, enclosure: { w: 600, h: 800 }, view: "backplate" });
    const made: GaItem[] = [];
    for (let i = 0; i < 11; i++) made.push(addGaItem(p, back.id, { kind: "label", x: 10, y: 10 + i * 20, w: 60, h: 15, text: i ? `PLATE ${i + 1}` : "" }));
    const list = plateChoices(p);
    expect(list.map((c) => c.tag)).toEqual(Array.from({ length: 11 }, (_, i) => `LP${i + 1}`));
    expect(list[0]!.words).toBe("");
  });

  test("*Label plate…* is Annotate's, and opens the list first; on the sheet, a double-click or its menu goes to it on the panel", () => {
    const entry = paletteItems("annotate").find((x) => x.symbol === SHOWN_PLATE)!;
    expect([entry.name, entry.opens, entry.group]).toEqual(["Label plate…", "plates", "Drawing"]);
    expect(paletteItems("draft").some((x) => x.symbol === SHOWN_PLATE)).toBe(false);
    const { p, plate, put } = rig();
    expect(linkedTarget(p, put())).toBe(plate().id);
    const facts = { on: "part" as const, inTable: true };
    expect(sheetMenu({ ...facts, plate: true }).map((m) => m.label)).toContain("Go to it on the panel ↗");
    expect(sheetMenu(facts).map((m) => m.label)).not.toContain("Go to it on the panel ↗");
  });

  test("KS-01's sheet 50 shows three of its door's: one as it starts, one made smaller and one bigger", () => {
    const p = buildKs01(avoid).project;
    const sheet = p.pages.find((pg) => pg.title === "Wires" && !pg.ga)!;
    const shown = sheet.elements.filter((x) => x.symbol === SHOWN_PLATE);
    expect(shown.map((x) => plateWords(p, shownPlate(p, x)!.page, shownPlate(p, x)!.it))).toEqual(["ELECTRICITY", "FILTERS", "CAUTION TWO SUPPLIES"]);
    expect(size(p, shown[0]!)[0]).toBe(shownStart(shownPlate(p, shown[0]!)!.it));
    expect(shown.slice(1).map((x) => size(p, x))).toEqual([[28, 20], [64, 16]]);
    expect(plateChoices(p).filter((c) => c.on.length).map((c) => c.on)).toEqual([[sheet.number], [sheet.number], [sheet.number]]);
  });
});
