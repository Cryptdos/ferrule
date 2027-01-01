/** v0.9 E865, the rest of it: a project's expectations and interlocks from before 0.9.187 come in as what's asked of its logic. */
import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { checkProject } from "./checks";
import { logicSaid } from "./logicask";
import { neverRead } from "./logicread";
import type { Never, Project } from "./model";
import { addPlant, linkContact } from "./ops";
import { pointRef } from "./points";
import { logicPanel } from "./testing";
import { parseDesignTemplate, parseProject } from "./validate";

/** Two relays with a contact of each, a lamp, a selector and its contact, a fan with an enable and a damper that says it's open. */
function panel() {
  const x = logicPanel();
  const [a, b] = [x.put("coil", 20, 66, { label: "A" }), x.put("coil", 40, 66, { label: "B" })];
  const con = (of: string, at: number, contact: string, params = {}) => { const c = x.put("contact", at, 50, { params: { contact, ...params } }); linkContact(x.p, c.id, of); return c; };
  const iso = x.put("isolator", 130, 30);
  const sel = x.put("selector", 60, 30, { params: { positions: "3", poles: 1 } });
  const fan = addPlant(x.p, "SF-01", "Supply fan", ["1", "2"], { points: [{ name: "Enable", form: "dry-in", pins: ["1", "2"] }] });
  const valve = addPlant(x.p, "MV-01", "Valve", ["1", "2"], { points: [{ name: "Control", form: "analogue-in", pins: ["1", "2"] }] });
  const dmp = addPlant(x.p, "DMP-01", "Damper", ["1", "2"], { points: [{ name: "Open", form: "contact", pins: ["1", "2"] }] });
  return { ...x, a, b, no: con(a.id, 80, "no"), nc: con(b.id, 90, "nc"), lamp: x.put("lamp", 100, 66), iso, sel, inII: con(sel.id, 110, "no", { made: "2" }), enable: pointRef(fan.id, "Enable"), open: pointRef(dmp.id, "Open"), valve: pointRef(valve.id, "Control"), fan };
}
/** The project as an older Ferrule wrote it, opened. */
function opened(p: Project, more: { expectations?: unknown[]; interlocks?: Record<string, unknown[]>; simPins?: string[] }): Project {
  const j = JSON.parse(JSON.stringify(p));
  for (const it of j.plant) if (more.interlocks?.[it.id]) it.interlocks = more.interlocks[it.id];
  return parseProject({ ...j, expectations: more.expectations ?? [], ...(more.simPins ? { simPins: more.simPins } : {}) });
}
const bare = (l: readonly Never[] | undefined) => (l ?? []).map(({ id: _, ...n }) => n);

describe("v0.9 E865: what a project held as expectations and interlocks", () => {
  const x = panel();
  const [A, B] = [x.a.id, x.b.id];
  const from = (...expectations: object[]) => bare(opened(x.p, { expectations: expectations.map((e, i) => ({ id: `x${i}`, ...e })) }).logic?.never);
  test("should be on when is always on while; should be off when, never on while; either of two, one for each", () => {
    expect(from({ kind: "should", point: x.enable, when: [{ ref: A, on: true }] })).toEqual([{ ref: x.enable, while: [{ ref: A, on: true }], always: true }]);
    expect(from({ kind: "should", point: x.enable, on: false, when: [{ ref: A, on: true }, { ref: x.open, on: false }], join: "and" })).toEqual([{ ref: x.enable, while: [{ ref: A, on: true }, { ref: x.open, on: false }] }]);
    expect(from({ kind: "should", point: x.enable, when: [{ ref: A, on: true }, { ref: B, on: true }], join: "or", note: "either pump" })).toEqual([A, B].map((ref) => ({ ref: x.enable, while: [{ ref, on: true }], always: true, why: "either pump" })));
  });
  test("never both is asked of each that the wiring works, and of it alone where the other's the plant's own", () => {
    expect(from({ kind: "never", when: [{ ref: A, on: true }, { ref: B, on: true }], join: "and" })).toEqual([{ ref: A, while: [{ ref: B, on: true }] }, { ref: B, while: [{ ref: A, on: true }] }]);
    expect(from({ kind: "never", when: [{ ref: A, on: true }, { ref: x.open, on: false }], join: "and" })).toEqual([{ ref: A, while: [{ ref: x.open, on: false }] }]);
    // Never off while: always on while.
    expect(from({ kind: "never", when: [{ ref: x.open, on: true }, { ref: x.enable, on: false }], join: "and" })).toEqual([{ ref: x.enable, while: [{ ref: x.open, on: true }], always: true }]);
  });
  test("a contact is its relay, in or out by which it is; a switch's contact, the positions it's made in; a switch that's on, out of 0", () => {
    // A's NO closed is A in; B's NC closed is B out.
    expect(from({ kind: "should", point: x.enable, when: [{ ref: x.no.id, on: true }] })[0]!.while).toEqual([{ ref: A, on: true }]);
    expect(from({ kind: "should", point: x.enable, when: [{ ref: x.nc.id, on: true }] })[0]!.while).toEqual([{ ref: B, on: false }]);
    expect(from({ kind: "should", point: x.enable, when: [{ ref: x.inII.id, on: true }] })[0]!.while).toEqual([{ ref: x.sel.id, on: true, at: [2] }]);
    expect(from({ kind: "should", point: x.enable, when: [{ ref: x.inII.id, on: false }] })[0]!.while).toEqual([{ ref: x.sel.id, on: true, at: [0, 1] }]);
    expect(from({ kind: "never", when: [{ ref: x.nc.id, on: true }, { ref: x.open, on: true }] })).toEqual([{ ref: B, while: [{ ref: x.open, on: true }], always: true }]);
    expect(from({ kind: "should", point: x.enable, when: [{ ref: x.sel.id, on: true }] })[0]!.while).toEqual([{ ref: x.sel.id, on: true }]);
  });
  test("one that can't be asked isn't: against a lamp, of two things the wiring works neither of, of something that's gone", () => {
    expect(from({ kind: "should", point: x.enable, when: [{ ref: x.lamp.id, on: true }] })).toEqual([]);
    expect(from({ kind: "never", when: [{ ref: x.open, on: true }, { ref: x.sel.id, on: true }] })).toEqual([]);
    expect(from({ kind: "never", when: [{ ref: x.iso.id, on: true }, { ref: x.open, on: true }] })).toEqual([]);
    expect(from({ kind: "never", when: [{ ref: A, on: true }, { ref: "gone", on: true }] })).toEqual([]);
    // A signal's there or it isn't, and has no line: nothing's asked about it, but it can be what something's asked against.
    expect(from({ kind: "should", point: x.valve, when: [{ ref: A, on: true }] })).toEqual([]);
    expect(from({ kind: "never", when: [{ ref: A, on: true }, { ref: x.valve, on: false }], join: "and" })).toEqual([{ ref: A, while: [{ ref: x.valve, on: false }] }]);
    // A lamp can be what it's about.
    expect(from({ kind: "never", when: [{ ref: x.lamp.id, on: true }, { ref: A, on: false }] })).toEqual([{ ref: x.lamp.id, while: [{ ref: A, on: false }] }]);
  });
  test("an interlock is never on while, one for each condition, or all of them in one; what it made isn't asked twice", () => {
    const il = (join?: string) => ({ id: "il1", point: "Enable", when: [{ ref: x.open, on: false }, { ref: A, on: true }], ...(join ? { join } : {}) });
    const q = (join?: string) => bare(opened(x.p, { interlocks: { [x.fan.id]: [il(join)] }, expectations: [{ id: "x_il1_0", kind: "never", interlock: "il1", when: [{ ref: x.enable, on: true }, { ref: x.open, on: false }] }] }).logic?.never);
    expect(q("and")).toEqual([{ ref: x.enable, while: [{ ref: x.open, on: false }, { ref: A, on: true }] }]);
    for (const j of [undefined, "or"]) expect(q(j)).toEqual([{ ref: x.enable, while: [{ ref: x.open, on: false }] }, { ref: x.enable, while: [{ ref: A, on: true }] }]);
  });
  test("once in, they're what's asked of its logic: saved as that, with nothing left of what they were, and each the same when it's opened again", () => {
    const p = opened(x.p, { expectations: [{ id: "x1", kind: "should", point: x.enable, when: [{ ref: A, on: true }] }], simPins: [`watch:${A}`, "expect:x1"] });
    expect(p.simPins).toEqual([`watch:${A}`]);
    const j = JSON.parse(JSON.stringify(p));
    expect("expectations" in j || j.plant.some((it: object) => "interlocks" in it)).toBe(false);
    expect(parseProject(j).logic).toEqual(p.logic!);
    // Opened twice from the same file, they're the same ones.
    expect(opened(x.p, { expectations: [{ id: "x1", kind: "should", point: x.enable, when: [{ ref: A, on: true }] }] }).logic!.never[0]!.id).toBe(p.logic!.never[0]!.id);
  });
  test("a Design template's interlocks are its *never*s, where they ask against its own plant", () => {
    const plant = JSON.parse(JSON.stringify(x.p.plant)).map((it: { id: string; interlocks?: unknown }) => (it.id === x.fan.id ? { ...it, interlocks: [{ id: "a", point: "Enable", when: [{ ref: x.open, on: false }] }, { id: "b", point: "Enable", when: [{ ref: A, on: true }] }] } : it));
    expect(bare(parseDesignTemplate({ name: "AHU", plant }).never)).toEqual([{ ref: x.enable, while: [{ ref: x.open, on: false }] }]);
  });
  test("the examples': a fan's enable never on before its damper's open, or while the fire alarm isn't healthy, held by their wiring", () => {
    const all = (p: Project) => logicSaid(p).never.map((n) => neverRead(p, n));
    const [cp, bms] = [all(buildCp01(null).project), all(buildBms01(null).project)];
    expect(cp.map((n) => n.asked)).toEqual(["AHU-01-SF Enable never on while AHU-01-DMP-01 isn't open", "AHU-01-SF Enable always on while R11-16 is in", "AHU-01-EF Enable never on while AHU-01-DMP-02 isn't open", "AHU-01-EF Enable always on while R11-36 is in"]);
    expect(bms.map((n) => n.asked)).toEqual(["AHU-01-SF-01-VSD Enable never on while FA-IF-01 isn't healthy and FOS-01 Override isn't on", "AHU-01-EF-01-VSD Enable never on while AHU-01-DMP-02 isn't open"]);
    expect([...cp, ...bms].every((n) => n.held)).toBe(true);
    for (const p of [buildCp01(null).project, buildBms01(null).project]) expect(checkProject(p).filter((f) => f.group === "Logic")).toEqual([]);
  }, 60000);
});
