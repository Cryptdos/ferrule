/** v0.6 step 4: wire colours and supplies (design-v0.6.md §4). */
import { describe, expect, test } from "bun:test";
import { FORMAT_VERSION, newProject, type Segment } from "./model";
import { addDistribution, addElement, addPage, connect, pairLinkEnds, recolourFromBars, setWireColour, splitSegment, updateDistribution, updateElement, wire, wiresAlsoRecoloured } from "./ops";
import { connectedOfColour } from "./legcolours";
import { legLabels, routeOf } from "./wires";
import { parseProject } from "./validate";
import { renumber } from "./renumber";
import * as wirecolours from "./wirecolours";
import { requireSymbol } from "./symbols";

const sheet = () => {
  const p = newProject("t");
  return { p, pg: p.pages[0]!.id, page: p.pages[0]! };
};

describe("v0.6 step 4: E3, wire colours by function goes", () => {
  test("no table, no function on a wire, a distribution or a block or rail", () => {
    const { p, pg } = sheet();
    expect("wireColours" in p).toBe(false);
    for (const k of ["FUNCTION_ROWS", "WIRE_FUNCTIONS", "distributionFunction", "functionColour", "functionRows", "conductorLooks"]) expect(k in wirecolours).toBe(false);
    const d = addDistribution(p, { name: "0V", kind: "dc0", colour: "Wh" });
    expect("function" in d).toBe(false);
    expect(requireSymbol("rail").params.some((x) => x.key === "function")).toBe(false);
    expect(requireSymbol("busbar").params.some((x) => x.key === "function")).toBe(false);
    const a = addElement(p, pg, "coil", [10, 10]);
    const b = addElement(p, pg, "lamp", [10, 30]);
    connect(p, pg, [a.id, "A2"], [b.id, "+V"]);
    for (const c of p.conductors) expect(Object.keys(c).sort()).toEqual(["id", "number", "terminals"]);
  });

  test("a file of the last format isn't opened", () => {
    const { p } = sheet();
    const old = JSON.parse(JSON.stringify(p));
    old.version = FORMAT_VERSION - 1;
    expect(() => parseProject(old)).toThrow(/Not opened/);
  });
});

describe("v0.6 step 4: E4, a wire's colour is held by each leg", () => {
  /** A 0 V rail with a wire to a terminal, and a tee off it to an earth. */
  const earthTee = () => {
    const { p, pg, page } = sheet();
    const zero = addDistribution(p, { name: "0V", kind: "dc0", colour: "Wh" });
    const rail = addElement(p, pg, "rail", [4, 60], { params: { dist: zero.id, length: 60 } });
    const t = addElement(p, pg, "terminal", [30, 40]);
    const w = connect(p, pg, [rail.id, "26"], [t.id, "2"]);
    page.segments.find((s) => s.id === w.id)!.points = [[30, 60], [30, 41.5]];
    const j = splitSegment(p, pg, w.id, [30, 50]);
    const e = addElement(p, pg, "earth", [40, 55]);
    return { p, pg, page, rail, t, j, e, zero };
  };

  test("a tee can differ: the halves keep the white, an earth tee set GnYe stays GnYe and prints its own label", () => {
    const { p, pg, page, j, e } = earthTee();
    expect(page.segments.filter((s) => s.from[0] === j.id || s.to[0] === j.id).map((s) => s.colour)).toEqual(["Wh", "Wh"]);
    const tee = connect(p, pg, [j.id, "j"], [e.id, "E"]);
    // Drawn from the white, it takes white; set GnYe by hand, it's its own.
    expect(tee.colour).toBe("Wh");
    setWireColour(p, pg, [tee.id], "GnYe");
    expect(tee.colour).toBe("GnYe");
    expect(page.segments.filter((s) => s.id !== tee.id).every((s) => s.colour === "Wh")).toBe(true);
    renumber(p);
    // Joined to an earth, the wire is an earth wire: no number by default (DR-25), each leg its colour.
    const labels = legLabels(p, page);
    expect(labels.get(tee.id)).toEqual({ colour: "Gn/Ye" });
    expect(page.segments.filter((s) => s.id !== tee.id).map((s) => labels.get(s.id))).toEqual([{ colour: "Wh" }, { colour: "Wh" }]);
  });

  test("the label prints once per sheet with its leg's colour; a leg of another colour prints its own", () => {
    const { p, pg, page } = sheet();
    const a = addElement(p, pg, "coil", [10, 10]);
    const b = addElement(p, pg, "coil", [70, 10]);
    const c = addElement(p, pg, "lamp", [40, 40]);
    const ab = connect(p, pg, [a.id, "A2"], [b.id, "A2"]);
    setWireColour(p, pg, [ab.id], "Rd");
    const j = splitSegment(p, pg, ab.id, [40, routeOf(page, ab)[0]![1]]);
    const tee = connect(p, pg, [j.id, "j"], [c.id, "+V"]);
    expect(tee.colour).toBe("Rd");
    renumber(p);
    const number = p.conductors.find((x) => x.id === tee.conductor)!.number;
    const same = legLabels(p, page);
    expect([...same.values()].filter((l) => l.number).length).toBe(1);
    expect([...same.values()].every((l) => l.colour === "Rd")).toBe(true);
    setWireColour(p, pg, [tee.id], "Bu");
    const own = legLabels(p, page);
    expect(own.get(tee.id)).toEqual({ number, colour: "Bu" });
    expect([...own.values()].filter((l) => l.number).length).toBe(2);
  });

  test("a rung drawn before its rail had a distribution fills down to the coil when the rail is assigned, through the contact", () => {
    const { p, pg } = sheet();
    const cct = addDistribution(p, { name: "CCT", kind: "line", colour: "Rd" });
    const rail = addElement(p, pg, "rail", [4, 6], { params: { length: 60 } });
    const k = addElement(p, pg, "contact", [20, 20]);
    const coil = addElement(p, pg, "coil", [20, 40]);
    const lamp = addElement(p, pg, "lamp", [40, 40]);
    const a = connect(p, pg, [rail.id, "16"], [k.id, "13"]);
    const b = connect(p, pg, [k.id, "14"], [coil.id, "A1"]);
    const c = connect(p, pg, [coil.id, "A2"], [lamp.id, "+V"]);
    expect([a.colour, b.colour, c.colour]).toEqual([undefined, undefined, undefined]);
    updateElement(p, pg, rail.id, { params: { dist: cct.id } });
    expect([a.colour, b.colour]).toEqual(["Rd", "Rd"]);
    // A load ends it.
    expect(c.colour).toBeUndefined();
    // A distribution given a colour later fills the same way.
    const zero = addDistribution(p, { name: "0V", kind: "dc0" });
    const r0 = addElement(p, pg, "rail", [4, 70], { params: { length: 60, dist: zero.id } });
    const d = connect(p, pg, [lamp.id, "-V"], [r0.id, "36"]);
    expect(d.colour).toBeUndefined();
    updateDistribution(p, zero.id, { colour: "Wh" });
    expect(d.colour).toBe("Wh");
  });

  test("two colours meeting: a changeover's common between two feeds stays uncoloured", () => {
    const { p, pg } = sheet();
    const co = addElement(p, pg, "contact", [30, 30], { params: { contact: "co" } });
    const l1 = addElement(p, pg, "lamp", [20, 10]);
    const l2 = addElement(p, pg, "lamp", [40, 10]);
    const out = addElement(p, pg, "lamp", [30, 60]);
    const f1 = connect(p, pg, [l1.id, "-V"], [co.id, "12"]);
    const f2 = connect(p, pg, [l2.id, "-V"], [co.id, "14"]);
    setWireColour(p, pg, [f1.id], "Rd");
    setWireColour(p, pg, [f2.id], "Bu");
    const common = connect(p, pg, [co.id, "11"], [out.id, "+V"]);
    expect(common.colour).toBeUndefined();
  });

  test("across a linked pair of link ends, and a leg cleared by hand stays clear until something connected is given a colour", () => {
    const { p, pg } = sheet();
    const pg2 = addPage(p, "Two").id;
    const k = addElement(p, pg, "contact", [20, 20]);
    const lamp = addElement(p, pg2, "lamp", [40, 40]);
    const out = wire(p, pg, { terminal: [k.id, "14"] }, { free: [20, 40] });
    const inn = wire(p, pg2, { free: [20, 40] }, { terminal: [lamp.id, "+V"] });
    const src = p.pages[0]!.elements.find((e) => e.symbol === "link")!;
    const dst = p.pages[1]!.elements.find((e) => e.symbol === "link")!;
    pairLinkEnds(p, src.id, dst.id);
    setWireColour(p, pg, [out.id], "Og");
    expect(inn.colour).toBe("Og");
    setWireColour(p, pg2, [inn.id], "");
    expect(inn.colour).toBeUndefined();
    // Drawing something unrelated doesn't fill it.
    const x = addElement(p, pg, "lamp", [80, 20]);
    const y = addElement(p, pg, "lamp", [80, 40]);
    connect(p, pg, [x.id, "-V"], [y.id, "+V"]);
    expect(inn.colour).toBeUndefined();
    // Given a colour again where it's connected: it fills.
    setWireColour(p, pg, [out.id], "Bn");
    expect(inn.colour).toBe("Bn");
  });

  test("the pop-up: the connected legs that had the old colour, and not one set to something else", () => {
    const { p, pg, page, rail, j, e, zero } = earthTee();
    const tee = connect(p, pg, [j.id, "j"], [e.id, "E"]);
    setWireColour(p, pg, [tee.id], "GnYe");
    const legs = page.segments.filter((s) => s.id !== tee.id);
    // Changing the distribution from Wh: the two white legs, not the GnYe tee.
    const same = connectedOfColour(p, { bars: [rail.id] }, "Wh");
    expect(same.sort()).toEqual(legs.map((s) => s.id).sort());
    recolourFromBars(p, [rail.id], "Wh", "Bk");
    updateDistribution(p, zero.id, { colour: "Bk" });
    expect(legs.map((s) => s.colour)).toEqual(["Bk", "Bk"]);
    expect(tee.colour).toBe("GnYe");
    // Changing one leg: the other black one is connected and black.
    expect(wiresAlsoRecoloured(p, pg, legs[0]!.id)).toEqual([legs[1]!.id]);
    setWireColour(p, pg, [legs[0]!.id], "Gy", { connected: true });
    expect(legs.map((s) => s.colour)).toEqual(["Gy", "Gy"]);
    expect(tee.colour).toBe("GnYe");
    // Just this one.
    setWireColour(p, pg, [legs[0]!.id], "Bu");
    expect(legs.map((s) => s.colour)).toEqual(["Bu", "Gy"]);
  });

  test("a block or rail doesn't join its wires: one wire's colour doesn't reach another off the same rail", () => {
    const { p, pg } = sheet();
    const rail = addElement(p, pg, "rail", [4, 6], { params: { length: 60 } });
    const a = addElement(p, pg, "lamp", [10, 20]);
    const b = addElement(p, pg, "lamp", [30, 20]);
    const wa = connect(p, pg, [rail.id, "6"], [a.id, "+V"]);
    setWireColour(p, pg, [wa.id], "Rd");
    const wb = connect(p, pg, [rail.id, "26"], [b.id, "+V"]);
    expect(wb.colour).toBeUndefined();
  });

  test("the colour is kept in the file, on the leg", () => {
    const { p, pg, page } = earthTee();
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.pages[0]!.segments.map((s: Segment) => s.colour)).toEqual(page.segments.map((s) => s.colour));
    void pg;
    void routeOf;
  });
});

describe("v0.6 step 4: E47, a core can have a stripe", () => {
  test("picked as a main colour and a stripe, held as one code, printed with a slash, drawn in two colours", () => {
    const { colourText, coreCode, coreCss, coreParts, colourCode } = wirecolours;
    expect(coreCode("Bu", "Wh")).toBe("BuWh");
    expect(coreParts("BuWh")).toEqual({ main: "Bu", stripe: "Wh" });
    expect(colourText("BuWh")).toBe("Bu/Wh");
    // Green-yellow is one pick, with no stripe, and prints the same way.
    expect(coreParts("GnYe")).toEqual({ main: "GnYe", stripe: "" });
    expect(coreCode("GnYe", "Wh")).toBe("GnYe");
    expect(colourText("GnYe")).toBe("Gn/Ye");
    expect(coreCode("", "Wh")).toBe("");
    // Written with a slash, as Claude's tools might.
    expect(colourCode("bu/wh")).toBe("BuWh");
    expect(coreCss("WhBu")).toEqual(["#ffffff", "#1e5fd6"]);
  });

  test("a 3-core bus in and out: each core's label, its stripe passed on through a terminal, and its markers", async () => {
    const { wireMarkers } = await import("./schedules");
    const { p, pg, page } = sheet();
    const cores = ["BuWh", "WhBu", "OgWh"];
    const legs = cores.map((c, i) => {
      const t = addElement(p, pg, "terminal", [40 + 3 * i, 40]);
      const lamp = addElement(p, pg, "lamp", [40 + 3 * i, 20]);
      const dev = addElement(p, pg, "lamp", [40 + 3 * i, 70]);
      const a = connect(p, pg, [lamp.id, "-V"], [t.id, "1"]);
      setWireColour(p, pg, [a.id], c);
      const b = connect(p, pg, [t.id, "2"], [dev.id, "+V"]);
      return [a, b] as const;
    });
    expect(legs.map(([, b]) => b.colour)).toEqual(cores);
    renumber(p);
    const labels = legLabels(p, page);
    expect(legs.map(([a]) => labels.get(a.id)!.colour)).toEqual(["Bu/Wh", "Wh/Bu", "Og/Wh"]);
    const marks = wireMarkers(p).filter((m) => m.colour);
    expect(new Set(marks.map((m) => m.colour))).toEqual(new Set(["Bu/Wh", "Wh/Bu", "Og/Wh"]));
  });
});
