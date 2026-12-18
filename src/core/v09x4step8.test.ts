/** v0.9.x4 step 8: jumpers (E102, E104, E105, E141, E144, E152). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { checkProject, jumperChecks, supplyJoinChecks } from "./checks";
import { joinGroups, refreshConductors } from "./conductors";
import { flowOnPage } from "./flow";
import { deviceCategory } from "./ga";
import { jumperMarks, jumperProblem, suggestJumpers } from "./jumpers";
import { colourRuns } from "./legcolours";
import { newProject, type Element, type Project } from "./model";
import { addElement, addJumper, addProjectDevice, connect, removeJumper, setDevices, setStripSetup } from "./ops";
import * as sim from "./sim";
import { controlBusbars } from "./testing";

const read = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const condOf = (p: Project, id: string) => p.conductors.filter((c) => c.terminals.some(([e]) => e === id)).map((c) => c.id);

/** A strip of terminals across a sheet, each with a wire of its own off its top where `wired`. */
function strip(n: number, opts: { fn?: string; wired?: boolean } = {}): { p: Project; pg: string; t: Element[] } {
  const p = newProject("x");
  const pg = p.pages[0]!.id;
  const t = Array.from({ length: n }, (_, i) => addElement(p, pg, "terminal", [20 + 6 * i, 40], { params: { strip: "X1", ...(opts.fn ? { function: opts.fn } : {}) } }));
  if (opts.wired) t.forEach((e, i) => connect(p, pg, [e.id, "2"], [addElement(p, pg, "lamp", [20 + 6 * i, 52]).id, "+V"]));
  return { p, pg, t };
}

describe("E152: a jumper is the connection", () => {
  test("over neighbours on conductors of their own, or on none: they're one conductor; taken off, they're apart again", () => {
    const { p, t } = strip(4, { wired: true });
    expect(new Set(t.flatMap((e) => condOf(p, e.id))).size).toBe(4);
    const j = addJumper(p, t.map((e) => e.id));
    expect(new Set(t.flatMap((e) => condOf(p, e.id))).size).toBe(1);
    removeJumper(p, j.id);
    expect(new Set(t.flatMap((e) => condOf(p, e.id))).size).toBe(4);
    const bare = strip(2);
    expect("problem" in jumperProblem(bare.p, bare.t.map((e) => e.id))).toBe(false);
    addJumper(bare.p, bare.t.map((e) => e.id));
    expect(condOf(bare.p, bare.t[0]!.id)).toEqual(condOf(bare.p, bare.t[1]!.id));
  });

  test("offered only where neighbours are on one conductor already", () => {
    const { p, pg, t } = strip(4, { wired: true });
    expect(suggestJumpers(p, "X1")).toEqual([]);
    connect(p, pg, [t[1]!.id, "1"], [t[2]!.id, "1"]);
    refreshConductors(p);
    expect(suggestJumpers(p, "X1")).toEqual([[t[1]!.id, t[2]!.id]]);
  });

  test("Simulate: a feed into the first lights what the others feed, and current is drawn round through the jumper", () => {
    const p = newProject("x");
    const pg = p.pages[0]!;
    const { cct, ov } = controlBusbars(p, pg.id);
    const t = [60, 72, 84].map((x) => addElement(p, pg.id, "terminal", [x, 30], { params: { strip: "X1" } }));
    const w = (a: [string, string], b: [string, string]) => connect(p, pg.id, a, b).id;
    const feed = w([cct.id, "60"], [t[0]!.id, "1"]);
    const lamps = [1, 2].map((i) => addElement(p, pg.id, "lamp", [60 + 12 * i, 44]));
    const on = lamps.map((l, i) => [w([t[i + 1]!.id, "2"], [l.id, "+V"]), w([l.id, "-V"], [ov.id, String(72 + 12 * i)])]);
    const lit = () => {
      const c = sim.compile(p);
      return flowOnPage(pg, c, sim.settle(c, sim.initialState(c)));
    };
    expect(lit().size).toBe(0);
    addJumper(p, t.map((e) => e.id));
    const f = lit();
    for (const id of [feed, ...on.flat()]) expect(f.has(id)).toBe(true);
    // Only wires on the sheet: the jumper itself isn't one.
    expect([...f.keys()].every((k) => pg.segments.some((s) => s.id === k))).toBe(true);
  });

  test("over fused terminals it's on their panel side: each fuse still parts its own load from the feed", () => {
    const { p, t } = strip(3, { fn: "fuse", wired: true });
    addJumper(p, t.map((e) => e.id));
    const { groups, jumpers } = joinGroups(p, (el) => el.symbol === "terminal");
    const at = (id: string, side: string) => groups.findIndex((g) => g.includes(`${id}\u0000${side}`));
    expect(new Set(t.map((e) => at(e.id, "1"))).size).toBe(1);
    expect(new Set(t.map((e) => at(e.id, "2"))).size).toBe(3);
    expect([...jumpers.values()][0]!.map((r) => r[1])).toEqual(["1", "1", "1"]);
  });

  test("a leg's colour carries along it", () => {
    const { p, t } = strip(2, { wired: true });
    const seg = p.pages[0]!.segments;
    seg.forEach((s) => ((s.colour = "Rd"), (s.colourSet = true)));
    const colour = (i: number) => seg[i]!.colour;
    const run = () => new Set(seg.map((s) => colourRuns(p).get(s.id)?.run)).size;
    expect(run()).toBe(2);
    const j = addJumper(p, t.map((e) => e.id));
    expect(run()).toBe(1);
    removeJumper(p, j.id);
    // An *Auto* leg on one of them takes the other's through it, and loses it with the jumper off.
    delete seg[1]!.colour;
    delete seg[1]!.colourSet;
    const k = addJumper(p, t.map((e) => e.id));
    expect(colour(1)).toBe("Rd");
    removeJumper(p, k.id);
    expect(colour(1)).toBeUndefined();
    expect(colour(0)).toBe("Rd");
  });

  test("Check: one that joins two supplies is an error on the jumper (CK-120), said once", () => {
    const { project: p } = buildKs01(null);
    const pg = p.pages.find((x) => x.title === "Fields, a second sheet")!;
    const rail0 = pg.elements.find((e) => e.symbol === "rail" && e.pos[1] > 40)!;
    const t = [100, 104].map((x) => addElement(p, pg.id, "terminal", [x, 24], { params: { strip: "X9" } }));
    const rail24 = pg.elements.find((e) => e.symbol === "rail" && e.pos[1] < 40)!;
    connect(p, pg.id, [rail24.id, "49"], [t[0]!.id, "1"]);
    connect(p, pg.id, [rail0.id, "52"], [t[1]!.id, "2"]);
    const before = supplyJoinChecks(p).length;
    expect(jumperChecks(p)).toEqual([]);
    addJumper(p, t.map((e) => e.id));
    const f = jumperChecks(p);
    expect(f).toHaveLength(1);
    expect(f[0]!.level).toBe("error");
    expect(f[0]!.message).toMatch(/^Jumper, 2 way .*it joins two supplies, a short: .* is joined to /);
    expect(supplyJoinChecks(p)).toHaveLength(before);
  });

  test("KS-01's case: X6's jumper the only link, one wire across it, and nothing for Check to say of it", () => {
    const { project: p } = buildKs01(null);
    const pg = p.pages.find((x) => x.title === "Fields, a second sheet")!;
    // Its first four; its last two are E103's block.
    const x6 = pg.elements.filter((e) => e.params.strip === "X6").slice(0, 4);
    expect(new Set(x6.flatMap((e) => condOf(p, e.id))).size).toBe(1);
    expect(pg.segments.some((s) => x6.some((e) => e.id === s.from[0]) && x6.some((e) => e.id === s.to[0]))).toBe(false);
    expect(checkProject(p).filter((f) => f.ids.some((id) => x6.some((e) => e.id === id)) && f.level !== "info")).toEqual([]);
  });
});

describe("E102: level to level; none offered on earths or across an end plate", () => {
  /** Six terminals on three double-level blocks, every one on one conductor. */
  function levels(): { p: Project; t: Element[] } {
    const { p, pg, t } = strip(6);
    for (let i = 1; i < 6; i++) connect(p, pg, [t[i - 1]!.id, "1"], [t[i]!.id, "1"]);
    const d = addProjectDevice(p, { name: "Double", maker: "", part: "", kind: "terminal", w: 5, h: 70, d: 45, levels: 2 });
    setDevices(p, t.map((e) => `el:${e.id}`), d.id);
    refreshConductors(p);
    return { p, t };
  }
  test("upper with upper, lower with lower, offered and placed; across levels refused", () => {
    const { p, t } = levels();
    const id = (...k: number[]) => k.map((i) => t[i]!.id);
    expect(suggestJumpers(p, "X1")).toEqual([id(0, 2, 4), id(1, 3, 5)]);
    expect(jumperProblem(p, id(0, 1))).toEqual({ problem: expect.stringContaining("different levels") });
    expect(() => addJumper(p, id(0, 4))).toThrow(/next to each other/);
    expect(addJumper(p, id(4, 2, 0)).terminals).toEqual(id(0, 2, 4));
    expect(addJumper(p, id(1, 3)).terminals).toEqual(id(1, 3));
  });
  test("none on an earth terminal, and none across an end plate", () => {
    const { p, pg, t } = strip(4);
    for (let i = 1; i < 4; i++) connect(p, pg, [t[i - 1]!.id, "1"], [t[i]!.id, "1"]);
    refreshConductors(p);
    expect(suggestJumpers(p, "X1")).toEqual([t.map((e) => e.id)]);
    const d = addProjectDevice(p, { name: "Feed", maker: "", part: "", kind: "terminal", w: 5, h: 60, d: 45 });
    setDevices(p, t.slice(2).map((e) => `el:${e.id}`), d.id);
    setStripSetup(p, "X1", { plates: true });
    expect(suggestJumpers(p, "X1")).toEqual([[t[0]!.id, t[1]!.id], [t[2]!.id, t[3]!.id]]);
    t[0]!.params.function = "earth";
    expect(suggestJumpers(p, "X1")).toEqual([[t[2]!.id, t[3]!.id]]);
  });
});

test("E104: on the terminals' panel side, dashed between its dots", () => {
  const { p, t } = strip(3);
  addJumper(p, t.map((e) => e.id));
  const [m] = jumperMarks(p, p.pages[0]!);
  expect(m!.dots).toEqual(t.map((e) => [e.pos[0], e.pos[1] - 1]));
  for (const [, y] of m!.path) expect(y).toBeLessThan(m!.dots[0]![1]);
  expect(read("Sheet.svelte")).toMatch(/\.jumpers line \{[^}]*stroke-dasharray/);
});

test("E105, E144: what the pill is for; a terminal with no device in amber", () => {
  const w = read("StripWindow.svelte");
  expect(w).toContain("How it clamps (screw, spring clamp or push-in) isn't set in Devices, so the pick list and the bill can't name the part. Check says so too.");
  expect(w).toContain('{@const bare = r.kind === "block" && !r.device}');
  expect(w).toMatch(/tr\.bare td\.tag,\s*tr\.bare td:nth-child\(2\) \{\s*color: var\(--warn\)/);
});

test("E141: every terminal device under Terminals", () => {
  expect(["terminal", "fuseTerminal", "disconnectTerminal", "earthTerminal"].map(deviceCategory)).toEqual(["terminal", "terminal", "terminal", "terminal"]);
  expect(deviceCategory("endPlate")).toBe("endPlate");
  expect(read("DevicesWindow.svelte")).toContain('k === "terminal" ? "Terminals" : kindLabel(k)');
});
