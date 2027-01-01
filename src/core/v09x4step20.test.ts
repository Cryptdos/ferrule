/** v0.9.x4 step 20: E153, a pan assembly. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { checkProject } from "./checks";
import { newDeviceFor } from "./devicerows";
import { parseProjectDevices } from "./devices";
import { gaCandidates } from "./ga";
import { newProject, type Element, type Project } from "./model";
import { addAssembly, addElement, addProjectDevice, addSupply, addSwitchedLine, conductorsOf, connect, deleteGaItems, dropGaDevice, ensurePanel, moveGaItems, placeGaDevice, rotateGaItems, setPanIncomer, setPanWay, setShowPanWays, setPanelSize, updateProjectDevice } from "./ops";
import { panel3d } from "./panel3d";
import { PAN_START, barHole, panOf, panParts, panRailLength, panSeats, panSize, panWayChoices, panWays, parsePan, wayName } from "./pan";
import { renumber } from "./renumber";
import { billOfMaterials } from "./schedules";
import * as sim from "./sim";
import { refreshConductors } from "./conductors";
import { displayTag, elementTexts } from "./tags";
import { parseProject } from "./validate";

/** The kitchen sink, built once: several of these read it. */
const ks = buildKs01(null);
const tagOf = (p: Project) => (el: Element) => displayTag(el, p);

/**
 * A panel with a pan assembly: a 4 pole switch switching the mains onto PAN_L1 to PAN_N, a 1P breaker wired from PAN_L2
 * and a 3P one from all three lines. Since v0.9 E277 Draft puts them on it: `incomer()` and `way()`, as *Pan incomer*
 * and *Pan way* in their Properties; `put()` puts a part down on the backplate by hand, as *Place parts* does.
 */
function board() {
  const p = newProject("board");
  ensurePanel(p);
  setPanelSize(p, { w: 800, h: 1000, d: 250 });
  const pg = p.pages.find((x) => !x.surface)!;
  const plate = p.pages.find((x) => x.ga?.view === "backplate")!;
  const add = (s: string, x: number, y: number, params = {}) => addElement(p, pg.id, s, [x, y], { params });
  const mains = addSupply(p, { name: "Mains", voltage: 400, system: "3ph" });
  const lines = conductorsOf(p, mains.id);
  const pan = lines.map((d) => addSwitchedLine(p, d.id, { name: `PAN_${d.name}` }));
  const rail = (dist: string, y: number) => addElement(p, pg.id, "rail", [6, y], { params: { dist, length: 120 } });
  const inR = lines.map((d, i) => rail(d.id, 6 + 2 * i));
  const outR = pan.map((d, i) => rail(d.id, 32 + 2 * i));
  const sw = add("isolator", 10, 20, { poles: 4 });
  const one = add("isolator", 40, 50, { poles: 1, function: "breaker" });
  const tp = add("isolator", 60, 50, { poles: 3, function: "breaker" });
  const lamp = add("lamp", 40, 70);
  inR.forEach((r, i) => connect(p, pg.id, [r.id, String(10 + i)], [sw.id, String(2 * i + 1)]));
  outR.forEach((r, i) => connect(p, pg.id, [sw.id, String(2 * i + 2)], [r.id, String(10 + i)]));
  connect(p, pg.id, [outR[1]!.id, "34"], [one.id, "1"]);
  [0, 1, 2].forEach((i) => connect(p, pg.id, [outR[i]!.id, String(54 + 2 * i)], [tp.id, String(2 * i + 1)]));
  connect(p, pg.id, [one.id, "2"], [lamp.id, "+V"]);
  refreshConductors(p);
  const asm = addAssembly(p, plate.id, [400, 400]);
  const at = panParts(panOf(p, asm), asm.w, asm.h);
  const put = (el: Element, x: number, y: number) => {
    const c = gaCandidates(p, tagOf(p)).find((q) => q.refs.includes(el.id))!;
    return placeGaDevice(p, plate.id, { kind: "device", x: asm.x + x - c.w / 2, y: asm.y + y - c.h / 2, w: c.w, h: c.h, refs: c.refs });
  };
  const incomer = () => setPanIncomer(p, sw.id, asm.id);
  const way = (el: Element, w: number, line: number) => setPanWay(p, el.id, `${asm.id}:${w}:${line}`);
  const itemOf = (el: Element) => plate.gaItems!.find((x) => x.refs?.includes(el.id));
  return { p, pg, plate, sw, one, tp, lamp, asm, at, put, incomer, way, itemOf };
}
const seat = (p: Project, id: string) => panSeats(p).find((s) => s.els[0]!.id === id)?.seat;

describe("E153: a pan assembly's make-up", () => {
  test("its rails' length is from its ways, its outer size from its parts until it's typed", () => {
    expect(panRailLength(PAN_START)).toBe(4 * 3 * 18);
    expect(panRailLength({ ...PAN_START, ways: 12 })).toBe(6 * 3 * 18);
    expect(panRailLength({ ...PAN_START, ways: 7, pitch: 9 })).toBe(4 * 3 * 9);
    const p = newProject("p");
    const d = addProjectDevice(p, { name: "Pan", maker: "", part: "", kind: "assembly", ...panSize(PAN_START), pan: { ...PAN_START } });
    updateProjectDevice(p, d.id, { pan: { ...PAN_START, ways: 12 } });
    expect([d.w, d.h]).toEqual([panSize(d.pan!).w, panSize({ ...PAN_START, ways: 12 }).h]);
    updateProjectDevice(p, d.id, { h: 700 });
    updateProjectDevice(p, d.id, { pan: { ...d.pan!, ways: 8 } });
    expect(d.h).toBe(700);
  });
  test("read from a file, each thing it holds is one it can be, else as it starts", () => {
    expect(parsePan({ ways: 400, poles: 2, pitch: 9, incomer: "terminals", nBars: 3, eHoles: 20, fix: -1 })).toEqual({ ...PAN_START, pitch: 9, incomer: "terminals", eHoles: 20 });
    const [d] = parseProjectDevices([{ id: "x", name: "Pan", maker: "", part: "", kind: "assembly", w: 350, h: 470, d: 105, pan: { ways: 6 } }]);
    expect(d?.pan?.ways).toBe(6);
  });
  test("its ways are odds down the left and evens down the right (v0.9 E185), three poles each; its slot under the busbar", () => {
    const z = panSize(PAN_START);
    const s = panParts(PAN_START, z.w, z.h);
    expect(s.poles.length).toBe(24);
    expect(s.poles.filter((x) => x.side === "left").map((x) => x.way)).toEqual([1, 1, 1, 3, 3, 3, 5, 5, 5, 7, 7, 7]);
    expect(s.poles.find((x) => x.way === 2 && x.line === 0)!.y).toBe(s.poles[0]!.y);
    expect(s.slot.w).toBe(72);
    expect(s.slot.x + s.slot.w / 2).toBe(s.bus.x + s.bus.w / 2);
    // Everything's inside its outline.
    for (const b of [...s.poles, ...s.rails, s.bus, s.slot, ...s.neutral, ...s.earth]) {
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.x + b.w).toBeLessThanOrEqual(z.w);
      expect(b.y + b.h).toBeLessThanOrEqual(z.h);
    }
  });
});

describe("E153: placed as one piece, its ways and its slot snap points", () => {
  test("given its way in Draft (v0.9 E277), a breaker goes onto it by itself, turned; its incomer into the slot, level; put down by hand, neither", () => {
    const { p, sw, one, tp, at, put, asm, incomer, way, itemOf } = board();
    const l2 = at.poles.find((x) => x.way === 1 && x.line === 1)!;
    // Put down by a way by hand, it's refused: Draft says what's on a pan.
    expect(() => put(one, l2.x + l2.w / 2 + 12, l2.y + l2.h / 2 + 4)).toThrow("goes on PAN1 by its Pan way, set in Draft in its Properties");
    expect(() => put(sw, at.slot.x + at.slot.w / 2, at.slot.y + at.slot.h / 2)).toThrow("goes on PAN1 as its incomer by Pan incomer");
    expect(seat(p, one.id)).toBeUndefined();
    incomer();
    way(one, 1, 1);
    expect(itemOf(one)!.upright).toBe(true);
    expect(seat(p, one.id)!.pole).toMatchObject({ way: 1, line: 1 });
    way(tp, 5, 0);
    const t = itemOf(tp)!;
    expect(seat(p, tp.id)!.pole).toMatchObject({ way: 5, line: 0 });
    expect(t.h).toBeGreaterThan(t.w / 3);
    const q = itemOf(sw)!;
    expect(q.upright).toBeFalsy();
    expect(seat(p, sw.id)!.slot).toBe(true);
    expect(q.x + q.w / 2).toBeCloseTo(asm.x + at.slot.x + at.slot.w / 2, 6);
  });
  test("a three-pole breaker never straddles two ways, and two parts never take one pole: they aren't offered", () => {
    const { p, one, tp, incomer, way } = board();
    incomer();
    // Its ways' three poles together, from its first line: never two ways'.
    expect(panWayChoices(p, tp).map((c) => c.name)).toEqual(["PAN1 1TP", "PAN1 2TP", "PAN1 3TP", "PAN1 4TP", "PAN1 5TP", "PAN1 6TP", "PAN1 7TP", "PAN1 8TP"]);
    way(tp, 1, 0);
    expect(panWayChoices(p, one).map((c) => c.name)).not.toContain("PAN1 1L2");
    expect(() => way(one, 1, 1)).toThrow("only a free way on the lines it's wired from");
  });
  test("moved, what's on it goes with it and keeps its ways; by itself, what's on it isn't moved", () => {
    const { p, plate, one, sw, asm, incomer, way, itemOf } = board();
    incomer();
    way(one, 3, 1);
    expect(() => moveGaItems(p, plate.id, [itemOf(one)!.id], [0, 18])).toThrow("set in Draft");
    expect(() => moveGaItems(p, plate.id, [itemOf(sw)!.id], [10, 0])).toThrow("incomer");
    const ids = [asm.id, ...panSeats(p).map((s) => s.it.id)];
    moveGaItems(p, plate.id, ids, [-40, 60]);
    expect(seat(p, one.id)!.pole).toMatchObject({ way: 3, line: 1 });
    expect(seat(p, sw.id)!.slot).toBe(true);
  });
  test("only on a backplate, and not turned", () => {
    const { p, plate, asm } = board();
    const door = p.pages.find((x) => x.ga?.view === "door-front")!;
    expect(() => addAssembly(p, door.id, [200, 200])).toThrow();
    const before = { w: asm.w, h: asm.h };
    try {
      rotateGaItems(p, plate.id, [asm.id]);
    } catch {}
    expect({ w: asm.w, h: asm.h }).toEqual(before);
  });
});

describe("E153: on the schematic, nothing that isn't drawn", () => {
  function wired() {
    const b = board();
    const { one, tp, incomer, way } = b;
    incomer();
    way(one, 1, 1);
    way(tp, 2, 0);
    return b;
  }
  test("the incomer in its place and a breaker on a way aren't joined: their conductors are the wires'", () => {
    const b = board();
    const { p } = b;
    const joins = () => (refreshConductors(p), p.conductors.map((c) => c.terminals.map(([id, t]) => `${id}:${t}`).sort().join()).sort());
    const before = joins();
    b.incomer();
    b.way(b.one, 1, 1);
    b.way(b.tp, 2, 0);
    expect(joins()).toEqual(before);
  });
  test("KS-01: the board switch switches the mains onto the pan's supply, every breaker wired from it; opened, all dead", () => {
    const { project, parts } = ks;
    const c = sim.compile(project);
    const lit = (s: sim.SimState) => !!s.lamps[parts.panLamp!.id];
    const rest = sim.initialState(c);
    const other = sim.toggle(c, rest, parts.panMain!.id);
    expect([lit(rest), lit(other)].sort()).toEqual([false, true]);
    expect(project.distributions.filter((d) => d.name.startsWith("PAN_")).map((d) => d.name)).toEqual(["PAN_L1", "PAN_L2", "PAN_L3", "PAN_N"]);
    // Each of its ways' parts has a wire on its line side.
    for (const { seat, els } of panSeats(project)) if (seat.pole) expect(project.pages.flatMap((pg) => pg.segments).some((s) => [s.from, s.to].some((e) => e[0] === els[0]!.id && e[1] === "1"))).toBe(true);
  });
  test("Check names the supply a load's wired from, not the one behind the switch or past it", () => {
    const { project } = ks;
    const says = checkProject(project).map((f) => f.message);
    expect(says).toContain("TWO ON L2 Power (M6-64): V and W are both on L2");
    // But the one case on a wrong line (v0.9 E220), which names the pan's own.
    // And OFF SUPPLY's, drawn off L1 and given a way (v0.9 E277).
    expect(says.filter((m) => m.includes("PAN1") || m.includes("PAN_"))).toHaveLength(2);
    // A 24 V lamp on the pan's side: said of the pan's supply alone.
    const p = newProject("two");
    const pg = p.pages[0]!;
    const mains = addSupply(p, { name: "Mains", voltage: 230, system: "1ph" });
    const own = addSupply(p, { name: "Pan", voltage: 230, system: "1ph" });
    const rail = (d: { id: string }, y: number) => addElement(p, pg.id, "rail", [6, y], { params: { dist: d.id, length: 40 } });
    const [L, N] = conductorsOf(p, mains.id).map((d, i) => rail(d, 8 + 2 * i));
    const [PL, PN] = conductorsOf(p, own.id).map((d, i) => rail(d, 34 + 2 * i));
    const sw = addElement(p, pg.id, "isolator", [13, 22], { params: { poles: 2 } });
    connect(p, pg.id, [L!.id, "7"], [sw.id, "1"]);
    connect(p, pg.id, [N!.id, "10"], [sw.id, "3"]);
    connect(p, pg.id, [sw.id, "2"], [PL!.id, "7"]);
    connect(p, pg.id, [sw.id, "4"], [PN!.id, "10"]);
    const dev = addProjectDevice(p, { name: "Lamp 24", maker: "", part: "", kind: "lamp", w: 22, h: 22, d: 50, takes: { v: 24, kind: "ac" } });
    const lamp = addElement(p, pg.id, "lamp", [40, 50]);
    lamp.device = dev.id;
    connect(p, pg.id, [PL!.id, "34"], [lamp.id, "+V"]);
    connect(p, pg.id, [lamp.id, "-V"], [PN!.id, "38"]);
    renumber(p);
    refreshConductors(p);
    const fed = checkProject(p).map((f) => f.message).filter((m) => m.includes("it's fed from"));
    expect(fed.length).toBe(1);
    expect(fed[0]).toContain("it's fed from Pan, 230 V AC");
  });
  test("a way's name and its hole, numbered in step with the poles: 1L1 is 1, 1L3 is 3, 2TP is 4", () => {
    expect([wayName(PAN_START, 1, 0, 1), wayName(PAN_START, 1, 2, 1), wayName(PAN_START, 2, 0, 3), wayName(PAN_START, 3, 1, 2)]).toEqual(["1L1", "1L3", "2TP", "3L2+L3"]);
    expect([barHole(PAN_START, 1, 0), barHole(PAN_START, 1, 1), barHole(PAN_START, 1, 2), barHole(PAN_START, 2, 0), barHole(PAN_START, 8, 2)]).toEqual([1, 2, 3, 4, 24]);
    // A single-pole board's ways are a hole each.
    expect([wayName({ poles: 1 }, 5, 0, 1), barHole({ poles: 1 }, 5, 0)]).toEqual(["5", 5]);
  });
  test("read from its Pan way (v0.9 E277): given another, Panel follows and its hole moves with it; dragged there, it's refused", () => {
    const { p, plate, one, at, asm, way, itemOf } = wired();
    expect(panWays(p).get(one.id)).toMatchObject({ name: "1L2", hole: 2 });
    const it = itemOf(one)!;
    const l1 = at.poles.find((x) => x.way === 6 && x.line === 1)!;
    expect(() => dropGaDevice(p, plate.id, it.id, { x: asm.x + l1.x + l1.w / 2 - it.w / 2, y: asm.y + l1.y + l1.h / 2 - it.h / 2 })).toThrow("set in Draft");
    way(one, 6, 1);
    expect(panWays(p).get(one.id)).toMatchObject({ name: "6L2", hole: 17 });
    expect(seat(p, one.id)!.pole).toMatchObject({ way: 6, line: 1 });
  });
  test("KS-01: the neutrals and earths come off their rails to the boundary, with no bar drawn", () => {
    const { project: p, parts } = ks;
    // OFF SUPPLY's 4L1 too, given it though it's drawn off L1 itself (v0.9 E277).
    expect([...panWays(p).values()].map((w) => [w.name, w.hole]).sort((a, b) => Number(a[1]) - Number(b[1]))).toEqual([["1L1", 1], ["1L2", 2], ["1L3", 3], ["2TP", 4], ["3L2", 8], ["4L1", 10], ["5TP", 13]]);
    for (const el of [parts.panN1!, parts.panE1!, parts.panN2!, parts.panE2!]) expect(el.params.strip).toBe("X13");
    const feeds = p.pages.flatMap((pg) => pg.segments.map((s) => [s, new Map(pg.elements.map((e) => [e.id, e]))] as const)).filter(([s]) => [s.from[0], s.to[0]].includes(parts.panN1!.id));
    expect(feeds.some(([s, m]) => [s.from[0], s.to[0]].some((id) => m.get(id)?.symbol === "rail"))).toBe(true);
  });
  test("Show pan ways: on in a new project (v0.9 E186), a tick still; on, the way beside the tag and not in it", () => {
    const { p, one, sw } = wired();
    renumber(p);
    const tag = one.tag;
    expect(p.showPanWays).toBe(true);
    setShowPanWays(p, false);
    expect(elementTexts(one, p).tag).toBe(tag);
    setShowPanWays(p, true);
    expect(panWays(p).get(one.id)!.name).toBe("1L2");
    expect(elementTexts(one, p).tag).toBe(`${tag} · 1L2`);
    expect(elementTexts(sw, p).tag).toBe(sw.tag);
    expect(one.tag).toBe(tag);
    setShowPanWays(p, false);
    expect(p.showPanWays).toBeUndefined();
  });
  test("kept by a save", () => {
    const { p } = wired();
    setShowPanWays(p, true);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.showPanWays).toBe(true);
    expect(panSeats(back).length).toBe(3);
  });
});

describe("E153: Check, the bill of materials, the pack and the 3D view", () => {
  test("nothing feeding its lines (v0.9 E277, CK-123), or a way whose hole is past the end of its neutral bar: each warned", () => {
    const { p, plate, one, tp, asm, incomer, way } = board();
    const says = () => checkProject(p).map((f) => f.message);
    expect(says().some((m) => m.includes("nothing feeds PAN1's lines"))).toBe(true);
    incomer();
    expect(says().some((m) => m.includes("nothing feeds PAN1's lines"))).toBe(false);
    way(one, 1, 1);
    way(tp, 5, 0);
    expect(says().some((m) => m.includes("holes, and"))).toBe(false);
    updateProjectDevice(p, asm.device!, { pan: { ...PAN_START, nBars: 1, nHoles: 12 } });
    expect(says().some((m) => m.includes("PAN1's neutral bar has 12 holes, and 5TP's is 13"))).toBe(true);
    deleteGaItems(p, plate.id, [asm.id]);
    expect(says().some((m) => m.includes("nothing feeds"))).toBe(false);
  });
  test("one line on the bill of materials, its bars none; one step that fits it, then its ways", () => {
    const { project: p, ga } = ks;
    const lines = billOfMaterials(p).filter((r) => r.part === "PAN-8TP");
    expect(lines.length).toBe(1);
    expect(lines[0]!.quantity).toBe(1);
    const pack = buildPack(p);
    const steps = pack.filter((pg) => JSON.stringify(pg).includes("PAN1"));
    expect(steps.some((s) => s.title.includes("On PAN1: its incomer"))).toBe(true);
    // All on one page (v0.9 E907; four to a step before), each its way, then what it's for.
    const ways = steps.filter((s) => s.title.includes("On PAN1: its ways"));
    expect(ways.length).toBe(1);
    // Its way covers a line of their own after them (v0.9 E912).
    expect(ways.flatMap((s) => s.rows!).filter((r) => !r.covers).map((r) => r.note!.split(" · ")[0])).toEqual(["1L1", "1L2", "1L3", "2TP", "3L2", "4L1", "5TP"]);
    expect(ga.pan!.kind).toBe("assembly");
    // Each with its top where it is: towards the busbar, the left's at their right and the right's at their left.
    expect(ways.flatMap((s) => s.items).filter((x) => x.heavy).map((x) => x.top)).toEqual(["right", "right", "right", "left", "right", "left", "right"]);
    // Marked by its outline, as what's screwed down is (v0.9 E242); its four fixings drawn on it, not marked.
    const mark = pack.find((s) => s.title === "Mark out" && s.of === "Backplate C1")!;
    expect([mark.marks, mark.outlines!.map((o) => [o.what, o.fixings?.length])]).toEqual([[], [["PAN1 · Pan assembly, 8 way TP", 4]]]);
  });
  test("it stands in the 3D view as one piece, what's on it on it", () => {
    const { project: p, ga } = ks;
    const b = panel3d(p)!.blocks.find((x) => x.kind === "assembly");
    expect(b).toBeDefined();
    expect(ga.pan!.device).toBeTruthy();
  });
  test("New device for one starts at its usual size", () => {
    const { p, asm } = board();
    expect(newDeviceFor(p, `asm:${asm.id}`)).toMatchObject({ kind: "assembly", w: panSize(PAN_START).w });
  });
});

describe("E153: the interface", () => {
  test("a tool of Panel's, its device's section, a breaker's way and the project's tick", () => {
    expect(readFileSync("src/web/partkeys.ts", "utf8")).toContain('tool: "ga-pan"');
    // A category of its page's grid since v0.9 E415.
    expect(readFileSync("src/web/components/DeviceProps.svelte", "utf8")).toContain('c = "Pan assembly";');
    // Its bar and hole said in its row's why, as the grid's (v0.9 E414).
    expect(readFileSync("src/web/components/Props.svelte", "utf8")).toContain("why: `${barSaid(panOf(proj, on.asm), on.hole)}.`");
    // Its way, set there since v0.9 E277.
    expect(readFileSync("src/web/components/Props.svelte", "utf8")).toContain("return editor.apply((p) => setPanWay(p, eid, value || null));");
    // A line of Project details' property list since v0.9 E855.
    expect(readFileSync("src/core/projectrows.ts", "utf8")).toContain('label: "Show pan ways"');
  });
});
