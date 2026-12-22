/** v0.9.x7 PR 7: the mounting frame drawn as real ones are (E265), folded channel, its holes looking across. */
import { describe, expect, test } from "bun:test";
import { FRAME_FACE, FRAME_POST, boxOf, frameLayout, frameMembers } from "./ga";
import { frameModel } from "./models3d";
import { BACKPLATE_OFF, newProject } from "./model";
import { ensurePanel, setPanelFrame, setPanelSize } from "./ops";
import { panel3d } from "./panel3d";
import { bounds, type Solid } from "./solids";

type Box = Extract<Solid, { t: "box" }>;
const metal = (ss: Solid[]): Box[] => ss.filter((s): s is Box => s.t === "box" && s.m === "metal");
const at = (b: Box) => [b.x[0], b.x[1], b.y[0], b.y[1], b.z[0], b.z[1]];

describe("v0.9 E265: the mounting frame drawn as real ones are", () => {
  test("where its members are: the back posts' front 50 mm off the back, 45 mm front to back; the front ones 12 short of the front", () => {
    expect(frameLayout(400)).toEqual({ back: [5, 50], front: [343, 388], between: [50, 343], crossBack: [5, 30], crossFront: [363, 388] });
    expect(FRAME_POST).toEqual({ deep: 45, backFront: 50, cross: 25 });
    // Level with a backplate fully back: *Backplate stands off* starts at 51, so the plate's in front of the back posts.
    expect(frameLayout(400).back[1]).toBeLessThanOrEqual(BACKPLATE_OFF);
    // A shallow enclosure: the posts never cross.
    const shallow = frameLayout(80);
    expect(shallow.front[0]).toBeGreaterThanOrEqual(shallow.back[1]);
  });
  test("a post is folded channel open to the side: its inside face 45 mm in, a broad flange back to the side, a narrow return at its front", () => {
    const f = frameLayout(400);
    const s = metal(frameModel(600, 1400, FRAME_FACE, f));
    // The left back post: its face, its flange at the back, its 8 mm return at the front.
    expect(s.slice(0, 3).map(at)).toEqual([
      [43, 45, 1, 1399, 5, 50],
      [1, 45, 1, 1399, 5, 7],
      [37, 45, 1, 1399, 48, 50],
    ]);
    // The right posts mirror it.
    const right = s.filter((b) => b.x[1] === 557 && b.x[0] === 555);
    expect(right.map((b) => b.z)).toEqual([[5, 50], [343, 388], [50, 343], [50, 343]]);
    // Nothing halfway up: every member at a corner, the top or the foot.
    for (const b of s) expect(b.y[1] - b.y[0] > 100 ? b.y[0] === 1 && b.y[1] === 1399 : b.y[1] <= 46 || b.y[0] >= 1354).toBe(true);
    // Across the top at the back and the front, 25 mm thick and 45 down from the roof.
    expect(s.filter((b) => b.x[0] === 45 && b.x[1] === 555).map(at)).toEqual([[45, 555, 1, 45, 5, 30], [45, 555, 1, 45, 363, 388]]);
  });
  test("its holes are in the posts' inside face, looking across to the opposite post", () => {
    const f = frameLayout(400);
    const holes = frameModel(600, 1400, FRAME_FACE, f).filter((s): s is Box => s.t === "box" && s.m !== "metal");
    const onLeft = holes.filter((h) => Math.abs(h.x[0] - 45) < 0.01 && h.x[1] - h.x[0] < 0.2 && h.y[1] - h.y[0] === 12);
    const onRight = holes.filter((h) => Math.abs(h.x[1] - 555) < 0.01 && h.x[1] - h.x[0] < 0.2 && h.y[1] - h.y[0] === 12);
    expect(onLeft.length).toBeGreaterThan(20);
    expect(onRight.length).toBe(onLeft.length);
    // On the posts' faces, not on their fronts as before.
    for (const h of [...onLeft, ...onRight]) expect((h.z[0] + h.z[1]) / 2).toBeOneOf([27.5, 365.5]);
  });
  test("in 3D inside the enclosure, and the sides show its members where it has them", () => {
    const p = newProject("t");
    ensurePanel(p);
    setPanelSize(p, { w: 600, h: 1400, d: 400 });
    setPanelFrame(p, true);
    const m = panel3d(p)!;
    const b = bounds(m.frame!);
    expect([b.x[0], b.x[1], b.y[0], b.y[1], b.z[0], b.z[1]]).toEqual([1, 599, 1, 1399, 5, 388]);
    const left = p.pages.find((x) => x.ga?.view === "side-left")!;
    const f = frameLayout(boxOf(p)!.d!);
    expect(frameMembers(p, left).slice(0, 2).map((mm) => [mm.x, mm.x + mm.w])).toEqual([f.back, f.front]);
  });
});
