/** v0.8 round one, step 4: wires, link ends and names on the sheet (design-v0.8.md §4). */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addElement, addPlant, addSupply, connect, placePlantView, setBoundary, setWireColour, updateDistribution, updateElement } from "./ops";
import { controlBusbars } from "./testing";
import { isFieldWire } from "./wires";

/** An incoming 230 V supply, L brown and N blue, feeding a lamp straight from its arrows. */
function incoming(colours = true) {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const s = addSupply(p, { name: "Mains", voltage: 230, system: "1ph", conductors: colours ? [{ colour: "Bn" }, { colour: "Bu" }] : [] });
  const sup = addElement(p, pg, "supply", [20, 10], { params: { supply: s.id, system: "1ph" } });
  const lamp = addElement(p, pg, "lamp", [20, 40]);
  return { p, pg, s, sup, lamp };
}

describe("v0.8 E29: wires take their colours from an Incoming supply", () => {
  test("legs drawn from its arrows take its conductors' colours, and pass them on", () => {
    const { p, pg, sup, lamp } = incoming();
    const fuse = addElement(p, pg, "fuse", [20, 25]);
    connect(p, pg, [sup.id, "L"], [fuse.id, "1"]);
    connect(p, pg, [fuse.id, "2"], [lamp.id, "+V"]);
    connect(p, pg, [lamp.id, "-V"], [sup.id, "N"]);
    const colourOf = (a: string, b: string) => p.pages[0]!.segments.find((x) => [x.from[0], x.to[0]].includes(a) && [x.from[0], x.to[0]].includes(b))!.colour;
    expect(colourOf(sup.id, fuse.id)).toBe("Bn");
    // On through the fuse, as DR-27 has it.
    expect(colourOf(fuse.id, lamp.id)).toBe("Bn");
    expect(colourOf(lamp.id, sup.id)).toBe("Bu");
  });

  test("given its colour afterwards, the supply's conductor colours the legs on its arrow", () => {
    const { p, pg, s, sup, lamp } = incoming(false);
    connect(p, pg, [sup.id, "L"], [lamp.id, "+V"]);
    const leg = p.pages[0]!.segments[0]!;
    expect(leg.colour).toBeUndefined();
    const d = p.distributions.find((x) => x.supply === s.id && x.role === "line")!;
    updateDistribution(p, d.id, { colour: "Bn" });
    expect(leg.colour).toBe("Bn");
  });

  test("the leg on the arrow is coloured even below the panel boundary: the one exception to E16", () => {
    const { p, pg, sup, lamp } = incoming();
    // The supply comes in from below the panel boundary: the incoming cable is a field leg.
    sup.pos = [20, 70];
    setBoundary(p, pg, 50);
    const term = addElement(p, pg, "terminal", [20, 50]);
    connect(p, pg, [sup.id, "L"], [term.id, "1"]);
    connect(p, pg, [term.id, "2"], [lamp.id, "+V"]);
    const segs = p.pages[0]!.segments;
    expect(segs.map((x) => isFieldWire(p.pages[0]!, x))).toEqual([true, false]);
    expect(segs.map((x) => x.colour)).toEqual(["Bn", "Bn"]);
  });
});

describe("v0.8 E16: a field wire takes no colour and passes none on", () => {
  test("a field wire off a coloured rail stays uncoloured, and passes nothing to the panel wire beyond it", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const { cct } = controlBusbars(p, pg);
    updateDistribution(p, String(cct.params.dist), { colour: "Or" });
    setBoundary(p, pg, 50);
    const fan = addPlant(p, "U1", "Fan", ["1", "2"]);
    const v = placePlantView(p, pg, fan.id, [40, 70]);
    const x = addElement(p, pg, "terminal", [40, 50]);
    connect(p, pg, [cct.id, "40"], [x.id, "1"]);
    connect(p, pg, [x.id, "2"], [v.id, "1"]);
    const segs = p.pages[0]!.segments;
    const panel = segs.find((s) => s.from[0] === cct.id || s.to[0] === cct.id)!;
    const field = segs.find((s) => s.from[0] === v.id || s.to[0] === v.id)!;
    expect(panel.colour).toBe("Or");
    expect(field.colour).toBeUndefined();
  });

  test("a colour set by hand on a field wire is kept, and not passed on", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    setBoundary(p, pg, 50);
    const fan = addPlant(p, "U1", "Fan", ["1", "2"]);
    const v = placePlantView(p, pg, fan.id, [40, 70]);
    const x = addElement(p, pg, "terminal", [40, 50]);
    const k = addElement(p, pg, "coil", [40, 30]);
    connect(p, pg, [x.id, "2"], [v.id, "1"]);
    const field = p.pages[0]!.segments[0]!;
    setWireColour(p, pg, [field.id], "Gy");
    expect(field.colour).toBe("Gy");
    connect(p, pg, [k.id, "A2"], [x.id, "1"]);
    const panel = p.pages[0]!.segments.find((s) => s.id !== field.id)!;
    expect(panel.colour).toBeUndefined();
  });
});
