/** v0.9.x5 step 11: the panel's depth and its frame (E203 the backplate stands off the back; E190 a mounting frame). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { DOOR_FRAME, FRAME_FACE, FRAME_ROOM, depthClashes, frameLayout, enclosureBoxes, gaItemName, handleInLine, handleTie, onDoorFrame, panelPlates, plateOff, plateRect } from "./ga";
import { BACKPLATE_OFF, newProject, type Project } from "./model";
import { doorFrameModel, frameModel } from "./models3d";
import { ensurePanel, setPanelFrame, setPanelSize, setStandoff, setGaSettings, splitPlate } from "./ops";
import { panel3d } from "./panel3d";
import { panelValueChoices, panelValueTitle } from "./panelgrid";
import { panelRows } from "./panelrows";
import { bounds } from "./solids";
import { parseProject } from "./validate";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const back = (p: Project) => parseProject(JSON.parse(JSON.stringify(p)));
const fresh = (w = 800, h = 1200, d = 400) => {
  const p = newProject("t");
  ensurePanel(p);
  setPanelSize(p, { w, h, d });
  return p;
};
const rect = (p: Project, i = 0) => plateRect(panelPlates(p)[i]!.ga!, p.panel);
const said = (p: Project, re: RegExp) => checkProject(p).filter((f) => re.test(f.message)).map((f) => f.message);

describe("v0.9 E203: the room behind the backplate counts in the depth check", () => {
  test("51 mm to start, typed over, 0 too, and kept by a save; emptied, the usual again", () => {
    const p = fresh();
    expect([BACKPLATE_OFF, plateOff(p), p.panel!.standoff]).toEqual([51, 51, undefined]);
    setStandoff(p, 0);
    expect([plateOff(p), plateOff(back(p))]).toEqual([0, 0]);
    setStandoff(p, 26);
    expect(plateOff(back(p))).toBe(26);
    for (const bad of [-1, 400, Number.NaN]) expect(() => setStandoff(p, bad)).toThrow(/from 0 to less than the panel's depth/);
    setStandoff(p, undefined);
    expect(plateOff(p)).toBe(51);
  });
  test("KS-01's case: the cam switch on the door and the supply behind it meet at 51 and clear at 0", () => {
    const p = buildKs01(null).project;
    const pairs = () => depthClashes(p).map((c) => [gaItemName(p, c.a.it), gaItemName(p, c.b.it)]);
    expect(pairs()).toContainEqual(["S31-11", "T14-6"]);
    expect(said(p, /T14-6/)).toContain("Door: S31-11 meets T14-6 on Backplate C2 inside the enclosure (depths 80 and 130 mm)");
    // What stands on a shelf among them (v0.9 E226, E931).
    for (const b of enclosureBoxes(p)!.backplate) expect(b.z).toEqual([51, 51 + b.d]);
    setStandoff(p, 0);
    expect(pairs()).not.toContainEqual(["S31-11", "T14-6"]);
    // The one with the side's fan doesn't hang on it.
    expect(pairs()).toContainEqual(["M29-33", "Q14-6"]);
  });
  test("the 3D view puts the plate, what's on it and a handle's shaft there", () => {
    const p = buildKs01(null).project;
    const at = (off: number | undefined) => {
      setStandoff(p, off);
      const v = panel3d(p)!;
      const shaft = v.blocks.find((b) => b.kind === "shaft")!;
      return [v.off, v.blocks.find((b) => b.kind === "assembly")!.z[0], shaft.z[0], shaft.z[1]];
    };
    const [a, b] = [at(undefined), at(0)];
    expect(a[0]).toBe(51);
    expect(a.map((x, i) => x! - b[i]!)).toEqual([51, 51, 51, 0]);
    expect(read("web/scene3d.ts")).toContain("[m.off - T, m.off]");
  });
});

describe("v0.9 E190: an enclosure with a frame has a smaller backplate", () => {
  test("a tick, off to start: 106 mm narrower and shorter than the enclosure (v0.9 E266), 50 each way without", () => {
    const p = fresh(799, 1208, 508);
    expect(rect(p)).toEqual({ x: 25, y: 25, w: 749, h: 1158 });
    setPanelFrame(p, true);
    expect(rect(p)).toEqual({ x: 53, y: 53, w: 693, h: 1102 });
    expect(back(p).panel!.frame).toBe(true);
    setPanelFrame(p, false);
    expect("frame" in p.panel!).toBe(false);
    expect(rect(p).w).toBe(749);
  });
  test("a size typed over is kept, in the middle of what the frame leaves", () => {
    const p = fresh();
    setGaSettings(p, panelPlates(p)[0]!.id, { plate: { w: 600, h: 900 } });
    setPanelFrame(p, true);
    expect(rect(p)).toEqual({ x: 100, y: 150, w: 600, h: 900 });
  });
  test("split, each backplate gives way to the frame at the enclosure's edges and not between them", () => {
    const p = fresh();
    setPanelFrame(p, true);
    splitPlate(p, panelPlates(p)[0]!.id, "down");
    const [a, b] = [rect(p, 0), rect(p, 1)];
    expect([a.x, a.w, b.x, b.w]).toEqual([FRAME_ROOM.side, 400 - 78, 25, 400 - 78]);
    expect([a.y, a.h]).toEqual([FRAME_ROOM.end, 1200 - 106]);
  });
  test("ticked on a panel laid out: its parts keep their places on the plate, Check says what's off it, a handle stays in line", () => {
    const p = buildDb01(null).project;
    const plate = panelPlates(p)[0]!;
    const was = plate.gaItems!.map((it) => [it.id, it.x, it.y]);
    expect(said(p, /off the backplate/)).toEqual([]);
    setPanelFrame(p, true);
    expect(plate.gaItems!.map((it) => [it.id, it.x, it.y])).toEqual(was);
    expect(said(p, /a DIN rail is off the backplate \(694 × 1094 mm\)/).length).toBe(3);
    const k = buildKs01(null);
    const el = k.parts.doorIsolator!.id;
    expect(handleInLine(handleTie(k.project, el)!)).toBe(true);
    const x = handleTie(k.project, el)!.handle.it.x;
    const y = handleTie(k.project, el)!.handle.it.y;
    setPanelFrame(k.project, true);
    const t = handleTie(k.project, el)!;
    expect(handleInLine(t)).toBe(true);
    // Its plate is at the panel's right, so only its top moves.
    // 53 mm down since v0.9 E266, from 25: 28.
    expect([t.handle.it.x - x, t.handle.it.y - y]).toEqual([0, 28]);
  });
  test("Check: a door part on the door's own frame, nearer than 72 mm to its side or 89 to its top or bottom; a label plate isn't read", () => {
    const p = buildCp02(null).project;
    expect(said(p, /frame inside the door/)).toEqual([]);
    setPanelFrame(p, true);
    const on = said(p, /frame inside the door/);
    expect(on.length).toBeGreaterThan(5);
    expect(on).toContain("Door: P2-21 is 61.9 mm from its door's side, on the frame inside the door (keep it 72 mm in)");
    const door = p.pages.find((x) => x.ga?.view === "door-front" && x.surface)!;
    for (const f of onDoorFrame(p, door)) expect(f.it.kind).toBe("device");
    const it = onDoorFrame(p, door)[0]!.it;
    const of = () => onDoorFrame(p, door).find((f) => f.it.id === it.id);
    [it.x, it.y] = [DOOR_FRAME.side, DOOR_FRAME.end];
    expect(of()).toBeUndefined();
    it.y = DOOR_FRAME.end - 10;
    expect(of()).toMatchObject({ edge: "end" });
    expect(checkProject(p).find((f) => /top or bottom, on the frame/.test(f.message))).toMatchObject({ level: "warning", group: "Panel" });
  }, 60_000);
  test("drawn in 3D, round the enclosure and inside each door, and nothing to pick", () => {
    const p = fresh();
    expect(panel3d(p)!.frame).toBeUndefined();
    const plain = panel3d(p)!.leaves[0]!.furniture.length;
    setPanelFrame(p, true);
    const v = panel3d(p)!;
    const b = bounds(v.frame!);
    expect([b.x[0] >= 0, b.x[1] <= 800, b.y[0] >= 0, b.y[1] <= 1200, b.z[0] >= 0, b.z[1] <= 400]).toEqual([true, true, true, true, true, true]);
    // Its posts and cross members are clear of the backplate, which goes inside them.
    const bars = frameModel(800, 1200, FRAME_FACE, frameLayout(400)).filter((s) => s.t === "box" && s.m === "metal");
    // Each post and each side's rail a channel of three sheets, and the two across the top (v0.9 E265; 4 + 8 bars before).
    expect(bars.length).toBe(4 * 3 + 4 * 3 + 2);
    const r = rect(p);
    for (const s of bars) if (s.t === "box") expect(s.x[1] <= r.x || s.x[0] >= r.x + r.w || s.y[1] <= r.y || s.y[0] >= r.y + r.h).toBe(true);
    expect(v.leaves[0]!.furniture.length).toBeGreaterThan(plain);
    expect(v.blocks.some((x) => /frame/i.test(x.name))).toBe(false);
    // Its inner edge is where Check reads it.
    const d = doorFrameModel(800, 1200, 2, DOOR_FRAME).filter((s) => s.t === "box" && s.m === "metal").map((s) => (s.t === "box" ? s : null)!);
    expect([d[0]!.x[1], d[1]!.x[0], d[2]!.y[1], d[3]!.y[0]]).toEqual([72, 728, 89, 1111]);
    expect(doorFrameModel(120, 1200, 2, DOOR_FRAME)).toEqual([]);
  });
  test("on the Enclosure page, and its sizes say whose they are on hover", () => {
    // Panel data's rows since v0.9 E457: the frame a row of its own, the sizes the Enclosure row's, saying whose on hover;
    // in the one grid since v0.9 E537, each value's hover its control's.
    const page = read("web/components/PanelEnclosure.svelte");
    const p = newProject("t");
    ensurePanel(p);
    const row = (key: string) => panelRows(p).find((r) => r.key === key)!;
    expect(panelValueChoices(p, row("frame"))).toEqual(["None", "Fitted"]);
    expect(page).toContain("The overall size, from its sheet");
    expect(panelValueTitle(p, row("enclosure"))).toStartWith("Its width, height and depth, inside");
    setPanelFrame(p, true);
    expect(panelValueTitle(p, row("enclosure"))).toStartWith("Its overall width, height and depth, from its sheet");
    // The stand-off a row of Panel data since v0.9 E488.
    expect(page).not.toContain("Backplate stands off (mm)");
    expect(panelValueTitle(p, row("standoff"))).toStartWith("How far each backplate's face is from the enclosure's back");
  });
});
