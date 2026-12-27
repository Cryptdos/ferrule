/**
 * v0.9.x14 PR 7: the knife and fuse marks on Panel's canvas where the face has them (v0.9 E558, as drafted). Found on
 * 0.9.153: a layout's and the pack's faces left a level's knife and fuse out (`middle: false`), and E361's marks beside
 * its numbers stood for them, landing on a screw (X32's disconnect, X33's two- and three-level blocks) and over a flash
 * cover (X33's fused block), moving with the zoom.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { blockShapes, type TermShape } from "./termdraw";
import type { TermLevel } from "./model";

const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const lv = (...fns: TermLevel["fn"][]): TermLevel[] => fns.map((fn) => ({ fn }));
const roles = (s: TermShape[], role: string) => s.filter((x) => "role" in x && x.role === role);
/** Each screw's head on a face: its round, centre and radius. */
const heads = (s: TermShape[]) => s.filter((x): x is Extract<TermShape, { t: "circle" }> => x.t === "circle" && x.fill !== "#141618" && x.r > 0.5 && x.r < 2);

describe("v0.9 E558: a level's knife and fuse drawn as its face has them, on a layout and in the pack", () => {
  test("a layout's face (middle false) draws the knife and the fuse the window's does", () => {
    for (const [levels, conn, role] of [[lv("disconnect"), "screw", "knife"], [lv("disconnect", "feed"), "screw", "knife"], [lv("feed", "disconnect", "feed"), "screw", "knife"], [lv("fuse", "feed"), "screw", "fuse"], [lv("disconnect"), "push", "knife"], [lv("fuse"), "push", "fuse"], [lv("fuse"), "screw", "fuse"]] as const) {
      const p = { w: 5.2, h: levels.length === 1 ? 60 : 70 + 10 * levels.length, colour: "Be" };
      const win = roles(blockShapes(p, levels, conn, 2.5, [], "field"), role);
      const layout = roles(blockShapes(p, levels, conn, 2.5, [], "field", { middle: false }), role);
      expect([levels.map((l) => l.fn).join("/"), conn, layout.length]).toEqual([levels.map((l) => l.fn).join("/"), conn, win.length]);
      expect(layout.length).toBeGreaterThan(0);
      // Where the window draws it.
      expect(layout.map((x) => (x.t === "rect" ? [x.x, x.y, x.w, x.h] : []))).toEqual(win.map((x) => (x.t === "rect" ? [x.x, x.y, x.w, x.h] : [])));
    }
  });
  test("X32's single-level screw disconnect: its knife clear of its screws", () => {
    const s = blockShapes({ w: 5.1, h: 60, colour: "Be" }, lv("disconnect"), "screw", 2.5, [], "field", { middle: false });
    const knife = roles(s, "knife").find((x) => x.t === "rect")! as Extract<TermShape, { t: "rect" }>;
    for (const h of heads(s)) expect(h.cy + h.r <= knife.y || h.cy - h.r >= knife.y + knife.h).toBe(true);
  });
  test("E361's marks go from Panel's canvas, the layouts and the pack: the line keeps its words, its lines and its jumpers", () => {
    for (const f of ["GaLayer.svelte", "PackPrint.svelte"]) expect(web(f)).not.toContain("bl.marks");
    // The layouts keep the line's words; the pack's picture has none on its faces since v0.9 E571, its jumpers by it still.
    expect(web("GaLayer.svelte")).toContain("bl.words");
    expect(web("PackPrint.svelte")).toContain("pl.bl.jumps");
    expect(web("GaLayer.svelte")).not.toContain('class="lv-knife"');
    expect(web("PackPrint.svelte")).not.toContain('class="sp-knife"');
  });
});
