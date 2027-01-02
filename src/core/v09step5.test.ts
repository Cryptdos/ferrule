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
/** A piece's marks in the pack (v0.9 E10's *Mark out*), by what they're for. */
// Every pass of a piece's mark-out (v0.9 E20), its marks once each.
const marksOn = (p: Project, of: string) =>
  buildPack(p)
    .filter((x) => x.title === "Mark out" && (x.of === of || x.of.startsWith(`${of} (pass `)))
    .flatMap((x) => x.marks ?? [])
    .filter((m) => !m.done);
/** What a surface's marking-out lists say each mark is for (the checklist's holes until v0.9 E235). */
const listed = (p: Project, of: string) => buildPack(p).filter((x) => x.title === "Mark out" && x.of.startsWith(of)).flatMap((x) => x.rows.map((r) => r.what));

describe("v0.9 E6: a door isolator with no cut-out set says so", () => {
  test("KS-01's handle with its device's cut-out taken off: no 65 × 65 hole, Check warns naming it, the pack says so", () => {
    const { p, handle, isoDev } = ks();
    updateProjectDevice(p, isoDev.id, { cutout: "" });
    expect(doorCutout(p, handle)).toBeNull();
    expect(unset(p)).toEqual(["Door: Q10-16's handle has no cut-out set: give its device a cut-out"]);
    // Marked out as *cut-out not set* at its centre, and so in its list; no hole drilled.
    expect(marksOn(p, "Door").find((m) => m.of === "Q10-16")).toMatchObject({ kind: "unset" });
    expect(listed(p, "Door").some((w) => w === "No size set")).toBe(true);
  });

  test("with its device's cut-out, 22.5 round: its hole, and Check quiet", () => {
    const { p, handle } = ks();
    expect(doorCutout(p, handle)).toEqual({ d: 22.5 });
    expect(unset(p)).toEqual([]);
    expect(marksOn(p, "Door").find((m) => m.of === "Q10-16")).toMatchObject({ kind: "hole", d: 22.5 });
  });
});

describe("v0.9 E5: anything through a door or a side, its face and its cut-out from its device", () => {
  test("KS-01's meter: a 96 × 96 front with a 92 × 92 cut-out; marked out by its four corners", () => {
    const { p, door, plant } = ks();
    const meter = door.gaItems!.find((it) => it.module === plant.meter?.id || gaItemName(p, it) === "P18-33")!;
    expect([meter.w, meter.h]).toEqual([96, 96]);
    expect(doorCutout(p, meter)).toEqual({ w: 92, h: 92 });
    // Marked out by its four corners, its face light round it; in its list, not drilled.
    const m = marksOn(p, "Door").find((x) => x.of === "P18-33")!;
    expect(m).toMatchObject({ kind: "rect", x: Math.round(meter.x + 2), y: Math.round(meter.y + 2), w: 92, h: 92, face: { x: meter.x, y: meter.y, w: 96, h: 96 } });
    expect(listed(p, "Door").filter((w) => w.startsWith("92 × 92"))).toHaveLength(1);
  });

  test("the fan through the side: its 112 × 112 cut-out, marked out on the side", () => {
    const { p } = ks();
    // With KS-01's louvre's beside it since v0.9 E358.
    expect(marksOn(p, "Right side").map((m) => `${m.kind} ${m.w} × ${m.h}`)).toEqual(["rect 112 × 112", "rect 112 × 112"]);
    expect(buildPack(p).filter((x) => x.of === "Right side").map((x) => x.title)).toEqual(["Mark out", "Drill and cut", "Fit"]);
  });

  test("a part through the door with no cut-out set is warned, never given its face's size", () => {
    const { p, door } = ks();
    updateProjectDevice(p, p.devices!.find((d) => d.part === "EM-96")!.id, { cutout: "" });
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
    expect(layer).toContain("{#if goesThrough(it) && !d.back}");
    expect(src("web/components/GaProps.svelte")).toContain("No cut-out set: give its device one");
    // In the pack a cross by its letter, its line saying so (v0.9 E935; its words on the picture before).
    expect(src("web/components/PackPiece.svelte")).toContain('{:else if m.kind === "unset"}');
    // Any device's page has *Cut-out*, a meter's or an isolator's as a lamp's has *Door cut-out*, set in its Values
    // window since v0.9 E570.
    expect(src("web/components/DeviceProps.svelte")).toContain('label: "Cut-out",');
    expect(src("web/components/DeviceProps.svelte")).toContain('editor: { kind: "fields", fields: oc, placeholder: "Not set" }');
  });
});
