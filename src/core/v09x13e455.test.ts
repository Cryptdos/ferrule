import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { blockShapes, bracketShapes, channelY, type TermShape } from "./termdraw";
import { anatomy } from "./termmodels3d";

// v0.9 E455: the terminals' 2D graphics overhauled, each face drawn from the same anatomy as its 3D model (ruled with
// E453's, 18:07 to 22:32, on mock-ups 16 to 19k): the screws down their round wells, the valley's wall, the
// disconnect's handle, both brackets and their markers, the push-in marker after its release, a jumper drawn down in
// its slot. Found on 0.9.145: the 2D needed a massive overhaul.
const circles = (s: TermShape[]) => s.filter((q): q is Extract<TermShape, { t: "circle" }> => q.t === "circle");
const rects = (s: TermShape[], role?: string) => s.filter((q): q is Extract<TermShape, { t: "rect" }> => q.t === "rect" && (!role || q.role === role));

describe("v0.9 E455: the faces from the one anatomy", () => {
  test("a screw block: its two screws down their round wells, its valley's recess and its thin wall up its right side", () => {
    const s = blockShapes({ w: 5.1, h: 60, colour: "Be" }, [{ fn: "feed" }], "screw", 2.5, ["1-1"], "field");
    const wells = circles(s).filter((c) => c.fill === "#141618" && c.r > 1.5);
    expect(wells.length).toBeGreaterThanOrEqual(2);
    expect(circles(s).filter((c) => c.fill === "#b9bec4")).toHaveLength(2);
    expect(rects(s).some((r) => r.x > 5.1 - 0.5 && r.w <= 0.41)).toBe(true);
  });
  test("a push-in level: its round wire entry, its release a slight rectangle, then its marker", () => {
    const s = blockShapes({ w: 5.1, h: 55, colour: "Be" }, [{ fn: "feed" }], "push", 2.5, ["1-1"], "field");
    const release = rects(s).find((r) => r.fill === "#e8892f")!;
    const marker = rects(s, "marker")[0]!;
    expect(release.w / release.h).toBeGreaterThan(0.7);
    expect(release.w / release.h).toBeLessThan(0.9);
    expect(release.y + release.h).toBeLessThanOrEqual(marker.y + 1e-9);
    expect(circles(s).some((c) => c.fill === "#2f3236")).toBe(true);
  });
  test("a block with its markers off draws none (v0.9 E449)", () => {
    expect(rects(blockShapes({ w: 5.1, h: 55, colour: "GnYe" }, [{ fn: "earth" }], "push", 2.5, [], "field", { marked: false }), "marker")).toHaveLength(0);
  });
  test("a screw disconnect's handle: narrow, longer than it's wide, a groove across its grip", () => {
    const s = blockShapes({ w: 5.1, h: 60, colour: "Be" }, [{ fn: "disconnect" }], "screw", 2.5, [], "field");
    const k = rects(s, "knife")[0]!;
    expect(k.h).toBeGreaterThan(k.w);
  });
  test("brackets from their own anatomy: a screw strip's one screw in its middle, a push-in strip's openings and no release slots", () => {
    const screw = bracketShapes(8, 60, "X1", "screw");
    expect(circles(screw).filter((c) => c.role === "screw")).toHaveLength(1);
    expect(rects(screw, "group")).toHaveLength(1);
    const push = bracketShapes(8, 58, "X1", "push");
    expect(rects(push, "clip")).toHaveLength(0);
    expect(push.filter((q) => (q.t === "rect" || q.t === "circle") && q.fill === "#141618").length).toBe(5);
  });
  test("a jumper drawn down in its slot: its line through the level's field-side slot, a screw block's or a push-in one's", () => {
    for (const conn of ["push", "screw"] as const) {
      const f = anatomy(conn, 1, 60, 5.1, [], "field", false, () => "").feats.find((q) => q.k === "channel" && q.side === "field")!;
      expect(channelY(60, [{ fn: "feed" }], 0, conn)).toBeCloseTo(-30 + (f.y0 + f.y1) / 2, 6);
    }
    const rail = readFileSync(new URL("../web/components/TermRail.svelte", import.meta.url), "utf8");
    expect(rail).toContain("channelY(first.h, lv, j.level, first.piece?.kind === \"block\" ? blockSetup(project, s.rs.strip, first.piece).connection : \"push\", j.channel === 2 ? 2 : undefined)");
    expect(rail).toContain('height="1.4"');
  });
});
