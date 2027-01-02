import { expect, test, describe } from "bun:test";
import { newProject, type Project } from "./model";
import { addAssembly, addGaItem, addProjectDevice, ensurePanel, setPanelSize } from "./ops";
import { buildPack } from "./buildpack";
import { goes } from "./packplace";
import { buttsUp, buttsWords, fitOrder, type Run } from "./fitorder";
import { cutPieces } from "./schedules";
import { panelPlates } from "./ga";
import { panSize, PAN_START } from "./pan";
import { pageKey, RUN_NO_R, runNumbers } from "./packpages";
import { buildKs01 } from "../bench/ks01";

const run = (id: string, x: number, y: number, w: number, h: number): Run => ({ id, x, y, w, h, up: h > w });
const ids = (rs: readonly Run[]) => rs.map((r) => r.id).join("");

/** The small panel the entry was found on, rebuilt: an 800 × 1000 one, its trunking round a pan assembly, four rails. */
function small(): Project {
  const p = newProject("Small panel");
  ensurePanel(p);
  setPanelSize(p, { w: 800, h: 1000, d: 300 });
  const c = panelPlates(p)[0]!;
  const tr = (x: number, y: number, w: number, h: number) => addGaItem(p, c.id, { kind: "trunking", x, y, w, h, ...(h > w ? { upright: true } : {}) });
  tr(20, 20, 710, 40);
  tr(20, 750, 710, 40);
  tr(20, 60, 40, 530);
  tr(450, 60, 40, 530);
  tr(60, 570, 390, 40);
  tr(500, 570, 230, 40);
  for (const [x, y, w] of [[505, 144, 230], [505, 334, 230], [30, 664, 690], [30, 844, 690]] as const) addGaItem(p, c.id, { kind: "rail", x, y, w, h: 35 });
  const d = addProjectDevice(p, { name: "Pan assembly, 8 way TP", maker: "", part: "", kind: "assembly", ...panSize(PAN_START), pan: PAN_START } as never);
  Object.assign(addAssembly(p, c.id, [255, 315])!, { x: 80, y: 80 });
  expect(d).toBeTruthy();
  return p;
}
const step = (p: Project, title: string) => buildPack(p).filter((q) => q.title === title && q.of.startsWith("Backplate"));

describe("v0.9 E242: rail and trunking in the order they butt up", () => {
  test("what a piece butts up to: another's side or end at one of its own ends", () => {
    // A row across the top, an upright under each end of it, a row between the uprights, and one by itself.
    const rs = [run("a", 60, 300, 400, 40), run("b", 20, 60, 40, 500), run("c", 460, 60, 40, 500), run("d", 20, 20, 480, 40), run("e", 600, 10, 200, 40)];
    expect(buttsUp(rs[1]!, rs)).toEqual([{ end: "top", id: "d" }]);
    expect(buttsUp(rs[0]!, rs).map((q) => q.end)).toEqual(["left", "right"]);
  });
  test("more than 1 mm off isn't butting up; an overlap of 1 mm or less isn't either", () => {
    const a = run("a", 0, 0, 200, 40);
    expect(buttsUp(run("b", 20, 41, 40, 100), [a])).toHaveLength(1);
    expect(buttsUp(run("b", 20, 42, 40, 100), [a])).toHaveLength(0);
    expect(buttsUp(run("b", 199, 40, 40, 100), [a])).toHaveLength(0);
  });
  test("what it butts up to, in words: where on it when it's one end, and no more when it's both", () => {
    const rs = [run("a", 0, 0, 200, 40), run("b", 0, 40, 40, 100), run("c", 160, 40, 40, 100), run("d", 40, 60, 120, 40)];
    const no = (id: string) => rs.findIndex((r) => r.id === id) + 1;
    expect(buttsWords(rs[1]!, rs, no)).toBe("1, at its top");
    expect(buttsWords(rs[3]!, rs, no)).toBe("2 and 3");
    expect(buttsWords(rs[0]!, [], no)).toBe("");
  });
});

describe("v0.9 E242: marked out by a centre line each", () => {
  test("the small panel: ten lines in fitting order, figures from the datum and the check from the other edge", () => {
    const p = small();
    const [mark] = step(p, "Mark out");
    expect(mark!.head).toBe("Mark out the backplate");
    expect(mark!.lines!.map((l) => [l.no, l.what, l.at, l.up, l.from, l.to])).toEqual([
      [1, "Trunking 40 wide, depth not set", 40, false, 20, 730],
      [2, "Trunking 40 wide, depth not set, upright", 40, true, 60, 590],
      [3, "Trunking 40 wide, depth not set", 590, false, 60, 450],
      [4, "Trunking 40 wide, depth not set, upright", 470, true, 60, 590],
      [5, "Trunking 40 wide, depth not set", 590, false, 500, 730],
      [6, "Trunking 40 wide, depth not set", 770, false, 20, 730],
      [7, "DIN rail", 162, false, 505, 735],
      [8, "DIN rail", 352, false, 505, 735],
      [9, "DIN rail", 682, false, 30, 720],
      [10, "DIN rail", 862, false, 30, 720],
    ]);
    // In the table a line by its centre, its ends edge to edge, and each from the opposite edge to check by (v0.9 E935).
    const ten = mark!.rows.filter((r) => /^(Trunking|DIN rail)/.test(r.group!));
    expect(ten.map((r) => [r.no, r.across, r.down])).toEqual([
      [1, "20 to 730 (20)", "40 (910)"],
      [2, "40 (710)", "60 to 590 (360)"],
      [3, "60 to 450 (300)", "590 (360)"],
      [4, "470 (280)", "60 to 590 (360)"],
      [5, "500 to 730 (20)", "590 (360)"],
      [6, "20 to 730 (20)", "770 (180)"],
      [7, "505 to 735 (15)", "162 (788)"],
      [8, "505 to 735 (15)", "352 (598)"],
      [9, "30 to 720 (30)", "682 (268)"],
      [10, "30 to 720 (30)", "862 (88)"],
    ]);
    // What's screwed down: an outline in one row, no hole of its own to drill.
    expect(mark!.outlines!.map((o) => [o.what, o.size, o.down, o.across])).toEqual([["PAN1 · Pan assembly, 8 way TP", "350 × 475", [80, 555], [80, 430]]]);
    expect(mark!.marks).toEqual([]);
    expect(buildPack(p).some((q) => q.of.startsWith("Backplate") && q.title.startsWith("Drill"))).toBe(false);
  });
  test("one step fits them all, in that order, with what each butts up to (how many fixings, no longer: v0.9 E342)", () => {
    const p = small();
    const steps = step(p, "Rail, trunking and what's screwed down");
    expect(steps).toHaveLength(1);
    expect(steps[0]!.head).toBe("Rail, trunking and what's screwed down on the backplate");
    expect(steps[0]!.fitRuns).toBe(true);
    const runs = steps[0]!.rows.filter((r) => /^(Trunking|DIN rail)/.test(r.group!));
    expect(runs.map((r) => [r.no, r.size, r.butts ?? ""])).toEqual([
      [1, "710 mm", ""],
      [2, "530 mm", "1, at its top"],
      [3, "390 mm", "2, at its left"],
      [4, "530 mm", "1, at its top"],
      [5, "230 mm", ""],
      [6, "710 mm", ""],
      [7, "230 mm", ""],
      [8, "230 mm", ""],
      [9, "690 mm", ""],
      [10, "690 mm", ""],
    ]);
    // The cut list's numbers are the same ones.
    expect(cutPieces(p).map((c) => [c.no, c.length])).toEqual(runs.map((r) => [r.no!, Number(r.size!.split(" ")[0])]));
  });
  test("its key: only what's on the page", () => {
    const p = small();
    expect(pageKey(step(p, "Mark out")[0]!).marks).toEqual(["line", "corner", "edges"]);
    expect(pageKey(step(p, "Rail, trunking and what's screwed down")[0]!).marks).toContain("trunking");
  });
  test("more than a page takes, it goes on over the page, trunking before rail, the numbers running on", () => {
    const p = newProject("Long");
    ensurePanel(p);
    setPanelSize(p, { w: 1000, h: 2000, d: 300 });
    const c = panelPlates(p)[0]!;
    for (let i = 0; i < 15; i++) addGaItem(p, c.id, { kind: "trunking", x: 20, y: 20 + i * 125, w: 800, h: 40 });
    for (let i = 0; i < 14; i++) addGaItem(p, c.id, { kind: "rail", x: 20, y: 85 + i * 125, w: 800, h: 35 });
    const steps = buildPack(p).filter((q) => q.title.startsWith("Rail and trunking"));
    expect(steps.map((q) => q.rows.length)).toEqual([23, 6]);
    expect(steps.flatMap((q) => q.rows.map((r) => r.no!))).toEqual(Array.from({ length: 29 }, (_, i) => i + 1));
    expect(steps[0]!.rows.slice(0, 15).every((r) => r.group === "Trunking")).toBe(true);
    const marks = buildPack(p).filter((q) => q.title.startsWith("Mark out"));
    expect(marks.flatMap((q) => q.lines!)).toHaveLength(29);
    for (const q of [...steps, ...marks]) expect([q.title, goes(q)]).toEqual([q.title, true]);
  });
  test("no pilot holes in the rules of thumb", () => {
    const p = small();
    expect(JSON.stringify(p.layoutRules ?? {})).not.toContain("pilot");
  });
});

test("v0.9 E242: no number lies on another; one too short for it has it off its side, with a leader", () => {
  const box = (x: number, y: number, w: number, h: number) => ({ x, y, w, h });
  const runs = [box(10, 100, 28, 35), box(45, 100, 20, 35), box(72, 100, 15, 35), box(94, 100, 8, 35), box(120, 100, 100, 35)].map((b, i) => ({ no: i + 1, up: false, box: b }));
  const k = 0.17;
  const at = [...runNumbers(runs, k).entries()].sort((a, b) => a[0] - b[0]).map(([, q]) => q);
  expect(at.map((q) => !!q.to)).toEqual([true, true, true, true, false]);
  for (const [i, a] of at.entries()) for (const b of at.slice(i + 1)) expect(Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) * k).toBeGreaterThan(2 * RUN_NO_R);
});

describe("v0.9 E242: KS-01", () => {
  const p = buildKs01(null).project;
  const pack = buildPack(p);
  test("its walls' and compartments' rail and trunking are marked out and fitted once each", () => {
    // Earth bars are cut too, and are screwed down by an outline.
    const cut = cutPieces(p).filter((c) => !c.section.startsWith("Earth bar")).length;
    expect(pack.filter((q) => q.lines).flatMap((q) => q.lines!)).toHaveLength(cut);
    expect(pack.filter((q) => q.fitRuns).flatMap((q) => q.rows.filter((r) => /^(Trunking|DIN rail)/.test(r.group!)))).toHaveLength(cut);
  });
  test("a piece butts up only to one numbered before it, or to one of a ring with it", () => {
    for (const q of pack.filter((q) => q.rows.some((r) => r.butts)))
      for (const r of q.rows) for (const n of (r.butts ?? "").match(/\d+/g) ?? []) expect(Number(n)).toBeLessThan(r.no!);
  });
});
