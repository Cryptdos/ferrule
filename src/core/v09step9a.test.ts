import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildPack, drillsOf, fixingsCount, linesOf, marksOf, outlinesOf, piecesOf } from "./buildpack";
import { fixingsAlong, layoutRules } from "./ga";
import { FORMAT_VERSION } from "./model";
import { setLayoutRules } from "./ops";
import { parseProject } from "./validate";

const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

describe("v0.9 E10 (step 9a): the build pack by routine", () => {
  const { project: ks } = buildKs01(null);
  const pack = buildPack(ks);
  const { project: cp } = buildCp02(null);

  test("fixings along a rail or trunking: 20 in from each end, evenly between, no more than 200 apart; never fewer than two", () => {
    expect(fixingsAlong(330, 20, 200)).toEqual([20, 165, 310]);
    expect(fixingsAlong(150, 20, 200)).toEqual([20, 130]);
    expect(fixingsAlong(440, 20, 200)).toEqual([20, 220, 420]);
    expect(fixingsAlong(441, 20, 200).length).toBe(4);
    // Too short for the 20 mm: its two evenly spaced along it.
    expect(fixingsAlong(28, 20, 200)).toEqual([28 / 3, 56 / 3]);
  });

  test("the figures: 20 in, 200 apart to start, no pilot (v0.9 E242), the panel's, kept in the file", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(83);
    expect(layoutRules(ks)).toMatchObject({ fixInset: 20, fixSpacing: 200 });
    expect(layoutRules(ks)).not.toHaveProperty("pilot");
    const { project: p } = buildKs01(null);
    setLayoutRules(p, { fixInset: 25, fixSpacing: 150 });
    expect(parseProject(JSON.parse(JSON.stringify(p))).layoutRules).toMatchObject({ fixInset: 25, fixSpacing: 150 });
    expect(() => setLayoutRules(p, { fixSpacing: 0 })).toThrow(/more than 0/);
  });

  test("the order, the whole panel through: inventory, checklist, mark out, drill, cut out, rail and trunking, screwed down (v0.9 E251), the door, on the rails", () => {
    const ops = [...new Set(pack.map((p) => p.title.replace(" (continued)", "").replace(/^Drill .*/, "Drill").replace(/^(?:The|Inside the) .*: (label plates|what's fitted)$/, "The door").replace(/^On (rail|PAN).*/, "On the rails")))];
    expect(ops).toEqual(["What the marks mean", "Build inventory", "Checklist", "Mark out", "Drill", "Cut out", "Rail and trunking", "Screwed down", "The door", "Wall C1|C2, left face: what's fitted", "On the rails", "On TRAY: what stands on it"]);
    // Rail and trunking on the backplate first, then inside the door.
    const rt = pack.filter((p) => p.title === "Rail and trunking").map((p) => p.of);
    expect(rt.lastIndexOf("Backplate C2")).toBeLessThan(rt.indexOf("Door: inside"));
  });

  test("the build inventory: the cut list, the parts to fit, and how many fixings, a count only", () => {
    const inv = pack.filter((p) => p.title.startsWith("Build inventory"));
    // Its tables since v0.9 E106, as the checklist's.
    const table = (title: string) => inv.flatMap((p) => p.tables!).filter((x) => x.title === title).flatMap((x) => x.rows);
    expect(table("Cut to length").length).toBeGreaterThan(0);
    const fix = table("Fixings");
    expect(fix).toEqual(fixingsCount(ks).map((f) => [f.piece, f.what, String(f.count)]));
    expect(fix.find((r) => r[0] === "Backplate C2")![1]).toBe("Self-drilling screws, rail and trunking");
    expect(fix.find((r) => r[0] === "Door: inside")![1]).toBe("Welded studs, rail and trunking");
  });

  test("the checklist: every hole by size and piece, every cut-out, every part to fit; no tick boxes", () => {
    const tables = pack.filter((p) => p.tables).flatMap((p) => p.tables!);
    const holes = tables.filter((t) => t.title === "Holes").flatMap((t) => t.rows);
    expect(holes).toContainEqual(["Door", "Ø22.3", expect.any(String)]);
    expect(holes).toContainEqual(["Door", "92 × 92 cut-out", "1"]);
    // No pilots of the pack's (v0.9 E242).
    expect(holes.some((r) => r[1] === "Ø2")).toBe(false);
    expect(tables.filter((t) => t.title === "Parts to fit").flatMap((t) => t.rows).length).toBeGreaterThan(5);
  });

  test("mark out a page a piece: the backplate, the door, inside the door, a side with something on it", () => {
    // Each in passes since v0.9 E20: a page a pass.
    expect([...new Set(pack.filter((p) => p.title === "Mark out").map((p) => p.of.replace(/ \(pass \d+ of \d+\)$/, "")))]).toEqual(["Backplate C1", "Backplate C2", "Door", "Door: inside", "Left side", "Right side", "Top", "Bottom", "Wall C1|C2: left face"]);
    expect(piecesOf(ks).map((p) => p.kind)).toEqual(["plate", "plate", "door", "inside", "side", "side", "wall", "wall", "wall"]);
  });

  test("a door of two leaves is marked out a leaf at a time, each from its own top left", () => {
    const { project: p } = buildKs01(null);
    const door = p.pages.find((x) => x.surface && x.title === "Door")!;
    door.ga!.leaves = [{ w: 700, hinge: "left" }, { w: 200, hinge: "right" }];
    const pcs = piecesOf(p).filter((x) => x.page === door);
    expect(pcs.map((x) => x.name)).toEqual(["Door: Leaf 1", "Door: Leaf 2"]);
    expect(pcs[1]!.at(750, 30)).toEqual([50, 30]);
    // What's on leaf 2 is marked from its own corner (a label plate that runs across the joint, made one leaf: marked on the
    // leaf its middle is on, its holes as they fall).
    const marks2 = marksOf(p, pcs[1]!).filter((m) => !m.of?.startsWith("LP"));
    expect(marks2.length).toBeGreaterThan(0);
    expect(marks2.every((m) => m.x >= 0 && m.x <= 200)).toBe(true);
  });

  test("drill, a bit size at a time on each piece, those holes heavy; a rectangle isn't drilled", () => {
    const drills = pack.filter((p) => p.title.startsWith("Drill"));
    for (const p of drills) {
      const d = Number(p.title.slice("Drill Ø".length));
      const heavy = p.marks!.filter((m) => m.heavy);
      expect(heavy.length).toBe(p.rows[0]!.no);
      expect(heavy.every((m) => m.d === d && m.kind === "hole")).toBe(true);
    }
    const door = piecesOf(ks).find((x) => x.name === "Door")!;
    expect([...drillsOf(marksOf(ks, door)).values()].flat().some((m) => m.kind === "rect")).toBe(false);
  });

  test("the marks: screwed down by an outline, rail and trunking by a line (v0.9 E242); the isolator's shaft on the backplate", () => {
    const plate = piecesOf(ks).find((x) => x.name === "Backplate C2")!;
    const pm = marksOf(ks, plate);
    // Q10-16, DOOR ISOLATOR's body, screwed down and tied to its handle: its outline and its shaft's centre.
    expect(pm.filter((m) => m.of === "Q10-16").map((m) => m.kind)).toEqual(["shaft"]);
    const outs = outlinesOf(ks, plate).map((o) => o.what);
    expect(outs.filter((w) => /^(Q10-16|Earth bar)/.test(w))).toEqual(["Q10-16 · DOOR ISOLATOR", "Earth bar M6, 3 ways", "Earth bar M5, 2 ways"]);
    expect(linesOf(ks, plate).length).toBeGreaterThan(5);
    const inside = piecesOf(ks).find((x) => x.kind === "inside")!;
    const im = marksOf(ks, inside);
    expect(linesOf(ks, inside)).toHaveLength(2);
    // Every figure a whole millimetre.
    for (const m of [...pm, ...im]) expect([m.x, m.y].every((v) => Number.isInteger(v))).toBe(true);
  });

  test("CP-02's pack: its door marked out with every lamp's hole, its plate with a line for every rail and length of trunking", () => {
    const p = buildPack(cp);
    // Over as many pages as its passes take: each page's own marks together.
    const on = (of: string) => p.filter((x) => x.title === "Mark out" && (x.of === of || x.of.startsWith(`${of} (`))).flatMap((x) => x.marks!.filter((m) => !m.done));
    expect(on("Door").filter((m) => m.kind === "hole" && m.d === 22.3).length).toBeGreaterThan(40);
    const plate = cp.pages.find((x) => x.surface && x.ga?.view === "backplate")!;
    const runs = plate.gaItems!.filter((it) => it.kind === "rail" || it.kind === "trunking").length;
    expect(p.filter((x) => x.title === "Mark out" && x.of === "Backplate").flatMap((x) => x.lines!)).toHaveLength(runs);
  });

  test("the print: the inventory's fixings, the checklist's tables, a piece marked out from its datum", () => {
    const pp = src("web/components/PackPrint.svelte");
    expect(pp).toContain("{#if pg.tables}");
    expect(pp).toContain(">DATUM</text>");
  });
});
