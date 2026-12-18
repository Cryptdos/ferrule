import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { gaFrame } from "./ga";
import { surfacesOf, sheetsOf } from "./panel";
import { PANEL_GAP, inPanel, levelAcross, panelPicture, panelPlate } from "./panelview";

const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

describe("v0.9 E8: the panel seen whole, one surface, side by side, or unfolded", () => {
  const { project: cp } = buildCp02(null);
  const cDoor = surfacesOf(cp).find((s) => s.title === "Door")!;
  const cPlate = surfacesOf(cp).find((s) => s.title === "Backplate")!;
  const { project: ks, sheets } = buildKs01(null);
  const kDoor = surfacesOf(ks).find((s) => s.title === "Door")!;
  const kPlate = surfacesOf(ks).find((s) => s.title === "Backplate C2")!;
  const kInside = surfacesOf(ks).find((s) => s.title === "Door: inside")!;

  // Moved on by v0.9 E12: the three views are gone; every surface is on one canvas, laid out as the net was.
  test("a layout sheet has no picture; a surface's is the whole canvas", () => {
    expect(panelPicture(ks, sheetsOf(ks)[11]!)).toBeNull();
    expect(panelPlate(ks, sheets.rightSide)!.title).toBe("Backplate C1");
    expect(panelPicture(cp, cPlate)!.length).toBe(surfacesOf(cp).length);
  });

  test("unfolded: the backplate between its sides, the door and its inside to the left (the net, v0.9 E12, as E85 lays it)", () => {
    const pic = panelPicture(ks, kPlate)!;
    const at = (title: string) => pic.find((s) => s.page.title === title)!;
    const plate = at("Backplate C2");
    expect(at("Right side")).toMatchObject({ x: plate.x + 400 + PANEL_GAP, y: 0, w: 250, h: 1040 });
    // C2 against C1, where they are in the panel (v0.9 E90).
    expect(at("Backplate C1").x + 500).toBe(plate.x);
    expect(at("Left side").x + at("Left side").w).toBe(at("Backplate C1").x - PANEL_GAP);
    expect(at("Door").x + at("Door").w).toBe(at("Left side").x - PANEL_GAP);
    expect(at("Door: inside").x + at("Door: inside").w).toBe(at("Door").x - PANEL_GAP);
    expect(plate.y).toBe(0);
    expect(panelPicture(ks, sheets.rightSide)!.map((s) => s.page.id)).toEqual(pic.map((s) => s.page.id));
  });

  test("CP-02 unfolded: its isolator's handle on the door and its body on the plate, the guide where they're level", () => {
    const pic = panelPicture(cp, cPlate)!;
    const handle = cDoor.gaItems!.find((it) => it.part === "handle")!;
    const body = cPlate.gaItems!.find((it) => it.refs?.[0] === handle.refs![0] && !it.part)!;
    const at = (title: string) => pic.find((s) => s.page.title === title)!;
    // As drawn, CP-02's body is at the plate's top and its handle low on the door (freed: out of line
    // as placed): unfolded shows it. Moved level with the handle, the guide across the two, offered; off level, none.
    const hy = inPanel(at("Door"), handle, cp)[1];
    expect(Math.abs(inPanel(at("Backplate"), body, cp)[1] - hy)).toBeGreaterThan(100);
    const level = { ...body, y: body.y + (hy - inPanel(at("Backplate"), body, cp)[1]) };
    expect(levelAcross(cp, pic, cPlate.id, level)!.ids).toContain(handle.id);
    expect(levelAcross(cp, pic, cPlate.id, { ...level, y: level.y + 37 })?.ids ?? []).not.toContain(handle.id);
  });

  test("KS-01 unfolded: DOOR ISOLATOR's handle, tied to its body behind it, level with it", () => {
    const pic = panelPicture(ks, kPlate)!;
    const handle = kDoor.gaItems!.find((it) => it.part === "handle")!;
    const body = kPlate.gaItems!.find((it) => it.refs?.[0] === handle.refs![0] && !it.part)!;
    const at = (title: string) => pic.find((s) => s.page.title === title)!;
    // Within the half millimetre a tie holds them to (v0.8 E115): the handle's centre whole, the body's corner (E2).
    expect(Math.abs(inPanel(at("Door"), handle, ks)[1] - inPanel(at("Backplate C2"), body, ks)[1])).toBeLessThanOrEqual(0.5);
    expect(levelAcross(ks, pic, kPlate.id, body)!.ids).toContain(handle.id);
  });

  test("each surface keeps its own datum: only its place on the canvas moves it", () => {
    const pic = panelPicture(ks, kPlate)!;
    const f = gaFrame(ks, kPlate);
    expect([f.x0, f.y0]).toEqual([-25, -25]);
    expect(pic.find((s) => s.page.id === kPlate.id)).toMatchObject({ y: 0, w: 400, h: 1040 });
  });

  test("work on another surface in place, the guide drawn (the bar's three went with v0.9 E12)", () => {
    const ev = src("web/components/EditorView.svelte");
    expect(ev).not.toContain('label="Door from inside"');
    const cv = src("web/components/Canvas.svelte");
    expect(cv).toContain("const other = surfaceAt(pt);");
    expect(cv).toContain('class="snap-guide level-across"');
    expect(src("web/components/Sheet.svelte")).toContain("{#each around ?? [] as a (a.page.id)}");
  });
});
