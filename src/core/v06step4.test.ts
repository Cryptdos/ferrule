/** v0.6 step 4: wire colours and supplies (design-v0.6.md §4). */
import { describe, expect, test } from "bun:test";
import { conductor } from "./testing";
import { FORMAT_VERSION, newProject, type Segment } from "./model";
import { addElement, addPage, connect, pairLinkEnds, recolourFromBars, setWireColour, splitSegment, updateDistribution, updateElement, wire, wiresAlsoRecoloured } from "./ops";
import { connectedOfColour } from "./legcolours";
import { earthWires, impliedByTerminal, legLabels, numberByDefault, routeOf } from "./wires";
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
    const d = conductor(p, "0V", "dc0", { colour: "Wh" });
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
    const zero = conductor(p, "0V", "dc0", { colour: "Wh" });
    const rail = addElement(p, pg, "rail", [4, 60], { params: { dist: zero.id, length: 60 } });
    const t = addElement(p, pg, "terminal", [30, 40]);
    const w = connect(p, pg, [rail.id, "26"], [t.id, "2"]);
    page.segments.find((s) => s.id === w.id)!.points = [[30, 60], [30, 41.5]];
    const j = splitSegment(p, pg, w.id, [30, 50]);
    const e = addElement(p, pg, "earth", [40, 55]);
    return { p, pg, page, rail, t, j, e, zero };
  };

  test("a tee can differ: the halves keep the white, an earth tee is green-yellow by itself and prints its own label", () => {
    const { p, pg, page, j, e, rail } = earthTee();
    expect(page.segments.filter((s) => s.from[0] === j.id || s.to[0] === j.id).map((s) => s.colour)).toEqual(["Wh", "Wh"]);
    const tee = connect(p, pg, [j.id, "j"], [e.id, "E"]);
    // An earth wire, an earth at one of its own ends: green-yellow by itself (v0.9 E609), not the white it's drawn from.
    expect(tee.colour).toBe("GnYe");
    expect(tee.colourSet).toBeUndefined();
    setWireColour(p, pg, [tee.id], "GnYe");
    expect(tee.colour).toBe("GnYe");
    expect(page.segments.filter((s) => s.id !== tee.id).every((s) => s.colour === "Wh")).toBe(true);
    renumber(p);
    // The tee is an earth wire: no number (v0.9 E609, judged by the wire), its own colour printed.
    const labels = legLabels(p, page);
    expect(labels.get(tee.id)).toEqual({ colour: "Gn/Ye" });
    // The half that drops onto the 0 V rail prints nothing of its own: its colour is the rail's (v0.8 E152).
    const onRail = (s: (typeof page.segments)[number]) => s.from[0] === rail.id || s.to[0] === rail.id;
    const halves = page.segments.filter((s) => s.id !== tee.id);
    expect(halves.filter(onRail).map((s) => labels.get(s.id))).toEqual([{}]);
    // The other half is a 0 V wire, no end on an earth (v0.9 E609; before it the whole conductor counted as earth): it
    // prints the wire's number, its supply's, as the terminal it lands on has a number of its own (v0.9 E804), and its
    // white is the rail's, said by the rail (v0.8 E360).
    const other = halves.find((s) => !onRail(s))!;
    expect(numberByDefault(page, other, earthWires(p))).toBe(true);
    expect(impliedByTerminal(p, page).has(other.conductor)).toBe(false);
    expect(labels.get(other.id)).toEqual({ number: "2", supplyNumber: true });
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
    // Once a wire, a sheet (v0.8 E360): its red prints on the leg its number's on, not on each leg after the tee.
    expect([...same.values()].filter((l) => l.colour).map((l) => [l.colour, !!l.number])).toEqual([["Rd", true]]);
    setWireColour(p, pg, [tee.id], "Bu");
    const own = legLabels(p, page);
    expect(own.get(tee.id)).toEqual({ number, colour: "Bu" });
    expect([...own.values()].filter((l) => l.number).length).toBe(2);
  });

  test("a rung drawn before its rail had a distribution fills down to the coil when the rail is assigned, through the contact", () => {
    const { p, pg } = sheet();
    const cct = conductor(p, "CCT", "line", { colour: "Rd" });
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
    const zero = conductor(p, "0V", "dc0");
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

  test("across a linked pair of link ends; a leg set to none by hand stays clear, given back to *Auto* it fills (v0.8 E92)", () => {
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
    // Set to none by hand, it stays clear when what it's connected to changes (v0.8 E92).
    setWireColour(p, pg, [out.id], "Bn");
    expect(inn.colour).toBeUndefined();
    // Given back to *Auto*: it fills.
    setWireColour(p, pg2, [inn.id], null);
    expect(inn.colour).toBe("Bn");
  });

  test("the pop-up asks about legs set by hand (v0.8 E92); *Auto* legs follow, and not one set to something else", () => {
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
    // Both *Auto*: nothing to ask; the second follows the first when it's set by hand (v0.8 E92).
    expect(wiresAlsoRecoloured(p, pg, legs[0]!.id)).toEqual([]);
    // Both set by hand black: changing one asks about the other.
    setWireColour(p, pg, legs.map((s) => s.id), "Bk");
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

describe("v0.6 step 4: E29, supplies", () => {
  test("a new supply makes its conductors to suit, each named by its letter (v0.9 E248), with the next tags", async () => {
    const { addSupply, conductorsOf } = await import("./ops");
    const { p } = sheet();
    const systems = [
      ["1ph", ["L", "N"]],
      ["3ph", ["L1", "L2", "L3"]],
      ["3ph-n", ["L1", "L2", "L3", "N"]],
      ["dc", ["+V", "0V"]],
      ["dc-split", ["+V", "M", "-V"]],
    ] as const;
    for (const [system, names] of systems) {
      const s = addSupply(p, { name: system, voltage: 24, system });
      expect(conductorsOf(p, s.id).map((d) => d.name)).toEqual([...names]);
    }
    expect(p.distributions.filter((d) => d.supply).map((d) => d.tag)).toEqual(Array.from({ length: 14 }, (_, i) => i + 1));
    // Earth isn't a supply.
    expect(p.distributions.some((d) => /earth/i.test(d.role))).toBe(false);
  });

  test("single phase to three phase + N: L becomes L1 and keeps its name, tag and colour; L2 and L3 are added", async () => {
    const { addSupply, conductorsOf, updateSupply } = await import("./ops");
    const { p, pg } = sheet();
    const s = addSupply(p, { name: "Mains", voltage: 230, system: "1ph", conductors: [{ name: "L", colour: "Bn" }, { name: "N", colour: "Bu" }] });
    const [l, n] = conductorsOf(p, s.id);
    const rail = addElement(p, pg, "rail", [4, 10], { params: { dist: n!.id, length: 40 } });
    updateSupply(p, s.id, { system: "3ph-n", voltage: 400 });
    const after = conductorsOf(p, s.id);
    expect(after.map((d) => [d.role, d.name, d.tag, d.colour])).toEqual([
      ["l1", "L", 1, "Bn"],
      ["l2", "L2", 3, undefined],
      ["l3", "L3", 4, undefined],
      ["neutral", "N", 2, "Bu"],
    ]);
    expect(after[0]!.id).toBe(l!.id);
    expect(rail.params.dist).toBe(n!.id);
    // To DC: the lines' places go but one, and the rail on the return stays on it.
    updateSupply(p, s.id, { system: "dc" });
    expect(conductorsOf(p, s.id).map((d) => [d.role, d.name])).toEqual([["dc+", "L"], ["dc0", "N"]]);
    expect(rail.params.dist).toBe(n!.id);
  });

  test("a rail's weight is worked out from its supply: N on a 230 V supply heavy, the controls' CCT and 0V light; 110 V AC heavy, 110 V DC light", async () => {
    const { addSupply, conductorsOf } = await import("./ops");
    const { localGeometry } = await import("./symbols");
    const { elementTexts } = await import("./tags");
    const { p, pg } = sheet();
    const mains = addSupply(p, { name: "Mains", voltage: 230, system: "1ph" });
    const controls = addSupply(p, { name: "Controls", voltage: 24, system: "1ph" });
    const ac110 = addSupply(p, { name: "Tools", voltage: 110, system: "1ph" });
    const dc110 = addSupply(p, { name: "Battery", voltage: 110, system: "dc" });
    const band = (d: { id: string }) => elementTexts(addElement(p, pg, "rail", [4, 10], { params: { dist: d.id, length: 20 } }), p).band;
    expect(band(conductorsOf(p, mains.id)[1]!)).toBe("lv");
    expect(conductorsOf(p, controls.id).map(band)).toEqual(["elv", "elv"]);
    expect(band(conductorsOf(p, ac110.id)[0]!)).toBe("lv");
    expect(band(conductorsOf(p, dc110.id)[0]!)).toBe("elv");
    void localGeometry;
  });

  test("a block or rail picks a conductor listed by supply; on one it has no name or colour of its own, moved to local they come back empty", async () => {
    const { addSupply, conductorLabel, conductorsOf } = await import("./ops");
    const { requireSymbol } = await import("./symbols");
    const { p, pg } = sheet();
    const s = addSupply(p, { name: "Controls", voltage: 24, system: "1ph", conductors: [{ name: "CCT" }, { name: "0V" }] });
    const [cct] = conductorsOf(p, s.id);
    expect(conductorLabel(p, cct!)).toBe("Controls: CCT");
    const rail = addElement(p, pg, "rail", [4, 10], { params: { name: "LT", colour: "Og", length: 40 } });
    updateElement(p, pg, rail.id, { params: { dist: cct!.id } });
    expect(["name" in rail.params, "colour" in rail.params]).toEqual([false, false]);
    const shown = (key: string) => requireSymbol("rail").params.find((x) => x.key === key)!;
    expect(shown("name").when!(rail, p) || false).toBe(false);
    expect(shown("colour").hideOff).toBe(true);
    updateElement(p, pg, rail.id, { params: { dist: "" } });
    expect(shown("name").when!(rail, p)).toBe(true);
    expect([rail.params.name ?? "", rail.params.colour ?? ""]).toEqual(["", ""]);
  });

  test("an Incoming supply picks a supply: its arrows are counted and named from the conductors", async () => {
    const { addSupply, updateSupply } = await import("./ops");
    const { localGeometry, terminalNames } = await import("./symbols");
    const { elementTexts } = await import("./tags");
    const { requireSymbol } = await import("./symbols");
    const { p, pg } = sheet();
    const mains = addSupply(p, { name: "Mains", voltage: 230, system: "1ph", conductors: [{ name: "L" }, { name: "N" }] });
    const inc = addElement(p, pg, "supply", [20, 10], { params: { supply: mains.id } });
    expect(terminalNames(inc)).toEqual(["L", "N"]);
    const names = () => localGeometry(inc, elementTexts(inc, p)).prims.flatMap((q) => (q.t === "text" && q.role === "term" ? [q.text] : []));
    expect(names()).toEqual(["L", "N"]);
    // No System, Gives or AC or DC of its own to set.
    expect(requireSymbol("supply").params.filter((x) => !x.hidden).map((x) => x.key)).toEqual([]);
    updateSupply(p, mains.id, { system: "3ph-n" });
    expect(terminalNames(inc)).toEqual(["L1", "L2", "L3", "N"]);
    expect(names()).toEqual(["L", "L2", "L3", "N"]);
  });

  test("Check reads the supply: 230 V from L1 and N of a 400 V supply, 400 V across L1 and L2, no warning; 24 V across them, one", async () => {
    const { addSupply, conductorsOf } = await import("./ops");
    const { checkProject } = await import("./checks");
    const { p, pg } = sheet();
    const mains = addSupply(p, { name: "Mains", voltage: 400, system: "3ph-n" });
    const inc = addElement(p, pg, "supply", [20, 4], { params: { supply: mains.id } });
    const dev = (id: string, v: number) => (p.devices ??= []).push({ id, name: `${v} V`, maker: "", part: "", kind: "", w: 10, h: 10, d: 0, serial: "", takes: { v, kind: "ac" } });
    dev("d230", 230);
    dev("d400", 400);
    dev("d24", 24);
    const k1 = addElement(p, pg, "coil", [20, 40]);
    const k2 = addElement(p, pg, "coil", [40, 40]);
    const k3 = addElement(p, pg, "coil", [60, 40]);
    k1.device = "d230";
    k2.device = "d400";
    k3.device = "d24";
    connect(p, pg, [inc.id, "L1"], [k1.id, "A1"]);
    connect(p, pg, [k1.id, "A2"], [inc.id, "N"]);
    connect(p, pg, [inc.id, "L1"], [k2.id, "A1"]);
    connect(p, pg, [k2.id, "A2"], [inc.id, "L2"]);
    connect(p, pg, [inc.id, "L3"], [k3.id, "A1"]);
    connect(p, pg, [k3.id, "A2"], [inc.id, "N"]);
    const warn = checkProject(p).filter((f) => /takes .*; it's fed from/.test(f.message));
    expect(warn.map((f) => f.ids)).toEqual([[k3.id]]);
    expect(warn[0]!.message).toMatch(/takes 24 V AC; it's fed from .*, 230 V AC/);
    void conductorsOf;
  });

  test("Simulate feeds from the supply's conductors: a DC split supply's +V and -V against M", async () => {
    const { addSupply } = await import("./ops");
    const { compile, initialState } = await import("./sim");
    const { p, pg } = sheet();
    const s = addSupply(p, { name: "Analogue", voltage: 15, system: "dc-split" });
    const inc = addElement(p, pg, "supply", [20, 4], { params: { supply: s.id } });
    const a = addElement(p, pg, "lamp", [20, 40]);
    const b = addElement(p, pg, "lamp", [40, 40]);
    connect(p, pg, [inc.id, "+V"], [a.id, "+V"]);
    connect(p, pg, [a.id, "-V"], [inc.id, "M"]);
    connect(p, pg, [inc.id, "-V"], [b.id, "+V"]);
    connect(p, pg, [b.id, "-V"], [inc.id, "M"]);
    const st = initialState(compile(p));
    expect([st.lamps[a.id], st.lamps[b.id]]).toEqual([true, true]);
  });

  test("the file holds supplies and their conductors; a conductor of no supply, or a role its system hasn't, isn't kept", async () => {
    const { addSupply } = await import("./ops");
    const { p } = sheet();
    addSupply(p, { name: "Controls", voltage: 24, system: "dc" });
    const raw = JSON.parse(JSON.stringify(p));
    raw.distributions.push({ id: "dx", supply: "nope", role: "dc+", name: "X" }, { id: "dy", supply: raw.supplies[0].id, role: "l2", name: "Y" });
    const back = parseProject(raw);
    expect(back.supplies.map((s) => [s.name, s.voltage, s.system])).toEqual([["Controls", 24, "dc"]]);
    expect(back.distributions.map((d) => d.name)).toEqual(["E", "+V", "0V"]);
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(21);
  });
});
