import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { frameCaption } from "./ga";
import type { Project } from "./model";
import { panel3d } from "./panel3d";
import { stripModel, type StripBit } from "./partmodels";
import type { Solid } from "./solids";
import { placedStrips, stripBlocks, stripItem, type PlacedStrip } from "./strips";
import { anatomy, bodyOf, bracketAnatomy, plateProfile, profileOf, PUSH_BRACKET_L, SCREW_BRACKET_L, type Feat } from "./termmodels3d";

// v0.9 E453: the terminals' 3D models brought up to date, from one anatomy the 2D draws too (v0.9 E455): each kind at
// true proportions, with the features a builder knows it by (ruled 25 Dec 2026, 17:52 to 22:32, on mock-ups 15 to 19k).
const sw = (level: number, kind: "fuse" | "disconnect") => [{ level, kind }];
const none: { level: number; kind: "fuse" | "disconnect" }[] = [];
const said = () => "";
const of = (feats: Feat[], k: Feat["k"], side?: Feat["side"]) => feats.filter((f) => f.k === k && (!side || f.side === side));
const top = (prof: [number, number][]) => Math.max(...prof.map(([, z]) => z));
const ks = buildKs01(null).project;
const strip = (p: Project, n: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === n)!;

describe("v0.9 E453: a single-level screw block, as its side view has it", () => {
  const a = anatomy("screw", 1, 60, 5.1, none, "field", false, said);
  test("true proportions: 60 across the rail, its towers 39.4 off its rail's face, a valley 7.5 under them between", () => {
    expect(top(profileOf(a.bd))).toBeCloseTo(39.4, 6);
    expect(a.bd.decks[0]! - a.bd.mid).toBeCloseTo(7.5, 6);
  });
  test("a tower each side with its screw down a round well, the head 5.5 under the surface (21:05, 21:06)", () => {
    const heads = of(a.feats, "head").filter((f) => f.side !== "mid");
    expect(heads.map((h) => h.side)).toEqual(["field", "panel"]);
    expect(a.bd.wells?.length).toBe(2);
    for (const h of heads) expect(h.rim! - h.z).toBeCloseTo(5.75, 1);
  });
  test("in its valley, jumper slots 1 to 3, square, round, square, and the thin wall the jumper lies over (21:25)", () => {
    const slots = of(a.feats, "channel").sort((x, y) => x.y0 - y.y0);
    expect(slots.map((f) => (f.rd ? "round" : f.sq ? "square" : "slot"))).toEqual(["square", "round", "square"]);
    expect(a.bd.wall).toMatchObject({ h: 1.6, t: 0.4 });
  });
  test("its marker on the field end's tower, past its screw toward the outside (20:15)", () => {
    const [m] = of(a.feats, "marker");
    const [h] = of(a.feats, "head", "field");
    expect(m!.side).toBe("field");
    expect(m!.y1).toBeLessThan(h!.y0);
  });
});

describe("v0.9 E453: the screw earth, disconnect and fuse blocks", () => {
  test("an earth block: a screw on each tower, and in its valley's middle the screw to the rail; no jumper slots (18:50)", () => {
    const e = anatomy("screw", 1, 60, 5.1, none, "field", false, said, true);
    expect(of(e.feats, "head", "mid")).toHaveLength(1);
    expect(of(e.feats, "channel")).toHaveLength(0);
  });
  test("a disconnect: no open valley, its handle on top, narrow and longer than it's wide, its jumper slot after its knife toward the field (22:19 to 22:32, V13)", () => {
    const d = anatomy("screw", 1, 60, 5.1, sw(0, "disconnect"), "field", false, said);
    const [k] = of(d.feats, "knife");
    expect(k!.stand).toBe(true);
    expect(k!.y1 - k!.y0).toBeGreaterThan(5.1 * 0.38 * 2);
    expect(of(d.feats, "recess")).toHaveLength(0);
    const slots = of(d.feats, "channel");
    expect(slots).toHaveLength(1);
    expect(slots[0]!.y1).toBeLessThanOrEqual(k!.y0 + 0.5);
  });
  test("a fuse block: a flat top, a screw near each end, its window and lever, its marker at its field end whatever the strip's markers side (19:02)", () => {
    const f = anatomy("screw", 1, 50.5, 8, sw(0, "fuse"), "panel", false, said);
    expect(f.bd.fuse).toBe(true);
    expect(of(f.feats, "head")).toHaveLength(2);
    expect(of(f.feats, "carrier")[0]!.lever).toBe(true);
    expect(of(f.feats, "marker")[0]!.side).toBe("field");
  });
});

describe("v0.9 E453: two-level screw blocks, each its own shape by size (19:27 to 20:59)", () => {
  test("a compact one at 2.5 mm², 69.5 long; its disconnect 72.5, a taller head; a long one at 4 mm², 95.5", () => {
    expect(bodyOf("screw", 2, 69.5, false).two).toBe("compact");
    expect(bodyOf("screw", 2, 72.5, true).two).toBe("compactDT");
    expect(bodyOf("screw", 2, 95.5, false).two).toBe("long");
    expect(top(profileOf(bodyOf("screw", 2, 72.5, true)))).toBeGreaterThan(top(profileOf(bodyOf("screw", 2, 69.5, false))));
  });
  test("the long one's upper level has three jumper slots before its knife, its lower level two; its valley toward the panel", () => {
    const l = anatomy("screw", 2, 95.5, 6.1, none, "field", false, said);
    expect(of(l.feats, "channel").filter((f) => f.level === 0)).toHaveLength(3);
    expect(of(l.feats, "channel").filter((f) => f.level === 1)).toHaveLength(2);
  });
  test("the compact one's upper level has one slot, in its crown; its disconnect's upper level none (20:06, 20:38)", () => {
    expect(of(anatomy("screw", 2, 69.5, 5.1, none, "field", false, said).feats, "channel").filter((f) => f.level === 0).length).toBe(2);
    expect(of(anatomy("screw", 2, 72.5, 5.1, sw(0, "disconnect"), "field", false, said).feats, "channel").filter((f) => f.level === 0)).toHaveLength(0);
  });
});

describe("v0.9 E453: push-in blocks", () => {
  test("a level's wire entry, then its release, then its marker on its markers' side (22:10)", () => {
    const a = anatomy("push", 1, 55, 5.1, none, "field", false, said);
    const [e] = of(a.feats, "entry", "field");
    const [r] = of(a.feats, "release", "field");
    const [m] = of(a.feats, "marker", "field");
    expect(e!.y1).toBeLessThanOrEqual(r!.y0);
    expect(r!.y1).toBeLessThanOrEqual(m!.y0);
  });
  test("its releases slight rectangles, about four fifths as wide as long, its entries round, in 3D (20:14, 20:26)", () => {
    const bit: StripBit = { kind: "block", w: 5.1, h: 55, levels: 1, type: "plain", says: "", conn: "push" };
    const solids = stripModel({ w: 5.1, h: 55, d: 45 }, [bit]);
    const rel = solids.filter((s): s is Extract<Solid, { t: "box" }> => s.t === "box" && s.c === "#e0792a");
    expect(rel.length).toBeGreaterThan(0);
    const ratio = (rel[0]!.x[1] - rel[0]!.x[0]) / (rel[0]!.y[1] - rel[0]!.y[0]);
    expect(ratio).toBeGreaterThan(0.7);
    expect(ratio).toBeLessThan(0.9);
    // Its wire entries dark, in the deck or on the slope (its socket a turned disc).
    expect(solids.some((s) => s.t !== "group" && s.c === "#0b0c0d")).toBe(true);
    expect(solids.some((s) => s.t === "turned")).toBe(true);
  });
  test("three and four wires: each extra wire a clamp's end of its own, on the side Two on sets", () => {
    const three = anatomy("push", 1, 66.4, 5.1, none, "field", false, said, false, { n: 3, twoOn: "panel" });
    expect(of(three.feats, "entry", "panel")).toHaveLength(2);
    expect(of(three.feats, "entry", "field")).toHaveLength(1);
    expect(of(anatomy("push", 1, 77.8, 5.1, none, "field", false, said, false, { n: 4 }).feats, "entry")).toHaveLength(4);
  });
  test("every jumper slot is a recess, about 7 mm deep in a push-in block (20:10)", () => {
    const a = anatomy("push", 2, 90, 5.1, none, "field", false, said);
    for (const s of of(a.feats, "channel")) expect(s.rim! - s.z).toBeCloseTo(7, 6);
  });
  test("a two-level push-in disconnect's lower level has yellow releases and slide, its upper orange (20:12)", () => {
    const bit: StripBit = { kind: "block", w: 5.1, h: 115, levels: 2, type: "disconnect", says: "", conn: "push", lv: [{ type: "disconnect", says: "" }, { type: "disconnect", says: "" }] };
    const cs = new Set(stripModel({ w: 5.1, h: 115, d: 45 }, [bit]).flatMap((s) => (s.t === "group" ? [] : [s.c])));
    expect(cs.has("#f2c431")).toBe(true);
    expect(cs.has("#e0792a")).toBe(true);
  });
});

describe("v0.9 E453: end brackets and end plates (21:13 to 22:27)", () => {
  test("a screw strip's bracket: the single-level screw block's profile, one screw to the rail in its middle down its well, its marker from tower to tower", () => {
    const b = bracketAnatomy("screw", SCREW_BRACKET_L, 8, "field", "X1");
    const heads = of(b.feats, "head");
    expect(heads).toHaveLength(1);
    expect((heads[0]!.y0 + heads[0]!.y1) / 2).toBeCloseTo(SCREW_BRACKET_L / 2, 6);
    expect(b.bd.wells?.length).toBe(1);
    const [m] = of(b.feats, "marker");
    expect(m).toMatchObject({ span: true, says: "X1" });
    expect(m!.y1 - m!.y0).toBeCloseTo(32.4, 6);
  });
  test("a push-in strip's: 58 long, a flat top 29.4 off the rail, five openings along it, no release slots; its marker to its small round hole", () => {
    expect(PUSH_BRACKET_L).toBe(58);
    const b = bracketAnatomy("push", PUSH_BRACKET_L, 8, "field", "X1");
    expect(top(profileOf(b.bd))).toBeCloseTo(29.4, 6);
    expect(of(b.feats, "hole")).toHaveLength(5);
    expect(of(b.feats, "release")).toHaveLength(0);
    expect(of(b.feats, "marker")[0]!.y1).toBeLessThan(of(b.feats, "hole").at(-1)!.y0);
  });
  test("an end plate takes its block's outline without its cutouts: no valley, slot or groove, its steps kept", () => {
    const bd = anatomy("screw", 1, 60, 5.1, none, "field", false, said).bd;
    const plate = plateProfile(bd);
    // Its outline's height at y: the highest of its edges over y.
    const zAt = (pts: [number, number][], y: number) => {
      let z = 0;
      pts.forEach(([ya, za], i) => {
        const [yb, zb] = pts[(i + 1) % pts.length]!;
        if (Math.abs(yb - ya) > 1e-9 && y >= Math.min(ya, yb) && y <= Math.max(ya, yb)) z = Math.max(z, za + ((y - ya) / (yb - ya)) * (zb - za));
      });
      return z;
    };
    // The valley's middle is filled level with its towers.
    expect(zAt(plate, 30)).toBeGreaterThan(bd.mid + 3);
  });
});

describe("v0.9 E453: KS-01's every block family on strips", () => {
  test("X30 to X33 on backplate C1's rail under PAN1: push-in and screw, one, two and three levels, three and four wires", () => {
    const names = placedStrips(ks).filter((q) => q.page.title === "Backplate C1").map((q) => q.rs.strip);
    expect(names).toEqual(["X30", "X31", "X32", "X33"]);
    const levels = (n: string) => stripBlocks(strip(ks, n).rs).map((b) => b.levels.map((l) => l.fn).join("/"));
    expect(levels("X31")).toContain("disconnect/feed/earth");
    expect(stripBlocks(strip(ks, "X31").rs).filter((b) => b.levels[0]!.conns).map((b) => b.levels[0]!.conns)).toEqual([3, 4, 3]);
    expect(levels("X33")).toEqual(["feed/feed", "disconnect/feed", "feed/feed", "fuse/feed", "disconnect/feed/earth", "feed"]);
    // Its last a screw block of four wires: a two-wire screw block's shape at its own length (the plan's §6).
    expect(stripBlocks(strip(ks, "X33").rs).at(-1)!.levels[0]!.conns).toBe(4);
    for (const n of ["X30", "X31", "X32", "X33"]) {
      const ps = strip(ks, n);
      expect(stripItem(ps).x + stripItem(ps).w).toBeLessThanOrEqual(ps.rail.x + ps.rail.w);
    }
  });
  test("drawn at 1:2 on a sheet of its own, the last, so no other sheet's number moves", () => {
    const built = buildKs01(null);
    const sheet = built.sheets.family;
    expect(sheet.number).toBe(43);
    const frame = (sheet.gaItems ?? []).find((x) => x.kind === "frame")!;
    expect(frame.zoom).toBe(0.5);
    expect(frameCaption(built.project, frame)).toBe("DETAIL K: EVERY BLOCK FAMILY, 1:2 (BACKPLATE C1)");
  });
  test("each in 3D and in the pack, a step a strip", () => {
    const pack = buildPack(ks);
    for (const n of ["X30", "X31", "X32", "X33"]) expect(pack.some((pg) => pg.strip?.name === n)).toBe(true);
    const m = panel3d(ks)!;
    for (const n of ["X30", "X31", "X32", "X33"]) expect(m.blocks.find((b) => b.id === stripItem(strip(ks, n)).id)).toBeTruthy();
  });
});
