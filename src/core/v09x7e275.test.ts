/** v0.9.x7 PR 7: lights that can be seen while Simulate runs, and the enclosure's own light (E275). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildCp01 } from "../bench/cp01";
import { panel3d } from "./panel3d";
import { parseShot, shotText, type Shot } from "./shots";
import type { Solid } from "./solids";
import { ENCLOSURE_LIGHT, GLOW, ROOM_DIM } from "../web/scene3d";

const flat = (ss: readonly Solid[]): Solid[] => ss.flatMap((s) => (s.t === "group" ? [s, ...flat(s.parts)] : [s]));

describe("v0.9 E275: the room light, the lit parts and the enclosure light", () => {
  test("the room's dimmed to a tenth, a lit part glows three times as brightly as it did, and an enclosure light only brings the parts into view", () => {
    expect(ROOM_DIM).toBe(0.1);
    expect(GLOW).toBeCloseTo(0.9 * 3, 5);
    // Dimmer than the room light it stands in for, so a status light inside isn't washed out.
    expect(ENCLOSURE_LIGHT).toBeLessThan(1.45);
  });

  test("an enclosure light shines; nothing else does, and a panel with none has none", () => {
    const { project: ks } = buildKs01(null);
    const m = panel3d(ks)!;
    const shining = m.blocks.filter((b) => b.shines);
    expect(shining.length).toBeGreaterThanOrEqual(1);
    for (const b of shining) {
      // Its own lights are lit by the same supply its light is.
      expect(flat(b.model!).some((s) => "glow" in s && s.glow === "power")).toBe(true);
      expect(b.frame).toBeDefined();
    }
    // Every enclosure light in KS-01 shines, whichever surface it's on: a plant whose device's *3D model* is *Enclosure light*.
    const devs = new Set((ks.devices ?? []).filter((d) => d.model3d === "light").map((d) => d.id));
    const plants = new Set(ks.plant.filter((pl) => pl.device && devs.has(pl.device)).map((pl) => pl.id));
    const placed = ks.pages.flatMap((pg) => pg.gaItems ?? []).filter((it) => it.module && plants.has(it.module));
    expect(placed.length).toBe(2);
    expect(shining.map((b) => b.id).sort()).toEqual(placed.map((it) => it.id).sort());
    const { project: cp } = buildCp01(null);
    expect(panel3d(cp)!.blocks.some((b) => b.shines)).toBe(false);
  });

  test("a picture keeps whether its room light was dimmed; one with it on says nothing", () => {
    const lit: Shot = { view: "three-quarter", open: true, walls: 1 };
    const dim: Shot = { ...lit, dim: true };
    expect(JSON.parse(shotText(lit)).dim).toBeUndefined();
    expect(parseShot(shotText(lit))).toEqual(lit);
    expect(parseShot(shotText(dim))).toEqual(dim);
    const own: Shot = { view: "own", open: false, walls: 0.5, look: { from: [100, 200, 900], at: [0, 0, 0], ratio: 1.5 }, dim: true };
    expect(parseShot(shotText(own))).toEqual(own);
    // Anything but true is the room light on.
    expect(parseShot(JSON.stringify({ view: "front", open: false, walls: 1, dim: "yes" }))!.dim).toBeUndefined();
  });

  test("the room light is the window's alone: dimmed when Simulate starts, on when it stops, its button there only while it runs", () => {
    const w = readFileSync("src/web/components/Panel3dWindow.svelte", "utf8");
    expect(w).toContain("roomLit = !sim;");
    expect(w).toContain("scene?.room(roomLit)");
    expect(w).toMatch(/\{#if sim && model\}<button class:active=\{roomLit\}[\s\S]*?>Room light<\/button>\{\/if\}/);
    // Not kept with the project: nothing in the core reads or writes it.
    expect(readFileSync("src/core/model.ts", "utf8")).not.toMatch(/roomLight|roomLit/);
  });

  test("pictures Ferrule takes itself are taken with the room light on; by hand, as the view stands; retaken outside Simulate, at rest with it on", () => {
    const s = readFileSync("src/web/scene3d.ts", "utf8");
    // The pack's front page: a shot with no dim, at rest.
    expect(s).toMatch(/packPictures = async[^;]*s\.shoot\(\{ view: q\.open \? "open" : "three-quarter", open: q\.open, walls: 1 \}/);
    // Export picture… and Place on a sheet… take the scene's shot, which says the room was dimmed where it was.
    expect(s).toContain('...(this.roomOn ? {} : { dim: true as const })');
    // A shot's taken with its room light, and what's on screen is put back as it was.
    expect(s).toContain("this.room(!s.dim);");
    expect(s).toContain("this.room(was.room);");
    // Retake: Simulate's parts and the picture's room light while it runs, else its dim dropped.
    expect(s).toMatch(/if \(live\) s\.show\(live\(m\.blocks\)\);\s*const \{ dim: _dim, \.\.\.lit \} = shot;\s*return sheetPicture\(s, live \? shot : lit\);/);
    expect(readFileSync("src/web/components/Props.svelte", "utf8")).toContain("retaken(editor.project, shot, run ?");
    expect(readFileSync("src/web/components/EditorView.svelte", "utf8")).toContain("<Props {editor} {sim} />");
  });

  test("a lamp's halo shows only while it's lit and the room's dimmed; the enclosure light's light only while its own lights are", () => {
    const s = readFileSync("src/web/scene3d.ts", "utf8");
    expect(s).toContain("h.on.visible = h.lit && !this.roomOn;");
    expect(s).toContain("h.on.visible = h.lit && !on;");
    expect(s).toContain('(live.lights ??= []).push({ key: "power", on: light });');
    expect(s).toContain("l.on.intensity = on(l.key) ? ENCLOSURE_LIGHT : 0;");
    expect(s).toContain("g.mat.emissiveIntensity = up && g.light ? GLOW : 0;");
  });
});
