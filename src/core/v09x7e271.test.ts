/** v0.9.x7 PR 7: the block switch disconnector drawn as a real one is (E271), to the approved sketch, generic. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { newProject } from "./model";
import { addProjectDevice, updateProjectDevice } from "./ops";
import { PAN_START, blockSize, panSlot } from "./pan";
import { BLOCK_TURN, USUAL_DEPTH, blockSwitchModel } from "./partmodels";
import { bounds, type Solid } from "./solids";

const groups = (ss: Solid[]) => ss.flatMap((s) => (s.t === "group" ? [s] : []));
const colours = (ss: Solid[]): string[] => ss.flatMap((s) => (s.t === "group" ? colours(s.parts) : "c" in s ? [s.c] : []));

describe("v0.9 E271: the block switch disconnector drawn as a real one is", () => {
  test("its usual size a real 250 A one's, 3 pole or 4: on a layout, in 3D and as a pan's place", () => {
    expect(blockSize).toEqual({ w: 140, h: 136, d: 96 });
    expect(USUAL_DEPTH.blockSwitch).toBe(96);
    for (const incomerPoles of [3, 4] as const) expect(panSlot({ ...PAN_START, incomer: "block", incomerPoles })).toEqual({ w: 140, h: 136 });
    const p = newProject("t");
    const d = addProjectDevice(p, { name: "SD", maker: "", part: "", kind: "isolator", w: 72, h: 85, d: 60, poles: 3 });
    updateProjectDevice(p, d.id, { style: "block" });
    expect([d.w, d.h, d.d]).toEqual([140, 136, 96]);
    // Given with it, or typed after, a size is kept.
    const e = addProjectDevice(p, { name: "SD2", maker: "", part: "", kind: "isolator", w: 72, h: 85, d: 60 });
    updateProjectDevice(p, e.id, { style: "block", w: 180, h: 170 });
    expect([e.w, e.h]).toEqual([180, 170]);
    // KS-01's board switch a real one's size, as its pan's place for it is.
    const ks = buildKs01(null).project;
    expect(ks.devices!.find((x) => x.style === "block")).toMatchObject({ w: 140, h: 136, d: 96 });
  });
  test("its lever: a broad paddle on a hub at the left of its front, its marks behind it, its prints at its right", () => {
    const m = blockSwitchModel(blockSize, 4, { amps: "250 A", prints: "690 V AC" });
    const lever = groups(m);
    expect(lever.map((g) => [g.key, g.turn])).toEqual([["turn", BLOCK_TURN.off]]);
    // Its hub at the left of the front, not its middle, leaving the right free for what it prints.
    expect(lever[0]!.at).toEqual([45, 68]);
    // Red to start, its paddle widest over its hub, its long end reaching past its front's foot.
    expect(colours(lever[0]!.parts)).toContain("#b51712");
    const b = bounds(lever[0]!.parts);
    expect(b.y[1] - 68).toBeGreaterThan(68 - b.y[0]);
    // Its marks: O OFF on green at the hub's left, I ON on white at its top right.
    const words = m.flatMap((s) => (s.t === "text" ? [[s.s, s.at[0], s.at[1]] as const] : []));
    expect(words.filter(([w]) => w === "OFF" || w === "ON").map(([w, x, y]) => [w, x < 45, y < 68])).toEqual([["OFF", true, true], ["ON", false, true]]);
    expect(words.find(([w]) => w === "I")![1]).toBeGreaterThan(45);
    expect(words.filter(([w]) => w === "250 A" || w === "690 V AC   4P").every(([, x]) => x > 80)).toBe(true);
    // Black by its Handle colours.
    expect(colours(groups(blockSwitchModel(blockSize, 4, { amps: "", prints: "" }, true))[0]!.parts)).not.toContain("#b51712");
  });
  test("its lugs: a flat pad a pole in a bay of its own, a plain bolt about 10 mm across with no wide washer", () => {
    const m = blockSwitchModel(blockSize, 3, { amps: "", prints: "" });
    const bolts = m.filter((s) => s.t === "turned" && s.sides === 6 && s.c === "#9aa0a5");
    expect(bolts).toHaveLength(3 * 2);
    for (const b of bolts) if (b.t === "turned") expect(Math.max(...b.prof.map(([r]) => r)) * 2).toBe(10);
    // Made another size, it's drawn to it.
    const big = bounds(blockSwitchModel({ w: 180, h: 170, d: 110 }, 4, { amps: "", prints: "" }));
    expect(big.x[1]).toBeCloseTo(180 + 1.2 * (180 / 140), 3);
    expect(big.z[1]).toBeCloseTo(110, 3);
  });
  test("on and off: straight across off, tilted 28° on, the short way round; a rotary's still a quarter turn", () => {
    expect(BLOCK_TURN).toEqual({ off: -90, on: -28 });
    expect(Math.abs(BLOCK_TURN.on - BLOCK_TURN.off)).toBeLessThan(90);
    const st = readFileSync("src/core/states3d.ts", "utf8");
    expect(st).toContain("const [off, onTurn] = block ? [BLOCK_TURN.off, BLOCK_TURN.on] : [0, 90];");
  });
  test("its Handle colours, red or black, kept through later changes; shown for a block", () => {
    const p = newProject("t");
    const d = addProjectDevice(p, { name: "SD", maker: "", part: "", kind: "isolator", w: 72, h: 85, d: 60 });
    updateProjectDevice(p, d.id, { style: "block" });
    updateProjectDevice(p, d.id, { handleColours: "black-grey" });
    updateProjectDevice(p, d.id, { name: "SD block" });
    expect(d.handleColours).toBe("black-grey");
    // Modular has none.
    updateProjectDevice(p, d.id, { style: "modular" });
    expect(d.handleColours).toBeUndefined();
    const props = readFileSync("src/web/components/DeviceProps.svelte", "utf8");
    expect(props).toContain('{#if dev.kind === "isolator" && dev.style === "block"}');
    expect(props).toContain('<option value="">Red</option>');
  });
});
