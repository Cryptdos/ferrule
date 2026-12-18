/** v0.9.x5 step 10: a lever handle points away from its mark (E189). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { HANDLE_ANGLES, LEVER_ANGLES, handleAngles, handlePoints, leverFouls, leverSwing, swingMeets, usualHandleAngles } from "./ga";
import { updateGaItem, updateProjectDevice } from "./ops";
import { panel3d } from "./panel3d";
import * as sim from "./sim";
import { stateReader } from "./states3d";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const ks = () => {
  const k = buildKs01(null);
  const p = k.project;
  const door = p.pages.find((s) => s.surface && s.title === "Door")!;
  return { p, door, el: k.parts.doorIsolator!, handle: door.gaItems!.find((it) => it.part === "handle")!, dev: p.devices!.find((d) => d.part === "ISO-20")! };
};

describe("v0.9 E189: a lever handle points away from its mark", () => {
  test("off at the top of its plate, on at its left; the lever down when it's off and to the right when it's on", () => {
    const { p, el, dev } = ks();
    expect([LEVER_ANGLES, usualHandleAngles(dev), usualHandleAngles(undefined)]).toEqual([[0, -90], [0, -90], HANDLE_ANGLES]);
    expect(handleAngles(p, el)).toEqual([0, -90]);
    expect(handlePoints(p, el)).toEqual([180, 90]);
    // A rotary's grip points at its marks, as it did.
    updateProjectDevice(p, dev.id, { handle: undefined });
    expect([handleAngles(p, el), handlePoints(p, el)]).toEqual([[0, 90], [0, 90]]);
  });
  test("a device's own angles still win, the lever opposite its mark at each", () => {
    const { p, el, handle, dev } = ks();
    updateProjectDevice(p, dev.id, { angles: [-45, 45] });
    expect([handleAngles(p, el), handlePoints(p, el)]).toEqual([[-45, 45], [135, 225]]);
    expect(leverSwing(p, handle)).toMatchObject({ off: 135, on: 225, r: 80 });
  });
  test("the swing Check keeps clear is that one: below and to the right of its shaft", () => {
    const { p, door, handle } = ks();
    const s = leverSwing(p, handle)!;
    const at = (dx: number, dy: number) => swingMeets(s, { x: s.cx + dx - 3, y: s.cy + dy - 3, w: 6, h: 6 });
    expect([at(40, 40), at(40, -40), at(-40, 40), at(-40, -40)]).toEqual([true, false, false, false]);
    const others = leverFouls(p, door)[0]!.over;
    expect(others.length).toBe(2);
    const said = () => checkProject(p).filter((f) => /'s lever swings over /.test(f.message)).map((f) => f.message);
    expect(said()).toEqual(["Door: Q10-16's lever swings over P1-23, P1-28"]);
    // Moved up above it, where it used to swing: nothing.
    for (const [i, o] of others.entries()) updateGaItem(p, door.id, o.id, { x: s.cx + 20 + 30 * i, y: s.cy - 75 });
    expect(leverFouls(p, door)).toEqual([]);
  });
  test("one swing for the drawing, Simulate and 3D", () => {
    const { p, el, handle } = ks();
    const blocks = panel3d(p)!.blocks;
    const b = blocks.find((x) => x.kind === "handle" && x.els?.includes(el.id))!;
    expect(b.model!.flatMap((s) => (s.t === "group" ? [s.turn] : []))).toEqual([180]);
    const c = sim.compile(p);
    const states = stateReader(p, c, blocks);
    const rest = sim.initialState(c);
    const now = [states(rest).get(b.id)!.turn, states(sim.toggle(c, rest, el.id)).get(b.id)!.turn];
    expect(c.states.get(el.id)!(rest) ? now.reverse() : now).toEqual(handlePoints(p, el));
    const layer = read("web/components/GaLayer.svelte");
    expect(layer).toContain("{@const [p0, p1] = handlePoints(project, dp.el)}");
    expect(layer).toContain("{@const ax = dir(on ? p1 : p0)}");
    void handle;
  });
  test("its marks are on its collar in 3D, clear of its hub: *0 OFF* at the top, *I ON* at the left", () => {
    const { p, el, handle } = ks();
    const b = panel3d(p)!.blocks.find((x) => x.kind === "handle" && x.els?.includes(el.id))!;
    const words = b.model!.flatMap((s) => (s.t === "text" ? [s] : []));
    expect(words.map((w) => w.s)).toEqual(["0 OFF", "I ON"]);
    const [cx, cy] = [handle.w / 2, handle.h / 2];
    expect(words[0]!.at[0]).toBeCloseTo(cx, 6);
    expect(words[0]!.at[1]).toBeLessThan(cy);
    expect(words[1]!.at[0]).toBeLessThan(cx);
    expect(words[1]!.at[1]).toBeCloseTo(cy, 6);
  });
  test("a lever's positions in Devices are its marks, and say so", () => {
    expect(read("web/components/DeviceProps.svelte")).toContain('dev.kind === "isolator" ? usualHandleAngles(dev)');
    expect(read("web/components/GaProps.svelte")).toContain("; the lever points away from each");
  });
});
