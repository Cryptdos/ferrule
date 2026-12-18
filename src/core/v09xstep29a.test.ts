import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { FORMAT_VERSION } from "./model";
import { arrangeAsNet, placeSurface, setGaSettings } from "./ops";
import { surfacesOf } from "./panel";
import { PANEL_GAP, netPlaces, panelCanvas, panelPicture, surfacePlace } from "./panelview";
import { parseProject } from "./validate";

const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

// v0.9 E12: the panel on one canvas, at 1 to 1.
describe("v0.9 E12: the panel on one canvas, at 1 to 1", () => {
  test("every surface is on the canvas, each where it's placed; the examples laid out as the net", () => {
    const { project: ks } = buildKs01(null);
    const all = panelCanvas(ks);
    expect(all.map((s) => s.page.title).sort()).toEqual(surfacesOf(ks).map((s) => s.title).sort());
    for (const s of surfacesOf(ks)) expect(s.place).toEqual(netPlaces(ks).get(s.id));
  });
  test("the net (v0.9 E85): the door's inside, the door, the left side, the backplate and the right side in a row, the top above the backplate, the bottom below it; nothing overlaps", () => {
    const { project: ks } = buildKs01(null);
    const all = panelCanvas(ks);
    for (const a of all)
      for (const b of all) if (a !== b) expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true);
    const at = (title: string) => all.find((s) => s.page.title === title)!;
    const row = ["Door: inside", "Door", "Left side", "Backplate C1", "Right side"].map(at);
    for (const [i, s] of row.entries()) {
      expect(s.y).toBe(0);
      // The backplates are side by side where they are in the panel, C2 against C1 (v0.9 E90).
      if (i) expect(s.x).toBe(row[i - 1]!.x + row[i - 1]!.w + PANEL_GAP + (s.page.title === "Right side" ? 400 : 0));
    }
    const plate = at("Backplate C1");
    expect(at("Top")).toMatchObject({ x: plate.x, y: -PANEL_GAP - 250, w: 900, h: 250 });
    expect(at("Bottom")).toMatchObject({ x: plate.x, y: 1040 + PANEL_GAP, w: 900, h: 250 });
  });
  test("a surface moved stays where it's put, to the whole mm; the rest stay", () => {
    const { project: ks } = buildKs01(null);
    const side = surfacesOf(ks).find((s) => s.title === "Right side")!;
    const before = new Map(panelCanvas(ks).map((s) => [s.page.id, [s.x, s.y]]));
    placeSurface(ks, side.id, 1234.4, -56.6);
    expect(surfacePlace(ks, side)).toEqual({ x: 1234, y: -57 });
    for (const s of panelCanvas(ks)) if (s.page.id !== side.id) expect([s.x, s.y]).toEqual(before.get(s.page.id)!);
    // A sheet isn't on the canvas.
    expect(() => placeSurface(ks, ks.pages[0]!.id, 0, 0)).toThrow();
    // Arranged as a net again, it's back.
    arrangeAsNet(ks);
    expect(surfacePlace(ks, side)).toEqual(netPlaces(ks).get(side.id)!);
  });
  test("a surface with no place is where the net puts it", () => {
    const { project: cp } = buildCp01(null);
    for (const s of surfacesOf(cp)) delete s.place;
    for (const s of surfacesOf(cp)) expect(surfacePlace(cp, s)).toEqual(netPlaces(cp).get(s.id)!);
  });
  test("its place is kept in the file; the format moved on", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(88);
    const { project: ks } = buildKs01(null);
    const back = parseProject(JSON.parse(JSON.stringify(ks)));
    for (const s of surfacesOf(back)) expect(s.place).toEqual(surfacesOf(ks).find((x) => x.id === s.id)!.place);
  });
  test("a surface keeps its scale for its notes and its views on sheets: a view of it prints as before", () => {
    const { project: ks } = buildKs01(null);
    const door = surfacesOf(ks).find((s) => s.title === "Door")!;
    expect(door.ga!.scale).toBe(7.5);
    setGaSettings(ks, door.id, { scale: 10 });
    expect(door.ga!.scale).toBe(10);
  });
  test("a sheet has no canvas; the canvas draws a surface at 1 to 1 but in Annotate; E8's bar is gone", () => {
    const { project: ks } = buildKs01(null);
    expect(panelPicture(ks, ks.pages[0]!)).toBeNull();
    const cv = src("web/components/Canvas.svelte");
    expect(cv).toContain('{ ...shown, ga: { ...shown.ga, scale: 1 } }');
    expect(cv).toContain('class="surface-tag"');
    expect(cv).toContain("placeSurface(p, d.id,");
    expect(src("web/editor.svelte.ts")).not.toContain("panelView");
    expect(src("web/components/EditorView.svelte")).not.toContain("PANEL_VIEWS");
  });
});
