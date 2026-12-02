/** v0.8 x2 step 5: E65 and E68 (what's a field wire), E66 (a field link doesn't carry a number across). */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addElement, addSupply, connect, setBoundary, setWireColour } from "./ops";
import { parseProject } from "./validate";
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

describe("v0.8 E68: the legs on an Incoming supply's arrows are field wires", () => {
  test("above the boundary or with none, a leg on its arrow is a field wire; it can't be coloured, and a colour in a file is dropped as it's read", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const s = addSupply(p, { name: "Mains", voltage: 230, system: "1ph", conductors: [{ colour: "Bn" }, { colour: "Bu" }] });
    const sup = addElement(p, pg, "supply", [20, 10], { params: { supply: s.id, system: "1ph" } });
    const q = addElement(p, pg, "isolator", [20, 25], { params: { poles: 2 } });
    const leg = connect(p, pg, [sup.id, "L"], [q.id, "1"]);
    expect(isFieldWire(p.pages[0]!, leg)).toBe(true);
    expect(() => setWireColour(p, pg, [leg.id], "Bn")).toThrow(/field wire takes no colour/);
    const raw = JSON.parse(JSON.stringify(p));
    raw.pages[0].segments[0].colour = "Bn";
    expect(parseProject(raw).pages[0]!.segments[0]!.colour).toBeUndefined();
  });
});
