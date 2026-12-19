/** v0.9 E213 and E214: what needs a device. An earth bar doesn't, nor a terminal strip: its terminals do. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { AvoidLib } from "libavoid-js";
import { buildCp01 } from "../bench/cp01";
import { checkProject } from "./checks";
import { deviceRows, rowLeft, rowNeedsDevice, stripDevices } from "./devicerows";
import { earthBarHoles } from "./ga";
import { newProject, type GaItem, type Project } from "./model";
import { addEarthBar, addElement, addProjectDevice, ensurePanel, removeProjectDevice, setDevices, updateGaItem, updateProjectDevice } from "./ops";
import { billOfMaterials } from "./schedules";

await AvoidLib.load();
const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

/** A panel with an earth bar on its backplate, and a device in the project for something else. */
function panel() {
  const p = newProject("t");
  ensurePanel(p, { w: 600, h: 800, d: 300 } as never);
  const plate = p.pages.find((x) => x.ga?.view === "backplate")!;
  const bar = addEarthBar(p, plate.id, [100, 600]) as GaItem;
  const other = addProjectDevice(p, { name: "Lamp", maker: "", part: "", kind: "lamp", w: 22, h: 22, d: 40 });
  return { p, plate, bar, other };
}
const noDevice = (p: Project) => checkProject(p).filter((f) => /no device yet \(/.test(f.message));

describe("v0.9 E213: an earth bar isn't asked for a device", () => {
  test("its row isn't left to do, in Design's count or Check's line; a lamp's is, in both", () => {
    const { p } = panel();
    const rows = deviceRows(p);
    expect(rows.map((r) => r.type)).toEqual(["Earth bar"]);
    expect(rows.filter(rowLeft)).toEqual([]);
    expect(noDevice(p)).toEqual([]);
    addElement(p, p.pages[0]!.id, "lamp", [40, 40]);
    expect(deviceRows(p).filter(rowLeft).length).toBe(1);
    expect(noDevice(p)[0]!.message).toMatch(/^1 of 1 thing has no device yet/);
  });
  test("Design's chip, its group heads and Check go by the one function", () => {
    const view = read("web/components/DevicesView.svelte");
    expect(view).not.toMatch(/filter\(\(r\) => !rowHasDevice\(r\)\)/);
    expect(view.match(/filter\(rowLeft\)/g)?.length).toBe(3);
    expect(read("core/checks.ts")).toContain("rows.filter(rowLeft)");
  });
  test("on the bill by its size, with nothing after it", () => {
    const { p } = panel();
    expect(billOfMaterials(p).map((r) => r.item)).toEqual(["Earth bar M5, 10 ways, 270 × 15 mm"]);
  });
  test("given a device, the device's size governs, its ways closer where it's shorter; taken away, its own is worked out again", () => {
    const { p, plate, bar } = panel();
    const d = addProjectDevice(p, { name: "Short bar", maker: "Maker A", part: "EB-10", kind: "earthBar", w: 200, h: 12, d: 10 });
    setDevices(p, [`ebar:${bar.id}`], d.id);
    expect([bar.w, bar.h]).toEqual([200, 12]);
    const holes = earthBarHoles(bar).points.map(([x]) => x);
    expect(holes.length).toBe(10);
    expect(holes[0]! > 0 && holes[9]! < 200).toBe(true);
    // Its ways changed, it's still its device's size.
    updateGaItem(p, plate.id, bar.id, { points: 8 });
    expect([bar.w, bar.h]).toEqual([200, 12]);
    updateProjectDevice(p, d.id, { w: 220 });
    expect([bar.w, bar.h]).toEqual([220, 12]);
    removeProjectDevice(p, d.id);
    expect([bar.w, bar.h, bar.device]).toEqual([220 + 0, 15, undefined]);
  });
});

describe("v0.9 E214: a terminal strip isn't a thing that needs a device: its terminals do", () => {
  /** X3: four terminals, two grey, one blue, one with none. */
  const strip = () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const ts = [10, 14, 18, 22].map((x) => addElement(p, pg, "terminal", [x, 40], { params: { strip: "X3" } }));
    const dev = (name: string) => addProjectDevice(p, { name, maker: "", part: "", kind: "terminal", w: 5, h: 45, d: 45 });
    const [grey, blue] = [dev("Grey 2.5"), dev("Blue 2.5")];
    ts[0]!.device = ts[1]!.device = grey.id;
    ts[2]!.device = blue.id;
    return { p, ts, grey, blue };
  };
  test("what its terminals are, the most first, and how many have none", () => {
    const { p } = strip();
    const s = stripDevices(p, "X3");
    expect([s.devices.map((d) => `${d.n} × ${d.device.name}`), s.none, s.terminals]).toEqual([["2 × Grey 2.5", "1 × Blue 2.5"], 1, 4]);
  });
  test("it isn't one of the things with no device; its terminals with none are a line of information, by strip", () => {
    const { p, ts, grey } = strip();
    expect(deviceRows(p).filter(rowNeedsDevice)).toEqual([]);
    expect(noDevice(p)).toEqual([]);
    const said = () => checkProject(p).filter((f) => /^X3: /.test(f.message)).map((f) => [f.level, f.message, f.devices]);
    expect(said()).toEqual([["info", "X3: 1 of 4 terminals has no device yet, so it's laid out and listed as a generic one", "strip:X3"]]);
    ts[3]!.device = grey.id;
    expect(said()).toEqual([]);
  });
  test("its page has no Device box: what its terminals are, and Terminals…", () => {
    const page = read("web/components/PartPage.svelte");
    expect(page).toContain("editor.openStrip(row.tag)");
    expect(page).toContain("{#if strip}");
    // A finished strip of more than one device isn't said to have none.
    const { project: p } = buildCp01(AvoidLib.getInstance());
    const x3 = stripDevices(p, "X3");
    expect([x3.none, x3.devices.length > 1]).toEqual([0, true]);
    expect(checkProject(p).some((f) => /^X3: /.test(f.message))).toBe(false);
  });
});
