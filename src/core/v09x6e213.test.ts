/** v0.9 E213: what needs a device. An earth bar doesn't; a terminal strip is driven by no device since v0.9 E397 (E214 went with it). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { AvoidLib } from "libavoid-js";
import { buildCp01 } from "../bench/cp01";
import { checkProject } from "./checks";
import { deviceRows, rowLeft, rowNeedsDevice } from "./devicerows";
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
  test("Design's marks and Check go by the one function", () => {
    const view = read("web/components/DevicesView.svelte");
    expect(view).not.toMatch(/filter\(\(r\) => !rowHasDevice\(r\)\)/);
    // Its row's one mark since v0.9 E705, its chip counting them.
    expect(view).toContain("return markOf(rowLeft(r) ? 1 : 0,");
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

describe("v0.9 E397: a terminal strip is driven by no device (E214 turned round)", () => {
  test("no row for it in Design's Devices, nothing for Check to say of its blocks' devices, and its page goes", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    [10, 14, 18, 22].forEach((x) => addElement(p, pg, "terminal", [x, 40], { params: { strip: "X3" } }));
    expect(deviceRows(p).filter(rowNeedsDevice)).toEqual([]);
    expect(noDevice(p)).toEqual([]);
    expect(checkProject(p).some((f) => /^X3: /.test(f.message))).toBe(false);
    // E214's strip page went with v0.9 E397; v0.9 E411 brings a strip's row and page back, read from its rail, with no
    // device to pick (its blocks are set up in Terminals).
    expect(read("web/components/PartPage.svelte")).toContain("No device is picked for it.");
    const { project: cp } = buildCp01(AvoidLib.getInstance());
    expect(deviceRows(cp).some((r) => r.key.startsWith("strip:"))).toBe(false);
  });
});
