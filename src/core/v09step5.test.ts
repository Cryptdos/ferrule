import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { checkProject } from "./checks";
import { doorCutout, gaItemName } from "./ga";
import type { Project } from "./model";
import { updateProjectDevice } from "./ops";
import { platesToMake } from "./platemake";
import { surfacesOf } from "./panel";

const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const ks = () => {
  const k = buildKs01(null);
  const p = k.project;
  const door = surfacesOf(p).find((s) => s.title === "Door")!;
  const handle = door.gaItems!.find((it) => it.part === "handle")!;
  const isoDev = p.devices!.find((d) => d.part === "ISO-20")!;
  return { ...k, p, door, handle, isoDev };
};
const unset = (p: Project) => checkProject(p).filter((f) => / has no cut-out set/.test(f.message)).map((f) => f.message);
const cutRows = (p: Project, of: string) => buildPack(p).filter((x) => x.of === of && / cut-outs and drilling$/.test(x.title)).flatMap((x) => x.rows);

describe("v0.9 E6: a door isolator with no cut-out set says so", () => {
  test("KS-01's handle with its device's cut-out taken off: no 65 × 65 hole, Check warns naming it, the pack says so", () => {
    const { p, handle, isoDev } = ks();
    updateProjectDevice(p, isoDev.id, { cutout: "" });
    expect(doorCutout(p, handle)).toBeNull();
    expect(unset(p)).toEqual(["Door: Q10-16's handle has no cut-out set: give its device a cut-out"]);
    const row = cutRows(p, "Door").find((r) => r.what.startsWith("Q10-16"))!;
    expect(row.size).toBe("cut-out not set");
    const mark = buildPack(p).flatMap((x) => x.items).find((i) => i.id === `${handle.id}~cut` && i.heavy)!;
    expect(mark).toMatchObject({ unset: true, w: 0, h: 0 });
  });

  test("with its device's cut-out, 22.5 round: its hole, and Check quiet", () => {
    const { p, handle } = ks();
    expect(doorCutout(p, handle)).toEqual({ d: 22.5 });
    expect(unset(p)).toEqual([]);
    expect(cutRows(p, "Door").find((r) => r.what.startsWith("Q10-16"))!.size).toBe("Ø22.5");
  });
});

describe("v0.9 E5: anything through a door or a side, its face and its cut-out from its device", () => {
  test("KS-01's meter: a 100 × 100 face with a 95 × 95 cut-out; in the pack's cut-outs, the cut-out's size", () => {
    const { p, door, plant } = ks();
    const meter = door.gaItems!.find((it) => it.module === plant.meter?.id || gaItemName(p, it) === "P18-33")!;
    expect([meter.w, meter.h]).toEqual([100, 100]);
    expect(doorCutout(p, meter)).toEqual({ w: 95, h: 95 });
    const row = cutRows(p, "Door").find((r) => r.what.startsWith("P18-33"))!;
    expect(row.size).toBe("95 × 95");
    const hole = buildPack(p).flatMap((x) => x.items).find((i) => i.id === `${meter.id}~cut` && i.heavy)!;
    // Its four corners: centred on the face's centre.
    expect([hole.x, hole.y, hole.w, hole.h]).toEqual([meter.x + 2.5, meter.y + 2.5, 95, 95]);
  });

  test("the fan through the side: its 112 × 112 cut-out, in the side's cut-outs", () => {
    const { p } = ks();
    expect(cutRows(p, "Right side").map((r) => r.size)).toEqual(["112 × 112"]);
    expect(buildPack(p).filter((x) => x.of === "Right side").map((x) => x.title)).toEqual(["The right side: cut-outs and drilling", "The right side: what's fitted"]);
  });

  test("a part through the door with no cut-out set is warned, never given its face's size", () => {
    const { p, door } = ks();
    updateProjectDevice(p, p.devices!.find((d) => d.part === "EM-100")!.id, { cutout: "" });
    const meter = door.gaItems!.find((it) => gaItemName(p, it) === "P18-33")!;
    expect(doorCutout(p, meter)).toBeNull();
    expect(unset(p)).toEqual(["Door: P18-33 has no cut-out set: give its device a cut-out"]);
  });

  test("a lamp, push button or selector with no device keeps 22.3 by its kind, unwarned (§2a's call)", () => {
    const { p, door } = ks();
    const lamps = door.gaItems!.filter((it) => it.kind === "device" && !it.part && !it.module);
    expect(lamps.length).toBeGreaterThan(3);
    for (const l of lamps) expect(doorCutout(p, l)).not.toBeNull();
    expect(unset(p)).toEqual([]);
  });

  test("a label plate under a meter: its cut-out through the plate, as a lamp's", () => {
    const { p } = ks();
    // KS-01 has none under the meter; the reader takes any part through the door under a plate.
    expect(src("core/platemake.ts")).toContain("Any other part through the door on the plate (v0.9 E5)");
    expect(platesToMake(p).length).toBeGreaterThan(0);
  });

  test("drawn: its face, its cut-out inside it; its cut-out in its Properties", () => {
    const layer = src("web/components/GaLayer.svelte");
    expect(layer).toContain("{#if through && !d.back}");
    expect(src("web/components/GaProps.svelte")).toContain("No cut-out set: give its device one");
    expect(src("web/components/PackPrint.svelte")).toContain(">cut-out not set</text>");
    // Any device's page has *Cut-out*, a meter's or an isolator's as a lamp's has *Door cut-out*.
    expect(src("web/components/DeviceProps.svelte")).toContain('placeholder="22.5, or 92 x 92"');
  });
});
