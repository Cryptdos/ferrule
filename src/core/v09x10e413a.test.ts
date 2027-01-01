// v0.9 E413 (1 of 4): one geometry (ruled 10:58; 09:03's fidelity; 11:27's brackets by connection): a strip's pieces'
// shapes worked out once in the core, from their setup, for the window, the layouts and the pack to draw.
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { blockSetup, placedStrips, stripSettingsOf, type PlacedStrip } from "./strips";
import { blockShapes, bracketShapes, stripPieceShapes, type TermShape } from "./termdraw";
import { pushIn } from "./pushin.testkit";

const ks = pushIn(buildKs01(null).project) as Project;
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

  // From its own anatomy since v0.9 E453 (ruled 25 Dec 2026, 21:13 and 21:16, turning round E413's screw at each end and
  // release slot at each end): a screw strip's with one screw to the rail in its middle, down in its well; a push-in
  // strip's clipped on, flat-topped, its openings along its top.
  test("a bracket by its strip's connection (11:27): a screw strip's screwed down in its middle, a push-in one's clipped on, its openings along its top; its name a group marker, its words left out on paper", () => {
    const screwed = bracketShapes(8, 40, "X7", "screw");
    const clipped = bracketShapes(8, 40, "X7", "push");
    const openings = (ss: TermShape[]) => ss.filter((x) => (x.t === "circle" || x.t === "rect") && x.stroke === "#6b7075");
    expect(screwed.filter((x) => x.t === "circle" && x.role === "screw").length).toBe(1);
    expect(openings(screwed).length).toBe(0);
    expect(clipped.some((x) => x.t === "circle" && x.role === "screw")).toBe(false);
    // A small square, a slot, a round hole in its middle, a slot, a small round hole (21:16).
    expect(openings(clipped).map((x) => x.t)).toEqual(["rect", "rect", "circle", "rect", "circle"]);
    expect(clipped.some((x) => x.t === "text" && x.role === "group")).toBe(true);
    expect(bracketShapes(8, 40, "X7", "push", false).some((x) => x.t === "text")).toBe(false);
    expect(bracketShapes(8, 40, "X7", "push", false).some((x) => x.t === "rect" && x.role === "group")).toBe(true);
    const x7 = strip(ks, "X7");
    expect(stripSettingsOf(ks, "X7").connection).toBe("push");
    const br = stripPieceShapes(ks, x7, x7.pieces[0]!);
    expect(br.some((x) => x.t === "circle" && x.stroke === "#6b7075")).toBe(true);
    expect(br.some((x) => x.t === "circle" && x.role === "screw")).toBe(false);
  });

  test("a partition stands proud by its own height, not twice", () => {
    const x0 = strip(ks, "X0");
    const part = x0.pieces.find((q) => q.kind === "plate" && q.partition)!;
    const r = stripPieceShapes(ks, x0, part).find((x) => x.t === "rect" && x.role === "partition")!;
    expect(r.t === "rect" && r.h).toBe(part.h);
  });
});

