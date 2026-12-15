import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { checkProject } from "./checks";
import { candidateFits, depthClashes, enclosureBoxes, gaCandidates, gaSize, placedAs, wontGo } from "./ga";
import type { Project } from "./model";
import { FORMAT_VERSION, newProject } from "./model";
import { addGaItem, addGaPage, deletePage, setGaSettings, updateGaItem, updateProjectDevice } from "./ops";
import { surfacesOf } from "./panel";
import { parseProject } from "./validate";

const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const ks = () => {
  const k = buildKs01(null);
  const p = k.project;
  const plate = surfacesOf(p).find((s) => s.title === "Backplate: C1 R1")!;
  const side = k.sheets.rightSide;
  const fan = side.gaItems!.find((it) => it.module === k.plant.fanIn!.id)!;
  return { ...k, p, plate, side, fan };
};
const meets = (p: Project) => checkProject(p).filter((f) => / meets .* inside the enclosure /.test(f.message)).map((f) => f.message);

describe("v0.9 E4: a panel's sides, and its depth", () => {
  test("an enclosure's depth, set with its backplate, and a side in the file", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(81);
    const { p, plate, side } = ks();
    expect(plate.ga!.enclosure.d).toBe(250);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.pages.find((x) => x.id === plate.id)!.ga!.enclosure.d).toBe(250);
    const s = back.pages.find((x) => x.id === side.id)!;
    expect(s.ga).toMatchObject({ view: "side-right", of: plate.id });
    expect(s.surface).toBe(true);
    expect(side.title).toBe("Right side");
  });

  test("a side is its enclosure's depth by its height, and follows them; it needs the depth", () => {
    const p = newProject("t");
    const b = addGaPage(p, "", { scale: 5, enclosure: { w: 600, h: 800 }, view: "backplate" });
    expect(() => addGaPage(p, "", { scale: 5, enclosure: { w: 1, h: 1 }, view: "side-left", of: b.id })).toThrow(/Set the enclosure's depth first/);
    setGaSettings(p, b.id, { enclosure: { w: 600, h: 800, d: 300 } });
    const left = addGaPage(p, "", { scale: 5, enclosure: { w: 1, h: 1 }, view: "side-left", of: b.id });
    expect(left.title).toBe("Left side");
    expect(gaSize(p, left)).toEqual({ w: 300, h: 800 });
    // The backplate's width and height typed: its depth is kept, and the side follows.
    setGaSettings(p, b.id, { enclosure: { w: 500, h: 700 } });
    expect(b.ga!.enclosure).toEqual({ w: 500, h: 700, d: 300 });
    expect(gaSize(p, left)).toEqual({ w: 300, h: 700 });
    setGaSettings(p, b.id, { enclosure: { w: 500, h: 700, d: 250 } });
    expect(left.ga!.enclosure).toEqual({ w: 250, h: 700 });
    // Its depth can't be cleared, nor its backplate deleted, nor the side made something else, while it has one.
    expect(() => setGaSettings(p, b.id, { enclosure: { w: 500, h: 700, d: undefined } })).toThrow(/Left side\): it needs its depth/);
    expect(() => deletePage(p, b.id)).toThrow(/Left side is a side of this enclosure: delete it first/);
    expect(() => setGaSettings(p, left.id, { view: "backplate" })).toThrow(/A side is added as a side/);
    expect(() => setGaSettings(p, left.id, { enclosure: { w: 100, h: 100 } })).toThrow(/set them with its backplate/);
    deletePage(p, left.id);
    setGaSettings(p, b.id, { enclosure: { w: 500, h: 700, d: undefined } });
    expect(b.ga!.enclosure.d).toBeUndefined();
  });

  test("what a side takes: parts, dimensions and details; no rail, trunking, earth bar or label plate", () => {
    const { p, side } = ks();
    expect(() => addGaItem(p, side.id, { kind: "rail", x: 10, y: 10, w: 100, h: 35 })).toThrow();
    expect(() => addGaItem(p, side.id, { kind: "trunking", x: 10, y: 10, w: 100, h: 40 })).toThrow();
    expect(() => addGaItem(p, side.id, { kind: "label", x: 10, y: 10, w: 40, h: 15 })).toThrow();
    expect(addGaItem(p, side.id, { kind: "dim", x: 0, y: 0, w: 1, h: 1, dim: { axis: "h", style: "chain", points: [{ v: 0 }, { v: 60 }], at: -10 } }).kind).toBe("dim");
  });

  test("KS-01: the fan on the right side over MAINS's deep body at the plate's right edge, warned naming both; moved up clear, nothing", () => {
    const { p, side, fan } = ks();
    expect(meets(p)).toEqual(["Right side: M29-33 meets Q14-6 on Backplate: C1 R1 inside the enclosure (depths 80 and 120 mm)"]);
    updateGaItem(p, side.id, fan.id, { y: 40 });
    expect(meets(p)).toEqual([]);
  });

  test("seen from outside: on the right side the front is at its left; moved to the back it still meets, to the front it's clear", () => {
    const { p, plate, side, fan } = ks();
    const box = () => enclosureBoxes(p, plate)!.sides.find((b) => b.it.id === fan.id)!;
    expect(box().x).toEqual([320, 400]);
    expect(box().z).toEqual([250 - 60 - 120, 250 - 60]);
    updateGaItem(p, side.id, fan.id, { x: 0 });
    expect(box().z).toEqual([130, 250]);
    expect(meets(p)).toEqual([]);
  });

  test("a part with no depth is passed over, never guessed", () => {
    const { p, plate } = ks();
    const q = plate.gaItems!.find((it) => it.kind === "device" && it.x === 278)!;
    const devId = p.devices!.find((d) => d.part === "ISO-63D")!.id;
    expect(enclosureBoxes(p, plate)!.backplate.some((b) => b.it.id === q.id)).toBe(true);
    updateProjectDevice(p, devId, { d: 0 });
    expect(enclosureBoxes(p, plate)!.backplate.some((b) => b.it.id === q.id)).toBe(false);
    expect(meets(p)).toEqual([]);
  });

  test("a door's part against the backplate behind it, where the enclosure's too shallow for both", () => {
    const { p, plate } = ks();
    // P1-23 (a lamp, 60 mm deep) moved on the door to straight in front of Q1-5 (60 mm): 120 in 250 is room.
    const door = surfacesOf(p).find((x) => x.title === "Door")!;
    const lamp = door.gaItems!.find((it) => it.kind === "device" && it.x === 190 && it.y === 175)!;
    updateGaItem(p, door.id, lamp.id, { x: 200, y: 260 });
    expect(depthClashes(p).filter((c) => c.a.it.id === lamp.id)).toEqual([]);
    setGaSettings(p, plate.id, { enclosure: { w: 400, h: 500, d: 110 } });
    // The lamp, and from step 5 the meter beside it too: each a door part over the plate's.
    const pairs = depthClashes(p).filter((c) => c.a.page.title === "Door" && c.b.page === plate);
    expect(pairs.map((c) => c.a.it.id)).toContain(lamp.id);
    expect(meets(p)).toContain("Door: P1-23 meets Q1-5 on Backplate: C1 R1 inside the enclosure (depths 60 and 60 mm)");
    // A door part hangs from the door's inside face: z from the depth less its own.
    for (const c of pairs) expect(c.a.z).toEqual([110 - c.a.d, 110]);
  });

  test("a left side, seen from outside: its front at its right, its parts across from the left wall", () => {
    const p = newProject("t");
    const b = addGaPage(p, "", { scale: 5, enclosure: { w: 600, h: 800, d: 300 }, view: "backplate" });
    const left = addGaPage(p, "", { scale: 5, enclosure: { w: 1, h: 1 }, view: "side-left", of: b.id });
    expect(gaSize(p, left)).toEqual({ w: 300, h: 800 });
    expect(wontGo(p, left, { x: 250, y: 10, w: 100, h: 100 })).toBe("off the side");
    expect(wontGo(p, left, { x: 190, y: 10, w: 100, h: 100 })).toBeNull();
  });

  test("KS-01's fan on a left side instead: across from the left wall, the front at the side's right", () => {
    const { p, plate, side, fan } = ks();
    const left = addGaPage(p, "", { scale: 5, enclosure: { w: 1, h: 1 }, view: "side-left", of: plate.id });
    side.gaItems = side.gaItems!.filter((it) => it.id !== fan.id);
    const it = addGaItem(p, left.id, { kind: "device", x: 10, y: 230, w: 120, h: 120, refs: [], module: fan.module });
    const box = enclosureBoxes(p, plate)!.sides.find((b) => b.it.id === it.id)!;
    expect([box.x, box.z]).toEqual([[0, 80], [10, 130]]);
    // Nothing deep at the plate's left edge there: quiet.
    expect(meets(p)).toEqual([]);
  });

  test("Place parts: a device ticked Side is offered on a side, not on a backplate unless it ticks a way there too", () => {
    const { p, plant, side, fan } = ks();
    // Taken off the side, the fan is offered there again.
    p.pages.find((x) => x.id === side.id)!.gaItems = side.gaItems!.filter((it) => it.id !== fan.id);
    const c = () => gaCandidates(p, () => "").find((x) => x.modules?.[0]?.id === plant.fanIn!.id)!;
    expect(c()).toMatchObject({ door: false, side: true });
    expect(candidateFits(c(), "side-right")).toBe(true);
    expect(candidateFits(c(), "backplate")).toBe(false);
    updateProjectDevice(p, p.devices!.find((d) => d.part === "FAN-120")!.id, { mounting: ["side", "backplate"] });
    expect(candidateFits(c(), "backplate")).toBe(true);
    expect(candidateFits({ door: false }, "side-left")).toBe(false);
  });

  test("a part on a side is mounted Side; Check warns where its device doesn't tick it", () => {
    const { p, side, fan } = ks();
    expect(placedAs(p, side, fan)).toBe("side");
    updateProjectDevice(p, p.devices!.find((d) => d.part === "FAN-120")!.id, { mounting: ["backplate"] });
    expect(checkProject(p).some((f) => f.message === "Right side: M29-33 is on a side, and its device isn't ticked Side")).toBe(true);
  });

  test("the build pack: the side by itself", () => {
    const { p } = ks();
    const pages = buildPack(p).filter((x) => x.of === "Right side");
    // Marked out by itself, then fitted (v0.9 E10's routine; its cut-out a rectangle, not drilled).
    expect(pages.map((x) => x.title)).toEqual(["Mark out", "The right side: what's fitted"]);
    expect(pages[1]!.rows[0]!.what).toContain("M29-33");
  });

  test("the interface: Depth with the backplate, a side in New surface, its settings", () => {
    const nd = src("web/components/NewGaSheetDialog.svelte");
    expect(nd).toContain("Of the enclosure behind");
    expect(nd).toContain("Depth (mm)");
    const gp = src("web/components/GaProps.svelte");
    expect(gp).toContain(">Depth (mm)<input");
    expect(gp).toContain("Seen from outside, the front of the panel is at its");
    expect(src("web/components/GaLayer.svelte")).toContain("RIGHT SIDE, FROM OUTSIDE");
    expect(src("core/panel.ts")).toContain('"side-left": "Left side", "side-right": "Right side"');
  });
});
