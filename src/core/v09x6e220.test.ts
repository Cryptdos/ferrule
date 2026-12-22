/** v0.9.x6 PR 3: a breaker on the wrong line of the pan (E220). Its ways set in Draft since v0.9 E277. */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { panelPlates, syncDoorDevices } from "./ga";
import { newProject, type Element, type Project } from "./model";
import { addAssembly, addElement, addPage, addProjectDevice, addSupply, addSwitchedLine, conductorsOf, connect, dropGaDevice, ensurePanel, setPanIncomer, setPanWay, setPanelSize } from "./ops";
import { PAN_START, drawnLines, panOf, panSeats, panSize, panWayChoices, panWayFit, wayName } from "./pan";

/**
 * A three-phase supply, its three lines switched onto PAN_L1 to PAN_L3 by an isolator, the pan's incomer (v0.9 E277), and a
 * pan of eight three-pole ways. Since v0.9 E277 a breaker's way is its *Pan way*, set in Draft: `give()` gives it one of
 * those offered; `force()` one as a file could have it, or as its wiring's been changed since.
 */
function setUp(poles: 1 | 3 = 3) {
  const p: Project = newProject("t");
  ensurePanel(p);
  setPanelSize(p, { w: 900, h: 1100, d: 300 });
  const sheet = addPage(p, "Power");
  const s = addSupply(p, { name: "Mains", voltage: 400, system: "3ph-n", conductors: [{ name: "L1" }, { name: "L2" }, { name: "L3" }, { name: "N" }] });
  const own = conductorsOf(p, s.id);
  const pan = [...own.slice(0, 3).map((d) => addSwitchedLine(p, d.id, { name: `PAN_${d.name}` })), own[3]!];
  const rails = pan.map((d, i) => addElement(p, sheet.id, "rail", [4, 10 + 3 * i], { params: { dist: d.id, length: 130 } }));
  const mains = own.slice(0, 3).map((d, i) => addElement(p, sheet.id, "rail", [4, 1 + 2 * i], { params: { dist: d.id, length: 20 } }));
  const sw = addElement(p, sheet.id, "isolator", [8, 6], { params: { poles: 3 } });
  mains.forEach((r, i) => connect(p, sheet.id, [r.id, String(10 + i)], [sw.id, String(2 * i + 1)]));
  rails.slice(0, 3).forEach((r, i) => connect(p, sheet.id, [sw.id, String(2 * i + 2)], [r.id, String(6 + i)]));
  const spec = { ...PAN_START, poles };
  addProjectDevice(p, { name: "Pan", maker: "", part: "", kind: "assembly", ...panSize(spec), pan: spec });
  const c1 = panelPlates(p)[0]!;
  const asm = addAssembly(p, c1.id, [400, 400]);
  setPanIncomer(p, sw.id, asm.id);
  let x = 8;
  /** A breaker wired off these rails, left to right: 0 to 2 the lines, 3 the neutral. */
  const breaker = (on: (number | null)[], fn = "breaker", w?: number) => {
    const el = addElement(p, sheet.id, "isolator", [(x += 14), 40], { params: { function: fn, poles: on.length } });
    if (w) el.device = addProjectDevice(p, { name: `D${w}-${x}`, maker: "", part: "", kind: "mcb", w, h: 90, d: 70, poles: on.length }).id;
    on.forEach((r, i) => r !== null && connect(p, sheet.id, [rails[r]!.id, String(x + 3 * i - 4)], [el.id, String(2 * i + 1)]));
    return el;
  };
  const give = (el: Element, way: number, line: number) => {
    setPanWay(p, el.id, `${asm.id}:${way}:${line}`);
    syncDoorDevices(p);
    return c1.gaItems!.find((q) => q.refs?.includes(el.id))!;
  };
  const force = (el: Element, way: number, line: number) => {
    setPanWay(p, el.id, `${asm.id}:${way}:${line}`, { force: true });
    syncDoorDevices(p);
    return c1.gaItems!.find((q) => q.refs?.includes(el.id))!;
  };
  const offered = (el: Element) => panWayChoices(p, el).map((c) => c.name.replace(/^PAN1 /, ""));
  const on = (el: Element) => { const v = panSeats(p).find((r) => r.els[0]!.id === el.id)!.seat; return wayName(panOf(p, asm), v.pole!.way, v.pole!.line, v.rows!); };
  const said = () => checkProject(p).filter((f) => /is drawn on/.test(f.message)).map((f) => [f.level, f.message.replace(/^[^:]*: /, "").replace(/^\S+/, "F")]);
  return { p, breaker, give, force, offered, on, said, sheet, rails, c1, asm };
}

describe("v0.9 E220: a breaker on the wrong line of the pan", () => {
  test("the review's two: one drawn on L1 given 5L2; a two-pole RCBO on L2 and the neutral, 36 mm, on L2 and L3. Neither is offered (v0.9 E277): each is said", () => {
    const { p, breaker, give, force, offered, said } = setUp();
    const one = breaker([0]);
    give(one, 5, 0);
    expect(said()).toEqual([]);
    expect(offered(one)).not.toContain("5L2");
    force(one, 5, 1);
    expect(said()).toEqual([["error", "F is drawn on L1, and on PAN1 it's on 5L2"]]);
    give(one, 5, 0);
    const rcbo = breaker([1, 3], "rcd", 36);
    expect(offered(rcbo)).toEqual([]);
    expect(panWayFit(p, rcbo)).toMatchObject({ why: "it's wired from L2 and the neutral, and 2 modules wide, so its neutral's pole would be on a line" });
    force(rcbo, 3, 1);
    expect(said()).toEqual([["error", "F is drawn on L2 and the neutral, and on PAN1 it's on 3L2 and 3L3"]]);
  });
  test("a one-module RCBO can be put right: its line alone is compared, its device 18 mm or none picked yet", () => {
    for (const w of [18, undefined]) {
      const { breaker, give, offered, on, said } = setUp();
      const el = breaker([1, 3], "rcd", w);
      expect(offered(el)).toEqual(["1L2", "2L2", "3L2", "4L2", "5L2", "6L2", "7L2", "8L2"]);
      const it = give(el, 3, 1);
      expect([on(el), it.h, said()]).toEqual(["3L2", 18, []]);
    }
  });
  test("a switched line counts as the line it's switched from; a pole not wired is passed over; single-pole ways have nothing to compare", () => {
    const { p, breaker, force, offered, said } = setUp();
    const el = breaker([2]);
    expect(drawnLines(p, el)).toEqual({ lines: [2], neutral: 0, unwired: 0, poles: 1 });
    // Not wired yet, it isn't on the pan's lines, so nothing's offered (v0.9 E277); given one as a file could have it, there's nothing to compare.
    const loose = breaker([null]);
    expect(offered(loose)).toEqual([]);
    force(loose, 1, 2);
    expect(said()).toEqual([]);
    const one = setUp(1);
    const b = one.breaker([0]);
    expect(one.offered(b)).toEqual(["1", "2", "3", "4", "5", "6", "7", "8"]);
    const it = one.give(b, 4, 0);
    expect([!!it, one.said()]).toEqual([true, []]);
  });
  test("read through what's between it and its rail: a terminal and a fuse", () => {
    const { p, breaker, sheet, rails } = setUp();
    const el = breaker([null]);
    const t = addElement(p, sheet.id, "terminal", [100, 30]);
    const f = addElement(p, sheet.id, "fuse", [110, 30]);
    connect(p, sheet.id, [rails[1]!.id, "96"], [t.id, "1"]);
    connect(p, sheet.id, [t.id, "2"], [f.id, "1"]);
    connect(p, sheet.id, [f.id, "2"], [el.id, "1"]);
    expect(drawnLines(p, el).lines).toEqual([1]);
  });
  test("a single-pole one is offered only its own line's poles (v0.9 E277), as E220 put it on them", () => {
    const { breaker, give, offered, on, said } = setUp();
    for (const way of [1, 2, 3]) {
      const el = breaker([1]);
      expect(offered(el)[0]).toBe(`${way}L2`);
      give(el, way, 1);
      expect([way, on(el)]).toEqual([way, `${way}L2`]);
    }
    expect(said()).toEqual([]);
  });
  test("a pole taken isn't offered again; a three-pole one is offered whole ways; dragged, it's refused: Draft says (v0.9 E277)", () => {
    const { p, breaker, give, offered, on, c1 } = setUp();
    const [a, b, tp] = [breaker([0]), breaker([0]), breaker([0, 1, 2])];
    give(a, 1, 0);
    expect(offered(b)[0]).toBe("2L1");
    const it = give(b, 2, 0);
    expect([on(a), on(b)]).toEqual(["1L1", "2L1"]);
    expect(offered(tp)).toEqual(["3TP", "4TP", "5TP", "6TP", "7TP", "8TP"]);
    give(tp, 3, 0);
    expect(on(tp)).toBe("3TP");
    expect(() => dropGaDevice(p, c1.id, it.id, { x: it.x, y: it.y + 72 })).toThrow("set in Draft");
    expect(on(b)).toBe("2L1");
  });
  test("KS-01: its five breakers are on their own lines, and the case is one that isn't", () => {
    const p = buildKs01(null).project;
    expect(checkProject(p).filter((f) => /is drawn on/.test(f.message)).map((f) => f.message.replace(/F\d+-\d+/, "F#"))).toEqual(["Backplate C1: F# is drawn on L1, and on PAN1 it's on 3L2"]);
  });
});
