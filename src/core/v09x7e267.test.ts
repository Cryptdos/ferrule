/** v0.9 E267: a door switch, a light or a bracket fixed to the frame. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { checkProject } from "./checks";
import { FRAME_FACE, boxOf, frameMembers, frameSaid, framesTo, onFrame, screwedHere } from "./ga";
import { moveGaItems, setPanelFrame } from "./ops";
import { panel3d } from "./panel3d";

const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
function framed() {
  const k = buildKs01(null);
  setPanelFrame(k.project, true);
  const p = k.project;
  const left = p.pages.find((x) => x.ga?.view === "side-left")!;
  const sw = left.gaItems!.find((it) => it.refs?.[0] === k.parts.doorSwitch!.id)!;
  return { p, left, sw, box: boxOf(p)! };
}

describe("E267: the frame on the surfaces, as the 3D view has it", () => {
  test("a side's posts and rails, the top's rails, 45 mm in from the side; none without a frame", () => {
    const { p, left } = framed();
    expect(frameMembers(p, left).map((m) => [m.name, m.x, m.y, m.w, m.h, m.along])).toEqual([
      // As the 3D frame since v0.9 E265: the back post's front 50 mm off the back, each post 45 mm front to back.
      ["back left post", 5, 1, 45, 1038, "up"],
      ["front left post", 193, 1, 45, 1038, "up"],
      ["left side's top rail", 50, 1, 143, 44, "back"],
      ["left side's bottom rail", 50, 995, 143, 44, "back"],
    ]);
    const right = p.pages.find((x) => x.ga?.view === "side-right")!;
    expect(frameMembers(p, right).map((m) => [m.name, m.x])).toEqual([["front right post", 12], ["back right post", 200], ["right side's top rail", 57], ["right side's bottom rail", 57]]);
    const top = p.pages.find((x) => x.ga?.view === "top")!;
    expect(frameMembers(p, top).filter((m) => m.along !== "none").map((m) => m.name)).toEqual(["back top rail", "front top rail", "left side's top rail", "right side's top rail"]);
    expect(FRAME_FACE).toBe(45);
    setPanelFrame(p, false);
    expect(frameMembers(p, left)).toEqual([]);
  });
});

describe("E267: by where it's placed", () => {
  test("only a door switch, a light and a generic part; over a post or a rail by its middle", () => {
    const { p, left, sw } = framed();
    expect(framesTo(p, sw)).toBe("door switch");
    expect(frameSaid(onFrame(p, left, sw)!)).toBe("front left post, 725 mm up from the bottom");
    // The left side's DIN rail and its trunking aren't fixed to it, wherever they are.
    for (const it of left.gaItems!.filter((x) => x.kind === "rail" || x.kind === "trunking")) expect(framesTo(p, it)).toBeUndefined();
  });
  test("moved onto a post: on its middle line, at its holes' 25 mm steps; an arrow's 1 mm goes on to the next hole", () => {
    const { p, left, sw, box } = framed();
    const post = frameMembers(p, left).find((m) => m.name === "front left post")!;
    moveGaItems(p, left.id, [sw.id], [post.x + post.w / 2 - (sw.x + sw.w / 2) + 7, box.h - 593 - (sw.y + sw.h / 2)]);
    // Its middle line to the whole mm (v0.9 E265: a post 45 mm across).
    expect(sw.x + sw.w / 2).toBe(Math.round(post.x + post.w / 2));
    expect(onFrame(p, left, sw)!.at).toBe(600);
    moveGaItems(p, left.id, [sw.id], [0, -1]);
    expect(onFrame(p, left, sw)!.at).toBe(625);
    moveGaItems(p, left.id, [sw.id], [0, 1]);
    expect(onFrame(p, left, sw)!.at).toBe(600);
  });
  test("on the frame it isn't screwed to the side; off it, it is", () => {
    const { p, left, sw } = framed();
    expect(screwedHere(p, left, sw)).toBe(false);
    moveGaItems(p, left.id, [sw.id], [-80, 0]);
    expect(onFrame(p, left, sw)).toBeUndefined();
    expect(screwedHere(p, left, sw)).toBe(true);
  });
  test("in 3D it stands on the frame's face, 45 mm in from the side", () => {
    const { p, sw } = framed();
    const b = panel3d(p)!.blocks.find((x) => x.id === sw.id)!;
    expect(b.x[0]).toBe(FRAME_FACE);
  });
});

describe("E267: the build pack and Check", () => {
  test("a step of its own, On the frame, before Put together: a line each, fixed by the frame's own fixings (named by no type since v0.9 E342), nothing marked", () => {
    const { p, left, sw } = framed();
    const pack = buildPack(p);
    const i = pack.findIndex((q) => q.title === "On the frame");
    expect(i).toBeGreaterThan(0);
    expect(pack.findIndex((q) => q.title === "Put together")).toBe(i + 1);
    const pg = pack[i]!;
    expect(pg.head).toBe("On the frame: the left side");
    // What it is, where it goes under it, and its tag beside it (v0.9 E907).
    const row = pg.rows.find((r) => r.tag === "AS-17-66")!;
    expect(row.fixed).toBe("the frame's own fixings");
    expect(row.note).toBe("Front left post, 725 mm up from the bottom, nearest hole");
    expect(row.what).toMatch(/door switch/i);
    // Its posts and rails drawn light; the part heavy and numbered.
    expect(pg.items.filter((it) => it.kind === "frame" && !it.heavy).length).toBe(4);
    expect(pg.items.find((it) => it.id === sw.id)?.heavy).toBe(true);
    // No mark for it anywhere, and not in a Screwed down step.
    for (const q of pack) expect((q.marks ?? []).some((m) => m.of === "AS-17-66")).toBe(false);
    expect(pack.some((q) => q.title.startsWith("Screwed down") && q.of.startsWith("Left side") && q.rows.some((r) => r.tag === "AS-17-66"))).toBe(false);
    void left;
  });
  test("Check: one of the three on a framed side or top and not over the frame (CK-138)", () => {
    const { p, left, sw } = framed();
    const said = () => checkProject(p).filter((f) => /isn't over the frame/.test(f.message)).map((f) => f.message);
    expect(said().some((m) => m.includes("DOOR SWITCH") || m.includes("AS-17-66"))).toBe(false);
    moveGaItems(p, left.id, [sw.id], [-80, 0]);
    expect(said().some((m) => m.startsWith("Left side: AS-17-66"))).toBe(true);
    setPanelFrame(p, false);
    expect(said()).toEqual([]);
  });
});

describe("E267: on screen", () => {
  test("its posts and rails drawn light on a side and the top; its Properties say which", () => {
    expect(web("GaLayer.svelte")).toContain('<rect class="framebar" x={X(m.x)} y={Y(m.y)} width={u(m.w)} height={u(m.h)} />');
    // Its row, *Fixed to* (v0.9 E414: the grid's).
    expect(web("GaProps.svelte")).toContain('add({ id: "fixedTo", category: c, label: "Fixed to", value: fr ? `the frame, ${frameSaid(fr)}` : `${surfaceIn(ip.ga?.view)}, not the frame`');
  });
});
