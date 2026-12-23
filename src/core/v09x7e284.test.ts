/** v0.9.x7 PR 6: covers over a pan assembly's unused ways (v0.9 E284). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { panelPlates } from "./ga";
import { inventory } from "./inventory";
import { newProject, type Project } from "./model";
import { addAssembly, addElement, addPage, addProjectDevice, addSupply, addSwitchedLine, conductorsOf, connect, ensurePanel, setPanIncomer, setPanWay, setPanelSize } from "./ops";
import { PAN_START, WAY_COVER, panFreePoles, panOf, panParts, panSize, wayCoverBox } from "./pan";
import { panModel, PAN_COLOURS } from "./partmodels";
import { TONE } from "./models3d";
import { panel3d } from "./panel3d";

/** The entry's case: a pan of 8 ways with five breakers given ways, one a line and two three-pole. */
function board() {
  const p: Project = newProject("t");
  ensurePanel(p);
  setPanelSize(p, { w: 900, h: 1100, d: 300 });
  const sheet = addPage(p, "Board");
  const s = addSupply(p, { name: "Mains", voltage: 400, system: "3ph-n", conductors: [{ name: "L1" }, { name: "L2" }, { name: "L3" }, { name: "N" }] });
  const own = conductorsOf(p, s.id);
  const pan = own.map((d) => addSwitchedLine(p, d.id, { name: `PAN_${d.name}` }));
  const mains = own.map((d, i) => addElement(p, sheet.id, "rail", [4, 1 + 2 * i], { params: { dist: d.id, length: 130 } }));
  const rails = pan.map((d, i) => addElement(p, sheet.id, "rail", [4, 12 + 3 * i], { params: { dist: d.id, length: 130 } }));
  const sw = addElement(p, sheet.id, "isolator", [8, 7], { params: { poles: 4 } });
  mains.forEach((r, i) => connect(p, sheet.id, [r.id, String(10 + i)], [sw.id, String(2 * i + 1)]));
  rails.forEach((r, i) => connect(p, sheet.id, [sw.id, String(2 * i + 2)], [r.id, String(6 + i)]));
  addProjectDevice(p, { name: "Pan", maker: "", part: "", kind: "assembly", ...panSize(PAN_START), pan: PAN_START });
  const c1 = panelPlates(p)[0]!;
  const asm = addAssembly(p, c1.id, [400, 400]);
  setPanIncomer(p, sw.id, asm.id);
  let x = 20;
  const breaker = (on: number[]) => {
    const el = addElement(p, sheet.id, "isolator", [(x += 12), 40], { params: { function: "breaker", poles: on.length } });
    on.forEach((r, i) => connect(p, sheet.id, [rails[r]!.id, String(x + 3 * i - 4)], [el.id, String(2 * i + 1)]));
    return el;
  };
  const five = [breaker([0]), breaker([1]), breaker([2]), breaker([0, 1, 2]), breaker([0, 1, 2])];
  for (const [el, way, line] of [[five[0]!, 1, 0], [five[1]!, 1, 1], [five[2]!, 3, 2], [five[3]!, 2, 0], [five[4]!, 6, 0]] as const) setPanWay(p, el.id, `${asm.id}:${way}:${line}`);
  return { p, asm, five };
}

describe("v0.9 E284: covers over a pan assembly's unused ways", () => {
  test("each pole with nothing given it has one, and they come and go as breakers are given ways", () => {
    const { p, asm, five } = board();
    const free = () => panFreePoles(p, asm).map((q) => `${q.way}:${q.line}`);
    // 24 poles, 1 + 1 + 1 + 3 + 3 of them taken.
    expect(free()).toHaveLength(15);
    expect(free()).toContain("1:2");
    expect(free()).not.toContain("3:2");
    setPanWay(p, five[2]!.id, null);
    expect(free()).toHaveLength(16);
    expect(free()).toContain("3:2");
    setPanWay(p, five[2]!.id, `${asm.id}:1:2`);
    expect(free()).not.toContain("1:2");
    expect(free()).toHaveLength(15);
  });
  test("in 3D each is yellow with the danger triangle on its face, over its pole's busbar finger", () => {
    const { p, asm } = board();
    const spec = panOf(p, asm);
    const pp = panParts(spec, asm.w, asm.h);
    const free = panFreePoles(p, asm);
    const m = panModel({ w: asm.w, h: asm.h, d: 105 }, spec, pp, PAN_COLOURS, free);
    const yellow = m.filter((x) => x.t === "box" && x.c === TONE.yellow);
    // The earth bars screwed straight down since v0.9 E371: no yellow feet.
    expect(yellow.length).toBe(free.length);
    const marks = m.filter((x) => x.t === "paths");
    // And an earth disc's mark by each earth bar's foot (v0.9 E371).
    expect(marks).toHaveLength(free.length + spec.eBars);
    const b = wayCoverBox(pp, free[0]!);
    expect([b.w, free[0]!.side === "left" ? b.x + b.w : b.x]).toEqual([WAY_COVER, free[0]!.side === "left" ? pp.cover.x : pp.cover.x + pp.cover.w]);
    // On the panel's own 3D view, with what's given its way.
    const v = panel3d(p)!;
    const pan = v.blocks.find((x) => x.id === asm.id)!;
    expect(pan.model!.filter((x) => x.t === "paths")).toHaveLength(17);
  });
  test("on a layout each is an outline with its triangle, not filled", () => {
    const g = readFileSync("src/web/components/GaLayer.svelte", "utf8");
    expect(g).toContain("{#each panFreePoles(project, it) as q (`${q.way}:${q.line}`)}");
    expect(g).toMatch(/\.waycover \{\s*fill: none;/);
    expect(g).toContain('symbolPaths("electricity")');
  });
  test("on the build inventory: Way cover, one a pole left uncovered; KS-01's thirteen", () => {
    const { p } = board();
    expect(inventory(p).parts.find((x) => x.what === "Way cover")).toMatchObject({ n: "15", tags: "PAN1" });
    const ks = buildKs01(null).project;
    expect(panFreePoles(ks, ks.pages.flatMap((pg) => pg.gaItems ?? []).find((it) => it.kind === "assembly")!)).toHaveLength(13);
    expect(inventory(ks).parts.find((x) => x.what === "Way cover")).toMatchObject({ n: "13", tags: "PAN1" });
  });
});

describe("v0.9 E284, ruled 22 Dec 2026: the way covers on the bill of materials", () => {
  test("one a pole left uncovered, the pan's tag by it; the inventory's line from it, once", async () => {
    const { buildKs01 } = await import("../bench/ks01");
    const { billOfMaterials } = await import("./schedules");
    const { inventory } = await import("./inventory");
    const { project } = buildKs01(null);
    const row = billOfMaterials(project).find((r) => r.item === "Way cover")!;
    expect([row.quantity, row.tags]).toEqual([13, "PAN1"]);
    expect(inventory(project).parts.filter((p) => p.what === "Way cover").map((p) => p.n)).toEqual(["13"]);
  });
});
