/** v0.9.x5 step 3: what fixes what (E166 a self-drilling screw, E167 in a backplate only, E168 drawn where it goes). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildPack, fixedWith, fixingsCount, linesOf, marksOf, outlinesOf, piecesOf } from "./buildpack";
import { newProject } from "./model";
import { addGaItem, ensurePanel, setPanelSize } from "./ops";

const p = buildKs01(null).project;
const pages = buildPack(p);
const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const counted = (piece: string) => fixingsCount(p).filter((f) => f.piece === piece).map((f) => `${f.one}, ${f.why}: ${f.count}`);

describe("v0.9 E166: a self-drilling screw (no pilot of the pack's since v0.9 E242)", () => {
  test("said with the count in the inventory, with no size, head or drive", () => {
    // 24 since v0.9 E341's trunking along its foot.
    expect(counted("Backplate C2")).toEqual(["self-drilling screw, rail and trunking: 24"]);
    // C1's pan assembly takes its own, to suit, not counted (v0.9 E242): its rail's and trunking's alone.
    expect(counted("Backplate C1")).toEqual(["self-drilling screw, rail and trunking: 19"]);
    const said = pages.flatMap((q) => [q.foot ?? "", ...q.rows.map((r) => r.fixed ?? ""), ...(q.inventory ?? []).flatMap((l) => (l.t === "got" ? l.what : []))]).filter((s) => /self-drilling/i.test(s));
    expect(said.length).toBeGreaterThan(2);
    for (const s of said) expect(s).not.toMatch(/Ø|\bM\d|pan head|hex|washer|\d\.\d/);
  });
  test("and in each step that uses them: the steps' counts come to the inventory's", () => {
    for (const pc of piecesOf(p)) {
      const rows = pages.filter((q) => q.title === "Rail and trunking" && q.of === pc.name).flatMap((q) => q.rows);
      const n = rows.reduce((a, r) => a + (r.screws ?? 0), 0);
      const all = fixingsCount(p).filter((f) => f.piece === pc.name).reduce((a, f) => a + f.count, 0);
      expect(`${pc.name} ${n}`).toBe(`${pc.name} ${all}`);
    }
    // A part fixed through its own holes, which its device doesn't hold: what with, not how many.
    const bar = pages.filter((q) => q.title === "Screwed down" && q.of === "Backplate C2").flatMap((q) => q.rows).find((r) => r.what.startsWith("Earth bar"))!;
    expect(bar.fixed).toBe("self-drilling screws, through its own holes");
  });
});

describe("v0.9 E167: self-drilling screws in a backplate only", () => {
  test("no surface has a pilot or a stud's place marked: a line each, and an outline for what's screwed down (v0.9 E242)", () => {
    // An oval cut-out's marks too (v0.9 E279), KS-01's cable pass by its end centres.
    for (const pc of piecesOf(p)) expect(marksOf(p, pc).filter((m) => !["hole", "shaft", "rect", "oval", "unset"].includes(m.kind))).toEqual([]);
    const left = piecesOf(p).find((x) => x.name === "Left side")!;
    // Its rail and its trunking, and since v0.9 E209 a door switch and a light screwed down there, and E226 a bracket, by their outlines.
    expect(linesOf(p, left).map((l) => l.what)).toEqual(["Trunking 40 mm wide", "DIN rail"]);
    expect(outlinesOf(p, left)).toHaveLength(3);
    expect(pages.filter((q) => q.title === "Drill Ø2")).toEqual([]);
  });
  test("a welded stud on an outer side, top or bottom and inside the door; a bolt or a welded stud on an internal wall", () => {
    const of = (view: string) => fixedWith(p.pages.find((x) => x.surface && x.ga?.view === view)!).one;
    expect(["backplate", "side-left", "side-right", "top", "bottom", "door-back", "wall"].map(of)).toEqual(["self-drilling screw", "welded stud", "welded stud", "welded stud", "welded stud", "welded stud", "bolt or welded stud"]);
    expect(counted("Left side")).toEqual(["welded stud, rail and trunking: 4"]);
    expect(counted("Door: inside")).toEqual(["welded stud, rail and trunking: 4"]);
    expect(counted("Wall C1|C2: left face")).toEqual(["bolt or welded stud, rail and trunking: 4"]);
  });
});

describe("v0.9 E168: a pan assembly's fixings on its step; a rail's and trunking's a count, not places (v0.9 E242)", () => {
  test("the pan assembly's four, on the piece being fitted and nowhere else", () => {
    const drawn = pages.flatMap((q) => q.items.flatMap((it) => (it.fixings ?? []).map(() => `${q.title} ${q.of}`)));
    expect([...new Set(drawn)]).toEqual(["Screwed down Backplate C1"]);
    expect(drawn).toHaveLength(4);
  });
  test("an upright rail's counted on its line, its line down its middle", () => {
    const q = newProject("t");
    ensurePanel(q);
    setPanelSize(q, { w: 600, h: 800, d: 250 });
    const plate = q.pages.find((x) => x.ga?.view === "backplate")!;
    addGaItem(q, plate.id, { kind: "rail", x: 100, y: 100, w: 35, h: 440, upright: true });
    const step = buildPack(q).find((x) => x.title === "Rail and trunking")!;
    expect([step.items[0]!.fixings, step.rows[0]!.screws, step.rows[0]!.what]).toEqual([undefined, 3, "DIN rail, upright"]);
    expect(step.foot).toStartWith("Self-drilling screws, through its own slots, spread about evenly.");
    const [line] = linesOf(q, piecesOf(q)[0]!);
    expect([line!.up, line!.at, line!.from, line!.to]).toEqual([true, 118, 100, 540]);
    expect(src("web/components/PackPrint.svelte")).toContain("{#each it.fixings ?? [] as q, i (i)}");
  });
});
