import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { fitLook, WAYS } from "../web/scene3d";
import { getSymbol } from "./symbols";
import type { Asset, Project } from "./model";
import { addLayoutSheet } from "./ops";
import { parseShot, placeShot, retakeShot, SET_VIEWS, SHOT_SIZES, shotIn, shotName, shotText, type Shot } from "./shots";
import { parseProject } from "./validate";

const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const ks = buildKs01(null).project;
const pic = (n: string): Asset => ({ data: `data:image/webp;base64,${n}`, w: 1200, h: 800, name: "Panel in 3D" });
const own: Shot = { view: "own", open: false, walls: 0.15, look: { from: [400.4, 90, 2100], at: [0, 0, -3], ratio: 1.684 } };

describe("v0.9 E155: a picture of the 3D view", () => {
  const win = src("web/components/Panel3dWindow.svelte");
  const scene = src("web/scene3d.ts");
  test("1920 × 1080 to start, or twice that; three set views", () => {
    expect(SHOT_SIZES.map((s) => [s.w, s.h])).toEqual([[1920, 1080], [3840, 2160]]);
    expect(SET_VIEWS.map((v) => v.name)).toEqual(["Front", "Three-quarter", "Door open"]);
    expect(win).toContain("Export picture…");
    expect(win).toContain("White behind");
    expect(win).toContain("Nothing behind");
  });
  test("what's saved is the panel alone, as the view has it: its door, its walls and its parts' states", () => {
    expect(win).toContain("scene?.shoot(scene.shot(), at.w, at.h, white)");
    expect(scene).toContain('cx.fillStyle = "#ffffff"');
    // The scene on screen draws it, states and all, and is put back after.
    expect(scene).toContain("this.setWalls(was.walls)");
    expect(scene).toContain("this.lookFrom(was.look)");
  });
  test("a set view is square on, or fitted with its door as it stands", () => {
    const m = { w: 800, h: 1200, d: 300, leaves: [{ x: 0, y: 0, w: 800, h: 1200, hinge: "left" as const }] } as Parameters<typeof fitLook>[0];
    const f = fitLook(m, WAYS.front, 16 / 9);
    expect([f.from[0], f.from[1]]).toEqual([0, 0]);
    expect(f.from[2]).toBeGreaterThan(1200);
    // Its open door comes towards whoever's looking: from further off.
    expect(fitLook(m, WAYS.front, 16 / 9, true).from[2]).toBeGreaterThan(f.from[2]);
  });
  test("looked from by hand, all the window shows is in it whichever is wider", () => {
    expect(scene).toContain('this.camera.zoom = s.view === "own" ? Math.min(1, w / h / (s.look?.ratio ?? w / h)) : 1;');
  });
});

describe("v0.9 E159: a picture of the 3D view placed on a Layout sheet", () => {
  test("how it was taken is kept in one value, and read back; anything else is nothing to retake", () => {
    const front: Shot = { view: "front", open: false, walls: 1 };
    expect(parseShot(shotText(front))).toEqual(front);
    expect(parseShot(shotText(own))).toEqual({ ...own, look: { from: [400, 90, 2100], at: [0, 0, -3], ratio: 1.68 } });
    expect(shotName(parseShot(shotText(own))!)).toBe("From where it was looked at");
    for (const bad of ["", undefined, 3, "{", '"x"', "null", '{"view":"side"}', '{"view":"own"}', '{"view":"own","look":{"from":[1,2],"at":[0,0,0]}}']) expect(parseShot(bad)).toBeNull();
    expect(parseShot('{"view":"front","open":"yes","walls":9}')).toEqual({ view: "front", open: false, walls: 1 });
  });
  test("as large as it goes in the box drawn, in its middle", () => {
    expect(shotIn({ x: 10, y: 10, w: 60, h: 60 }, { w: 1200, h: 800 })).toEqual({ x: 10, y: 20, w: 60, h: 40 });
    expect(shotIn({ x: 0, y: 0, w: 90, h: 20 }, { w: 1200, h: 800 })).toEqual({ x: 30, y: 0, w: 30, h: 20 });
  });
  test("placed, kept in the file, taken again in its place, the old picture gone with it", () => {
    const p = structuredClone(ks) as Project;
    const was = Object.keys(p.assets ?? {}).length;
    const pg = addLayoutSheet(p);
    const el = placeShot(p, pg.id, pic("AAAA"), { view: "open", open: true, walls: 0.5 }, { x: 20, y: 10, w: 60, h: 60 });
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    const e = back.pages.find((x) => x.id === pg.id)!.elements.find((x) => x.id === el.id)!;
    expect(e.symbol).toBe("image");
    expect([e.pos, e.params.w, e.params.h]).toEqual([[20, 20], 60, 40]);
    expect(parseShot(e.params.shot)).toEqual({ view: "open", open: true, walls: 0.5 });
    expect(back.assets?.[String(e.params.asset)]?.data).toBe("data:image/webp;base64,AAAA");
    retakeShot(back, pg.id, el.id, pic("BBBB"));
    expect([e.pos, e.params.w, e.params.h]).toEqual([[20, 20], 60, 40]);
    expect(back.assets?.[String(e.params.asset)]?.data).toBe("data:image/webp;base64,BBBB");
    expect(Object.keys(back.assets ?? {}).length).toBe(was + 1);
  });
  test("the panel changed since: the picture's as it was till it's taken again", () => {
    // Its `shot` is how it was taken, never read by what draws it.
    expect(src("web/components/ElementView.svelte")).not.toContain("shot");
    expect(getSymbol("image")!.params?.find((x) => x.key === "shot")?.hidden).toBe(true);
  });
  test("its box is drawn on a Layout sheet; Esc lets go of it, and the window's folded away meanwhile", () => {
    const canvas = src("web/components/Canvas.svelte");
    expect(canvas).toContain('if (editor.tool === "shot" && !editor.onLayoutSheet)');
    expect(canvas).toContain('if (editor.tool === "shot" && !gesture)');
    expect(src("web/components/Panel3dWindow.svelte")).toContain('away={editor.tool === "shot"}');
    // *Retake*, an action in its row (v0.9 E414: the grid's).
    expect(src("web/components/Props.svelte")).toContain("retakeShot(p, pageId, eid, asset)");
  });
  test("KS-01 holds none: what a browser draws in 3D isn't the same from one to the next", () => {
    expect(ks.pages.flatMap((p) => p.elements).filter((e) => e.params.shot)).toEqual([]);
  });
});
