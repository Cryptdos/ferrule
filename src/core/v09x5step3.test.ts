/** v0.9.x5 step 3: what fixes what (E166 a self-drilling screw, E167 in a backplate only, E168 drawn where it goes). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildPack, fixedWith, fixingsCount, marksOf, piecesOf, placeNumbers } from "./buildpack";
import { newProject } from "./model";
import { addGaItem, ensurePanel, setPanelSize } from "./ops";

const p = buildKs01(null).project;
const pages = buildPack(p);
const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const counted = (piece: string) => fixingsCount(p).filter((f) => f.piece === piece).map((f) => `${f.what}: ${f.count}`);

describe("v0.9 E166: a Ø2 pilot, then a self-drilling screw", () => {
  test("said with the count in the inventory, with no size, head or drive", () => {
    expect(counted("Backplate C2")).toEqual(["Self-drilling screws, rail and trunking: 22"]);
    expect(counted("Backplate C1")).toEqual(["Self-drilling screws, rail, trunking and pan assembly: 4"]);
    const said = pages.flatMap((q) => [...q.rows.map((r) => r.fixed ?? ""), ...(q.tables ?? []).flatMap((t) => t.rows.flat())]).filter((s) => /self-drilling/i.test(s));
    expect(said.length).toBeGreaterThan(5);
    for (const s of said) expect(s).not.toMatch(/Ø|\bM\d|pan head|hex|washer|\d\.\d/);
  });
  test("and in each step that uses them: the steps' counts come to the inventory's", () => {
    for (const pc of piecesOf(p)) {
      const rows = pages.filter((q) => (q.title === "Rail and trunking" || q.title === "Screwed down") && q.of === pc.name).flatMap((q) => q.rows);
      const n = rows.reduce((a, r) => a + Number(/^(\d+) × (self-drilling screw|welded stud|bolt or welded stud)$/.exec(r.fixed ?? "")?.[1] ?? 0), 0);
      expect(`${pc.name} ${n}`).toBe(`${pc.name} ${marksOf(p, pc).filter((m) => m.kind === "pilot" || m.kind === "stud").length}`);
    }
    // A part fixed through its own holes, which its device doesn't hold: what with, not how many.
    const bar = pages.filter((q) => q.title === "Screwed down" && q.of === "Backplate C2").flatMap((q) => q.rows).find((r) => r.what.startsWith("Earth bar"))!;
    expect(bar.fixed).toBe("self-drilling screws, through its own holes");
  });
});

describe("v0.9 E167: self-drilling screws in a backplate only", () => {
  test("a side, the top, the bottom, the door's inside and an internal wall get positions and corners, no pilot", () => {
    for (const pc of piecesOf(p)) {
      const marks = marksOf(p, pc);
      const n = (k: string) => marks.filter((m) => m.kind === k).length;
      if (pc.kind === "plate") expect(n("stud")).toBe(0);
      else expect(n("pilot")).toBe(0);
    }
    const left = piecesOf(p).find((x) => x.name === "Left side")!;
    // Its rail and its trunking, and since v0.9 E209 a door switch and a light screwed down there, and E226 a bracket, by their corners.
    expect(marksOf(p, left).filter((m) => /^(Rail|Trunking)/.test(m.of ?? "")).map((m) => m.kind).sort()).toEqual(["corner", "corner", "corner", "corner", "stud", "stud", "stud", "stud"]);
    expect(marksOf(p, left).filter((m) => !/^(Rail|Trunking)/.test(m.of ?? "")).map((m) => m.kind)).toEqual(Array(6).fill("corner"));
    expect([...new Set(pages.filter((q) => q.title === "Drill Ø2").map((q) => q.of.replace(/ \(.*/, "")))]).toEqual(["Backplate C1", "Backplate C2"]);
  });
  test("a welded stud on an outer side, top or bottom and inside the door; a bolt or a welded stud on an internal wall", () => {
    const of = (view: string) => fixedWith(p.pages.find((x) => x.surface && x.ga?.view === view)!).one;
    expect(["backplate", "side-left", "side-right", "top", "bottom", "door-back", "wall"].map(of)).toEqual(["self-drilling screw", "welded stud", "welded stud", "welded stud", "welded stud", "welded stud", "bolt or welded stud"]);
    expect(counted("Left side")).toEqual(["Welded studs, rail and trunking: 4"]);
    expect(counted("Door: inside")).toEqual(["Welded studs, rail and trunking: 4"]);
    expect(counted("Wall C1|C2: left face")).toEqual(["Bolts or welded studs, rail and trunking: 4"]);
  });
});

describe("v0.9 E168: the rail and trunking steps show their fixings", () => {
  test("each where its pilot or its stud is marked, on the piece being fitted", () => {
    for (const pc of piecesOf(p)) {
      const marked = marksOf(p, pc).filter((m) => m.kind === "pilot" || m.kind === "stud").map((m) => `${m.x} ${m.y}`);
      const drawn = pages.filter((q) => q.of === pc.name).flatMap((q) => q.items.flatMap((it) => (it.fixings ?? []).map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`)));
      expect(drawn.sort()).toEqual(marked.sort());
    }
  });
  test("an upright rail's down its length, counted on its line, and its number clear of them", () => {
    const q = newProject("t");
    ensurePanel(q);
    setPanelSize(q, { w: 600, h: 800, d: 250 });
    const plate = q.pages.find((x) => x.ga?.view === "backplate")!;
    addGaItem(q, plate.id, { kind: "rail", x: 100, y: 100, w: 35, h: 440, upright: true });
    const step = buildPack(q).find((x) => x.title === "Rail and trunking")!;
    expect(step.items[0]!.fixings).toEqual([[117.5, 120], [117.5, 320], [117.5, 520]]);
    expect(step.rows[0]!.fixed).toBe("3 × self-drilling screw");
    const print = src("web/components/PackPrint.svelte");
    expect(print).toContain("{#each it.fixings ?? [] as q, i (i)}");
    // Between the first two, over neither.
    const at = placeNumbers(step.items, 0.15, step.area!).get(step.items[0]!.id)!.at;
    expect(at).toEqual([117.5, 220]);
  });
});
