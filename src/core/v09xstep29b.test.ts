import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { FORMAT_VERSION } from "./model";
import { arrangeAsNet, lockSurface, placeSurface } from "./ops";
import { surfacesOf } from "./panel";
import { netPlaces, surfacePlace } from "./panelview";
import { parseProject } from "./validate";

const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

// v0.9 E12: Arrange as net; a surface locked in place; the door's inside edited from either side; Simulate on the canvas.
describe("v0.9 E12: Arrange as net, a surface locked in place, the door edited from inside", () => {
  test("Arrange as net lays every surface out round its backplate; after it they move freely", () => {
    const { project: ks } = buildKs01(null);
    const side = surfacesOf(ks).find((s) => s.title === "Right side")!;
    placeSurface(ks, side.id, 5000, 5000);
    arrangeAsNet(ks);
    for (const s of surfacesOf(ks)) expect(surfacePlace(ks, s)).toEqual(netPlaces(ks).get(s.id)!);
    placeSurface(ks, side.id, 4000, 0);
    expect(surfacePlace(ks, side)).toEqual({ x: 4000, y: 0 });
  });
  test("a surface locked in place isn't moved, nor by Arrange as net, which lays the rest round it; its parts are still edited", () => {
    const { project: ks } = buildKs01(null);
    const plate = surfacesOf(ks).find((s) => s.title === "Backplate C2")!;
    const door = surfacesOf(ks).find((s) => s.title === "Door")!;
    // The net is laid round the first one locked: the other backplate (C1) freed.
    lockSurface(ks, surfacesOf(ks).find((s) => s.title === "Backplate C1")!.id, false);
    // A backplate starts locked (the plan's §5): freed, moved, locked again.
    expect(plate.locked).toBe(true);
    expect(() => placeSurface(ks, plate.id, 1000, 300)).toThrow(/locked in place/);
    lockSurface(ks, plate.id, false);
    placeSurface(ks, plate.id, 1000, 300);
    lockSurface(ks, plate.id, true);
    expect(plate.locked).toBe(true);
    expect(() => placeSurface(ks, plate.id, 0, 0)).toThrow(/locked in place/);
    arrangeAsNet(ks);
    expect(surfacePlace(ks, plate)).toEqual({ x: 1000, y: 300 });
    // The rest round it, as the net has them.
    const net = netPlaces(ks);
    expect(surfacePlace(ks, door).x - 1000).toBe(net.get(door.id)!.x - net.get(plate.id)!.x);
    expect(surfacePlace(ks, door).y - 300).toBe(net.get(door.id)!.y - net.get(plate.id)!.y);
    lockSurface(ks, plate.id, false);
    expect(plate.locked).toBeUndefined();
    placeSurface(ks, plate.id, 0, 0);
    // A sheet isn't locked on the canvas.
    expect(() => lockSurface(ks, ks.pages[0]!.id, true)).toThrow();
  });
  test("locked is kept in the file; the format moved on", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(89);
    const { project: ks } = buildKs01(null);
    const plate = surfacesOf(ks).find((s) => s.title === "Backplate C2")!;
    lockSurface(ks, plate.id, true);
    expect(surfacesOf(parseProject(JSON.parse(JSON.stringify(ks)))).find((s) => s.id === plate.id)!.locked).toBe(true);
  });
  test("the bar's Arrange as net, Locked in place in a surface's settings, its name says it's locked", () => {
    // Under *Net* in the views' menu since v0.9 E429, offered on Net alone.
    expect(src("web/components/EditorView.svelte")).toContain('{ key: "arrange", label: "Arrange as net", hint: ARRANGE_HINT, indent: true, off: editor.panelView === "net" ? undefined :');
    // The padlock alone since v0.9 E534: the surface's settings, and their tick, went with Panel's *Properties*.
    expect(src("web/components/GaProps.svelte")).not.toContain("Locked in place</label>");
    // A padlock by its name since v0.9 E82.
    expect(src("web/components/Canvas.svelte")).toContain('class="padlock"');
  });
  test("the door's inside: the front's parts picked there and moved on the front, the way across turned round", () => {
    const cv = src("web/components/Canvas.svelte");
    expect(cv).toContain("function hitMirror(pt: Vec)");
    expect(cv).toContain("g.delta = [-g.delta[0], g.delta[1]];");
    expect(src("web/components/GaLayer.svelte")).toContain("return { ...d, it: { ...d.it, x: W - p.x - p.w, y: p.y } };");
  });
});
