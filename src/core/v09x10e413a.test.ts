// v0.9 E413 (1 of 4): one geometry (ruled 10:58; 09:03's fidelity; 11:27's brackets by connection): a strip's pieces'
// shapes worked out once in the core, from their setup, for the window, the layouts and the pack to draw.
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { blockSetup, placedStrips, stripSettingsOf, type PlacedStrip } from "./strips";
import { blockShapes, bracketShapes, stripPieceShapes } from "./termdraw";

const ks = buildKs01(null).project as Project;
const strip = (p: Project, name: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === name)!;

describe("v0.9 E413: the one geometry", () => {
  test("a block's shapes are its setup's, as the window draws them; a layout's and the pack's leave its middle and its markers' words out", () => {
    const x22 = strip(ks, "X22");
    const i = x22.pieces.findIndex((q) => q.piece?.kind === "block" && q.piece.levels.length === 2);
    const p = x22.pieces[i]!;
    const b = p.piece!.kind === "block" ? p.piece! : null;
    const s = blockSetup(ks, "X22", b!);
    const all = stripPieceShapes(ks, x22, p, { numbers: ["41-25", "41-25A"] });
    expect(all).toEqual(blockShapes(p, b!.levels, s.connection, s.size, ["41-25", "41-25A"], "field"));
    expect(all.some((x) => x.t === "text" && x.role === "number")).toBe(true);
    const drawn = stripPieceShapes(ks, x22, p, { middle: false, text: false });
    expect(drawn.some((x) => x.t === "text")).toBe(false);
    expect(drawn.length).toBeLessThan(all.length);
    // The body, its decks and their markers all there.
    expect(drawn.some((x) => x.t === "rect" && x.role === "body")).toBe(true);
    expect(drawn.filter((x) => x.t === "rect" && x.role === "marker").length).toBe(2);
  });

  test("a bracket by its strip's connection (11:27): a screw strip's screwed down, a push-in one's clipped on; its name a group marker, its words left out on paper", () => {
    const screwed = bracketShapes(8, 40, "X7", "screw");
    const clipped = bracketShapes(8, 40, "X7", "push");
    expect(screwed.filter((x) => x.t === "circle" && x.role === "screw").length).toBe(2);
    expect(clipped.some((x) => x.t === "circle")).toBe(false);
    expect(clipped.filter((x) => x.t === "rect" && x.role === "clip").length).toBe(2);
    expect(clipped.some((x) => x.t === "text" && x.role === "group")).toBe(true);
    expect(bracketShapes(8, 40, "X7", "push", false).some((x) => x.t === "text")).toBe(false);
    expect(bracketShapes(8, 40, "X7", "push", false).some((x) => x.t === "rect" && x.role === "group")).toBe(true);
    const x7 = strip(ks, "X7");
    expect(stripSettingsOf(ks, "X7").connection).toBe("push");
    const br = stripPieceShapes(ks, x7, x7.pieces[0]!);
    expect(br.some((x) => x.t === "rect" && x.role === "clip")).toBe(true);
  });

  test("a partition stands proud by its own height, not twice", () => {
    const x0 = strip(ks, "X0");
    const part = x0.pieces.find((q) => q.kind === "plate" && q.partition)!;
    const r = stripPieceShapes(ks, x0, part).find((x) => x.t === "rect" && x.role === "partition")!;
    expect(r.t === "rect" && r.h).toBe(part.h);
  });
});

