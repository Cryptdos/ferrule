/** v0.9 E233: a wire's end is picked up and dropped on another terminal, on a wire, or on bare paper. */
import { describe, expect, test } from "bun:test";
import { checkProject } from "./checks";
import { newProject, type Project, type Segment } from "./model";
import { addElement, addPage, connect, linkFromSource, moveWireEnd, setConductorCable, setWireColour, setWires, updateElement, wire } from "./ops";
import { renumber } from "./renumber";
import { terminalPoint } from "./symbols";
import { sizeOfLeg } from "./wiresizes";
import { keysFor } from "../web/keys";

/** A three-pole breaker over four terminals, its ways on the first three, the fourth and a lamp free. */
function board() {
  const p = newProject("t");
  const pg = p.pages[0]!;
  const q = addElement(p, pg.id, "fuse", [50, 24], { params: { poles: 3 } });
  const t = [0, 1, 2, 3].map((i) => addElement(p, pg.id, "terminal", [50 + 4 * i, 46]));
  const lamp = addElement(p, pg.id, "lamp", [80, 46]);
  const w = ["2", "4", "6"].map((n, i) => connect(p, pg.id, [q.id, n], [t[i]!.id, "1"]));
  renumber(p);
  return { p, pg, q, t, lamp, w };
}
const of = (p: Project, s: Segment) => p.conductors.find((c) => c.id === s.conductor)!;
const links = (p: Project) => p.pages.flatMap((x) => x.elements).filter((e) => e.symbol === "link");

describe("v0.9 E233: a wire's end is moved", () => {
  test("a loose end dropped on a terminal joins it: the link end goes, and the wire's the same one", () => {
    const { p, pg, q, t, lamp, w } = board();
    const it = w[2]!;
    setWires(p, pg.id, [it.id], { size: "2.5" });
    setConductorCable(p, it.conductor, "Cat6");
    setWireColour(p, pg.id, [it.id], "Vt");
    const was = { ...of(p, it) };
    expect(was.number).not.toBe("");
    updateElement(p, pg.id, q.id, { params: { poles: 2 } });
    expect(links(p).length).toBe(1);
    moveWireEnd(p, pg.id, it.id, "from", { terminal: [lamp.id, "+V"] });
    expect(links(p)).toEqual([]);
    expect([it.from, it.to]).toEqual([[lamp.id, "+V"], [t[2]!.id, "1"]]);
    const now = of(p, it);
    expect([now.number, it.ownSize, now.cable, it.colour, it.colourSet]).toEqual([was.number, "2.5", "Cat6", "Vt", true]);
    expect(now.terminals.length).toBe(2);
    expect(checkProject(p).filter((f) => /link end/.test(f.message))).toEqual([]);
  });

  test("an end dragged off one terminal to the next, its number with it, and what it left is a wire of its own", () => {
    const { p, pg, t, w } = board();
    const n = of(p, w[1]!).number;
    moveWireEnd(p, pg.id, w[1]!.id, "to", { terminal: [t[3]!.id, "1"] });
    expect(w[1]!.to).toEqual([t[3]!.id, "1"]);
    expect(of(p, w[1]!).number).toBe(n);
    // Where it left another wire behind, that one's a wire of its own: the one moved keeps the number.
    const on = connect(p, pg.id, [t[0]!.id, "1"], [t[1]!.id, "1"]);
    expect(on.conductor).toBe(w[0]!.conductor);
    const was = of(p, w[0]!).number;
    const far = addElement(p, pg.id, "terminal", [70, 46]);
    moveWireEnd(p, pg.id, w[0]!.id, "to", { terminal: [far.id, "1"] });
    expect(of(p, w[0]!).number).toBe(was);
    expect(on.conductor).not.toBe(w[0]!.conductor);
  });

  test("a leg of a larger wire leaves the number with it; a size set on one of its lengths stays on that (v0.9 E928)", () => {
    const { p, pg, t, w, lamp } = board();
    const far = addElement(p, pg.id, "terminal", [70, 46]);
    const on = connect(p, pg.id, [t[0]!.id, "2"], [t[1]!.id, "2"]);
    const n = of(p, on).number;
    expect(n).not.toBe("");
    setWires(p, pg.id, [on.id], { size: "4.0" });
    connect(p, pg.id, [t[1]!.id, "2"], [lamp.id, "-V"]);
    const leg = connect(p, pg.id, [lamp.id, "-V"], [t[2]!.id, "2"]);
    const all = of(p, leg);
    // On no supply, the one set is carried on to the rest of it.
    expect([of(p, on).id, leg.ownSize, sizeOfLeg(p, leg).size, all.terminals.length > 5]).toEqual([all.id, undefined, "4.0", true]);
    const was = all.number;
    moveWireEnd(p, pg.id, leg.id, "from", { terminal: [far.id, "1"] });
    // Two of its terminals go with the leg and the rest stay: the rest has the number.
    expect(of(p, on).number).toBe(was);
    expect(of(p, leg).id).not.toBe(of(p, on).id);
    expect([on.ownSize, sizeOfLeg(p, leg).size]).toEqual(["4.0", ""]);
    expect(w.length).toBe(3);
  });

  test("joined to another wire, it takes that one's number where it's the larger, as when one's drawn; as small as each other, the moved one's", () => {
    const { p, pg, t, w } = board();
    const [a, b] = [of(p, w[0]!).number, of(p, w[1]!).number];
    expect(a).not.toBe(b);
    moveWireEnd(p, pg.id, w[1]!.id, "to", { terminal: [t[0]!.id, "1"] });
    expect([of(p, w[0]!).number, of(p, w[1]!).number]).toEqual([b, b]);
    moveWireEnd(p, pg.id, w[2]!.id, "to", { terminal: [t[0]!.id, "1"] });
    expect(new Set(w.map((s) => of(p, s).number))).toEqual(new Set([b]));
  });

  test("off a rail, a colour it had from it is worked out again; along it, where it's dropped", () => {
    const { p, pg, lamp } = board();
    const rail = addElement(p, pg.id, "rail", [90, 30], { params: { name: "0 V", length: 30, colour: "Bk" } });
    const a = connect(p, pg.id, [rail.id, "10"], [lamp.id, "-V"]);
    expect(a.colour).toBe("Bk");
    const n = (of(p, a).number = "ZERO");
    const far = addElement(p, pg.id, "terminal", [130, 46]);
    moveWireEnd(p, pg.id, a.id, "from", { terminal: [far.id, "1"] });
    expect([a.colour, of(p, a).number]).toEqual([undefined, n]);
    moveWireEnd(p, pg.id, a.id, "from", { terminal: [rail.id, "20"] });
    expect([a.colour, of(p, a).number, a.from[1]]).toEqual(["Bk", n, "20"]);
  });

  test("dropped on bare paper it's left loose, and picked up again it joins", () => {
    const { p, pg, t, w } = board();
    const n = of(p, w[1]!).number;
    moveWireEnd(p, pg.id, w[1]!.id, "to", { free: [60, 60] });
    const [end] = links(p);
    expect(end && terminalPoint(end, "1")).toEqual([60, 60]);
    expect(w[1]!.to).toEqual([end!.id, "1"]);
    expect(of(p, w[1]!).number).toBe(n);
    // Moved on over bare paper, it's the same link end.
    moveWireEnd(p, pg.id, w[1]!.id, "to", { free: [70, 62] });
    expect(links(p).map((e) => [e.id, terminalPoint(e, "1")])).toEqual([[end!.id, [70, 62]]]);
    moveWireEnd(p, pg.id, w[1]!.id, "to", { terminal: [t[1]!.id, "1"] });
    expect(links(p)).toEqual([]);
    expect(of(p, w[1]!).number).toBe(n);
  });

  test("dropped on a wire it tees in, and an end at a tee leaves it: the two left are one wire again", () => {
    const { p, pg, t, w } = board();
    const tees = () => pg.elements.filter((e) => e.symbol === "junction");
    const on = pg.segments.find((s) => s.id === w[0]!.id)!;
    moveWireEnd(p, pg.id, w[1]!.id, "to", { wire: on.id, at: [50, 36] });
    expect(tees().map((e) => e.pos)).toEqual([[50, 36]]);
    expect(w[1]!.to[0]).toBe(tees()[0]!.id);
    expect(pg.segments.length).toBe(4);
    moveWireEnd(p, pg.id, w[1]!.id, "to", { terminal: [t[1]!.id, "1"] });
    expect(tees()).toEqual([]);
    expect(pg.segments.length).toBe(3);
    // Back on a wire already teed into, at the same tee, then along it: it moves down the wire it's on.
    moveWireEnd(p, pg.id, w[1]!.id, "to", { wire: pg.segments.find((s) => s.to[0] === t[0]!.id || s.from[0] === t[0]!.id)!.id, at: [50, 36] });
    const low = pg.segments.find((s) => s !== w[1] && [s.from[0], s.to[0]].includes(t[0]!.id))!;
    moveWireEnd(p, pg.id, w[1]!.id, "to", { wire: low.id, at: [50, 41] });
    expect(tees().map((e) => e.pos)).toEqual([[50, 41]]);
    expect(pg.segments.length).toBe(4);
  });

  test("what a drawn wire can't join, it can't: it says why and nothing's changed", () => {
    const { p, pg, t, w } = board();
    const before = JSON.stringify(p);
    expect(() => moveWireEnd(p, pg.id, w[1]!.id, "to", { terminal: w[1]!.from })).toThrow(/terminal to itself/);
    const two = connect(p, pg.id, w[0]!.from, [t[3]!.id, "1"]);
    expect(() => moveWireEnd(p, pg.id, two.id, "to", { terminal: [t[0]!.id, "1"] })).toThrow(/already wired together/);
    expect(() => moveWireEnd(p, pg.id, w[1]!.id, "to", { wire: w[1]!.id, at: [53, 30] })).toThrow(/end on itself/);
    const loose = wire(p, pg.id, { terminal: [t[3]!.id, "2"] }, { free: [62, 60] });
    expect(() => moveWireEnd(p, pg.id, w[1]!.id, "to", { terminal: loose.to })).toThrow(/end of one wire/);
    // Back where it was, it's nothing at all.
    const q = board();
    const same = JSON.stringify(q.p);
    moveWireEnd(q.p, q.pg.id, q.w[1]!.id, "to", { terminal: q.w[1]!.to });
    expect(JSON.stringify(q.p)).toBe(same);
    expect(before.length).toBeGreaterThan(0);
  });

  test("a link end linked with another sheet's isn't joined, but moves with its partner", () => {
    const { p, pg, t, w } = board();
    const two = addPage(p, "Two");
    const away = wire(p, pg.id, { terminal: [t[3]!.id, "2"] }, { free: [62, 60] });
    const far = addElement(p, two.id, "terminal", [50, 40]);
    const back = wire(p, two.id, { free: [50, 20] }, { terminal: [far.id, "1"] });
    linkFromSource(p, away.to[0], back.from[0]);
    expect(() => moveWireEnd(p, pg.id, away.id, "to", { terminal: [t[0]!.id, "2"] })).toThrow(/carries on to another sheet/);
    moveWireEnd(p, pg.id, away.id, "to", { free: [66, 64] });
    const end = pg.elements.find((e) => e.id === away.to[0])!;
    expect([terminalPoint(end, "1"), end.links]).toEqual([[66, 64], [back.from[0]]]);
    expect(w.length).toBe(3);
  });

  test("the bar says it over a wire and over a link end (R41)", () => {
    for (const on of ["wire", "link"] as const) expect(keysFor("draft", [on]).map((r) => r.id)).toContain("wire-end");
  });
});
