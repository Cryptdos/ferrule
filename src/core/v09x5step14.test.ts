/** v0.9.x5 step 14: the pilot lamp as they're commonly made, and the backs of lamps and switches (E193). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { deviceById } from "./ga";
import type { Element, Project } from "./model";
import { TONE, buttonModel, estopModel, lampModel, selectorModel, type Contact, type DoorFit } from "./models3d";
import { panel3d } from "./panel3d";
import { updateElementAnywhere } from "./ops";
import { bounds, statesOf, type Solid } from "./solids";

const fit: DoorFit = { w: 22, h: 22, cut: 22.5, proud: 13, gap: 2, d: 60 };
const boxes = (m: readonly Solid[]) => m.flatMap((s) => (s.t === "box" ? [s] : []));
/** The contact blocks and the lamp's, by the plunger and the colour each has. */
const blocks = (m: readonly Solid[]) => ({
  contacts: boxes(m).filter((b) => b.c === "#b9bdbf"),
  lamp: boxes(m).filter((b) => b.c === TONE.white && b.z[1] - b.z[0] > 10),
  no: boxes(m).filter((b) => b.c === "#2a9a4b").length,
  nc: boxes(m).filter((b) => b.c === TONE.red && b.z[1] < 0).length,
});

describe("v0.9 E193: a 22 mm pilot lamp as they're commonly made", () => {
  const m = lampModel(fit, "Rd");
  test("in front: a black notched ring on the door, a clear raised bezel, a flat lens in its colour, lit as its lamp is", () => {
    const ring = m.find((s) => s.t === "prism" && s.c === TONE.black)!;
    expect(ring.t === "prism" && ring.pts.length).toBe(80);
    const clear = m.filter((s) => s.t === "turned" && s.m === "clear");
    expect(clear.length).toBe(1);
    const lens = m.find((s) => s.t === "turned" && s.m === "lens")!;
    expect(statesOf(m)).toEqual(["lamp"]);
    // Flat, and below its bezel's top.
    if (lens.t !== "turned") throw new Error("a lens is round");
    expect(Math.max(...lens.prof.map((p) => p[1]))).toBeLessThan(13);
    expect(lens.prof.filter((p) => p[1] === Math.max(...lens.prof.map((q) => q[1]))).length).toBe(2);
    expect(bounds(m).z[1]).toBeCloseTo(13, 6);
  });
  test("behind: its nut on its threaded neck inside the door, a round body with slots down it, two wire holes and a screw by each", () => {
    const nut = m.find((s) => s.t === "turned" && s.sides === 6)!;
    if (nut.t !== "turned") throw new Error("a nut is turned");
    expect(Math.max(...nut.prof.map((p) => p[1]))).toBe(-2);
    expect(m.filter((s) => s.t === "prism" && s.c === "#05070a").length).toBe(10);
    expect(m.filter((s) => s.t === "turned" && s.m === "metal").length).toBe(2);
    expect(m.filter((s) => s.t === "turned" && s.c === "#3a4147").length).toBe(2);
    // As deep as its device says, behind the door's inside.
    expect(bounds(m).z[0]).toBeGreaterThan(-62 - 1);
    expect(bounds(m).z[0]).toBeLessThanOrEqual(-62);
  });
});

describe("v0.9 E193: behind a push button, a selector and an emergency stop", () => {
  const all: [string, (c: Contact[]) => Solid[]][] = [["button", (c) => buttonModel(fit, "Gn", false, c)], ["estop", (c) => estopModel(fit, c)], ["selector", (c) => selectorModel(fit, 0, false, c)], ["key", (c) => selectorModel(fit, 0, true, c)]];
  test("its nut, its collar and a block a contact, two screws each, green for one open at rest and red for one closed", () => {
    for (const [, make] of all)
      for (const c of [["no"], ["nc"], ["no", "nc"], ["no", "no", "nc", "nc"]] as Contact[][]) {
        const m = make(c);
        const b = blocks(m);
        expect(b.contacts.length).toBe(c.length);
        expect([b.no, b.nc]).toEqual([c.filter((x) => x === "no").length, c.filter((x) => x === "nc").length]);
        expect(m.filter((s) => s.t === "turned" && s.c === TONE.brass).length).toBe(c.length * 2);
        expect(m.some((s) => s.t === "turned" && s.sides === 6)).toBe(true);
        // None over another, and none deeper than its device.
        for (const [i, p] of b.contacts.entries()) for (const q of b.contacts.slice(i + 1)) expect(p.x[1] <= q.x[0] || q.x[1] <= p.x[0] || p.z[0] >= q.z[1] - 1e-9 || q.z[0] >= p.z[1] - 1e-9).toBe(true);
        expect(Math.min(...b.contacts.map((p) => p.z[0]))).toBeCloseTo(-62, 6);
      }
  });
  test("a lit button's lamp has a block of its own among them", () => {
    expect(blocks(buttonModel(fit, "Gn", true, ["no"])).lamp.length).toBe(1);
    expect(blocks(buttonModel(fit, "Gn", false, ["no"])).lamp.length).toBe(0);
  });
  test("KS-01: as many as the part has on the drawing, and one more as one's added", () => {
    const p: Project = buildKs01(null).project;
    const els = new Map(p.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
    const model = (e: Element) => panel3d(p)!.blocks.find((b) => b.door && b.kind === "device" && b.els?.[0] === e.id)!.model!;
    const on = panel3d(p)!.blocks.flatMap((b) => (b.door && b.kind === "device" && els.get(b.els?.[0] ?? "") ? [els.get(b.els![0]!)!] : []));
    const pb = on.find((e) => e.symbol === "pushbutton" && e.params.head === "push")!;
    const stop = on.find((e) => e.params.head === "estop")!;
    const sel = on.find((e) => e.symbol === "selector" && e.params.poles === 2 && deviceById(p, e.device)?.style !== "cam")!;
    expect([blocks(model(pb)).no, blocks(model(stop)).nc, blocks(model(sel)).no]).toEqual([1, 1, 2]);
    updateElementAnywhere(p, pb.id, { params: { ...pb.params, poles: 2, pole2: "nc" } });
    const b = blocks(model(els.get(pb.id)!));
    expect([b.no, b.nc]).toEqual([1, 1]);
  });
});
