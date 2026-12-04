/**
 * v0.8.x step 4: colour through field wires. A panel wire's colour is carried
 * through a field wire (E43); a field wire can't be given a colour (E47; turned
 * round by v0.8.x4's E90: its colour set by hand).
 */
import { describe, expect, test } from "bun:test";
import { newProject, type Segment } from "./model";
import { addElement, addPlant, addSupply, connect, placePlantView, setBoundary, setWireColour, setWireKind, updateDistribution, moveElements } from "./ops";
import { controlBusbars } from "./testing";
import { isFieldWire } from "./wires";
import { parseProject } from "./validate";

/** 24 V out of the panel to a field contact and back, switched, to a coil: the remark's circuit. */
function loop(opts: { returnFirst?: boolean; form?: "contact" | "analogue-out" } = {}) {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const { cct, ov } = controlBusbars(p, pg);
  updateDistribution(p, String(cct.params.dist), { colour: "Rd" });
  setBoundary(p, pg, 50);
  const form = opts.form ?? "contact";
  const fs = addPlant(p, "FS1", "Flow switch", ["1", "2"], { points: [{ name: "flow", form, pins: ["1", "2"] }] });
  const v = placePlantView(p, pg, fs.id, [40, 70]);
  const x1 = addElement(p, pg, "terminal", [40, 50]);
  const x2 = addElement(p, pg, "terminal", [43, 50]);
  const k = addElement(p, pg, "coil", [43, 30]);
  const steps: (() => Segment)[] = [
    () => connect(p, pg, [cct.id, "40"], [x1.id, "1"]),
    () => connect(p, pg, [x1.id, "2"], [v.id, "1"]),
    () => connect(p, pg, [v.id, "2"], [x2.id, "2"]),
    () => connect(p, pg, [x2.id, "1"], [k.id, "A1"]),
  ];
  const order = opts.returnFirst ? [0, 3, 1, 2] : [0, 1, 2, 3];
  const segs: Segment[] = [];
  for (const i of order) segs[i] = steps[i]!();
  connect(p, pg, [k.id, "A2"], [ov.id, "43"]);
  const [out, fieldOut, fieldBack, back] = segs as [Segment, Segment, Segment, Segment];
  return { p, pg, cct, v, out, fieldOut, fieldBack, back };
}

describe("v0.8 E43: a panel wire's colour is carried through a field wire", () => {
  test("out red to a field contact and back switched: the wire back is red, the field wires uncoloured", () => {
    const { p, out, fieldOut, fieldBack, back } = loop();
    const page = p.pages[0]!;
    expect([fieldOut, fieldBack].every((s) => isFieldWire(page, s))).toBe(true);
    expect(out.colour).toBe("Rd");
    expect(back.colour).toBe("Rd");
    expect(fieldOut.colour).toBeUndefined();
    expect(fieldBack.colour).toBeUndefined();
  });

  test("the same whichever is drawn last: a field wire drawn last fills what's beyond it", () => {
    const { back, fieldBack } = loop({ returnFirst: true });
    expect(back.colour).toBe("Rd");
    expect(fieldBack.colour).toBeUndefined();
  });

  test("a point that doesn't switch ends it: a wire back from an analogue output takes nothing", () => {
    const { back } = loop({ form: "analogue-out" });
    expect(back.colour).toBeUndefined();
  });

  test("the out wire recoloured: the *Auto* wire beyond the field loop follows it (v0.8 E92), the field wires never", () => {
    const { p, pg, out, fieldOut, fieldBack, back } = loop();
    setWireColour(p, pg, [out.id], "Og");
    expect(back.colour).toBe("Og");
    expect(fieldOut.colour).toBeUndefined();
    expect(fieldBack.colour).toBeUndefined();
  });
});

describe("v0.8 E47, as E90 turns it round: a field wire's colour is set by hand or none", () => {
  test("set by hand, kept and passed to nothing; cleared by hand, none", () => {
    const { p, pg, fieldOut, back } = loop();
    setWireColour(p, pg, [fieldOut.id], "Gy");
    expect(fieldOut.colour).toBe("Gy");
    expect(back.colour).toBe("Rd");
    setWireColour(p, pg, [fieldOut.id], "");
    expect(fieldOut.colour).toBeUndefined();
  });

  test("set to Field wire by hand, a wire loses an *Auto* colour", () => {
    const { p, pg, back } = loop();
    expect(back.colour).toBe("Rd");
    setWireKind(p, pg, [back.id], { field: true });
    expect(back.colour).toBeUndefined();
  });

  test("a field wire only by where it's drawn keeps its colour, unused; back in the panel it has it again; a file read drops it", () => {
    const { p, pg, back } = loop();
    const page = p.pages[0]!;
    const coilId = page.elements.find((e) => e.symbol === "coil")!.id;
    // Below the boundary, and back.
    moveElements(p, pg, [coilId], [0, 40]);
    const coilEl = page.elements.find((e) => e.id === coilId)!;
    coilEl.zone = "external";
    expect(isFieldWire(page, back)).toBe(true);
    expect(back.colour).toBe("Rd");
    const read = parseProject(JSON.parse(JSON.stringify(p)));
    expect(read.pages[0]!.segments.find((s) => s.id === back.id)!.colour).toBeUndefined();
    coilEl.zone = "internal";
    expect(isFieldWire(page, back)).toBe(false);
    expect(back.colour).toBe("Rd");
  });

  test("an Incoming supply into an isolator: the dashed legs uncoloured, brown and blue above the isolator with nothing set by hand", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const s = addSupply(p, { name: "Mains", voltage: 230, system: "1ph", conductors: [{ colour: "Bn" }, { colour: "Bu" }] });
    const sup = addElement(p, pg, "supply", [20, 80], { params: { supply: s.id, system: "1ph" } });
    setBoundary(p, pg, 60);
    sup.zone = "external";
    const q = addElement(p, pg, "isolator", [20, 50], { params: { function: "isolator", poles: 2 } });
    const lamp = addElement(p, pg, "lamp", [20, 20]);
    const inL = connect(p, pg, [sup.id, "L"], [q.id, "2"]);
    const inN = connect(p, pg, [sup.id, "N"], [q.id, "4"]);
    const outL = connect(p, pg, [q.id, "1"], [lamp.id, "+V"]);
    const outN = connect(p, pg, [q.id, "3"], [lamp.id, "-V"]);
    const page = p.pages[0]!;
    expect([inL, inN].every((x) => isFieldWire(page, x))).toBe(true);
    expect([inL.colour, inN.colour]).toEqual([undefined, undefined]);
    expect([outL.colour, outN.colour]).toEqual(["Bn", "Bu"]);
  });
});
