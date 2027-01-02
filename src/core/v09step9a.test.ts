import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildPack, drillsOf, fixingsCount, linesOf, marksOf, outlinesOf, piecesOf } from "./buildpack";
import { inventory } from "./inventory";
import { layoutRules } from "./ga";
import { FORMAT_VERSION } from "./model";
import { setLayoutRules } from "./ops";
import { parseProject } from "./validate";

const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

describe("v0.9 E10 (step 9a): the build pack by routine", () => {
  const { project: ks } = buildKs01(null);
  const pack = buildPack(ks);
  const { project: cp } = buildCp02(null);

  test("no rail's or trunking's fixings counted, so no figures to count them by (v0.9 E342: 20 in and 200 apart, before); no pilot (v0.9 E242)", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(122);
    expect(layoutRules(ks)).not.toHaveProperty("fixInset");
    expect(layoutRules(ks)).not.toHaveProperty("fixSpacing");
    expect(layoutRules(ks)).not.toHaveProperty("pilot");
    // A file that had them is read without them.
    const old = JSON.parse(JSON.stringify(ks));
    old.layoutRules = { fixInset: 25, fixSpacing: 150, trunkingRoom: 30 };
    expect(parseProject(old).layoutRules).toEqual({ trunkingRoom: 30 });
    expect(() => setLayoutRules(buildKs01(null).project, { doorThickness: 0 })).toThrow(/more than 0/);
    expect(src("web/components/PanelWindow.svelte")).not.toMatch(/Fixing inset|Fixing spacing/);
  });

  test("the order, the whole panel through: inventory, mark out, drill, cut out, rail and trunking, screwed down (v0.9 E251, E949), the door, on the rails", () => {
    const ops = [...new Set(pack.map((p) => p.title.replace(" (continued)", "").replace(/^On (rail|PAN).*/, "On the rails")))];
    expect(ops).toEqual(["Legend", "Build inventory", "Mark out", "Drill and cut", "Rail, trunking and what's screwed down", "Rail and trunking", "Screwed down", "Fit", "On the rails", "On SH1: what stands on it", "Put together", "Finish and sign off"]);
    // Rail and trunking on the backplate first, then inside the door.
    const rt = pack.filter((p) => p.fitRuns).map((p) => p.of);
    expect(rt.lastIndexOf("Backplate C2")).toBeLessThan(rt.indexOf("Door: inside"));
  });

  test("the build inventory: the cut list, the parts to fit, and how many fixings, a count only", () => {
    const inv = inventory(ks);
    expect(inv.cut.length).toBeGreaterThan(0);
    // One line a kind, over every surface that takes it (v0.9 E235).
    expect(inv.fixings.filter((f) => !f.what.startsWith("device label")).map((f) => Number(f.n)).reduce((a, n) => a + n, 0)).toBe(fixingsCount(ks).reduce((a, f) => a + f.count, 0));
    // No line for the rail and trunking since v0.9 E342: their fixings aren't counted, and none is named by its type.
    expect(inv.fixings.map((f) => f.what)).toEqual(["push rivet for a Ø3.2 hole", "fixing to suit a Ø4 hole", "device label, 1 each", "device label, 2 each"]); // One a device since v0.9 E345, or two (v0.9 E950).
  });

  test("mark out a page a piece: the backplate, the door, inside the door, a side with something on it", () => {
    // Each in passes since v0.9 E20: a page a pass.
    // The wall's right face since v0.9 E479, its two rails for X14 and X20.
    expect([...new Set(pack.filter((p) => p.title === "Mark out").map((p) => p.of.replace(/ \(pass \d+ of \d+\)$/, "")))]).toEqual(["Backplate C1", "Backplate C2", "Door", "Door: inside", "Left side", "Right side", "Top", "Bottom", "Wall C1|C2: left face", "Wall C1|C2: right face"]);
    expect(piecesOf(ks).map((p) => p.kind)).toEqual(["plate", "plate", "door", "inside", "side", "side", "wall", "wall", "wall", "wall"]);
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

  test("drilled, a bit size at a time on each piece, on one page (v0.9 E906); a rectangle isn't drilled", () => {
    for (const p of pack.filter((q) => q.holes)) for (const g of p.holes!) {
      const d = Number(/^Ø([\d.]+)/.exec(g.what)![1]);
      for (const letter of g.each.flatMap((e) => e.letters)) expect(p.marks!.find((m) => m.letter === letter)).toMatchObject({ kind: "hole", d, heavy: true });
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
    // An M4 bar's too since v0.9 E343.
    // The bars first, by the numbers they have on the cut list, then the rest on from them (v0.9 E937).
    expect(outs.filter((w) => /^(Q10-16|Earth bar)/.test(w))).toEqual(["Earth bar M6, 3 ways", "Earth bar M5, 2 ways", "Earth bar M4, 2 ways", "Q10-16 · Isolator 2P 20 A"]);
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

  test("the print: the inventory, a piece marked out from its datum", () => {
    const pp = src("web/components/PackPrint.svelte");
    expect(pp).toContain("{#if pg.inventory}");
    expect(src("web/components/PackPiece.svelte")).toContain(">DATUM</text>");
  });
});
