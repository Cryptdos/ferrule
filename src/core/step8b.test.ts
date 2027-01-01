/**
 * Step 8b (controller.md phase 3): controllers, their modules and references.
 */
import { happened } from "./logicask";
import { askNever } from "./logicops";
import { neverRead } from "./logicread";
import { describe, expect, test } from "bun:test";
import { checkProject } from "./checks";
import { addController, addModule, addModuleFromDevice, addSpareSlot, deleteController, generateModule, moveSlot, placeModulesOnGa, removeSlot, saveModuleDevice, updateModule } from "./controllers";
import { gaCandidates } from "./ga";
import { billOfMaterials, ioSchedule, plantPointsSchedule } from "./schedules";
import { newProject, type Project } from "./model";
import { defaultPattern, generatePins, moduleTitle, moduleTypeName, slotAddress, controllerTag } from "./modules";
import { addElement, addGaItem, addGaPage, addPlant, addProjectDevice, connect, addPage, linkContact, pairLinkEnds, placePlantView, setDevices, updatePoint } from "./ops";
import { findThing, pointRef, things } from "./points";
import { renumber } from "./renumber";
import { compile, initialState, toggle } from "./sim";
import { localGeometry, viewLayout } from "./symbols";
import { elementTexts } from "./tags";
import { saveSheetTemplate } from "./templates";
import { controlBusbars, rolesAsGuessed } from "./testing";
import { parseProject } from "./validate";

const roundTrip = (p: Project) => parseProject(JSON.parse(JSON.stringify(p)));

function project() {
  const p = newProject("t");
  return { p, pg: p.pages[0]!.id };
}

describe("module types and the generator", () => {
  test("a pattern makes pins numbered on from the first, grouped by channel, with a shared common", () => {
    const g = generatePins({ channels: 4, ids: "Y ⊥", first: 31, group: "DO#", form: "contact", shared: "⊥", shareBy: 2 });
    expect(g.terminals).toEqual(["31", "32", "33", "34", "35", "36"]);
    expect(g.points.map((p) => [p.name, p.pins])).toEqual([
      ["DO1", ["31", "32"]],
      ["DO2", ["33", "32"]],
      ["DO3", ["34", "35"]],
      ["DO4", ["36", "35"]],
    ]);
    expect(g.pins["32"]).toEqual({ id: "⊥", group: "DO1" });
    // Numbering per controller: the first channel can be later than 1.
    const ao = generatePins({ channels: 2, ids: "VO RET CO", first: 1, group: "AO#", start: 5, form: "analogue-out" });
    expect(ao.points.map((p) => p.name)).toEqual(["AO5", "AO6"]);
    expect(ao.terminals).toHaveLength(6);
  });

  test("the channel count is a setting, like a contactor's poles", () => {
    expect(moduleTypeName({ type: "di", channels: 16 })).toBe("DI-16");
    expect(moduleTypeName({ type: "host" })).toBe("Host");
    expect(defaultPattern("ao", 4).channels).toBe(4);
  });
});

describe("controllers and modules", () => {
  test("a controller's modules are tagged by where their first view is, prefix A", () => {
    const { p, pg } = project();
    addPage(p, "Sheet 2");
    addPage(p, "Sheet 3");
    const c = addController(p, "AHU-1 outstation");
    const host = addModule(p, c.id, { type: "host", pattern: null });
    const di = addModule(p, c.id, { type: "di", channels: 8 });
    placePlantView(p, pg, host.id, [8, 20]);
    placePlantView(p, p.pages[2]!.id, di.id, [44, 20]);
    renumber(p);
    expect(host.tag).toBe("A1-5");
    expect(di.tag).toBe("A3-23");
    expect(controllerTag(p, c)).toBe("A1-5");
    // Plant in the same column keeps its plain address: addresses are per prefix.
    const fan = addPlant(p, "", "Fan", ["1", "2"], { prefix: "SF" });
    placePlantView(p, p.pages[2]!.id, fan.id, [44, 80]);
    renumber(p);
    expect(fan.tag).toBe("SF-3-23");
    expect(di.tag).toBe("A3-23");
    expect(di.points!.map((x) => x.name).slice(0, 2)).toEqual(["DI1", "DI2"]);
    // DI1 and DI2 share their common.
    expect(di.points![1]!.pins[1]).toBe(di.points![0]!.pins[1]);
    // The title row: tag, type, the controller it's part of.
    const v = p.pages[2]!.elements[0]!;
    // *Generic* at its end, a new module ticked (v0.8 E139).
    expect(moduleTitle(p, v)).toBe("A3-23 · Module 2 · DI-8 · part of A1-5, AHU-1 outstation · Generic");
    expect(elementTexts(v, p).xref).toBe(moduleTitle(p, v));
    // A controller and its modules are always A (R16): its Prefix box went with v0.9 E288.
    renumber(p);
    expect(di.tag).toBe("A3-23");
  });

  test("a module view sits above its terminals: they're along the bottom, wires leave downwards", () => {
    const { p, pg } = project();
    const c = addController(p, "Outstation");
    const ao = addModule(p, c.id, { type: "ao", channels: 2, pattern: { ids: "VO RET CO" } });
    setDevices(p, [`plant:${ao.id}`], addProjectDevice(p, { name: "AO-2X", maker: "Maker", part: "AO-2X", kind: "module", w: 36, h: 90, d: 0 }).id);
    // A particular product: its device's maker and model at the end of its title (v0.8 E247).
    const v = placePlantView(p, pg, ao.id, [20, 30]);
    updatePoint(p, ao.id, "AO1", { label: "SF-01 speed" });
    renumber(p);
    const g = localGeometry(v, elementTexts(v, p));
    expect(g.terminals).toHaveLength(6);
    expect(g.terminals.every((t) => t.dir === "down" && t.at[1] === 0)).toBe(true);
    expect(g.body.y + g.body.h).toBe(0);
    const texts = g.prims.flatMap((x) => (x.t === "text" ? [x.text] : []));
    expect(texts).toContain("ANALOGUE OUTPUTS");
    expect(texts).toContain("AO1");
    expect(texts).toContain("RET");
    expect(texts).toContain("SF-01 SPEED");
    // The title row, wrapped at its separators to the narrow view's width (v0.4.x F5).
    expect(g.prims.flatMap((x) => (x.t === "text" && x.role === "tag" ? [x.text] : [])).join(" ")).toMatch(/^A1-11 · Module 1 · AO-2 · .*Maker AO-2X$/);
    // The job label runs down from under the terminals, beside its first wire.
    const lay = viewLayout(v);
    // Beside its first wire, the first terminal (v0.7 E19: one layout, labels where each leaves).
    expect(lay.labels).toEqual([{ at: [0, 0], dir: "down", text: "SF-01 SPEED" }]);
    expect(v.zone).toBe("internal");
  });

  test("a module split across sheets keeps one tag; references land where the point is", () => {
    const { p, pg } = project();
    const pg4 = addPage(p, "Sheet 2").id;
    const c = addController(p, "AHU-1 outstation");
    const dout = addModule(p, c.id, { type: "do", channels: 8 });
    const half = (from: number, to: number) => dout.points!.slice(from, to).flatMap((x) => x.pins);
    const a = placePlantView(p, pg, dout.id, [44, 20], half(0, 4));
    const b = placePlantView(p, pg4, dout.id, [18, 20], half(4, 8));
    renumber(p);
    expect(dout.tag).toBe("A1-23");
    // Each view says where its other views are, after its tag (v0.6 E28).
    expect(moduleTitle(p, b)).toBe("A1-23 (1-23) · Module 1 · DO-8 · DO5–8 · Generic");
    expect(moduleTitle(p, a)).toBe("A1-23 (2-10) · Module 1 · DO-8 · AHU-1 outstation · Generic");
    expect(viewLayout(a).cutRight).toBe(true);
    expect(viewLayout(b).cutLeft).toBe(true);
    const list = things(p);
    expect(list.find((t) => t.ref === pointRef(dout.id, "DO2"))!.name).toBe("A1-23:DO2");
    expect(list.find((t) => t.ref === pointRef(dout.id, "DO5"))!.name).toBe("A1-23:DO5 (2-10)");
    expect(list.find((t) => t.ref === pointRef(dout.id, "DO5"))!.page).toBe(2);
    // Found as people write it, with or without where it's drawn.
    expect(findThing(p, "A1-23:DO5")?.ref).toBe(pointRef(dout.id, "DO5"));
    expect(findThing(p, "a1-23 do5 (2-10)")?.ref).toBe(pointRef(dout.id, "DO5"));
  });

  test("a DI senses a panel contact wired round from the controller's 24 V; what's asked of it is judged as any point's is", () => {
    const { p, pg } = project();
    const { cct, ov } = controlBusbars(p, pg, 60, 85);
    const c = addController(p, "Outstation");
    const di = addModule(p, c.id, { type: "di", channels: 2 });
    const v = placePlantView(p, pg, di.id, [60, 30]);
    const k = addElement(p, pg, "coil", [20, 70]);
    const sw = addElement(p, pg, "contact", [20, 62]);
    connect(p, pg, [cct.id, "20"], [sw.id, "13"]);
    connect(p, pg, [sw.id, "14"], [k.id, "A1"]);
    connect(p, pg, [k.id, "A2"], [ov.id, "20"]);
    const kc = addElement(p, pg, "contact", [60, 45]);
    linkContact(p, kc.id, k.id);
    const [sig, com] = di.points![0]!.pins;
    connect(p, pg, [v.id, sig!], [kc.id, "13"]);
    connect(p, pg, [kc.id, "14"], [v.id, com!]);
    renumber(p);
    askNever(p, pointRef(di.id, "DI1"), [{ ref: k.id, on: true }], { always: true });
    const q = rolesAsGuessed(p);
    expect(neverRead(q, q.logic!.never[0]!)).toMatchObject({ asked: `BMS DI1 always on while ${k.tag} is in`, held: true });
    const cc = compile(q);
    const s = toggle(cc, initialState(cc), sw.id);
    expect(cc.states.get(pointRef(di.id, "DI1"))!(s)).toBe(true);
    expect(happened(q, cc, s)).toEqual([]);
    // DI2 isn't wired: a module's channel is a spare, counted on one info line (v0.8 E49).
    expect(checkProject(p).some((f) => /A1-31:DI2 isn't wired/.test(f.message))).toBe(false);
    expect(checkProject(p).some((f) => f.level === "info" && /^Spare: \d+ controller channels?$/.test(f.message))).toBe(true);
  });

  test("rail order, spare slots and bus addresses", () => {
    const { p } = project();
    const c = addController(p, "Outstation");
    const host = addModule(p, c.id, { type: "host", pattern: null });
    addSpareSlot(p, c.id);
    const di = addModule(p, c.id, { type: "di" });
    expect(c.slots.map((s) => (s.spare ? "spare" : s.module))).toEqual([host.id, "spare", di.id]);
    expect([0, 1, 2].map((i) => slotAddress(p, c, i))).toEqual([1, 2, 3]);
    updateModule(p, di.id, { address: 7 });
    expect(slotAddress(p, c, 2)).toBe(7);
    // A new module can fill a spare slot.
    const dout = addModule(p, c.id, { type: "do", at: 1 });
    expect(c.slots.map((s) => s.module)).toEqual([host.id, dout.id, di.id]);
    moveSlot(p, c.id, 2, 0);
    expect(c.slots[0]!.module).toBe(di.id);
    removeSlot(p, c.id, 0);
    expect(p.plant.some((x) => x.id === di.id)).toBe(false);
    // Regenerating keeps what named points had.
    updatePoint(p, dout.id, "DO1", { label: "Fan enable" });
    generateModule(p, dout.id, { ...defaultPattern("do", 4), ids: "NO C" });
    expect(dout.points!.find((x) => x.name === "DO1")!.label).toBe("Fan enable");
    expect(dout.module!.channels).toBe(4);
    deleteController(p, c.id);
    expect(p.plant).toEqual([]);
    expect(p.controllers).toBeUndefined();
  });

  test("controllers and modules survive saving; a module whose controller has gone is plant", () => {
    const { p, pg } = project();
    const c = addController(p, "Outstation");
    const di = addModule(p, c.id, { type: "di", channels: 4 });
    addSpareSlot(p, c.id);
    updatePoint(p, di.id, "DI1", { label: "Filter dirty" });
    placePlantView(p, pg, di.id, [20, 20]);
    const back = roundTrip(p);
    expect(back.controllers).toEqual(p.controllers);
    expect(back.plant[0]!.module).toEqual(di.module);
    expect(back.plant[0]!.points![0]!.label).toBe("Filter dirty");
    const raw = JSON.parse(JSON.stringify(p));
    raw.controllers = [];
    expect(parseProject(raw).plant[0]!.module).toBeUndefined();
  });

  test("a sheet template leaves module views with their controller", () => {
    const { p, pg } = project();
    const c = addController(p, "Outstation");
    const di = addModule(p, c.id, { type: "di", channels: 2 });
    placePlantView(p, pg, di.id, [20, 20]);
    addElement(p, pg, "coil", [60, 40]);
    const t = saveSheetTemplate(p, pg, "T");
    expect(t.elements.map((e) => e.symbol)).toEqual(["coil"]);
    expect(t.plant).toEqual([]);
  });
});

describe("8b2: controller map, schedules, GA, library models, checks", () => {
  function job() {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const pg2 = addPage(p, "Sheet 2").id;
    const c = addController(p, "AHU-1 outstation");
    const host = addModule(p, c.id, { type: "host", pattern: null });
    const di = addModule(p, c.id, { type: "di", channels: 4 });
    const dout = addModule(p, c.id, { type: "do", channels: 8 });
    addSpareSlot(p, c.id);
    placePlantView(p, pg, host.id, [8, 20]);
    const dv = placePlantView(p, pg, di.id, [44, 20]);
    const half = (a: number, b: number) => dout.points!.slice(a, b).flatMap((x) => x.pins);
    placePlantView(p, pg, dout.id, [100, 20], half(0, 4));
    const ov = placePlantView(p, pg2, dout.id, [18, 20], half(4, 8));
    const fan = addPlant(p, "", "Supply fan", ["C", "NO"], { prefix: "SF", points: [{ name: "Running", form: "contact", pins: ["C", "NO"] }] });
    const fv = placePlantView(p, pg, fan.id, [44, 70]);
    const [sig, com] = di.points![0]!.pins;
    connect(p, pg, [dv.id, sig!], [fv.id, "NO"]);
    connect(p, pg, [dv.id, com!], [fv.id, "C"]);
    // DO5 goes out through a link arrow.
    const a1 = addElement(p, pg2, "link", [18, 50]);
    const a2 = addElement(p, pg, "link", [80, 60]);
    pairLinkEnds(p, a1.id, a2.id);
    connect(p, pg2, [ov.id, dout.points![4]!.pins[1]!], [a1.id, "1"]);
    updatePoint(p, di.id, "DI1", { label: "SF-01 running" });
    renumber(p);
    return { p, pg, pg2, c, host, di, dout, fan };
  }

  test("the controller map: modules in rail order, addresses, where each is drawn, spare slots", () => {
    const { p, pg, c, di } = job();
    // Its maker and model are its device's (v0.5 A38).
    setDevices(p, [`plant:${di.id}`], addProjectDevice(p, { name: "DI4", maker: "Maker", part: "DI4", kind: "module", w: 36, h: 90, d: 0 }).id);
    const map = addElement(p, pg, "ctrlmap", [10, 60], { params: { ctrl: c.id } });
    const t = elementTexts(map, p);
    expect(t.modules!.map((m) => [m.tag, m.address, m.type, m.where, !!m.spare])).toEqual([
      ["A1-5", 1, "Host", "1-5", false],
      ["A1-23", 2, "DI-4", "1-23", false],
      ["A1-51", 3, "DO-8", "1-51, 2-10", false],
      ["", 4, "", "", true],
    ]);
    const g = localGeometry(map, t);
    const texts = g.prims.flatMap((x) => (x.t === "text" ? [x.text] : []));
    expect(texts).toContain("MAKER");
    expect(texts).toContain("SPARE");
    expect(g.prims.some((x) => x.t === "line" && x.dash)).toBe(true);
    // Narrow: it wraps onto more rows.
    map.params.width = 30;
    expect(localGeometry(map, elementTexts(map, p)).body.h).toBeGreaterThan(g.body.h);
  });

  test("the IO schedule and plant points schedule say what each point is wired to", () => {
    const { p } = job();
    const io = ioSchedule(p);
    expect(io).toHaveLength(4 + 8);
    const di1 = io.find((r) => r.module === "A1-23 (DI-4)" && r.point === "DI1")!;
    expect(di1.controller).toBe("A1-5 AHU-1 outstation");
    // Its channel's IO type, and the signal of the point on it: none here (v0.9 E788, E797).
    expect([di1.type, di1.signal]).toEqual(["DI", ""]);
    expect(di1.label).toBe("SF-01 running");
    expect(di1.wiredTo).toBe("SF-1-23 Running (1-23)");
    // DI2 shares DI1's common, but nothing's wired to its own input.
    expect(io.find((r) => r.point === "DI2")!.wiredTo).toBe("");
    const do5 = io.find((r) => r.point.startsWith("DO5"))!;
    expect(do5.point).toBe("DO5 (2-10)");
    // Link ends are drafting (v0.6 E44): followed, and the far one is wired to nothing yet.
    expect(do5.wiredTo).toBe("");
    const plant = plantPointsSchedule(p);
    expect(plant).toEqual([{ device: "SF-1-23", description: "Supply fan", point: "Running", type: "DI", signal: "Volt-free", pins: "C, NO", wiredTo: "C → A1-23:DI1 · NO → A1-23:DI1" }]);
  });

  test("on the GA a controller is one item: its modules side by side on a rail, sized by type or model", () => {
    const { p, c, host, di, dout } = job();
    const ga = addGaPage(p, "GA", { scale: 10, enclosure: { w: 800, h: 1000 }, view: "backplate" });
    addGaItem(p, ga.id, { kind: "rail", x: 50, y: 195, w: 600, h: 35 });
    const cand = gaCandidates(p, () => "").find((x) => x.modules)!;
    expect(cand.label).toBe("A1-5 AHU-1 outstation (3 modules)");
    expect(cand.modules!.map((m) => m.w)).toEqual([90, 18, 36]);
    const items = placeModulesOnGa(p, ga.id, cand.modules!.map((m) => m.id), [60, 150]);
    expect(items.map((i) => [i.x, i.w])).toEqual([[60, 90], [150, 18], [168, 36]]);
    // On the rail: middles on its centre line.
    expect(items.every((i) => i.y + i.h / 2 === 212.5)).toBe(true);
    expect(gaCandidates(p, () => "").some((x) => x.modules)).toBe(false);
    expect(() => placeModulesOnGa(p, ga.id, [di.id], [0, 0])).toThrow();
    // Bill of materials: by type until a model's picked.
    const bom = billOfMaterials(p);
    expect(bom.find((r) => r.item.startsWith("Controller module DI-4"))!.tags).toBe("A1-23");
    // Saved as a model: the GA takes its size, the BOM its name.
    const dev = saveModuleDevice(p, di.id, { w: 45, h: 110 });
    expect(items[1]!.w).toBe(45);
    expect(billOfMaterials(p).find((r) => r.item === "DI-4 module")!.tags).toBe("A1-23");
    // A model makes the next module in seconds.
    const again = addModuleFromDevice(p, c.id, p.devices!.find((d) => d.id === dev.id)!);
    expect(again.terminals).toEqual(di.terminals);
    expect(again.points!.map((x) => x.name)).toEqual(di.points!.map((x) => x.name));
    expect(again.points![0]!.label).toBeUndefined();
    expect(again.device).toBe(dev.id);
    void host;
    void dout;
    // The device table round trip keeps the model's pins.
    expect(roundTrip(p).devices!.find((d) => d.id === dev.id)!.module!.terminals).toEqual(di.terminals);
  });

  test("controller checks: bus addresses, modules not drawn or with no pins, GA modules gone", () => {
    const { p, c, di } = job();
    const host2 = addModule(p, c.id, { type: "host", pattern: null });
    updateModule(p, di.id, { address: 1 });
    const msgs = checkProject(p).map((f) => `${f.level}: ${f.message}`);
    expect(msgs).toContain("error: Controller A1-5 AHU-1 outstation: slots 1 and 2 are both at bus address 1");
    expect(msgs.some((m) => m.startsWith("warning: Module A? (Host) of A1-5 AHU-1 outstation isn't drawn"))).toBe(true);
    expect(msgs.some((m) => m.startsWith("warning: Module A? (Host) has no terminals"))).toBe(true);
    void host2;
    const empty = addController(p, "Spare outstation");
    expect(checkProject(p).some((f) => f.message === `Controller ${controllerTag(p, empty)} Spare outstation has no modules yet`)).toBe(true);
  });
});
