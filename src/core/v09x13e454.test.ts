import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { stripModel, type StripBit } from "./partmodels";
import { blockShapes, type TermShape } from "./termdraw";

// v0.9 E454: a flash cover carries its hazard symbol, a generic lightning flash, in 3D and in 2D, at its own shape, not
// stretched (ruled 22:10: no taller than twice its width, in its cover's middle). Found on 0.9.145: no symbol. The flash
// is drawn in its box, its points from 0.18 to 0.84 of its width: the box no taller than twice as wide.
const BOX = 0.84 - 0.18;
const bit = (conn: "push" | "screw", h: number): StripBit => ({ kind: "block", w: 5.1, h, levels: 1, type: "plain", says: "", conn, flash: true });

describe("v0.9 E454: the flash on a flash cover", () => {
  test("in 3D: a black flash on the cover's yellow face, no taller than twice its width", () => {
    for (const [conn, h] of [["screw", 60], ["push", 55]] as const) {
      const solids = stripModel({ w: 5.1, h, d: 45 }, [bit(conn, h)]);
      const flash = solids.filter((s) => s.t === "prism" && s.c === "#111214");
      expect(flash).toHaveLength(1);
      const pts = flash[0]!.t === "prism" ? flash[0]!.pts : [];
      const [xs, ys] = [pts.map(([x]) => x), pts.map(([, y]) => y)];
      const [w, l] = [(Math.max(...xs) - Math.min(...xs)) / BOX, Math.max(...ys) - Math.min(...ys)];
      expect(l).toBeLessThanOrEqual(2 * w + 1e-6);
      expect(solids.some((s) => s.t === "box" && s.c === "#f1c018")).toBe(true);
    }
  });
  test("in 2D: the cover with the flash on it, its own shape, in the cover's middle", () => {
    for (const [conn, h] of [["screw", 60], ["push", 55]] as const) {
      const shapes = blockShapes({ w: 5.1, h, colour: "Be" }, [{ fn: "feed" }], conn, 2.5, [], "field", { cover: true });
      const cover = shapes.find((s): s is Extract<TermShape, { t: "rect" }> => s.t === "rect" && s.role === "cover")!;
      const flash = shapes.find((s): s is Extract<TermShape, { t: "poly" }> => s.t === "poly" && s.role === "flash")!;
      expect(cover).toBeTruthy();
      expect(flash).toBeTruthy();
      const [xs, ys] = [flash.pts.map(([x]) => x), flash.pts.map(([, y]) => y)];
      const [w, l] = [(Math.max(...xs) - Math.min(...xs)) / BOX, Math.max(...ys) - Math.min(...ys)];
      expect(l).toBeLessThanOrEqual(2 * w + 1e-6);
      const mid = (Math.max(...ys) + Math.min(...ys)) / 2;
      expect(mid).toBeCloseTo(cover.y + cover.h / 2, 6);
    }
  });
  test("drawn as a polygon wherever strips are drawn: the window's rail, the layouts and the pack", () => {
    for (const f of ["TermRail", "GaLayer", "PackPrint"]) expect(readFileSync(new URL(`../web/components/${f}.svelte`, import.meta.url), "utf8")).toContain('{:else if s.t === "poly"}');
  });
});
