/** v0.9.x6 PR 3: a breaker on the wrong line of the pan (E220). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { panelPlates, syncDoorDevices } from "./ga";
import { newProject, type Element, type Project } from "./model";
import { addAssembly, addElement, addPage, addProjectDevice, addSupply, addSwitchedLine, conductorsOf, connect, dropGaDevice, ensurePanel, placeGaDevice, setPanelSize } from "./ops";
import { PAN_START, drawnLines, panOf, panParts, panSeats, panSize, wayName } from "./pan";

/** A three-phase supply, its three lines switched onto PAN_L1 to PAN_L3, and a pan of eight three-pole ways. */
function setUp(poles: 1 | 3 = 3) {
  const p: Project = newProject("t");
  ensurePanel(p);
  setPanelSize(p, { w: 900, h: 1100, d: 300 });
  const sheet = addPage(p, "Power");
  const s = addSupply(p, { name: "Mains", voltage: 400, system: "3ph-n", conductors: [{ name: "L1" }, { name: "L2" }, { name: "L3" }, { name: "N" }] });
  const own = conductorsOf(p, s.id);
  const pan = [...own.slice(0, 3).map((d) => addSwitchedLine(p, d.id, { name: `PAN_${d.name}` })), own[3]!];
  const rails = pan.map((d, i) => addElement(p, sheet.id, "rail", [4, 10 + 3 * i], { params: { dist: d.id, length: 130 } }));
  const spec = { ...PAN_START, poles };
  addProjectDevice(p, { name: "Pan", maker: "", part: "", kind: "assembly", ...panSize(spec), pan: spec });
  const c1 = panelPlates(p)[0]!;
  const asm = addAssembly(p, c1.id, [400, 400]);
  let x = 8;
  /** A breaker wired off these rails, left to right: 0 to 2 the lines, 3 the neutral. */
  const breaker = (on: (number | null)[], fn = "breaker", w?: number) => {
    const el = addElement(p, sheet.id, "isolator", [(x += 14), 40], { params: { function: fn, poles: on.length } });
    if (w) el.device = addProjectDevice(p, { name: `D${w}-${x}`, maker: "", part: "", kind: "mcb", w, h: 90, d: 70, poles: on.length }).id;
    on.forEach((r, i) => r !== null && connect(p, sheet.id, [rails[r]!.id, String(x + 3 * i - 4)], [el.id, String(2 * i + 1)]));
    return el;
  };
  const parts = panParts(panOf(p, asm), asm.w, asm.h);
  /** Put down by one pole of a way, free hand. */
  const put = (el: Element, way: number, line: number, w = 18 * (Number(el.params.poles) || 1)) => {
    const q = parts.poles.find((v) => v.way === way && v.line === line)!;
    const it = placeGaDevice(p, c1.id, { kind: "device", x: asm.x + q.x + q.w / 2 - w / 2, y: asm.y + q.y + q.h / 2 - 45, w, h: 90, refs: [el.id] });
    syncDoorDevices(p);
    return it;
  };
  const on = (el: Element) => { const v = panSeats(p).find((r) => r.els[0]!.id === el.id)!.seat; return wayName(panOf(p, asm), v.pole!.way, v.pole!.line, v.rows!); };
  /** Moved by itself to another pole, as a file or an old build could have it. */
  const force = (it: { x: number; y: number; w: number; h: number }, way: number, line: number, rows = 1) => {
    const q = parts.poles.find((v) => v.way === way && v.line === line)!;
    Object.assign(it, { x: asm.x + q.x, y: asm.y + q.y, w: 90, h: 18 * rows });
  };
  const said = () => checkProject(p).filter((f) => /is drawn on/.test(f.message)).map((f) => [f.level, f.message.replace(/^[^:]*: /, "").replace(/^\S+/, "F")]);
  return { p, breaker, put, on, force, said, sheet, rails, c1, asm };
}

describe("v0.9 E220: a breaker on the wrong line of the pan", () => {
  test("the review's two: one drawn on L1 sitting at 5L2; a two-pole RCBO on L2 and the neutral, 36 mm, on L2 and L3", () => {
    const { breaker, put, force, said } = setUp();
    const it = put(breaker([0]), 5, 0);
    expect(said()).toEqual([]);
    force(it, 5, 1);
    expect(said()).toEqual([["error", "F is drawn on L1, and on PAN1 it's on 5L2"]]);
    force(it, 5, 0);
    put(breaker([1, 3], "rcd", 36), 3, 1);
    expect(said()).toEqual([["error", "F is drawn on L2 and the neutral, and on PAN1 it's on 3L2 and 3L3"]]);
  });
  test("a one-module RCBO can be put right: its line alone is compared, its device 18 mm or none picked yet", () => {
    for (const w of [18, undefined]) {
      const { breaker, put, on, said } = setUp();
      const el = breaker([1, 3], "rcd", w);
      const it = put(el, 3, 1, w ?? 36);
      expect([on(el), it.h, said()]).toEqual(["3L2", 18, []]);
    }
  });
  test("a switched line counts as the line it's switched from; a pole not wired is passed over; single-pole ways have nothing to compare", () => {
    const { p, breaker, put, force, said } = setUp();
    const el = breaker([2]);
    expect(drawnLines(p, el)).toEqual({ lines: [2], neutral: 0, unwired: 0, poles: 1 });
    const loose = breaker([null]);
    const it = put(loose, 1, 0);
    force(it, 1, 2);
    expect(said()).toEqual([]);
    const one = setUp(1);
    const b = one.put(one.breaker([0]), 4, 0);
    expect([!!b, one.said()]).toEqual([true, []]);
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
  test("put down by each pole of a way in turn, a single-pole one always goes on its own line", () => {
    const { breaker, put, on, said } = setUp();
    for (const line of [0, 1, 2]) {
      const el = breaker([1]);
      put(el, 1 + 2 * line, line);
      expect([line, on(el)]).toEqual([line, `${1 + 2 * line}L2`]);
    }
    expect(said()).toEqual([]);
  });
  test("its own line taken there, it goes to the nearest free one; dragged, the same; a three-pole one goes across its way as ever", () => {
    const { p, breaker, put, on, c1 } = setUp();
    const [a, b, tp] = [breaker([0]), breaker([0]), breaker([0, 1, 2])];
    put(a, 1, 0);
    const it = put(b, 1, 1);
    expect([on(a), on(b)]).toEqual(["1L1", "3L1"]);
    put(tp, 2, 1);
    expect(on(tp)).toBe("2TP");
    dropGaDevice(p, c1.id, it.id, { x: it.x, y: it.y + 72 });
    syncDoorDevices(p);
    expect(on(b)).toBe("5L1");
  });
  test("KS-01: its five breakers are on their own lines, and the case is one that isn't", () => {
    const p = buildKs01(null).project;
    expect(checkProject(p).filter((f) => /is drawn on/.test(f.message)).map((f) => f.message.replace(/F\d+-\d+/, "F#"))).toEqual(["Backplate C1: F# is drawn on L1, and on PAN1 it's on 3L2"]);
  });
});
