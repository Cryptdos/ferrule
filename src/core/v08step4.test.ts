/** v0.8 round one, step 4: wires, link ends and names on the sheet (design-v0.8.md §4). */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addElement, addPage, addPlant, addSupply, connect, pairLinkEnds, placePlantView, setBoundary, setWireColour, setWireKind, updateDistribution, updateElement } from "./ops";
import { controlBusbars } from "./testing";
import { isFieldWire } from "./wires";
import { localGeometry, textBounds } from "./symbols";
import { elementTexts } from "./tags";
import { linkPlace } from "./xref";
import { textUnits } from "./geometry";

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
  // The legs on its arrows are field wires (v0.8 E68): uncoloured, the arrow's colour carried through them (E43).
  test("legs drawn from its arrows are field legs, uncoloured; the panel wires beyond take its conductors' colours", () => {
    const { p, pg, sup, lamp } = incoming();
    const fuse = addElement(p, pg, "fuse", [20, 25]);
    const ret = addElement(p, pg, "terminal", [30, 25]);
    connect(p, pg, [sup.id, "L"], [fuse.id, "1"]);
    connect(p, pg, [fuse.id, "2"], [lamp.id, "+V"]);
    connect(p, pg, [lamp.id, "-V"], [ret.id, "1"]);
    connect(p, pg, [ret.id, "2"], [sup.id, "N"]);
    const seg = (a: string, b: string) => p.pages[0]!.segments.find((x) => [x.from[0], x.to[0]].includes(a) && [x.from[0], x.to[0]].includes(b))!;
    expect(isFieldWire(p.pages[0]!, seg(sup.id, fuse.id))).toBe(true);
    expect(seg(sup.id, fuse.id).colour).toBeUndefined();
    // On through the fuse, as DR-27 has it.
    expect(seg(fuse.id, lamp.id).colour).toBe("Bn");
    expect(seg(ret.id, sup.id).colour).toBeUndefined();
    expect(seg(lamp.id, ret.id).colour).toBe("Bu");
  });

  test("given its colour afterwards, the supply's conductor colours the panel wires beyond its legs", () => {
    const { p, pg, s, sup, lamp } = incoming(false);
    const fuse = addElement(p, pg, "fuse", [20, 25]);
    connect(p, pg, [sup.id, "L"], [fuse.id, "1"]);
    connect(p, pg, [fuse.id, "2"], [lamp.id, "+V"]);
    const [leg, beyond] = p.pages[0]!.segments;
    expect(beyond!.colour).toBeUndefined();
    const d = p.distributions.find((x) => x.supply === s.id && x.role === "line")!;
    updateDistribution(p, d.id, { colour: "Bn" });
    expect(leg!.colour).toBeUndefined();
    expect(beyond!.colour).toBe("Bn");
  });

  test("a leg on the arrow set to Panel wiring is a panel wire again, coloured from its arrow", () => {
    const { p, pg, sup, lamp } = incoming();
    connect(p, pg, [sup.id, "L"], [lamp.id, "+V"]);
    const leg = p.pages[0]!.segments[0]!;
    expect(isFieldWire(p.pages[0]!, leg)).toBe(true);
    expect(leg.colour).toBeUndefined();
    setWireKind(p, pg, [leg.id], { field: false });
    expect(isFieldWire(p.pages[0]!, leg)).toBe(false);
    expect(leg.colour).toBe("Bn");
  });

  test("below the panel boundary too: the leg on the arrow is a field leg, the colour carried through it (E43)", () => {
    const { p, pg, sup, lamp } = incoming();
    sup.pos = [20, 70];
    setBoundary(p, pg, 50);
    const term = addElement(p, pg, "terminal", [20, 50]);
    connect(p, pg, [sup.id, "L"], [term.id, "2"]);
    connect(p, pg, [term.id, "1"], [lamp.id, "+V"]);
    const segs = p.pages[0]!.segments;
    expect(segs.map((x) => isFieldWire(p.pages[0]!, x))).toEqual([true, false]);
    expect(segs.map((x) => x.colour)).toEqual([undefined, "Bn"]);
  });
});

describe("v0.8 E16: a field wire takes no colour and passes none on", () => {
  test("a field wire off a coloured rail stays uncoloured, and passes nothing to the panel wire beyond it", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const { cct } = controlBusbars(p, pg, 10, 80, 140, true);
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

  test("a field wire can't be given a colour by hand (v0.8 E47)", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    setBoundary(p, pg, 50);
    const fan = addPlant(p, "U1", "Fan", ["1", "2"]);
    const v = placePlantView(p, pg, fan.id, [40, 70]);
    const x = addElement(p, pg, "terminal", [40, 50]);
    const k = addElement(p, pg, "coil", [40, 30]);
    connect(p, pg, [x.id, "2"], [v.id, "1"]);
    const field = p.pages[0]!.segments[0]!;
    expect(() => setWireColour(p, pg, [field.id], "Gy")).toThrow(/field wire takes no colour/);
    expect(field.colour).toBeUndefined();
    connect(p, pg, [k.id, "A2"], [x.id, "1"]);
    const panel = p.pages[0]!.segments.find((s) => s.id !== field.id)!;
    expect(panel.colour).toBeUndefined();
  });
});

describe("v0.8 E35: a link end with no label prints its own place; a label prints smaller", () => {
  const texts = (g: ReturnType<typeof localGeometry>) => g.prims.flatMap((x) => (x.t === "text" && x.text ? [x] : []));
  test("unlabelled ends: each its own place at 2.5 mm over its partner's in brackets at 1.8 mm, centred", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const pg2 = addPage(p, "Two").id;
    const a = addElement(p, pg, "link", [20, 20]);
    const b = addElement(p, pg2, "link", [40, 30]);
    pairLinkEnds(p, a.id, b.id);
    const ta = elementTexts(a, p);
    const tb = elementTexts(b, p);
    expect([ta.own, ta.xref]).toEqual([linkPlace(p.pages[0]!, a), `(${linkPlace(p.pages[1]!, b)})`]);
    const ga = texts(localGeometry(a, ta));
    expect(ga.map((x) => [x.text === "{xref}" ? ta.xref : x.text, x.size, x.anchor])).toEqual([
      [ta.own, textUnits("tag"), "middle"],
      [ta.xref, textUnits("detail"), "middle"],
    ]);
    expect(ga[0]!.at[0]).toBe(ga[1]!.at[0]);
    expect(ga[0]!.at[1]).toBeLessThan(ga[1]!.at[1]);
    // Its partner reads the other way round: its own place over this one's.
    expect([tb.own, tb.xref]).toEqual([linkPlace(p.pages[1]!, b), `(${ta.own})`]);
    // Two ends in one column: told apart by a letter.
    const c = addElement(p, pg, "link", [20, 40]);
    expect(elementTexts(c, p).own).not.toBe(ta.own);
  });

  test("a label prints at 1.8 mm under the bracket, both centred, its wrapped lines too; no own place", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const a = addElement(p, pg, "link", [20, 20], { label: "TO EPS CONTACTOR" });
    a.params.labelWidth = 6;
    for (const rot of [0, 90, 180, 270] as const) {
      a.rot = rot;
      const g = texts(localGeometry(a, { tag: "", label: a.label, xref: "(2-26)", own: "1-11" }));
      expect(g.some((x) => x.text === "1-11")).toBe(false);
      const labels = g.filter((x) => x.role === "label");
      expect(labels.length).toBeGreaterThan(1);
      expect(labels.every((x) => x.size === textUnits("detail") && x.anchor === "middle")).toBe(true);
      const xs = new Set(g.map((x) => x.at[0]));
      expect(xs.size).toBe(1);
    }
  });

  test("an end not linked yet, with no label: its own place, no bracket", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const a = addElement(p, pg, "link", [20, 20]);
    const t = elementTexts(a, p);
    const g = texts(localGeometry(a, t));
    expect(g.map((x) => x.text)).toEqual([t.own!]);
  });
});

describe("v0.8 E33: a vertical link end prints its wire's label alongside itself", () => {
  test("reading bottom-up against its left side, under a unit wide, from the wire's end away from it", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const a = addElement(p, pg, "link", [20, 20]);
    const wireLabel = { number: "12-34", colour: "Bn" };
    for (const rot of [0, 180] as const) {
      a.rot = rot;
      const g = localGeometry(a, { tag: "", wireLabel });
      const wl = g.prims.flatMap((x) => (x.t === "text" && (x.text === "12-34" || x.text === "Bn") ? [x] : []));
      expect(wl.every((x) => x.vertical)).toBe(true);
      const boxes = wl.map((x) => textBounds(x));
      const left = Math.min(...boxes.map((b) => b.x));
      const right = Math.max(...boxes.map((b) => b.x + b.w));
      expect(right).toBeLessThanOrEqual(-0.6);
      // About a unit: the height of a 2.5 mm number on its side.
      expect(right - left).toBeLessThan(1.05);
      const top = Math.min(...boxes.map((b) => b.y));
      const bottom = Math.max(...boxes.map((b) => b.y + b.h));
      // From level with the wire's end (0) and away from the wire, past the far tip.
      if (rot === 0) expect([Math.round(top * 100) / 100 >= -0.01, bottom > 1.8]).toEqual([true, true]);
      else expect([bottom <= 0.01, top < -1.8]).toEqual([true, true]);
    }
    // A horizontal end: above it, reading left to right, as before.
    a.rot = 270;
    const h = localGeometry(a, { tag: "", wireLabel }).prims.find((x) => x.t === "text" && x.text === "12-34");
    expect(h && h.t === "text" && !h.vertical && h.at[1] < 0).toBe(true);
  });
});

describe("v0.8 E36: a block's or rail's name, the number then the conductor small in brackets", () => {
  test("on a supply: tag and number at 2.5 mm, (L) at 1.8 mm, the number next to the bar at both ends (v0.8 E39); one box an end", async () => {
    const { conductor } = await import("./testing");
    const { endNameRects } = await import("./symbols");
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const d = conductor(p, "Mains", "line");
    const blk = addElement(p, pg, "busbar", [20, 20], { params: { dist: d.id, bothEnds: true } });
    const t = elementTexts(blk, p);
    const g = localGeometry(blk, t);
    const ends = g.prims.flatMap((x) => (x.t === "text" && x.endName ? [[x.endName, x.text, x.size] as const] : []));
    expect(ends).toEqual([
      ["left", `(${d.name})`, textUnits("detail")],
      ["left", String(d.tag), textUnits("tag")],
      ["right", String(d.tag), textUnits("tag")],
      ["right", `(${d.name})`, textUnits("detail")],
    ]);
    expect(endNameRects(blk, g).map((r) => r.end)).toEqual(["left", "right"]);
    // The tag sits before the whole name.
    const tag = g.prims.find((x) => x.t === "text" && x.role === "tag")!;
    const first = g.prims.find((x) => x.t === "text" && x.endName === "left")!;
    expect(tag.t === "text" && first.t === "text" && tag.at[0] < first.at[0]).toBe(true);
  });

  test("a power rail reads `(CCT) 4` at its left end (v0.8 E39); a local one keeps its own name at 2.5 mm, no brackets", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const { cct } = controlBusbars(p, pg);
    const g = localGeometry(cct, elementTexts(cct, p));
    const left = g.prims.flatMap((x) => (x.t === "text" && x.endName === "left" ? [x.text] : []));
    expect(left[0]).toMatch(/^\(.+\)$/);
    expect(left[1]).toMatch(/^\d+$/);
    const local = addElement(p, pg, "rail", [10, 40], { params: { name: "La" } });
    const lg = localGeometry(local, elementTexts(local, p));
    expect(lg.prims.flatMap((x) => (x.t === "text" && x.endName ? [[x.text, x.size]] : []))).toEqual([["La", textUnits("tag")]]);
  });
});

describe("v0.8 E26, E27: a lamp's colour nearer it; a fused terminal's fuse the size of a switched fuse's", () => {
  test("the lamp's colour starts 0.3 nearer, clear of its circle", () => {
    const p = newProject("t");
    const lamp = addElement(p, p.pages[0]!.id, "lamp", [20, 20], { params: { colour: "Ye" } });
    const ye = localGeometry(lamp, "").prims.find((x) => x.t === "text" && x.text === "Ye")!;
    expect(ye.t === "text" && ye.at[0]).toBe(1.5);
    const circle = localGeometry(lamp, "").prims.find((x) => x.t === "circle")!;
    expect(circle.t === "circle" && circle.r < 1.5).toBe(true);
  });

  test("the fuse is 0.66 wide and 1.5 long in the middle of its lead; nothing else moves", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const f = addElement(p, pg, "terminal", [20, 20], { params: { function: "fuse" } });
    const box = localGeometry(f, "").prims.find((x) => x.t === "line" && x.pts.length === 5)!;
    const xs = box.t === "line" ? box.pts.map((q) => q[0]) : [];
    const ys = box.t === "line" ? box.pts.map((q) => q[1]) : [];
    expect(Math.round((Math.max(...xs) - Math.min(...xs)) * 100) / 100).toBe(0.66);
    expect(Math.round((Math.max(...ys) - Math.min(...ys)) * 100) / 100).toBe(1.5);
    expect(localGeometry(f, "").terminals.map((t) => t.at)).toEqual(localGeometry(addElement(p, pg, "terminal", [20, 20], { params: { function: "disconnect" } }), "").terminals.map((t) => t.at));
  });
});
