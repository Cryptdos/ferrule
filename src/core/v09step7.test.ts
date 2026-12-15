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
  const kPlate = surfacesOf(ks).find((s) => s.title === "Backplate: C1 R1")!;
  const kInside = surfacesOf(ks).find((s) => s.title === "Door: inside")!;

  test("one surface is as before; a layout sheet has no picture", () => {
    expect(panelPicture(cp, cPlate, "one")).toBeNull();
    expect(panelPicture(ks, sheetsOf(ks)[11]!, "side")).toBeNull();
    expect(panelPlate(ks, sheets.rightSide)).toBe(kPlate);
  });

  test("side by side: the door beside its backplate, level with it", () => {
    const pic = panelPicture(cp, cPlate, "side")!;
    expect(pic.map((s) => s.page.title)).toEqual(["Backplate", "Door"]);
    const e = cPlate.ga!.enclosure;
    expect(pic[1]!.x).toBe(e.w + PANEL_GAP);
    // The same picture whichever of the two is worked on.
    expect(panelPicture(cp, cDoor, "side")).toEqual(pic);
  });

  test("unfolded: the backplate in the middle, its side off its edge, the door beyond its hinged edge", () => {
    const pic = panelPicture(ks, kPlate, "unfolded")!;
    expect(pic.map((s) => s.page.title)).toEqual(["Backplate: C1 R1", "Right side", "Door"]);
    const [plate, right, door] = pic;
    expect(right).toMatchObject({ x: 400 + PANEL_GAP, y: 0, w: 250, h: 500 });
    // KS-01's door is hinged on its left: beyond the plate's left edge.
    expect(door!.x + door!.w).toBe(-PANEL_GAP);
    expect(plate).toMatchObject({ x: 0, y: 0 });
    // From inside, its inside in its place; the side worked on shows the same.
    expect(panelPicture(ks, kPlate, "unfolded", true)!.map((s) => s.page.title)).toEqual(["Backplate: C1 R1", "Right side", "Door: inside"]);
    expect(panelPicture(ks, sheets.rightSide, "unfolded")!.map((s) => s.page.id)).toEqual(pic.map((s) => s.page.id));
    expect(panelPicture(ks, kInside, "side")!.map((s) => s.page.title)).toEqual(["Backplate: C1 R1", "Door: inside"]);
  });

  test("CP-02 unfolded: its isolator's handle on the door and its body on the plate, the guide where they're level", () => {
    const pic = panelPicture(cp, cPlate, "unfolded")!;
    const handle = cDoor.gaItems!.find((it) => it.part === "handle")!;
    const body = cPlate.gaItems!.find((it) => it.refs?.[0] === handle.refs![0] && !it.part)!;
    const at = (title: string) => pic.find((s) => s.page.title === title)!;
    // As drawn, CP-02's body is at the plate's top and its handle low on the door (not tied: its plate is behind no
    // door): unfolded shows it. Moved level with the handle, the guide across the two, offered; off level, none.
    const hy = inPanel(at("Door"), handle, cp)[1];
    expect(Math.abs(inPanel(at("Backplate"), body, cp)[1] - hy)).toBeGreaterThan(100);
    const level = { ...body, y: body.y + (hy - inPanel(at("Backplate"), body, cp)[1]) };
    expect(levelAcross(cp, pic, cPlate.id, level)!.ids).toContain(handle.id);
    expect(levelAcross(cp, pic, cPlate.id, { ...level, y: level.y + 37 })?.ids ?? []).not.toContain(handle.id);
  });

  test("KS-01 unfolded: DOOR ISOLATOR's handle, tied to its body behind it, level with it", () => {
    const pic = panelPicture(ks, kPlate, "unfolded")!;
    const handle = kDoor.gaItems!.find((it) => it.part === "handle")!;
    const body = kPlate.gaItems!.find((it) => it.refs?.[0] === handle.refs![0] && !it.part)!;
    const at = (title: string) => pic.find((s) => s.page.title === title)!;
    // Within the half millimetre a tie holds them to (v0.8 E115): the handle's centre whole, the body's corner (E2).
    expect(Math.abs(inPanel(at("Door"), handle, ks)[1] - inPanel(at("Backplate: C1 R1"), body, ks)[1])).toBeLessThanOrEqual(0.5);
    expect(levelAcross(ks, pic, kPlate.id, body)!.ids).toContain(handle.id);
  });

  test("each surface keeps its own datum: only the picture moves it", () => {
    const pic = panelPicture(ks, kPlate, "side")!;
    const f = gaFrame(ks, kPlate);
    expect([f.x0, f.y0]).toEqual([-25, -25]);
    expect(pic[0]).toMatchObject({ x: 0, y: 0, w: 400, h: 500 });
  });

  test("the bar's three, the door's switch, work on another surface in place, the guide drawn", () => {
    const ev = src("web/components/EditorView.svelte");
    expect(src("core/panelview.ts")).toContain('{ v: "one", name: "One surface" },');
    expect(ev).toContain('label="Door from inside"');
    const cv = src("web/components/Canvas.svelte");
    expect(cv).toContain("const other = surfaceAt(pt);");
    expect(cv).toContain('class="snap-guide level-across"');
    expect(src("web/components/Sheet.svelte")).toContain("{#each around ?? [] as a (a.page.id)}");
  });
});
