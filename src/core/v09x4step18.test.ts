/** v0.9.x4 step 18: a selector's and a switch disconnector's Style, and an energy meter on the door (E151, E157, E158). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { hasFront, parseProjectDevices } from "./devices";
import { kindSection } from "./drives";
import { doorCutout, doorDeviceSize, isDoorMeter } from "./ga";
import { newProject } from "./model";
import { setPlantDesign } from "./design";
import { addElement, addGaItem, addPlant, addProjectDevice, ensurePanel, setDevices, updateProjectDevice } from "./ops";
import { surfacesOf } from "./panel";

const src = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");

describe("E151, E158: Style", () => {
  test("a selector's 22 mm or Cam switch, a switch disconnector's Rotary or Modular; kept in the file, nothing else has one", () => {
    const read = (kind: string, style: string) => parseProjectDevices([{ id: "d", name: "D", kind, w: 10, h: 10, d: 0, style }])[0]!.style;
    expect([read("selector", "cam"), read("isolator", "modular"), read("selector", "modular"), read("isolator", "cam"), read("mcb", "modular")]).toEqual(["cam", "modular", undefined, undefined, undefined]);
    for (const [k, rows] of [["selector", ["Style"]], ["isolator", ["Style", "Handle"]]] as const) for (const r of rows) expect(kindSection({ kind: k })).toContain(r);
    expect(kindSection({ kind: "isolator", style: "modular" })).not.toContain("Handle");
    expect(kindSection({ kind: "selector", style: "cam" })).toContain("Front plate");
    expect(kindSection({ kind: "mcb" })).not.toContain("Style");
  });
  test("a cam switch's front plate is its size on the door, its body's its own (v0.9 E93); back to 22 mm, the plate's goes", () => {
    const p = newProject("t");
    const s = addElement(p, p.pages[0]!.id, "selector", [20, 20]);
    const d = addProjectDevice(p, { name: "Cam", maker: "", part: "", kind: "selector", w: 40, h: 45, d: 60 });
    setDevices(p, [`el:${s.id}`], d.id);
    const size = () => { const { w, h } = doorDeviceSize(p, { kind: "device", refs: [s.id] })!; return [w, h]; };
    updateProjectDevice(p, d.id, { handleW: 64 });
    expect([size(), d.handleW]).toEqual([[40, 45], undefined]);
    updateProjectDevice(p, d.id, { style: "cam", handleW: 64, handleH: 64 });
    expect(size()).toEqual([64, 64]);
    expect([d.w, d.h, hasFront(d)]).toEqual([40, 45, true]);
    updateProjectDevice(p, d.id, { style: undefined });
    expect([size(), d.handleW, hasFront(d)]).toEqual([[40, 45], undefined, false]);
  });
  test("a modular switch disconnector has no handle", () => {
    const p = newProject("t");
    const d = addProjectDevice(p, { name: "Iso", maker: "", part: "", kind: "isolator", w: 72, h: 90, d: 70 });
    updateProjectDevice(p, d.id, { handle: "lever", leverLength: 90, handleW: 70, handleColours: "black-grey" });
    updateProjectDevice(p, d.id, { style: "modular" });
    expect([d.style, d.handle, d.leverLength, d.handleW, d.handleColours]).toEqual(["modular", undefined, undefined, undefined, undefined]);
    updateProjectDevice(p, d.id, { handle: "lever" });
    expect(d.handle).toBeUndefined();
  });
  test("SOURCE: its 2D drawing is as it was: the style is read by nothing that draws a layout", () => {
    expect(src("GaLayer.svelte")).not.toMatch(/\.style === "(cam|modular)"/);
  });
});

describe("E157: an energy meter on the door", () => {
  test("its device ticked Door starts at 96 × 96 in a 92 × 92 hole, where nothing of its own was set", () => {
    const p = newProject("t");
    ensurePanel(p, { w: 600, h: 800, d: 250 });
    const it = addPlant(p, "", "Energy meter", ["1", "2"]);
    setPlantDesign(p, it.id, { mark: "meter", inPanel: true });
    const dev = addProjectDevice(p, { name: "Meter", maker: "", part: "", kind: "plant", w: 50, h: 90, d: 60 });
    setDevices(p, [`plant:${it.id}`], dev.id);
    updateProjectDevice(p, dev.id, { mounting: ["door"] });
    expect([dev.w, dev.h, dev.cutout]).toEqual([96, 96, "92 x 92"]);
    // Its size is its device's from then on, and one with a size of its own keeps it.
    updateProjectDevice(p, dev.id, { w: 144, h: 144, mounting: [] });
    updateProjectDevice(p, dev.id, { cutout: undefined, mounting: ["door"] });
    expect([dev.w, dev.cutout]).toEqual([144, undefined]);
    const door = surfacesOf(p).find((s) => s.title === "Door")!;
    const plate = surfacesOf(p).find((s) => s.title === "Backplate")!;
    const on = addGaItem(p, door.id, { kind: "device", x: 100, y: 100, w: 144, h: 144, refs: [], module: it.id });
    expect([isDoorMeter(p, door, on), isDoorMeter(p, plate, on)]).toEqual([true, false]);
    setPlantDesign(p, it.id, { mark: "pump" });
    expect(isDoorMeter(p, door, on)).toBe(false);
  });
  test("SOURCE: line only: its front, its display and four buttons, its name under it", () => {
    const g = src("GaLayer.svelte");
    const at = g.indexOf("{:else if isDoorMeter(project, page, it)}");
    const b = g.slice(at, g.indexOf("{@const n = it.refs?.length ?? 0}", at));
    expect(b).toContain("{#each [0.2, 0.4, 0.6, 0.8] as f (f)}<circle");
    expect(b).toContain("y={y + h + SMALLEST * 1.05}");
    expect(b).not.toContain("fill=");
  });
});

test("KS-01: the meter on its door, SOURCE a cam switch, MAINS a modular switch disconnector", () => {
  const { project: p } = buildKs01(null);
  const by = (part: string) => p.devices!.find((d) => d.part === part)!;
  expect([by("CAM-64").style, by("ISO-63D").style]).toEqual(["cam", "modular"]);
  const door = surfacesOf(p).find((s) => s.title === "Door")!;
  const m = door.gaItems!.find((it) => isDoorMeter(p, door, it))!;
  expect([m.w, m.h, doorCutout(p, m)]).toEqual([96, 96, { w: 92, h: 92 }]);
}, 60_000);
