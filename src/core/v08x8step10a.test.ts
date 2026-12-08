/** v0.8.x8 step 10a: the door (E141, E173, E180, E183, E184, E189). */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { BUTTON_COLOURS } from "./devices";
import { doorDeviceLayout, doorDeviceSize, doorLegendBox, doorLegendText, drawnGaItems, legendText, syncDoorDevices } from "./ga";
import { newProject } from "./model";
import { addElement, addGaItem, addGaPage, addProjectDevice, rotateGaItems, updateGaItem, updateProjectDevice } from "./ops";
import { parseProject } from "./validate";

await AvoidLib.load();

const door = () => {
  const p = newProject("x");
  const pg = p.pages[0]!.id;
  const ga = addGaPage(p, "Door", { scale: 5, enclosure: { w: 400, h: 500 }, view: "door-front" });
  return { p, pg, ga };
};

describe("E189: a door device is its device's size, and isn't sized or turned", () => {
  test("its device's size, else 22 mm; following its device; about its middle", () => {
    const { p, pg, ga } = door();
    const lamp = addElement(p, pg, "lamp", [10, 10], { label: "RUN" });
    const it = addGaItem(p, ga.id, { kind: "device", x: 100, y: 100, w: 30, h: 40, refs: [lamp.id] });
    expect([it.x, it.y, it.w, it.h]).toEqual([104, 109, 22, 22]);
    expect(doorDeviceSize(p, it)!.from).toBe("default");
    const d = addProjectDevice(p, { name: "Lamp 30", maker: "", part: "", kind: "lamp", w: 30, h: 30, d: 40 });
    lamp.device = d.id;
    expect(syncDoorDevices(p)).toBe(true);
    expect([it.x, it.y, it.w, it.h]).toEqual([100, 105, 30, 30]);
    expect(doorDeviceSize(p, it)!.from).toBe("device");
  });
  test("its width and height aren't typed; it isn't turned; a turned one is set straight when read", () => {
    const { p, pg, ga } = door();
    const lamp = addElement(p, pg, "lamp", [10, 10]);
    const it = addGaItem(p, ga.id, { kind: "device", x: 100, y: 100, w: 22, h: 22, refs: [lamp.id] });
    expect(() => updateGaItem(p, ga.id, it.id, { w: 40 })).toThrow(/its device's size/);
    rotateGaItems(p, ga.id, [it.id]);
    expect([it.w, it.h]).toEqual([22, 22]);
    it.w = 40;
    it.h = 30;
    const back = parseProject(JSON.parse(JSON.stringify(p))).pages.find((x) => x.id === ga.id)!.gaItems![0]!;
    expect([back.w, back.h]).toEqual([22, 22]);
  });
  test("a rail, a label plate and a device with no part are still sized by hand", () => {
    const { p, ga } = door();
    const plate = addGaItem(p, ga.id, { kind: "label", x: 10, y: 10, w: 100, h: 30, text: "X" });
    updateGaItem(p, ga.id, plate.id, { w: 120 });
    expect(plate.w).toBe(120);
    const hmi = addGaItem(p, ga.id, { kind: "device", x: 200, y: 10, w: 100, h: 80, text: "Screen", tag: "HMI1" });
    updateGaItem(p, ga.id, hmi.id, { w: 120 });
    expect(hmi.w).toBe(120);
  });
});

describe("E184: its text is its part's label, in its legend", () => {
  test("no text of its own, placed or read; the legend says the label, else the tag", () => {
    const { p, pg, ga } = door();
    const lamp = addElement(p, pg, "lamp", [10, 10], { label: "PANEL\nLIVE" });
    const it = addGaItem(p, ga.id, { kind: "device", x: 100, y: 100, w: 22, h: 22, refs: [lamp.id], text: "Lamp T1" });
    expect(it.text).toBeUndefined();
    updateGaItem(p, ga.id, it.id, { text: "Lamp T1" });
    expect(it.text).toBeUndefined();
    expect(doorLegendText(p, lamp)).toBe("PANEL LIVE");
    lamp.label = "";
    expect(doorLegendText(p, lamp)).toMatch(/^P/);
  });
  test("the legend is sized to its text, past 36 mm onto more lines, and outside the device", () => {
    const { p, pg, ga } = door();
    const lamp = addElement(p, pg, "lamp", [10, 10], { label: "SUPPLY FAN RUNNING" });
    const it = addGaItem(p, ga.id, { kind: "device", x: 100, y: 100, w: 22, h: 22, refs: [lamp.id] });
    const box = doorLegendBox(p, it, 5)!;
    expect(box.y + box.h).toBeLessThan(it.y);
    expect(box.h).toBeGreaterThan(legendText(5).mm * 1.5);
  });
  test("a legend running onto a neighbour: Check says so", () => {
    const { p, pg, ga } = door();
    const a = addElement(p, pg, "lamp", [10, 10], { label: "A LONG LEGEND HERE" });
    const b = addElement(p, pg, "lamp", [20, 10], { label: "B" });
    const ia = addGaItem(p, ga.id, { kind: "device", x: 100, y: 100, w: 22, h: 22, refs: [a.id] });
    addGaItem(p, ga.id, { kind: "device", x: 130, y: 100, w: 22, h: 22, refs: [b.id] });
    updateGaItem(p, ga.id, ia.id, { legend: "right" });
    expect(checkProject(p).some((f) => /'s legend runs onto/.test(f.message))).toBe(true);
  });
});

describe("E180: every door device's legend starts above it", () => {
  test("unset is above; below, left and right are kept", () => {
    const { p, pg, ga } = door();
    const pb = addElement(p, pg, "pushbutton", [10, 10], { label: "START" });
    const it = addGaItem(p, ga.id, { kind: "device", x: 100, y: 100, w: 22, h: 22, refs: [pb.id] });
    expect(it.legend).toBeUndefined();
    const { legend } = doorDeviceLayout(it, ["START"]);
    expect(legend.y + legend.h).toBeLessThan(it.y);
    updateGaItem(p, ga.id, it.id, { legend: "below" });
    expect(it.legend).toBe("below");
    updateGaItem(p, ga.id, it.id, { legend: undefined });
    expect(it.legend).toBeUndefined();
  });
});

describe("E183: label plates under door devices", () => {
  test("drawn first whichever was placed first", () => {
    const { p, pg, ga } = door();
    const lamp = addElement(p, pg, "lamp", [10, 10]);
    addGaItem(p, ga.id, { kind: "device", x: 100, y: 100, w: 22, h: 22, refs: [lamp.id] });
    const plate = addGaItem(p, ga.id, { kind: "label", x: 80, y: 80, w: 100, h: 60, text: "X" });
    expect(drawnGaItems(p, p.pages.find((x) => x.id === ga.id)!)[0]!.it.id).toBe(plate.id);
  });
});

describe("E141: a push button's colour is its device's", () => {
  test("black to start; set in Devices; read and kept", () => {
    expect(BUTTON_COLOURS.map((c) => c.code)).toEqual(["Bk", "Rd", "Gn", "Bu", "Ye", "Wh"]);
    const { p } = door();
    const d = addProjectDevice(p, { name: "PB", maker: "", part: "", kind: "pushbutton", w: 22, h: 22, d: 40 });
    expect(d.colour).toBeUndefined();
    updateProjectDevice(p, d.id, { colour: "Gn" });
    expect(parseProject(JSON.parse(JSON.stringify(p))).devices!.find((x) => x.id === d.id)!.colour).toBe("Gn");
    updateProjectDevice(p, d.id, { colour: "Bk" });
    expect(d.colour).toBeUndefined();
  });
});

describe("KS-01's door", () => {
  const { project: p, ga } = buildKs01(AvoidLib.getInstance());
  test("its devices at their devices' sizes, legends above, left and right; LAMP TEST green; no legend running onto another", () => {
    expect([ga.running!.w, ga.running!.h]).toEqual([22, 22]);
    expect(ga.running!.legend).toBeUndefined();
    expect(ga.lamp1!.legend).toBe("left");
    expect(ga.lamp2!.legend).toBe("right");
    expect(p.devices!.find((d) => d.kind === "pushbutton")!.colour).toBe("Gn");
    expect(checkProject(p).filter((f) => /legend runs onto/.test(f.message))).toEqual([]);
  });
  test("the PHASES plate, placed after L1 to L3, is drawn under them", () => {
    const front = p.pages.find((x) => x.ga?.view === "door-front")!;
    const order = drawnGaItems(p, front).map((d) => d.it.id);
    expect(order.indexOf(ga.phasePlate!.id)).toBeLessThan(order.indexOf(ga.phase1!.id));
  });
});
