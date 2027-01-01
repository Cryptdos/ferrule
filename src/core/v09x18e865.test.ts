/** v0.9 E865: *never on while*, asked of the wiring: held or not for every way the contacts can be, and if not, how. */
import { describe, expect, test } from "bun:test";
import { buildCp02 } from "../bench/cp02";
import { checkProject } from "./checks";
import { holds, logicOf, type DrawnLogic, type Logic, type Term } from "./logic";
import { lineFor, neverHolds, notHeldShort, notHeldWords, whileOf, wiredOf } from "./logicask";
import { askNever, changeNever, dropNever } from "./logicops";
import { speaker } from "./logicsaid";
import { termKey, type Wired } from "./logicsteady";
import type { Element, Never, While } from "./model";
import { designTemplateOf, duplicatePlant, insertDesignTemplate } from "./design";
import { deleteElements, deleteSegments, linkContact } from "./ops";
import { everyState, logicAtRandom, logicPanel, topToFoot } from "./testing";

/** Two relays, each by a button of its own, and what's put between. */
function pair(between: { a?: boolean; b?: boolean } = {}) {
  const x = logicPanel();
  const [a, b] = [x.put("coil", 20, 66, { label: "A" }), x.put("coil", 50, 66, { label: "B" })];
  const con = (k: Element, at: number, y = 50, contact = "nc") => { const c = x.put("contact", at, y, { params: { contact } }); linkContact(x.p, c.id, k.id); return c; };
  const [ra, rb] = [x.put("pushbutton", 20, 30, { label: "RUN A" }), x.put("pushbutton", 50, 30, { label: "RUN B" })];
  x.chain([x.cct.id, "20"], [ra, ...(between.a ? [con(b, 20)] : [])], [a.id, "A1"]);
  x.chain([x.cct.id, "50"], [rb, ...(between.b ? [con(a, 50)] : [])], [b.id, "A1"]);
  for (const e of [a, b]) x.w([e.id, "A2"], [x.ov.id, String(e.pos[0])]);
  const judge = (ref: string, list: While[], always = false) => {
    const id = askNever(x.p, ref, list, { always });
    const n = x.p.logic!.never.find((q) => q.id === id)!;
    const logic = logicOf(x.p);
    const s = speaker(x.p, logic);
    const during = whileOf(x.p, n)!;
    const h = neverHolds(logic, n, during, lineFor(logic, ref)!, wiredOf(x.p, logic, s));
    dropNever(x.p, id);
    return h.ok ? "held" : notHeldWords(s, n, during, h);
  };
  return { ...x, a, b, ra, rb, con, judge };
}
const on = (e: Element): While[] => [{ ref: e.id, on: true }];

describe("v0.9 E865: never on while", () => {
  test("held by the other's closed contact; with none, nothing in its wiring looks at it, and how it comes about", () => {
    const x = pair({ a: true });
    expect(x.judge(x.a.id, on(x.b))).toBe("held");
    const y = pair();
    expect(y.judge(y.a.id, on(y.b))).toBe("nothing in its wiring looks at R?, so it can be on with Run A pressed");
  });
  test("one way isn't both: the one with no contact in its wiring still comes on over the other", () => {
    const x = pair({ a: true });
    expect(x.judge(x.b.id, on(x.a))).toBe("nothing in its wiring looks at R?, so it can be on with Run B pressed");
    const y = pair({ a: true, b: true });
    expect([y.judge(y.a.id, on(y.b)), y.judge(y.b.id, on(y.a))]).toEqual(["held", "held"]);
  });
  test("by a switch that can't be in two places: the one's only in where the other's not fed", () => {
    const logic: Logic[] = [[0], [2]].map((at) => ({ op: "is", kind: "switch", ref: "S", on: true, at, by: [] }));
    const by: Wired = { lines: new Map([["relay:A", logic[0]!]]), positions: () => 3, usual: () => 0 };
    const drawn = { lines: [{ id: "A", out: { ref: "A", kind: "relay" }, when: logic[0]!, key: "", works: [] }] } as unknown as DrawnLogic;
    const n: Never = { id: "n", ref: "B", while: [{ ref: "A", on: true }] };
    const during: Term[] = [{ op: "is", kind: "relay", ref: "A", on: true, by: [] }];
    expect(neverHolds(drawn, n, during, { out: { ref: "B", kind: "relay" }, when: logic[1]! }, by).ok).toBe(true);
    expect(neverHolds(drawn, n, during, { out: { ref: "B", kind: "relay" }, when: logic[0]! }, by).ok).toBe(false);
  });
  test("one that holds itself in isn't let off by a contact in its start alone", () => {
    const x = logicPanel();
    const [k, o] = [x.put("coil", 20, 66, { label: "FAN" }), x.put("coil", 60, 66, { label: "OTHER" })];
    const con = (by: Element, at: number, y: number, contact: string) => { const c = x.put("contact", at, y, { params: { contact } }); linkContact(x.p, c.id, by.id); return c; };
    const start = x.put("pushbutton", 20, 30, { label: "START" });
    const keep = con(o, 20, 44, "nc");
    const own = con(k, 32, 44, "no");
    x.chain([x.cct.id, "20"], [start, keep], [k.id, "A1"]);
    x.chain([x.cct.id, "32"], [own], [k.id, "A1"]);
    x.chain([x.cct.id, "60"], [x.put("pushbutton", 60, 30, { label: "GO" })], [o.id, "A1"]);
    for (const e of [k, o]) x.w([e.id, "A2"], [x.ov.id, String(e.pos[0])]);
    const ask = () => checkProject(x.p).filter((f) => f.group === "Logic").map((f) => `${f.level}: ${f.message}`);
    askNever(x.p, k.id, on(o));
    expect(ask()).toEqual(["error: Sheet 1: R? Fan can be on while R? is in: it's still on with R? in"]);
    // Before the two of them, it's held.
    deleteSegments(x.p, x.pg.id, x.pg.segments.filter((s) => [s.from[0], s.to[0]].includes(own.id)).map((s) => s.id));
    x.chain([start.id, topToFoot(start)[0]], [own], [keep.id, topToFoot(keep)[0]]);
    expect(ask()).toEqual([]);
  });
  test("always on while: a heater that drops out with its fan is never on without it; one that doesn't look at it is", () => {
    const made = (looks: boolean) => {
      const x = logicPanel();
      const [fan, heater] = [x.put("coil", 20, 66, { label: "FAN" }), x.put("coil", 60, 66, { label: "HEATER" })];
      const c = x.put("contact", 60, 46);
      linkContact(x.p, c.id, fan.id);
      x.chain([x.cct.id, "20"], [x.put("pushbutton", 20, 30, { label: "RUN" })], [fan.id, "A1"]);
      x.chain([x.cct.id, "60"], [x.put("pushbutton", 60, 30, { label: "HEAT" }), ...(looks ? [c] : [])], [heater.id, "A1"]);
      for (const e of [fan, heater]) x.w([e.id, "A2"], [x.ov.id, String(e.pos[0])]);
      askNever(x.p, fan.id, on(heater), { always: true });
      return checkProject(x.p).filter((f) => f.group === "Logic").map((f) => f.message);
    };
    expect(made(true)).toEqual([]);
    expect(made(false)).toEqual(["Sheet 1: R? Fan isn't always on while R? is in: nothing in its wiring looks at R?, so it isn't kept on"]);
  });
  test("asked before it's wired says nothing till it is; against one that's gone, that it's to be asked again", () => {
    const x = pair();
    const spare = x.put("coil", 90, 66, { label: "SPARE" });
    const said = () => checkProject(x.p).filter((f) => f.group === "Logic").map((f) => `${f.level}: ${f.message}`);
    askNever(x.p, spare.id, on(x.a));
    expect(said()).toEqual([]);
    // Against one nothing feeds yet: it's still to be kept out by it.
    askNever(x.p, x.a.id, on(spare));
    expect(said()).toEqual(["error: Sheet 1: R? A can be on while R? is in: nothing in its wiring looks at R?, so it can be on with Run A pressed"]);
    deleteElements(x.p, x.pg.id, [spare.id]);
    expect(said()).toEqual(["warning: Sheet 1: R? A is never on while something that's gone: take it away in Logic, or ask it again"]);
  });
  test("what can't be asked is refused, and changing one is refused the same", () => {
    const x = pair();
    const note = x.put("text", 90, 30, { label: "NOTE" });
    expect(() => askNever(x.p, "gone", on(x.a))).toThrow("That isn't on the drawing");
    expect(() => askNever(x.p, x.a.id, [])).toThrow("Say what it's never to be on during");
    expect(() => askNever(x.p, x.a.id, on(x.a))).toThrow("It can't be asked against itself");
    expect(() => askNever(x.p, x.a.id, on(note))).toThrow("Pick a point, a rail or a part that can be on or off");
    const id = askNever(x.p, x.a.id, on(x.b), { why: " Clash " });
    expect(x.p.logic!.never).toEqual([{ id, ref: x.a.id, while: [{ ref: x.b.id, on: true }], why: "Clash" }]);
    changeNever(x.p, id, { always: true });
    expect(x.p.logic!.never[0]!.always).toBe(true);
    changeNever(x.p, id, { always: false, while: [{ ref: x.b.id, on: false }] });
    expect(x.p.logic!.never).toEqual([{ id, ref: x.a.id, while: [{ ref: x.b.id, on: false }], why: "Clash" }]);
    expect(() => changeNever(x.p, id, { while: on(x.a) })).toThrow("It can't be asked against itself");
    dropNever(x.p, id);
    expect(x.p.logic).toBeUndefined();
  });
  test("beside its picture it's shorter: not wired, or not held, and with what", () => {
    const x = pair();
    const logic = logicOf(x.p);
    const s = speaker(x.p, logic);
    const n: Never = { id: "n", ref: x.a.id, while: on(x.b) };
    const press: Term = { op: "is", kind: "input", ref: x.ra.id, on: true, by: [] };
    expect(notHeldShort(s, n, { ok: false, how: [press], blind: true })).toBe("Not wired: on with Run A pressed");
    expect(notHeldShort(s, n, { ok: false, how: [press], blind: false })).toBe("Not held: on with Run A pressed");
    expect(notHeldShort(s, n, { ok: false, how: [], blind: true })).toBe("Not wired: it stays on");
    expect(notHeldShort(s, { ...n, always: true }, { ok: false, how: [], blind: true })).toBe("Not wired: it isn't kept on");
    expect(notHeldShort(s, n, { ok: false, how: [], blind: false, long: true })).toBe("Too much goes into it to work through");
  });
  test("a plant's own go with its copies and into its template; one against another plant's with the copies, as it is", () => {
    const p = buildCp02(null).project;
    const two = p.plant.filter((q) => !q.module && (q.points?.length ?? 0) > 1).slice(0, 2);
    const [mine, other] = two as [(typeof two)[0], (typeof two)[0]];
    const ref = (q: typeof mine, i: number) => `plant:${q.id}:${q.points![i]!.name}`;
    askNever(p, ref(mine, 0), [{ ref: ref(mine, 1), on: true }]);
    askNever(p, ref(mine, 0), [{ ref: ref(other, 0), on: true }]);
    const copy = duplicatePlant(p, [mine.id]).plant[0]!;
    const asked = p.logic!.never.filter((n) => n.ref === ref(copy, 0)).map((n) => n.while[0]!.ref);
    expect(asked).toEqual([ref(copy, 1), ref(other, 0)]);
    const t = designTemplateOf(p, [mine.id], "One");
    expect(t.never?.length).toBe(1);
    const had = p.logic!.never.length;
    const put = insertDesignTemplate(p, t).plant[0]!;
    const last = p.logic!.never.at(-1)!;
    expect([p.logic!.never.length, last.ref, last.while[0]!.ref]).toEqual([had + 1, ref(put, 0), ref(put, 1)]);
  }, 60000);
});

describe("v0.9 E865: held or not, counted", () => {
  test("as every way the contacts can be has it, over six hundred made at random", () => {
    const relays = ["K1", "K2", "K3"];
    const tally = { held: 0, not: 0 };
    for (let i = 0; i < 600; i++) {
      const r = logicAtRandom(i);
      // The thing itself is K1: the rest may look at it, and it at itself.
      const lines = new Map<string, Logic>(relays.map((k) => [termKey({ kind: "relay", ref: k }), r.logic(k === "K1" ? relays : relays.filter((q) => q !== k))]));
      const by: Wired = { lines, positions: () => 3, usual: () => 0 };
      const logic = { lines: [...lines].map(([k, when]) => ({ id: k.slice(6), out: { ref: k.slice(6), kind: "relay" }, when, key: "", works: [] })) } as unknown as DrawnLogic;
      const l = logic.lines[0]!;
      const always = i % 3 === 0;
      const during: Term[] = [{ op: "is", kind: "relay", ref: "K2", on: r.rnd() < 0.7, by: [] }];
      const n: Never = { id: "n", ref: "K1", while: [], ...(always ? { always: true } : {}) };
      const h = neverHolds(logic, n, during, l, by);
      if (!h.ok && h.long) continue;
      // Never: what it's as now is free of what the rest had of it. Always: once it's all settled.
      const rest = new Map(lines);
      if (!always) rest.delete("relay:K1");
      const bad = everyState(rest, [...during, l.when]).filter((is) => during.every(is) && holds(l.when, is) !== always);
      expect(h.ok).toBe(!bad.length);
      tally[h.ok ? "held" : "not"]++;
      if (!h.ok) expect(bad.some((is) => h.how.every(is))).toBe(true);
    }
    expect(tally.held).toBeGreaterThan(60);
    expect(tally.not).toBeGreaterThan(200);
  }, 60000);
});
