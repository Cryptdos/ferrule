/** v0.9 E864: a line marked right is held by what its wiring does, and says so when that changes. */
import { describe, expect, test } from "bun:test";
import { buildCp02 } from "../bench/cp02";
import { checkProject } from "./checks";
import { asks, holds, logicOf, type Term } from "./logic";
import { apart, lineFor, logicSaid, not, standOf, tidyLogic, wiredOf } from "./logicask";
import { letGo, markRight } from "./logicops";
import { speaker } from "./logicsaid";
import { termKey, TooLong, type Wired } from "./logicsteady";
import { FORMAT_VERSION, type Element, type Project, clone } from "./model";
import { deleteElements, deleteSegments, linkContact, updateElement, updatePoint } from "./ops";
import { everyState, logicAtRandom, logicPanel, topToFoot } from "./testing";
import { parseProject } from "./validate";

/** A relay with a button, a fault's closed contact and another relay's in its line, and that other with two things in its own. */
function pump() {
  const x = logicPanel();
  const [k, other] = [x.put("coil", 20, 66, { label: "PUMP" }), x.put("coil", 70, 66, { label: "OTHER" })];
  const run = x.put("pushbutton", 20, 30, { label: "RUN" });
  const fault = x.put("contact", 20, 42, { label: "FAULT", params: { contact: "nc" } });
  const out = x.put("contact", 20, 54, { params: { contact: "nc" } });
  linkContact(x.p, out.id, other.id);
  x.chain([x.cct.id, "20"], [run, fault, out], [k.id, "A1"]);
  const [a, b] = [x.put("pushbutton", 70, 30, { label: "ONE" }), x.put("pushbutton", 70, 42, { label: "TWO" })];
  x.chain([x.cct.id, "70"], [a, b], [other.id, "A1"]);
  for (const e of [k, other]) x.w([e.id, "A2"], [x.ov.id, String(e.pos[0])]);
  const stand = (p: Project = x.p) => { const logic = logicOf(p); const s = speaker(p, logic); return standOf(p, logicSaid(p), lineFor(logic, k.id)!, wiredOf(p, logic, s)); };
  const says = (p: Project = x.p) => checkProject(p).filter((f) => f.group === "Logic").map((f) => `${f.level}: ${f.message}`);
  markRight(x.p, [lineFor(logicOf(x.p), k.id)!]);
  return { ...x, k, other, run, fault, out, a, b, stand, says };
}
const wired = (p: Project, pg: { id: string; segments: { id: string; from: readonly [string, string]; to: readonly [string, string] }[] }, e: Element) => pg.segments.filter((s) => s.from[0] === e.id || s.to[0] === e.id).map((s) => s.id);

describe("v0.9 E864: a line marked right", () => {
  test("says nothing while it does as it did, and nothing's said of one not marked", () => {
    const x = pump();
    expect([x.stand().is, x.says()]).toEqual(["right", []]);
    letGo(x.p, [x.k.id]);
    expect([x.stand().is, x.p.logic]).toEqual(["none", undefined]);
  });

  test("it's what the wiring does, never how it's drawn: its contacts the other way round, or a relay's contact in place of what works it", () => {
    const x = pump();
    for (const e of [x.run, x.fault, x.out]) deleteSegments(x.p, x.pg.id, wired(x.p, x.pg, e));
    x.chain([x.cct.id, "20"], [x.out, x.run, x.fault], [x.k.id, "A1"]);
    expect(x.stand().is).toBe("right");
    // The fault through a relay of its own.
    const fk = x.put("coil", 110, 66);
    x.chain([x.cct.id, "110"], [x.put("contact", 110, 40, { label: "FAULT 2", params: { contact: "no" } })], [fk.id, "A1"]);
    x.w([fk.id, "A2"], [x.ov.id, "110"]);
    // What works the other relay, in place of its contact: neither of two not pressed.
    deleteSegments(x.p, x.pg.id, [...wired(x.p, x.pg, x.out)]);
    const two = [x.a, x.b].map((by, i) => { const c = x.put("contact", 20 + 8 * i, 54, { params: { contact: "nc" } }); linkContact(x.p, c.id, by.id); return c; });
    for (const c of two) x.chain([x.cct.id, "20"], [c], [x.run.id, topToFoot(x.run)[0]]);
    expect([x.stand().is, x.says()]).toEqual(["right", []]);
  });

  test("changed: the case that shows it, in words, a part that's gone never in them; as it was again, it's right", () => {
    const x = pump();
    const was = clone(x.p);
    // The other relay's contact wired round: the pump comes on over it, though that relay's still worked as it was.
    deleteSegments(x.p, x.pg.id, wired(x.p, x.pg, x.out));
    x.w([x.fault.id, topToFoot(x.fault)[1]], [x.k.id, "A1"]);
    const s = x.stand();
    expect(s.is).toBe("changed");
    expect(x.says()).toEqual(["warning: Sheet 1: R? Pump has changed since you marked it right: with Run pressed and R? in, it's on now, and was off"]);
    deleteElements(x.p, x.pg.id, [x.other.id, x.out.id]);
    expect([x.stand().is, x.says()]).toEqual(["right", []]);
    // The fault's contact gone: nothing to say of it but that it was off and is on.
    deleteSegments(x.p, x.pg.id, wired(x.p, x.pg, x.fault));
    x.w([x.run.id, topToFoot(x.run)[1]], [x.k.id, "A1"]);
    expect(x.says()).toEqual(["warning: Sheet 1: R? Pump has changed since you marked it right: with Run pressed and Fault not closed, it's on now, and was off"]);
    x.p.pages = was.pages;
    x.p.conductors = was.conductors;
    expect(x.stand().is).toBe("right");
  });

  test("the other of two that keep each other out: its contact gone is a change, though the first now drops out for it", () => {
    const x = logicPanel();
    const [a, b] = [x.put("coil", 20, 66, { label: "A" }), x.put("coil", 50, 66, { label: "B" })];
    const con = (k: Element, at: number) => { const c = x.put("contact", at, 50, { params: { contact: "nc" } }); linkContact(x.p, c.id, k.id); return c; };
    const [oa, ob] = [con(b, 20), con(a, 50)];
    x.chain([x.cct.id, "20"], [x.put("pushbutton", 20, 30, { label: "RUN A" }), oa], [a.id, "A1"]);
    const run = x.put("pushbutton", 50, 30, { label: "RUN B" });
    x.chain([x.cct.id, "50"], [run, ob], [b.id, "A1"]);
    for (const e of [a, b]) x.w([e.id, "A2"], [x.ov.id, String(e.pos[0])]);
    markRight(x.p, logicOf(x.p).lines);
    expect(checkProject(x.p).filter((f) => f.group === "Logic")).toEqual([]);
    deleteSegments(x.p, x.pg.id, wired(x.p, x.pg, ob));
    x.w([run.id, topToFoot(run)[1]], [b.id, "A1"]);
    expect(checkProject(x.p).filter((f) => f.group === "Logic").map((f) => f.message)).toEqual(["Sheet 1: R? B has changed since you marked it right: with Run B pressed and R? in, it's on now, and was off"]);
  });

  test("with no way left to it, and with nothing left to ask it of, it says so", () => {
    const x = pump();
    deleteSegments(x.p, x.pg.id, wired(x.p, x.pg, x.run));
    expect(x.says()).toEqual(["warning: Sheet 1: R? Pump was marked right in Logic, and nothing brings it on now"]);
  });

  test("Check has it in Logic, at the thing itself, its line a press away", () => {
    const x = pump();
    deleteSegments(x.p, x.pg.id, wired(x.p, x.pg, x.run));
    const f = checkProject(x.p).find((q) => q.group === "Logic")!;
    expect([f.logic, f.pageId, f.ids]).toEqual([x.k.id, x.pg.id, [x.k.id]]);
  });
});

describe("v0.9 E864: in the file", () => {
  const file = (p: Project) => JSON.parse(JSON.stringify(p)) as Record<string, unknown> & { logic?: { right: Record<string, unknown>[]; never: Record<string, unknown>[] } };
  test("kept and read back, the format unmoved; nothing said is nothing in it", () => {
    const x = pump();
    const again = parseProject(file(x.p));
    expect(again.logic).toEqual(x.p.logic!);
    expect(x.stand(again).is).toBe("right");
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(140);
    letGo(x.p, [x.k.id]);
    expect("logic" in file(x.p)).toBe(false);
    expect(parseProject(file(x.p)).logic).toBeUndefined();
  });
  test("what isn't as it's written is left out, the rest as it was", () => {
    const x = pump();
    const read = (f: (l: { right: Record<string, unknown>[]; never: Record<string, unknown>[] }) => void) => { const j = file(x.p); f(j.logic!); return parseProject(j).logic; };
    const mine = x.p.logic!.right[0]!;
    expect(read((l) => void l.right.push({ ref: 7, was: mine.was }, { ref: x.other.id, was: { op: "xor", of: [] } }, { ref: x.other.id, was: { op: "is", kind: "thing", ref: "a", on: true } }))?.right).toEqual([mine]);
    expect(read((l) => void l.never.push({ id: "nv_1", ref: x.k.id, while: "TEST" }, { ref: x.k.id, while: [{ ref: x.a.id }] }, { id: "nv_2", ref: x.k.id, while: [{ ref: x.a.id }] }))?.never).toEqual([{ id: "nv_2", ref: x.k.id, while: [{ ref: x.a.id, on: true }] }]);
    expect(read((l) => void (l.right = []))).toBeUndefined();
  });
  test("it follows a point renamed, and goes with its part, back with it where that's undone", () => {
    const p = buildCp02(null).project;
    const of = (ref: string) => { const m = /^plant:([^:]+):(.+)$/.exec(ref)!; return { item: m[1]!, name: m[2]! }; };
    // A plant's point that's worked, and one another line asks about.
    const line = (ref: string) => lineFor(logicOf(p), ref)!;
    const works = logicOf(p).lines.find((q) => q.out.kind === "plant")!;
    const asked = logicOf(p).lines.find((q) => asks(q.when).some((t) => t.ref.startsWith("plant:") && of(t.ref).item !== of(works.id).item))!;
    const at = asks(asked.when).find((t) => t.ref.startsWith("plant:"))!.ref;
    markRight(p, [works, asked]);
    const right = () => { const logic = logicOf(p); const by = wiredOf(p, logic, speaker(p, logic)); return logicSaid(p).right.map((r) => standOf(p, logicSaid(p), line(r.ref), by).is); };
    expect(right()).toEqual(["right", "right"]);
    for (const [i, ref] of [works.id, at].entries()) updatePoint(p, of(ref).item, of(ref).name, { name: `Renamed ${i}` });
    expect(logicSaid(p).right.map((r) => r.ref)).toContain(`plant:${of(works.id).item}:Renamed 0`);
    expect(asks(line(asked.id).when).map((t) => t.ref)).toContain(`plant:${of(at).item}:Renamed 1`);
    expect(right()).toEqual(["right", "right"]);
    const x = pump();
    const before = clone(x.p);
    deleteElements(x.p, x.pg.id, [x.k.id]);
    expect([logicSaid(x.p).right, x.p.logic?.right.length]).toEqual([[], 1]);
    x.p.pages = before.pages;
    expect(logicSaid(x.p).right.length).toBe(1);
    deleteElements(x.p, x.pg.id, [x.k.id]);
    tidyLogic(x.p);
    expect(x.p.logic).toBeUndefined();
  }, 60000);
});

describe("v0.9 E864: where two differ, looked for and counted", () => {
  test("as every state has it, over four hundred made at random", () => {
    const relays = ["K1", "K2", "K3"];
    let differ = 0;
    for (let i = 0; i < 400; i++) {
      const r = logicAtRandom(i);
      // Relays that ask of each other, and come round: an interlocked pair among them.
      const lines = new Map(relays.slice(0, 2 + (i % 2)).map((k) => [termKey({ kind: "relay", ref: k }), r.logic(relays.filter((q) => q !== k))]));
      const by: Wired = { lines, positions: () => 3, usual: () => 0 };
      const [was, now] = [r.logic(relays), r.logic(relays)];
      const states = everyState(lines, [was, now]);
      const ways = { on: states.filter((is) => holds(now, is) && !holds(was, is)), off: states.filter((is) => !holds(now, is) && holds(was, is)) };
      let d: ReturnType<typeof apart>;
      try {
        d = apart(was, now, by);
      } catch (e) {
        if (e instanceof TooLong) continue;
        throw e;
      }
      if (!ways.on.length && !ways.off.length) {
        expect(d).toBeUndefined();
        continue;
      }
      differ++;
      expect(d).toBeDefined();
      const side = "on" in d! ? "on" : "off";
      // What's said of it is so in one of the states that show it.
      const said = "on" in d! ? d!.on : (d as { off: Term[] }).off;
      expect(ways[side].some((is) => said.every(is))).toBe(true);
    }
    expect(differ).toBeGreaterThan(150);
  }, 60000);

  test("the other way about is the other way about", () => {
    for (let i = 0; i < 200; i++) {
      const x = logicAtRandom(i).logic(["K1", "K2"]);
      const y = not(x, () => 3);
      for (const is of everyState(new Map(), [x])) expect(holds(y, is)).toBe(!holds(x, is));
    }
  }, 60000);
});
