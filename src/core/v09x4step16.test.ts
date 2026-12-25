/** v0.9.x4 step 16: a device's data governs its part: its size, a handle's own, clearances; picking on top, handles' clashes, the door's edge (E92, E93, E95, E96, E98, E142). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { parseProjectDevices } from "./devices";
import { doorDeviceSize, inClearance, layoutRules, nearDoorEdge, nearTrunking, partDeviceSize, pickOrder, placedParts, sweepMeets, syncDoorDevices, gaItemDevice } from "./ga";
import { newProject, type GaItem, type Project } from "./model";
import { addElement, addGaItem, addProjectDevice, ensurePanel, rotateGaItems, setDevices, setLayoutRules, updateGaItem, updateProjectDevice } from "./ops";
import { surfacesOf } from "./panel";
import { parseProject } from "./validate";

const src = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const of = (p: Project, t: string) => surfacesOf(p).find((s) => s.title === t)!;
function panel() {
  const p = newProject("t");
  ensurePanel(p, { w: 600, h: 800, d: 250 });
  return { p, sheet: p.pages[0]!, door: of(p, "Door"), plate: of(p, "Backplate") };
}
const said = (p: Project, re: RegExp) => checkProject(p).filter((f) => re.test(f.message)).map((f) => `${f.level}: ${f.message}`);

describe("E92: a part with a device is its device's size", () => {
  test("shown, never typed or dragged; turned it keeps its way; with none it's typed as before", () => {
    const { p, sheet, plate } = panel();
    const k = addElement(p, sheet.id, "isolator", [20, 20], { params: { function: "breaker" } });
    const it = addGaItem(p, plate.id, { kind: "device", x: 50, y: 50, w: 18, h: 85, refs: [k.id] });
    updateGaItem(p, plate.id, it.id, { w: 30 });
    expect([it.w, partDeviceSize(p, it)]).toEqual([30, null]);
    const dev = addProjectDevice(p, { name: "MCB 6 A", maker: "", part: "", kind: "mcb", w: 17.5, h: 90, d: 70 });
    setDevices(p, [`el:${k.id}`], dev.id);
    expect([it.w, it.h]).toEqual([17.5, 90]);
    expect(() => updateGaItem(p, plate.id, it.id, { w: 40 })).toThrow("Its size is its device's: change it in Devices");
    updateGaItem(p, plate.id, it.id, { x: 100, w: 17.5 }); // its own size said again isn't a change
    rotateGaItems(p, plate.id, [it.id]);
    expect([it.w, it.h, partDeviceSize(p, it)]).toEqual([90, 17.5, { w: 90, h: 17.5, d: 70 }]);
    updateProjectDevice(p, dev.id, { w: 36 });
    expect([it.w, it.h]).toEqual([90, 36]);
  });
  test("one sized by hand before is put back to its device's, about its middle", () => {
    const { p, sheet, plate } = panel();
    const k = addElement(p, sheet.id, "isolator", [20, 20], { params: { function: "breaker" } });
    const it = addGaItem(p, plate.id, { kind: "device", x: 50, y: 50, w: 18, h: 85, refs: [k.id] });
    setDevices(p, [`el:${k.id}`], addProjectDevice(p, { name: "MCB", maker: "", part: "", kind: "mcb", w: 18, h: 90, d: 0 }).id);
    Object.assign(it, { x: 100, y: 100, w: 40, h: 100 });
    expect(syncDoorDevices(p)).toBe(true);
    expect([it.x, it.y, it.w, it.h]).toEqual([111, 105, 18, 90]);
    expect(syncDoorDevices(p)).toBe(false);
  });
  test("SOURCE: read only in Properties with its depth, and no corner to drag", () => {
    const g = src("GaProps.svelte");
    // Read rows, □ its device (v0.9 E414: the grid's), its depth among them.
    expect(g).toContain("} else if (x.devSize) {");
    expect(g).toContain('add({ id: "d", category: c, label: "Depth", value: String(x.devSize.d || ""), shown: x.devSize.d ? `${x.devSize.d} mm` : "not set", editor: { kind: "read" }, ...from });');
    expect(g).not.toContain("Sized by hand");
    // The last of the things with no corner since a strip's item went (v0.9 E397).
    expect(src("Canvas.svelte")).toContain("|| partDeviceSize(editor.project, it))) return null;");
  });
});

describe("E93, E98: a door isolator's device has two sizes, and its handle's colours", () => {
  const iso = () => {
    const x = panel();
    const q = addElement(x.p, x.sheet.id, "isolator", [20, 20], { params: { operator: "door" } });
    const dev = addProjectDevice(x.p, { name: "Isolator 40 A", maker: "", part: "", kind: "isolator", w: 70, h: 80, d: 60 });
    setDevices(x.p, [`el:${q.id}`], dev.id);
    addGaItem(x.p, x.plate.id, { kind: "device", x: 200, y: 300, w: 70, h: 80, refs: [q.id] });
    return { ...x, q, dev };
  };
  test("its body on the backplate by W × H × D, its handle on the door by its own, each following its own", () => {
    const { p, q, dev } = iso();
    const { body, handle } = placedParts(p, q.id);
    expect([body!.it.w, body!.it.h, handle!.it.w, handle!.it.h]).toEqual([70, 80, doorDeviceSize(p, handle!.it)!.w, doorDeviceSize(p, handle!.it)!.h]);
    const mid = [handle!.it.x + handle!.it.w / 2, handle!.it.y + handle!.it.h / 2];
    updateProjectDevice(p, dev.id, { handleW: 90, handleH: 60 });
    syncDoorDevices(p);
    expect([body!.it.w, body!.it.h, handle!.it.w, handle!.it.h]).toEqual([70, 80, 90, 60]);
    expect([handle!.it.x + 45, handle!.it.y + 30]).toEqual(mid);
    expect(doorDeviceSize(p, handle!.it)!.from).toBe("device");
    updateProjectDevice(p, dev.id, { w: 100 });
    expect([body!.it.w, handle!.it.w]).toEqual([100, 90]);
    updateProjectDevice(p, dev.id, { handleW: undefined, handleH: undefined });
    expect(doorDeviceSize(p, handle!.it)!.from).toBe("default");
  });
  test("kept in the file; Colour is a push button's and a lamp's, an isolator's its handle's colours, red on yellow to start", () => {
    const { p, dev } = iso();
    updateProjectDevice(p, dev.id, { handleW: 90, handleH: 60, handleColours: "black-grey", clearAbove: 0 });
    const d = parseProject(JSON.parse(JSON.stringify(p))).devices![0]!;
    expect([d.handleW, d.handleH, d.handleColours, d.clearAbove]).toEqual([90, 60, "black-grey", 0]);
    expect(parseProjectDevices([{ id: "d", name: "I", kind: "isolator", w: 1, h: 1, d: 0, colour: "Rd" }])[0]!.colour).toBeUndefined();
    expect(parseProjectDevices([{ id: "d", name: "B", kind: "pushbutton", w: 1, h: 1, d: 0, colour: "Rd", handleW: 5 }])[0]).toMatchObject({ colour: "Rd" });
    const dp = src("DeviceProps.svelte");
    // A lamp's, a push button's and an illuminated one's (v0.9 E156); a terminal's went with v0.9 E397.
    // Rows of its page's grid since v0.9 E415.
    expect(dp.match(/label: "Colour"/g)!.length).toBe(3);
    expect(dp).toContain('opt("", "Red on yellow")');
  });
});

describe("E95: what's on top is picked, and what's on a handle is said", () => {
  test("of two alike the later is tried first, as it's drawn over the other", () => {
    const i = (id: string, kind: GaItem["kind"]) => ({ id, kind }) as GaItem;
    const order = pickOrder([i("rail", "rail"), i("handle", "device"), i("plate", "label"), i("lamp", "device"), i("dim", "dim"), i("detail", "detail"), i("bar", "earthbar")]);
    expect(order.map((x) => x.id)).toEqual(["dim", "lamp", "handle", "plate", "bar", "rail", "detail"]);
    expect(src("Canvas.svelte")).toContain("const order = pickOrder(page.gaItems ?? []);");
  });
  test("a lamp anywhere on a handle is a warning, a rotary's or a lever's, in its swing or not", () => {
    for (const lever of [false, true]) {
      const { p, sheet, door, plate } = panel();
      const q = addElement(p, sheet.id, "isolator", [20, 20], { params: { operator: "door" } });
      const dev = addProjectDevice(p, { name: "Isolator", maker: "", part: "", kind: "isolator", w: 70, h: 80, d: 60 });
      setDevices(p, [`el:${q.id}`], dev.id);
      if (lever) updateProjectDevice(p, dev.id, { handle: "lever", leverLength: 80 });
      addGaItem(p, plate.id, { kind: "device", x: 200, y: 300, w: 70, h: 80, refs: [q.id] });
      const h = placedParts(p, q.id).handle!.it;
      const l = addElement(p, sheet.id, "lamp", [40, 20]);
      const lamp = addGaItem(p, door.id, { kind: "device", x: 0, y: 0, w: 22, h: 22, refs: [l.id] });
      // Its lower left quarter: outside a lever's swing, so it said nothing.
      for (const [dx, dy] of [[-12, 12], [12, -12]] as const) {
        Object.assign(lamp, { x: h.x + h.w / 2 + dx - lamp.w / 2, y: h.y + h.h / 2 + dy - lamp.h / 2 });
        expect(said(p, /'s handle$/).length).toBe(1);
      }
      Object.assign(lamp, { x: 30, y: 700 });
      expect(said(p, /'s handle$|swings over/)).toEqual([]);
    }
  });
  test("a lever's swing is between its device's angles", () => {
    const s = { cx: 0, cy: 0, r: 80 };
    const left = { x: -40, y: -40, w: 10, h: 10 };
    expect([sweepMeets(s, 0, 90, left), sweepMeets(s, -90, 0, left)]).toEqual([false, true]);
    expect(sweepMeets(s, 0, 90, { x: 70, y: -80, w: 10, h: 10 })).toBe(false); // in the corner past its reach
    expect(sweepMeets(s, 0, 90, { x: 30, y: -50, w: 10, h: 10 })).toBe(true);
  });
});

describe("E96: Door edge clearance", () => {
  test("25 mm to start: a part or a plate nearer its door's edge is a warning; the figure changed, it follows", () => {
    const { p, door } = panel();
    const pl = addGaItem(p, door.id, { kind: "label", x: 20, y: 100, w: 60, h: 20, text: "A" });
    expect(layoutRules(p).doorEdge).toBe(25);
    expect(said(p, /door's edge/)).toEqual([expect.stringMatching(/^warning: Door: LP\d+ is 20 mm from the door's edge, nearer than 25 mm$/)]);
    updateGaItem(p, door.id, pl.id, { x: 25 });
    expect(said(p, /door's edge/)).toEqual([]);
    setLayoutRules(p, { doorEdge: 40 });
    expect(said(p, /door's edge/).length).toBe(1);
    setLayoutRules(p, { doorEdge: 0 });
    expect(nearDoorEdge(p, door, layoutRules(p).doorEdge)).toEqual([]);
  });
  test("by its legend plate where that's nearer than its face, and by each door's own edge", () => {
    const { p, sheet, door } = panel();
    const l = addElement(p, sheet.id, "lamp", [20, 20], { label: "PUMP RUNNING" });
    addGaItem(p, door.id, { kind: "device", x: 30, y: 400, w: 22, h: 22, refs: [l.id] });
    const f = nearDoorEdge(p, door, 25);
    expect(f.length).toBe(1);
    expect(f[0]!.plate).toBe(true);
    expect(said(p, /door's edge/)[0]).toContain("'s plate is");
  });
});

describe("E142: the panel's clearance is a device's until it has its own", () => {
  test("its own in place of Room from trunking on that side; 0, none; unset again, the panel's", () => {
    const { p, sheet, plate } = panel();
    const k = addElement(p, sheet.id, "isolator", [20, 20], { params: { function: "breaker" } });
    const dev = addProjectDevice(p, { name: "MCB", maker: "", part: "", kind: "mcb", w: 18, h: 90, d: 0 });
    setDevices(p, [`el:${k.id}`], dev.id);
    addGaItem(p, plate.id, { kind: "trunking", x: 20, y: 40, w: 400, h: 40 }); // 20 above it
    addGaItem(p, plate.id, { kind: "trunking", x: 20, y: 210, w: 400, h: 40 }); // 20 below it
    addGaItem(p, plate.id, { kind: "rail", x: 20, y: 127.5, w: 400, h: 35 });
    const it = addGaItem(p, plate.id, { kind: "device", x: 60, y: 100, w: 18, h: 90, refs: [k.id] });
    it.y = 100;
    const near = () => nearTrunking(plate, 25, (x) => gaItemDevice(p, x)).length;
    const own = () => inClearance(p, plate).map((c) => `${c.where} ${c.mm}`);
    expect([near(), own()]).toEqual([2, []]);
    updateProjectDevice(p, dev.id, { clearAbove: 10 });
    expect([near(), own()]).toEqual([1, []]);
    updateProjectDevice(p, dev.id, { clearAbove: 50, clearBelow: 0 });
    expect([near(), own()]).toEqual([0, ["above 50"]]);
    updateProjectDevice(p, dev.id, { clearAbove: undefined, clearBelow: undefined });
    expect([near(), own()]).toEqual([2, []]);
  });
  test("SOURCE: shown as its own until set", () => {
    expect(src("DeviceProps.svelte")).toContain("const panelClear = $derived(layoutRules(editor.project).trunkingRoom);");
    expect(src("DeviceProps.svelte").match(/placeholder: String\(panelClear\)/g)!.length).toBe(2);
  });
});

test("KS-01: plates 20 mm from the door's edge are its case", () => {
  const { project: ks } = buildKs01(null);
  expect(said(ks, /door's edge/).length).toBe(7);
}, 60_000);
