/** v0.9.x5 step 3: what fixes what (E166 a self-drilling screw, E167 in a backplate only, E168 drawn where it goes; all of them fixings, uncounted, since v0.9 E342). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildPack, FIXING, fixingsCount, linesOf, marksOf, outlinesOf, piecesOf } from "./buildpack";
import { newProject } from "./model";
import { addGaItem, ensurePanel, setPanelSize } from "./ops";

const p = buildKs01(null).project;
const pages = buildPack(p);
const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const counted = (piece: string) => fixingsCount(p).filter((f) => f.piece === piece).map((f) => `${f.one}, ${f.why}: ${f.count}`);

describe("v0.9 E166: what holds a rail, a fixing since v0.9 E342 (no pilot of the pack's since v0.9 E242)", () => {
  test("said with no type, size, head or drive, and not counted (v0.9 E342: a count a surface before)", () => {
    for (const pc of piecesOf(p)) expect(counted(pc.name)).toEqual([]);
    expect([...new Set(fixingsCount(p).map((f) => f.piece))]).toEqual(["Label plates"]);
    const said = pages.flatMap((q) => [...(q.notes ?? []), ...q.rows.map((r) => r.fixed ?? ""), ...(q.inventory ?? []).flatMap((l) => (l.t === "got" ? l.what.map((w) => w.map((x) => x.text).join("")) : []))]).filter((s) => /^fixings?\b(?! to suit)/i.test(s));
    expect(said.length).toBeGreaterThan(2);
    for (const s of said) expect(s).not.toMatch(/Ø|\bM\d|pan head|hex|washer|\d\.\d|screw|stud|bolt/i);
  });
  test("and none on each step that fits them: a row a piece, what it butts up to, and no count", () => {
    const steps = pages.filter((q) => q.title.startsWith("Rail and trunking"));
    expect(steps.length).toBeGreaterThan(2);
    for (const q of steps) {
      expect(q.fitRuns).toBe(true);
      for (const r of q.rows) expect(Object.keys(r).sort()).toEqual(["across", "down", "group", "id", "no", "size", "what", ...(r.butts ? ["butts"] : [])].sort());
    }
    // Its table has no column for them.
    expect(src("web/components/PackPrint.svelte")).not.toMatch(/"Screws"|r\.screws/);
    // A part fixed through its own holes, which its device doesn't hold: what with, not how many.
    const bar = pages.filter((q) => q.title === "Screwed down" && q.of === "Backplate C2").flatMap((q) => q.rows).find((r) => r.what.startsWith("Earth bar"))!;
    expect(bar.fixed).toBe("fixings, through its own holes");
  });
});

describe("v0.9 E167: self-drilling screws in a backplate only (all fixings since v0.9 E342)", () => {
  test("no surface has a pilot or a stud's place marked: a line each, and an outline for what's screwed down (v0.9 E242)", () => {
    // An oval cut-out's marks too (v0.9 E279), KS-01's cable pass by its end centres.
    for (const pc of piecesOf(p)) expect(marksOf(p, pc).filter((m) => !["hole", "shaft", "rect", "oval", "unset"].includes(m.kind))).toEqual([]);
    const left = piecesOf(p).find((x) => x.name === "Left side")!;
    // Its rail and its trunking, and since v0.9 E209 a door switch and a light screwed down there, and E226 a bracket, by their outlines.
    expect(linesOf(p, left).map((l) => l.what)).toEqual(["Trunking 40 wide, depth not set", "DIN rail"]);
    expect(outlinesOf(p, left)).toHaveLength(3);
    expect(pages.filter((q) => q.holes?.some((g) => g.what.startsWith("Ø2:")))).toEqual([]);
  });
  test("a fixing on every surface, an outer side, the top, the bottom, inside the door and an internal wall alike (v0.9 E342)", () => {
    expect(FIXING).toEqual({ one: "fixing", many: "fixings" });
    // Every page that fits a rail or trunking says the same at its foot, the backplate's too.
    expect([...new Set(pages.filter((q) => q.fitRuns).flatMap((q) => q.notes!.map((n) => n.replace("Rail and trunking: fixings", "Fixings"))))]).toEqual(["Fixings, through its own slots. Slots off centre or none: mark the middle of the piece at each end, and line those up."]);
    // No fixing's named by its type anywhere in the pack, a frame's own included.
    const all = JSON.stringify(pages);
    expect(all).not.toMatch(/self-drilling|welded stud|bolts? or|screws or nuts/i);
  });
});

describe("v0.9 E168: a pan assembly's fixings on its step; a rail's and trunking's a count, not places (v0.9 E242)", () => {
  test("the pan assembly's four, on the piece being fitted and nowhere else", () => {
    const drawn = pages.flatMap((q) => q.items.flatMap((it) => (it.fixings ?? []).map(() => `${q.title} ${q.of}`)));
    expect([...new Set(drawn)]).toEqual(["Rail, trunking and what's screwed down Backplate C1"]);
    expect(drawn).toHaveLength(4);
  });
  test("an upright rail's counted on its line, its line down its middle", () => {
    const q = newProject("t");
    ensurePanel(q);
    setPanelSize(q, { w: 600, h: 800, d: 250 });
    const plate = q.pages.find((x) => x.ga?.view === "backplate")!;
    addGaItem(q, plate.id, { kind: "rail", x: 100, y: 100, w: 35, h: 440, upright: true });
    const step = buildPack(q).find((x) => x.title === "Rail and trunking")!;
    expect([step.items[0]!.fixings, step.rows[0]!.group, step.rows[0]!.what]).toEqual([undefined, "DIN rail", "upright, 440 mm long"]);
    expect(step.notes![0]).toStartWith("Fixings, through its own slots. Slots off centre");
    const [line] = linesOf(q, piecesOf(q)[0]!);
    expect([line!.up, line!.at, line!.from, line!.to]).toEqual([true, 118, 100, 540]);
    expect(src("web/components/PackPiece.svelte")).toContain("{#each it.fixings ?? [] as q, i (i)}");
  });
});
