/** v0.9 E798: a screw block of three or four wires shows each of its clamps, and sits where the others do on the rail. */
import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { clone } from "./model";
import { blockOff, builtExtent, placedStrips } from "./strips";
import { blockShapes, channelY, stripPieceShapes } from "./termdraw";
import { anatomy, profileOf } from "./termmodels3d";

type Cc = { n: 3 | 4; twoOn?: "field" | "panel" };
const at = (L: number, cc?: Cc, knife = false) => anatomy("screw", 1, L, 5.2, knife ? [{ level: 0, kind: "disconnect" }] : [], "field", false, () => "12", false, cc);
const of = (a: ReturnType<typeof at>, k: string, side?: string) => a.feats.filter((f) => f.k === k && (!side || f.side === side)).map((f) => (f.y0 + f.y1) / 2);

describe("v0.9 E798: a screw block's third and fourth clamps", () => {
  test("a screw and a way in for each wire: two on the side with two, both sides with four", () => {
    for (const [cc, field, panel] of [[{ n: 3 }, 2, 1], [{ n: 3, twoOn: "panel" }, 1, 2], [{ n: 4 }, 2, 2]] as [Cc, number, number][])
      for (const [L, knife] of [[cc.n === 4 ? 82.8 : 71.4, false], [cc.n === 4 ? 78.7 : 67.3, true]] as [number, boolean][]) {
        const a = at(L, cc, knife);
        for (const k of ["head", "entry"]) {
          expect(of(a, k, "field")).toHaveLength(field);
          expect(of(a, k, "panel")).toHaveLength(panel);
        }
      }
  });
  test("the outer one is a step lower, and outside the block's own", () => {
    const a = at(82.8, { n: 4 });
    const heads = a.feats.filter((f) => f.k === "head" && f.side === "field").sort((p, q) => p.y0 - q.y0);
    expect(heads[1]!.z - heads[0]!.z).toBeCloseTo(8, 6);
    // Each inside the block's own outline.
    const ys = profileOf(a.bd).map(([y]) => y);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...ys)).toBeLessThanOrEqual(82.8);
  });
  test("its middle and its side with one are the two-wire block's own", () => {
    const two = at(60);
    const three = at(71.4, { n: 3 });
    // From the panel end, which has one: every part where the two-wire block has it.
    const fromPanel = (a: ReturnType<typeof at>, L: number, k: string) => of(a, k, "panel").map((y) => Number((L - y).toFixed(3)));
    for (const k of ["head", "entry", "channel"]) expect(fromPanel(three, 71.4, k)).toEqual(fromPanel(two, 60, k));
  });
  test("on the rail its middle is where every block's is, so a jumper runs straight across: push-in too", () => {
    expect(blockOff({ levels: [{ fn: "feed" }] })).toBe(0);
    expect(blockOff({ levels: [{ fn: "feed", conns: 4 }] })).toBe(0);
    expect(blockOff({ levels: [{ fn: "feed", conns: 3 }] })).toBe(-5.7);
    expect(blockOff({ levels: [{ fn: "disconnect", conns: 3, twoOn: "panel" }] })).toBeCloseTo(3.65, 6);
    for (const conn of ["push", "screw"] as const) {
      const plain = channelY(60, [{ fn: "feed" }], 0, conn);
      for (const twoOn of [undefined, "panel"] as const) {
        const l = { fn: "feed" as const, conns: 3 as const, ...(twoOn ? { twoOn } : {}) };
        expect(channelY(71.4, [l], 0, conn) + blockOff({ levels: [l] })).toBeCloseTo(plain, 6);
      }
    }
  });
  test("on a layout and in the pack it's drawn there, its plate with it; its strip as tall as it reaches", () => {
    const p = clone(buildCp01(null).project);
    p.strips = { ...p.strips, X2: { ...p.strips?.X2, connection: "screw" } };
    const rs = p.pages.flatMap((pg) => pg.gaItems ?? []).flatMap((it) => it.strips ?? []).find((q) => q.strip === "X2")!;
    const b = rs.pieces.find((q) => q.kind === "block" && q.levels.length === 1 && q.levels[0]!.fn === "feed")!;
    if (b.kind !== "block") throw new Error("no block");
    b.levels[0]!.conns = 3;
    const ps = placedStrips(p).find((q) => q.rs.strip === "X2")!;
    const i = ps.pieces.findIndex((q) => q.piece?.id === b.id);
    expect(ps.pieces[i]!.off).toBe(-5.7);
    expect(ps.pieces[i + 1]).toMatchObject({ kind: "plate", off: -5.7 });
    const body = stripPieceShapes(p, ps, ps.pieces[i]!).find((q) => q.t === "rect" && q.role === "body")!;
    if (body.t !== "rect") throw new Error("no body");
    expect(body.y).toBeCloseTo(-ps.pieces[i]!.h / 2 - 5.7, 6);
    expect(builtExtent(ps.pieces).h).toBeGreaterThanOrEqual(ps.pieces[i]!.h + 11.4 - 1e-6);
    // Its screws are on its face too: one more than a two-wire block's.
    const screws = (conns?: 3) => blockShapes({ w: 5.2, h: conns ? 71.4 : 60, colour: "Be" }, [{ fn: "feed", ...(conns ? { conns } : {}) }], "screw", 2.5, ["1"]).filter((q) => q.t === "line" && Math.abs(q.y1 - q.y2) < 1e-9 && q.x1 > 0.5).length;
    expect(screws(3)).toBeGreaterThan(screws());
  });
});
