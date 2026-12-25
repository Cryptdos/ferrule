import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildKs01 } from "../bench/ks01";
import { buildCp01 } from "../bench/cp01";
import { doorCutout, gaItemDevice, partDevice, doorDevicePart } from "./ga";
import { updateProjectDevice } from "./ops";

const props = readFileSync(join(import.meta.dir, "../web/components/GaProps.svelte"), "utf8");

describe("v0.9 E33: a door handle's Devices → goes to its isolator's device", () => {
  test("KS-01's Q10-16 handle: partDevice is its isolator's device, which gaItemDevice leaves out", () => {
    const p = buildKs01(null).project;
    const handle = p.pages.flatMap((pg) => pg.gaItems ?? []).find((it) => it.part === "handle")!;
    expect(handle).toBeDefined();
    expect(gaItemDevice(p, handle)).toBeUndefined();
    expect(partDevice(p, handle)?.kind).toBe("isolator");
  });
  test("the cut-out's link uses partDevice, not gaItemDevice (which did nothing for a handle)", () => {
    // Its row a link to its device (v0.9 E414: the grid's), found by partDevice.
    expect(props).toContain("const pdev = partDevice(proj, it);");
    expect(props).toContain('editor: { kind: "link", to: pdev ? `device:${pdev.id}` : "devices" }, from: "its device"');
    expect(props).not.toContain("const dd = gaItemDevice(editor.project, one); if (dd) editor.goToDevice(dd.id);");
  });
});

describe("v0.9 E34: a door part with a device takes its cut-out from its device only", () => {
  test("a cut-out typed on a lamp with a device is set aside: the device's, else the 22.3 standard", () => {
    const p = buildKs01(null).project;
    const lamp = p.pages.flatMap((pg) => pg.gaItems ?? []).find((it) => doorDevicePart(p, it)?.kind === "lamp" && partDevice(p, it))!;
    const dev = partDevice(p, lamp)!;
    updateProjectDevice(p, dev.id, { cutout: "" });
    lamp.cutout = "30";
    expect(doorCutout(p, lamp)).toEqual({ d: 22.3 });
    updateProjectDevice(p, dev.id, { cutout: "16" });
    expect(doorCutout(p, lamp)).toEqual({ d: 16 });
  });
  test("a part with no device keeps its typed cut-out", () => {
    const p = buildKs01(null).project;
    const lamp = p.pages.flatMap((pg) => pg.gaItems ?? []).find((it) => doorDevicePart(p, it)?.kind === "lamp")!;
    const el = doorDevicePart(p, lamp)!.el;
    delete el.device;
    lamp.cutout = "30";
    expect(doorCutout(p, lamp)).toEqual({ d: 30 });
  });
  test("CP-01's touchscreen takes its cut-out from its device (moved there from the part)", () => {
    const p = buildCp01(null).project;
    const hmi = p.pages.flatMap((pg) => pg.gaItems ?? []).find((it) => partDevice(p, it)?.name === "Touchscreen 24 V DC")!;
    expect(hmi.cutout).toBeUndefined();
    expect(doorCutout(p, hmi)).toEqual({ w: 228, h: 158 });
  });
  test("Properties: read only with Not set and its link where the device has none", () => {
    expect(props).toContain('hint: "Not set: set it in Devices"');
    expect(props).toContain('editor: { kind: "link", to: `device:${pdev.id}` }, warn: true');
  });
});
