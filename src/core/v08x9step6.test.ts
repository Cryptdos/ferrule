/** v0.8.x9 step 6: a backup fed from a backup (E214); Simulate's glow, edges and dead rails (E228). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildKs01 } from "../bench/ks01";
import * as sim from "./sim";
import { SIM_LOOK } from "../web/livecolours";

describe("E214: the backup pass repeats until nothing more comes on", () => {
  const { project: p, parts } = buildKs01(null);
  const c = sim.compile(p);
  const batteries = (s: sim.SimState) => {
    for (const i of c.inputs) if ((c.names.get(i.el) ?? "").startsWith("Battery")) s = sim.toggle(c, s, i.el);
    return s;
  };
  let s = batteries(sim.initialState(c));
  test("mains on: both lamps lit", () => {
    expect(s.lamps[parts.backedLamp!.id]).toBe(true);
    expect(s.lamps[parts.backedLamp2!.id]).toBe(true);
  });
  test("mains off: the first UPS holds its bus up, and the second, fed from it, holds its own", () => {
    s = sim.toggle(c, s, parts.mainsBackup!.id);
    expect(s.lamps[parts.backedLamp!.id]).toBe(true);
    expect(s.lamps[parts.backedLamp2!.id]).toBe(true);
    expect(s.unstable).toBe(false);
  });
  test("the first's batteries off too: both buses dead", () => {
    s = batteries(s);
    expect(s.lamps[parts.backedLamp!.id]).toBe(false);
    expect(s.lamps[parts.backedLamp2!.id]).toBe(false);
  });
  test("mains back: both lit again", () => {
    s = sim.toggle(c, s, parts.mainsBackup!.id);
    expect(s.lamps[parts.backedLamp!.id]).toBe(true);
    expect(s.lamps[parts.backedLamp2!.id]).toBe(true);
  });
});

describe("E228: a softer glow, a lighter edge on light wires, dead rails grey", () => {
  const sheet = readFileSync(join(import.meta.dir, "..", "web", "components", "Sheet.svelte"), "utf8");
  const canvas = readFileSync(join(import.meta.dir, "..", "web", "components", "Canvas.svelte"), "utf8");
const drawingCss = readFileSync(new URL("../web/drawing.css", import.meta.url), "utf8");
  const panel = readFileSync(join(import.meta.dir, "..", "web", "components", "SimPanel.svelte"), "utf8");
  test("the glow is about half as strong (0.75 to 0.4), on wires and rails alike", () => {
    expect(SIM_LOOK.glowOpacity).toBe(0.4);
    expect(sheet).toContain(`stroke-opacity: ${SIM_LOOK.glowOpacity};`);
    expect(canvas).toContain(`stroke-opacity: ${SIM_LOOK.glowOpacity};`);
    expect(sheet).not.toContain("stroke-opacity: 0.75");
  });
  test("a light wire's and rail's edge is mid-grey, not near black", () => {
    expect(sheet).toContain(`stroke: ${SIM_LOOK.edge};`);
    // The canvas reads Simulate's colours by name since v0.8 E260 (drawing.css): the same value.
    expect(canvas).toContain("stroke: var(--sim-edge);");
    expect(drawingCss).toContain(`--sim-edge: ${SIM_LOOK.edge};`);
  });
  test("a dead rail is drawn thin and grey, as a dead wire is", () => {
    expect(canvas).toContain("deadRails");
    expect(canvas).toContain("stroke: var(--sim-dead-rail);");
    expect(drawingCss).toContain(`--sim-dead-rail: ${SIM_LOOK.dead};`);
  });
  test("the key draws each swatch from the same values as the sheet", () => {
    expect(panel).toContain("stroke={SIM_LOOK.glow} stroke-opacity={SIM_LOOK.glowOpacity}");
    expect(panel).toContain("stroke={LIVE_NO_COLOUR}");
    expect(panel).not.toContain('stroke-opacity="0.75"');
  });
});
