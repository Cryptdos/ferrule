/** v0.9.x5 step 9: switch disconnectors (E187 *Block*, a third style, and a pan's place for one; E188 one with no shaft worked through the door). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { checkProject } from "./checks";
import { hasFront, noShaft, parseProjectDevices, styleOf } from "./devices";
import { goesThrough, kindSection } from "./drives";
import { placedAs } from "./ga";
import { newProject } from "./model";
import { addElement, addProjectDevice, setDevices, updateElement, updateProjectDevice } from "./ops";
import { PAN_START, panParts, panSeats, panSize, panSlot, parsePan } from "./pan";
import { panel3d } from "./panel3d";
import { BLOCK_TURN, blockSwitchModel } from "./partmodels";
import * as sim from "./sim";
import { bounds } from "./solids";
import { stateReader } from "./states3d";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const ks = buildKs01(null);
const sw = ks.parts.panMain!;

describe("v0.9 E187: a block switch disconnector, a third style", () => {
  test("an isolator's alone, beside *Rotary* and *Modular*; kept by a save", () => {
    expect([styleOf("isolator", "block"), styleOf("isolator", "modular"), styleOf("selector", "block"), styleOf("relay", "block")]).toEqual(["block", "modular", undefined, undefined]);
    const [d] = parseProjectDevices([{ id: "q", name: "Q", maker: "", part: "", kind: "isolator", w: 180, h: 170, d: 110, style: "block" }]);
    expect(d!.style).toBe("block");
    expect(read("web/components/DeviceProps.svelte")).toContain('opt("modular", "Modular"), opt("block", "Block")');
  });
  test("no handle and nothing of one: what it had goes, and none can be given", () => {
    const p = newProject("t");
    const d = addProjectDevice(p, { name: "Q", maker: "", part: "", kind: "isolator", w: 100, h: 120, d: 70 });
    updateProjectDevice(p, d.id, { handle: "lever", leverLength: 90, handleW: 70, handleH: 70, handleColours: "black-grey" });
    expect(d).toMatchObject({ handle: "lever", leverLength: 90, handleW: 70 });
    updateProjectDevice(p, d.id, { style: "block" });
    for (const k of ["handle", "leverLength", "handleW", "handleH"]) expect(k in d).toBe(false);
    // Its lever's colours are a block's own since v0.9 E271: red, or black.
    expect(d.handleColours).toBe("black-grey");
    updateProjectDevice(p, d.id, { handle: "lever" });
    expect(d.handle).toBeUndefined();
    expect([hasFront(d), goesThrough(d), noShaft(d)]).toEqual([false, false, true]);
    expect(kindSection(d)).not.toContain("Handle");
    expect(kindSection(d)).toContain("Style");
    updateProjectDevice(p, d.id, { style: undefined });
    expect(kindSection(d)).toContain("Handle");
  });
  test("its model is its device's size: a lug a pole at each end, its marks behind its lever, its lever across (since v0.9 E271)", () => {
    for (const poles of [3, 4]) {
      const s = { w: 140, h: 136, d: 96 };
      const m = blockSwitchModel(s, poles, { amps: "250 A", prints: "690 V AC" });
      const b = bounds(m);
      expect(b.x[0]).toBeGreaterThanOrEqual(0);
      // Its side's shaft socket stands 1.2 mm off it, and its lever's long end, upright, a little past its foot.
      expect(b.x[1]).toBeLessThanOrEqual(s.w + 1.2);
      expect(b.y[0]).toBeGreaterThan(-0.1);
      expect(b.y[1]).toBeLessThanOrEqual(s.h + 1.5);
      expect(b.z[1]).toBeCloseTo(s.d, 0);
      // A plain bolt a pole at each end, its head and its socket six-sided.
      expect(m.filter((x) => x.t === "turned" && x.sides === 6).length).toBe(poles * 2 * 2);
      const words = m.flatMap((x) => (x.t === "text" ? [x.s] : []));
      expect(words).toEqual(["O", "OFF", "I", "ON", "250 A", `690 V AC   ${poles}P`]);
      expect(m.flatMap((x) => (x.t === "group" ? [x.turn] : []))).toEqual([BLOCK_TURN.off]);
    }
  });
  test("in Simulate its lever lies across when it's off and tilts up to the left when it's on (since v0.9 E271)", () => {
    const c = sim.compile(ks.project);
    const blocks = panel3d(ks.project)!.blocks;
    const b = blocks.find((x) => x.els?.includes(sw.id))!;
    const states = stateReader(ks.project, c, blocks);
    const rest = sim.initialState(c);
    const on = c.states.get(sw.id)!(rest);
    const seen = [states(rest).get(b.id)!.turn, states(sim.toggle(c, rest, sw.id)).get(b.id)!.turn];
    expect(on ? seen.reverse() : seen).toEqual([BLOCK_TURN.off, BLOCK_TURN.on]);
    expect([BLOCK_TURN.off, BLOCK_TURN.on]).toEqual([-90, -28]);
  });
  test("a pan's incomer's place takes one: by its poles, or its own size; the pan's size from its parts grows with it", () => {
    const b = { ...PAN_START, incomer: "block" as const };
    // A real 250 A one's size, 3 pole or 4 (v0.9 E271; 45 mm a pole and 170 high before).
    expect([panSlot(PAN_START), panSlot(b), panSlot({ ...b, incomerPoles: 3 })]).toEqual([{ w: 72, h: 90 }, { w: 140, h: 136 }, { w: 140, h: 136 }]);
    expect(panSlot({ ...b, incomerW: 230, incomerH: 260 })).toEqual({ w: 230, h: 260 });
    const [was, now, own] = [panSize(PAN_START), panSize(b), panSize({ ...b, incomerW: 230, incomerH: 260 })];
    // As wide as the common design's 350 at least (v0.9 E379).
    expect(now.w).toBeGreaterThanOrEqual(was.w);
    expect(now.d).toBeGreaterThan(was.d);
    // A block's slot 136 high is shorter than the pan its ways make, so its height stays (v0.9 E271).
    // A bigger one widens the shroud's opening and lengthens its legs (v0.9 E379).
    expect(own.w).toBeGreaterThan(now.w);
    expect(own.h).toBeGreaterThan(now.h);
    // Clear of its bars, on both sides, and inside its outline.
    for (const [s, z] of [[b, now], [{ ...b, incomerW: 230, incomerH: 260 }, own]] as const) {
      const p = panParts(s, z.w, z.h);
      for (const n of p.neutral) expect(n.x + n.w <= p.slot.x || n.x >= p.slot.x + p.slot.w).toBe(true);
      expect(p.slot.y + p.slot.h).toBeLessThan(z.h);
    }
    // Its size is a block's alone; read from a file, a size no block could be isn't one.
    // Its size isn't kept on its device since v0.9 E370: its place is its feeding device's, from Draft.
    expect(parsePan({ incomer: "block", incomerW: 230, incomerH: 4 })).toEqual(b);
    expect(parsePan({ incomer: "switch", incomerW: 230 })).toEqual(PAN_START);
  });
  test("a pan's device's size, its depth too, follows its incomer until it's typed", () => {
    const p = newProject("t");
    const d = addProjectDevice(p, { name: "Pan", maker: "", part: "", kind: "assembly", ...panSize(PAN_START), pan: { ...PAN_START } });
    updateProjectDevice(p, d.id, { pan: { ...PAN_START, incomer: "block" } });
    expect({ w: d.w, h: d.h, d: d.d }).toEqual(panSize({ ...PAN_START, incomer: "block" }));
    updateProjectDevice(p, d.id, { w: 600 });
    updateProjectDevice(p, d.id, { pan: { ...PAN_START } });
    expect(d.w).toBe(600);
  });
  test("KS-01's PAN1: its block in its place, screwed to the pan and not the plate, with no rail under it", () => {
    const p = ks.project;
    const seat = panSeats(p).find((s) => s.seat.slot)!;
    expect(seat.els[0]!.id).toBe(sw.id);
    expect(placedAs(p, seat.page, seat.it)).toBe("backplate");
    expect(checkProject(p).some((f) => f.message.includes(sw.tag) && /rail|screwed/.test(f.message))).toBe(false);
    const pack = buildPack(p);
    const step = pack.find((s) => s.title.includes("On PAN1: its incomer"))!;
    expect(step.rows![0]!.note).toStartWith("in the incomer's place, screwed to the pan");
    expect(pack.filter((s) => s.of === "Backplate C1" && /Screwed/.test(s.title)).some((s) => JSON.stringify(s.rows).includes(sw.tag))).toBe(false);
    // The plate's marked for the pan's outline and nothing else (v0.9 E242).
    const mark = pack.find((s) => s.title === "Mark out" && s.of === "Backplate C1")!;
    expect([mark.marks, mark.outlines!.map((o) => o.what)]).toEqual([[], ["PAN1 · Pan assembly, 8 way TP"]]);
    const slot = panParts({ ...PAN_START, incomer: "block" }, ks.ga.pan!.w, ks.ga.pan!.h).slot;
    const rails = panel3d(p)!.blocks.find((b) => b.kind === "assembly")!.model!.filter((s) => s.t === "box" && s.m === "steel" && s.y[0] > slot.y);
    expect(rails).toEqual([]);
  });
});

describe("v0.9 E188: an isolator worked through the door needs a shaft", () => {
  const said = (p: typeof ks.project) => checkProject(p).filter((f) => /it has no shaft/.test(f.message));
  test("a modular one and a block are each warned of; a rotary one, or one worked by itself, isn't", () => {
    const p = newProject("t");
    const q = addElement(p, p.pages[0]!.id, "isolator", [20, 20], { params: { poles: 3, operator: "door" } });
    const d = addProjectDevice(p, { name: "Q", maker: "", part: "", kind: "isolator", w: 54, h: 85, d: 70 });
    setDevices(p, [`el:${q.id}`], d.id);
    expect(said(p)).toEqual([]);
    updateProjectDevice(p, d.id, { style: "modular" });
    expect(said(p).map((f) => [f.level, f.group, f.message.replace(/^Sheet 1: \S+ /, "")])).toEqual([["warning", "Devices", "is worked through the door, and its device is modular: it has no shaft"]]);
    updateProjectDevice(p, d.id, { style: "block" });
    expect(said(p)[0]!.message).toMatch(/its device is a block: it has no shaft$/);
    expect(said(p)[0]!.ids).toEqual([q.id]);
    updateElement(p, p.pages[0]!.id, q.id, { params: { poles: 3, operator: "turn" } });
    expect(said(p)).toEqual([]);
  });
  test("KS-01's case: sheet 10's MOTOR ISOLATOR", () => {
    expect(said(ks.project).map((f) => f.ids)).toEqual([[ks.parts.wideIsolator!.id]]);
  });
});
