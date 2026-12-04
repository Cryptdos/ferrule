/** v0.8 x2 step 5: E65 and E68 (what's a field wire), E66 (a field link doesn't carry a number across). */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addElement, addSupply, connect, setBoundary, setWireColour, setWireKind } from "./ops";
import { parseProject } from "./validate";
import { controlBusbars } from "./testing";
import { renumber } from "./renumber";
import { refreshConductors } from "./conductors";
import * as sim from "./sim";
import { isFieldWire } from "./wires";

describe("v0.8 E65: a wire on a boundary terminal's field side is a field wire", () => {
  function strip() {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    setBoundary(p, pg, 50);
    const a = addElement(p, pg, "terminal", [40, 50]);
    const b = addElement(p, pg, "terminal", [44, 50]);
    expect(a.params.onBlock).toBe(true);
    return { p, pg, a, b, page: p.pages[0]! };
  }
  test("a link below the boundary between two terminals' field sides is a field wire; between their panel sides it isn't", () => {
    const { p, pg, a, b, page } = strip();
    const below = connect(p, pg, [a.id, "2"], [b.id, "2"]);
    const above = connect(p, pg, [a.id, "1"], [b.id, "1"]);
    expect(isFieldWire(page, below)).toBe(true);
    expect(isFieldWire(page, above)).toBe(false);
  });
  test("Kind set by hand wins either way", () => {
    const { p, pg, a, b, page } = strip();
    const below = connect(p, pg, [a.id, "2"], [b.id, "2"]);
    below.field = false;
    expect(isFieldWire(page, below)).toBe(false);
    const above = connect(p, pg, [a.id, "1"], [b.id, "1"]);
    above.field = true;
    expect(isFieldWire(page, above)).toBe(true);
  });
  test("a terminal off the boundary is the panel's on both sides", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    setBoundary(p, pg, 50);
    const a = addElement(p, pg, "terminal", [40, 30]);
    const b = addElement(p, pg, "terminal", [44, 30]);
    expect(isFieldWire(p.pages[0]!, connect(p, pg, [a.id, "2"], [b.id, "2"]))).toBe(false);
  });
});

describe("v0.8 E68, turned round by E82: an Incoming supply's legs are field wires only when set by hand", () => {
  test("a leg on its arrow is an ordinary panel wire, coloured from the arrow; Kind set to Field, it's a field wire and loses its colour", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const s = addSupply(p, { name: "Mains", voltage: 230, system: "1ph", conductors: [{ colour: "Bn" }, { colour: "Bu" }] });
    const sup = addElement(p, pg, "supply", [20, 10], { params: { supply: s.id, system: "1ph" } });
    const q = addElement(p, pg, "isolator", [20, 25], { params: { poles: 2 } });
    const leg = connect(p, pg, [sup.id, "L"], [q.id, "1"]);
    expect(isFieldWire(p.pages[0]!, leg)).toBe(false);
    expect(p.pages[0]!.segments[0]!.colour).toBe("Bn");
    // Its colour is kept as the file is read.
    expect(parseProject(JSON.parse(JSON.stringify(p))).pages[0]!.segments[0]!.colour).toBe("Bn");
    setWireKind(p, pg, [leg.id], { field: true });
    const seg = p.pages[0]!.segments[0]!;
    expect(isFieldWire(p.pages[0]!, seg)).toBe(true);
    expect(seg.colour).toBeUndefined();
    // Its cores can be coloured by hand (v0.8 E90).
    setWireColour(p, pg, [leg.id], "Bn");
    expect(seg.colour).toBe("Bn");
  });
});

describe("v0.8 E66: a field link straight between two panel terminals doesn't carry a number across", () => {
  /** +V out on 1-38, linked below the boundary to 1-39, and 1-39 back onto 0 V (your test). */
  function link() {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const { cct, ov } = controlBusbars(p, pg);
    setBoundary(p, pg, 50);
    const t38 = addElement(p, pg, "terminal", [38, 50]);
    const t39 = addElement(p, pg, "terminal", [41, 50]);
    const out = connect(p, pg, [cct.id, "38"], [t38.id, "1"]);
    const lk = connect(p, pg, [t38.id, "2"], [t39.id, "2"]);
    const back = connect(p, pg, [t39.id, "1"], [ov.id, "41"]);
    renumber(p);
    const num = (seg: { conductor: string }) => p.conductors.find((c) => c.id === seg.conductor)!.number;
    return { p, out, lk, back, num, page: p.pages[0]! };
  }
  test("each side keeps its own potential's number: out on +V's, back onto 0 V's", () => {
    const { p, out, lk, back, num, page } = link();
    expect(isFieldWire(page, lk)).toBe(true);
    const tag = (n: string) => String(p.distributions.find((d) => d.name === n)!.tag);
    expect(num(out)).toBe(tag("CCT"));
    expect(num(back)).toBe(tag("0V"));
    expect(out.conductor).not.toBe(back.conductor);
    // The link is its first end's.
    expect(lk.conductor).toBe(out.conductor);
  });
  test("Simulate still goes through it: the link shorts +V to 0 V", () => {
    const { p } = link();
    expect(sim.initialState(sim.compile(p)).short).toBe(true);
  });
  test("set to Panel wiring by hand, it's an ordinary wire again and joins them", () => {
    const { p, lk, out, back } = link();
    lk.field = false;
    refreshConductors(p);
    expect(out.conductor).toBe(back.conductor);
  });
});
