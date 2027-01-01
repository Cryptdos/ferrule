import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { checkProject } from "./checks";
import { candidateFits, depthClashes, enclosureBoxes, gaCandidates, gaSize, placedAs, wontGo } from "./ga";
import type { Project } from "./model";
import { FORMAT_VERSION, newProject } from "./model";
import { addGaItem, deletePage, ensurePanel, setPanelSize, setStandoff, updateGaItem, updateProjectDevice } from "./ops";
import { surfacesOf } from "./panel";
import { parseProject } from "./validate";
import { pushIn } from "./pushin.testkit";

const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const ks = () => {
  const k = buildKs01(null);
  pushIn(k.project);
  const p = k.project;
  // The depths as E4 measured them, from the enclosure's back; a plate's standoff is v0.9 E203's (its step's tests).
  setStandoff(p, 0);
  const plate = surfacesOf(p).find((s) => s.title === "Backplate C2")!;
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
    expect(s.ga!.view).toBe("side-right");
    expect(s.surface).toBe(true);
    expect(side.title).toBe("Right side");
  });

  test("a side is the panel's depth by its height, and follows it (v0.9 E85): no size of its own, never deleted", () => {
    const p = newProject("t");
    ensurePanel(p, { w: 600, h: 800, d: 300 });
    const of = (v: string) => p.pages.find((x) => x.ga?.view === v)!;
    const left = of("side-left");
    expect(left.title).toBe("Left side");
    expect(gaSize(p, left)).toEqual({ w: 300, h: 800 });
    // The panel's width and height typed: its depth is kept, and the side follows.
    setPanelSize(p, { w: 500, h: 700 });
    expect(p.panel).toMatchObject({ w: 500, h: 700, d: 300 });
    expect(of("backplate").ga!.enclosure).toEqual({ w: 500, h: 700, d: 300 });
    expect(gaSize(p, left)).toEqual({ w: 300, h: 700 });
    setPanelSize(p, { d: 250 });
    expect(left.ga!.enclosure).toEqual({ w: 250, h: 700 });
    expect(() => deletePage(p, left.id)).toThrow();
    expect(() => deletePage(p, of("backplate").id)).toThrow();
  });

  test("what a side takes: parts, dimensions and details, rail and trunking (v0.9 E88); no earth bar or label plate", () => {
    const { p, side } = ks();
    expect(addGaItem(p, side.id, { kind: "rail", x: 10, y: 10, w: 100, h: 35 }).kind).toBe("rail");
    expect(addGaItem(p, side.id, { kind: "trunking", x: 10, y: 60, w: 100, h: 40 }).kind).toBe("trunking");
    expect(() => addGaItem(p, side.id, { kind: "earthbar", x: 10, y: 10, w: 100, h: 20 })).toThrow();
    expect(() => addGaItem(p, side.id, { kind: "label", x: 10, y: 10, w: 40, h: 15 })).toThrow();
    expect(addGaItem(p, side.id, { kind: "dim", x: 0, y: 0, w: 1, h: 1, dim: { axis: "h", style: "chain", points: [{ v: 0 }, { v: 60 }], at: -10 } }).kind).toBe("dim");
  });

  test("KS-01: the fan on the right side over MAINS's deep body at the plate's right edge, warned naming both; moved up clear, nothing", () => {
    const { p, side, fan } = ks();
    expect(meets(p)).toEqual(["Right side: M29-33 meets Q14-6 on Backplate C2 inside the enclosure (depths 80 and 120 mm)"]);
    updateGaItem(p, side.id, fan.id, { y: 40 });
    expect(meets(p)).toEqual([]);
  });

  test("seen from outside: on the right side the front is at its left; moved to the back it still meets, to the front it's clear", () => {
    const { p, plate, side, fan } = ks();
    const box = () => enclosureBoxes(p, plate)!.sides.find((b) => b.it.id === fan.id)!;
    expect(box().x).toEqual([820, 900]);
    expect(box().z).toEqual([250 - 60 - 120, 250 - 60]);
    updateGaItem(p, side.id, fan.id, { x: 0 });
    expect(box().z).toEqual([130, 250]);
    expect(meets(p)).toEqual([]);
  });

  test("a part with no depth is passed over, never guessed", () => {
    const { p, plate } = ks();
    // Q14-6, by its tag: the row it's in starts past X0, which is longer since v0.9 E397, so it isn't at 278 now.
    const els = new Map(p.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
    const q = plate.gaItems!.find((it) => it.kind === "device" && it.refs?.length === 1 && els.get(it.refs[0]!)?.tag === "Q14-6")!;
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
    const lamp = door.gaItems!.find((it) => it.kind === "device" && it.x === 690 && it.y === 175)!;
    updateGaItem(p, door.id, lamp.id, { x: 700, y: 260 });
    expect(depthClashes(p).filter((c) => c.a.it.id === lamp.id)).toEqual([]);
    setPanelSize(p, { d: 110 });
    // The lamp, and from step 5 the meter beside it too: each a door part over the plate's.
    const pairs = depthClashes(p).filter((c) => c.a.page.title === "Door" && c.b.page === plate);
    expect(pairs.map((c) => c.a.it.id)).toContain(lamp.id);
    expect(meets(p)).toContain("Door: P1-23 meets Q1-5 on Backplate C2 inside the enclosure (depths 60 and 60 mm)");
    // A door part hangs from the door's inside face: z from the depth less its own.
    for (const c of pairs) expect(c.a.z).toEqual([110 - c.a.d, 110]);
  });

  test("a left side, seen from outside: its front at its right, its parts across from the left wall", () => {
    const p = newProject("t");
    ensurePanel(p, { w: 600, h: 800, d: 300 });
    const left = p.pages.find((x) => x.ga?.view === "side-left")!;
    expect(gaSize(p, left)).toEqual({ w: 300, h: 800 });
    expect(wontGo(p, left, { x: 250, y: 10, w: 100, h: 100 })).toBe("off the side");
    expect(wontGo(p, left, { x: 190, y: 10, w: 100, h: 100 })).toBeNull();
  });

  test("KS-01's fan on a left side instead: across from the left wall, the front at the side's right", () => {
    const { p, plate, side, fan } = ks();
    const left = surfacesOf(p).find((x) => x.ga!.view === "side-left")!;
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
    // Since v0.9 E88 a side takes what doesn't go on the door alone, as the other walls do: it has rail of its own.
    expect(candidateFits({ door: false }, "side-left")).toBe(true);
    expect(candidateFits({ door: true }, "side-left")).toBe(false);
  });

  test("a part on a side is mounted Side; Check warns where its device doesn't tick it", () => {
    const { p, side, fan } = ks();
    expect(placedAs(p, side, fan)).toBe("side");
    updateProjectDevice(p, p.devices!.find((d) => d.part === "FAN-120")!.id, { mounting: ["backplate"] });
    expect(checkProject(p).some((f) => f.message === "Right side: M29-33 goes through the right side, and its device isn't ticked Side")).toBe(true);
  });

  test("the build pack: the side by itself", () => {
    const { p } = ks();
    const pages = buildPack(p).filter((x) => x.of === "Right side");
    // Marked out by itself, cut out (a rectangle isn't drilled: v0.9 E163), then fitted (v0.9 E10's routine).
    // The fan, then KS-01's louvre under it (v0.9 E358), on one step (v0.9 E905).
    expect(pages.map((x) => x.title)).toEqual(["Mark out", "Drill and cut", "Fit"]);
    expect(pages[2]!.fit!.lines.map((l) => [l.line.row.what, l.line.row.tag])).toEqual([["Filter fan 120 mm", "M29-33"], ["Louvre, 150 × 150 × 20", ""]]);
  });

  test("the interface: the panel's depth in the Panel window (v0.9 E85), a side's settings say how it's seen", () => {
    // In Panel data's Enclosure row since v0.9 E457; typed in its value in the one grid since v0.9 E537; set in its Values
    // window since v0.9 E568, its Width, Height and Depth.
    expect(src("core/panelgrid.ts")).toContain("setPanelSize(project, { w: mm(v.w), h: mm(v.h), d: mm(v.d) });");
    // How a side is seen is on its drawing; its settings, which said it too, went with Panel's *Properties* (v0.9 E534).
    expect(src("web/components/GaProps.svelte")).not.toContain("Seen from outside, the front of the panel is at its");
    expect(src("web/components/GaLayer.svelte")).toContain("RIGHT SIDE, FROM OUTSIDE");
    expect(src("core/panel.ts")).toContain('"side-left": "Left side", "side-right": "Right side"');
  });
});
