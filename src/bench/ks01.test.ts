/**
 * The KS-01 fixture (v0.8 E70, docs/benchmark-ks01.md): every sheet's *What
 * to check*, held as a test, so a build that changes one fails.
 */
import { sheetsOf } from "../core/panel";
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { checkProject } from "../core/checks";
import { flowOnPage } from "../core/flow";
import { AREA_UNITS, textUnits } from "../core/geometry";
import { withElementIndex } from "../core/elementindex";
import { clone, type Element, type Page, type Project, type Segment } from "../core/model";
import { goneOn, channelItems, elsewhereByView, viewsOf } from "../core/modules";
import { deleteElements, duplicateElements, placePlantView, setPlantViewShows, setWireColour } from "../core/ops";
import { deadPins, pointRef } from "../core/points";
import * as sim from "../core/sim";
import { localGeometry, textBounds, viewLayout, type Prim } from "../core/symbols";
import { elementTexts } from "../core/tags";
import { terminalLabel } from "../core/terminals";
import { parseProject } from "../core/validate";
import { deviceFigureLines, deviceOver, supplyFigureLines, supplyLoads } from "../core/supplyload";
import { contactMarkAt, contactTable } from "../core/xref";
import { testSheets } from "../core/testsheets";
import { putSays, takeChannel, wiredTo } from "../core/wiredchannels";
import { isFieldWire, legLabels, wireTexts } from "../core/wires";
import { confirmWiring } from "../core/wiring";
import { buildKs01 } from "./ks01";

await AvoidLib.load();
const ks = buildKs01(AvoidLib.getInstance());
const { project: p, sheets, parts, wires, plant } = ks;
const numberOf = (s: Segment) => p.conductors.find((c) => c.id === s.conductor)!.number;
const tagOf = (name: string) => String(p.distributions.find((d) => d.name === name)!.tag);

/** 1: current runs from→to as drawn; -1 against; undefined: none shown. */
function flowing(page: Page, state: sim.SimState) {
  const c = sim.compile(p);
  const f = flowOnPage(page, c, state);
  return (s: Segment) => f.get(s.id);
}
/** Which way along a wire, from the part `a` it touches: 1 away from it, -1 towards it. */
const away = (s: Segment, v: 1 | -1 | undefined, a: Element) => (v === undefined ? undefined : s.from[0] === a.id ? v : -v);

describe("KS-01 fixture", () => {
  test("eleven schematic sheets, each with its What to check note, and a door with its backplate (E115); Feeds the eleventh (E143); Backup power and Details after them; Wire text (v0.8.x10); Devices, Network and its diagram (v0.8.x11); Run, Label plates, Inside the door, Filter lamps, Plate details and Legend plates (v0.8.x12); Network equipment (v0.8.x14); Fields and a second (v0.8.x15)", () => {
    expect(sheetsOf(p).map((x) => x.title)).toEqual(["Current", "No source", "Field wires and colour", "Numbers", "Plant and module views", "Check", "Text on the sheet", "Contacts", "In-line parts at 4 units", "Through the door", "Feeds", "Door", "Backplate", "Backup power", "Details", "Wire text", "Devices", "Network", "Network diagram", "Networked Devices", "Label plates", "Inside the door", "Filter lamps", "Plate details", "Legend plates", "Network equipment", "Fields", "Fields, a second sheet", "Locked blank, a link's colour", "From below, a timer's line", "Contacts of a switch", "Cut list", "Analogue checks", "Controller outputs", "Screens", "Pan assembly", "Pan assembly, continued", "Board", "Sockets and RCBOs", "Plant, controllers and their wires", "Stacked terminals", "Title block", "Every block family", "Sensor row", "Earth wires", "Cables and pieces", "Link arrows", "Heat pump, heating and cooling together", "Logic", "Wires"]);
    for (const pg of p.pages.filter((x) => !x.ga)) expect(pg.elements.some((e) => e.symbol === "text" && e.label.startsWith("WHAT TO CHECK"))).toBe(true);
  });

  test("every part and wire sits inside the drawing area", () => {
    const out: string[] = [];
    for (const pg of p.pages) {
      for (const e of pg.elements) {
        const b = localGeometry(e, elementTexts(e, p)).bbox;
        const [x0, y0, x1, y1] = [e.pos[0] + b.x, e.pos[1] + b.y, e.pos[0] + b.x + b.w, e.pos[1] + b.y + b.h];
        if (x0 < -0.01 || y0 < -0.01 || x1 > AREA_UNITS.w + 0.01 || y1 > AREA_UNITS.h + 0.01) out.push(`sheet ${pg.number} ${e.symbol} ${e.tag}`);
      }
      for (const s of pg.segments) for (const [x, y] of s.points) if (x < 0 || y < 0 || x > AREA_UNITS.w || y > AREA_UNITS.h) out.push(`sheet ${pg.number} wire`);
    }
    expect(out).toEqual([]);
  });

  test("it round-trips through a file", () => {
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    // Sheet 43, every block family on strips, since v0.9 E453; 44, the sensor row, since v0.9 E478; 45, the earth wires, since v0.9 E609;
    // 46, cables and a plant in pieces, since v0.9 E687 and E743; 47, link arrows, since v0.9 E861;
    // 48, the heat pump CP-02 had, since v0.9 E859; 49, *Logic*, since E864; 50, wires, since v0.9 E902.
    expect(sheetsOf(back).length).toBe(50);
    expect(back.conductors.length).toBe(p.conductors.length);
  });
});

describe("KS-01 sheet 1: current, as Simulate draws it", () => {
  const page = sheets.current;
  const c = sim.compile(p);
  const rest = sim.initialState(c);
  test("at rest: the lamps lit, each fed down from the rail however drawn (E53), returning through X0 (E28)", () => {
    const f = flowing(page, rest);
    for (const n of [1, 2, 3]) {
      const s = wires[`feed${n}`]!;
      const rail = page.elements.find((e) => e.id === (s.from[0] === s.to[0] ? "" : page.elements.find((x) => x.id === s.from[0])!.symbol === "rail" ? s.from[0] : s.to[0]))!;
      expect(away(s, f(s), rail)).toBe(1);
    }
    expect(rest.lamps[parts.lamp1!.id]).toBe(true);
    expect(f(wires.shared!)).toBeDefined();
  });
  test("the transformer's secondary feeds the rails; opened, nothing runs on S1 or S2 (E52)", () => {
    expect(flowing(page, rest)(wires.s1!)).toBeDefined();
    const off = sim.toggle(c, rest, parts.secondary!.id);
    const f = flowing(page, off);
    expect(f(wires.s1!)).toBeUndefined();
    expect(f(wires.s2!)).toBeUndefined();
  });
  test("TESTED is dark at rest, and lit with its LT wire running while the lamp test is held (E54)", () => {
    expect(rest.lamps[parts.ltLamp!.id]).toBeFalsy();
    const held = sim.hold(c, rest, parts.lampTest!.id, true);
    expect(held.lamps[parts.ltLamp!.id]).toBe(true);
    const f = flowing(page, held);
    expect(f(wires.lt!)).toBeDefined();
    expect(f(wires.ltReturn!)).toBeDefined();
  });
  test("Lift Fault made: only its feed and return run, not the link on to Alarm's terminal (E71)", () => {
    const s = sim.toggle(c, rest, pointRef(plant.lift!.id, "Fault"));
    expect(s.energised[parts.k1!.id]).toBe(true);
    expect(s.energised[parts.k2!.id]).toBeFalsy();
    const f = flowing(page, s);
    expect(f(wires.feedA!)).toBeDefined();
    expect(f(wires.backA!)).toBeDefined();
    expect(f(wires.feedLink!)).toBeUndefined();
    expect(f(wires.feedB!)).toBeUndefined();
    expect(f(wires.backB!)).toBeUndefined();
  });
});

describe("KS-01 sheet 1: a lamp's current on the side that lights it (E77), and every phase of a three-phase load (E81)", () => {
  const page = sheets.current;
  const c = sim.compile(p);
  const rest = sim.initialState(c);
  test("at rest ON 1 and ON 2 are lit through +V, their test terminals fed from LT by name; TESTED's LT wire doesn't run", () => {
    const f = flowing(page, rest);
    for (const n of [1, 2]) {
      expect(rest.lamps[parts[`on${n}`]!.id]).toBe(true);
      expect(f(wires[`on${n}Feed`]!)).toBeDefined();
      expect(parts[`on${n}`]!.params.testRail).toBe(parts.ltRail!.params.dist);
    }
    expect(f(wires.lt!)).toBeUndefined();
  });
  test("lamp test held: all three lit, TESTED's LT wire runs, and TESTED, lit through LT alone, shows nothing on its +V side", () => {
    const held = sim.hold(c, rest, parts.lampTest!.id, true);
    const f = flowing(page, held);
    for (const l of [parts.ltLamp!, parts.on1!, parts.on2!]) expect(held.lamps[l.id]).toBe(true);
    expect(f(wires.lt!)).toBeDefined();
    const testedPlus = page.segments.filter((x) => (x.from[0] === parts.ltLamp!.id && x.from[1] === "+V") || (x.to[0] === parts.ltLamp!.id && x.to[1] === "+V"));
    expect(testedPlus.length).toBe(1);
    for (const x of testedPlus) expect(f(x)).toBeUndefined();
  });
  test("the duct heater: current on L1, L2 and L3 in, and N back", () => {
    const f = flowing(page, rest);
    expect(rest.energised[pointRef(plant.heater!.id, "Power")]).toBe(true);
    for (const t of ["L1", "L2", "L3"]) expect(away(wires[`heater${t}`]!, f(wires[`heater${t}`]!), parts.inc3!)).toBe(1);
    expect(away(wires.heaterN!, f(wires.heaterN!), parts.inc3!)).toBe(-1);
  });
});

describe("KS-01 sheet 1: a fused terminal opened in Simulate (E80)", () => {
  const page = sheets.current;
  const c = sim.compile(p);
  const rest = sim.initialState(c);
  test("closed, FUSED is lit and its feed runs through the terminal; clicked open, it drops; clicked again, back", () => {
    expect(rest.lamps[parts.fusedLamp!.id]).toBe(true);
    const f = flowing(page, rest);
    expect(f(wires.fusedFeed!)).toBeDefined();
    expect(f(wires.fusedOn!)).toBeDefined();
    const open = sim.toggle(c, rest, parts.fusedTerminal!.id);
    expect(open.lamps[parts.fusedLamp!.id]).toBe(false);
    expect(sim.operatedNow(c, open)[parts.fusedTerminal!.id]).toBe(true);
    const fo = flowing(page, open);
    expect(fo(wires.fusedOn!)).toBeUndefined();
    // Past it, nothing's live; before it, the rail's side still is.
    expect(open.live.includes(c.wireNode.get(wires.fusedOn!.id)!)).toBe(false);
    expect(open.live.includes(c.wireNode.get(wires.fusedFeed!.id)!)).toBe(true);
    expect(sim.toggle(c, open, parts.fusedTerminal!.id).lamps[parts.fusedLamp!.id]).toBe(true);
  });
  test("two wires on the drawing (E219): the rail's side keeps 3, the side past the fuse takes the terminal's number", () => {
    expect(numberOf(wires.fusedFeed!)).toBe("3");
    expect(numberOf(wires.fusedOn!)).toBe(parts.fusedTerminal!.tag);
  });
});

describe("KS-01 sheet 1: a part whose terminals share a conductor isn't drawn as wire (E99)", () => {
  test("TIED's V and W both on 24V, RUN energised: current to it, none on TIED's wires", () => {
    const c = sim.compile(p);
    const s = sim.initialState(c);
    expect(s.energised[parts.runCoil!.id]).toBe(true);
    const f = flowing(sheets.current, s);
    expect(wires.tiedW!.conductor).toBe(wires.tiedV!.conductor);
    expect(f(wires.tiedFeed!)).toBeDefined();
    expect(f(wires.runFeed!)).toBeDefined();
    expect(f(wires.tiedW!)).toBeUndefined();
    expect(f(wires.tiedV!)).toBeUndefined();
  });
});

describe("KS-01 sheet 1: loads with devices (E100, E101, E103, E106, E111)", () => {
  const c = sim.compile(p);
  const s = sim.initialState(c);
  const loads = supplyLoads(p, c, s).supplies;
  const by = (el: Element) => loads.find((x) => x.id === el.id)!;
  test("PUMP runs at rest behind RUN's contactor: current in on U, V and W, nothing back", () => {
    expect(s.energised[pointRef(plant.pumpMotor!.id, "Power")]).toBe(true);
    const f = flowing(sheets.current, s);
    for (const x of [wires.pumpU!, wires.pumpV!, wires.pumpW!]) expect(away(x, f(x), parts.pumpContactor!)).toBe(1);
  });
  test("the three-phase supply: the lamps' 15 VA and the pump's 1500 VA, a third of each on each line; L1-L2's 5 VA on L1 and L2 (E122)", () => {
    const x = by(parts.inc3!);
    expect(x.worstVa).toBeCloseTo(1520, 6);
    const line = 5 / 230 + 1500 / (Math.sqrt(3) * 400);
    x.phases!.worst.forEach((a, i) => expect(a).toBeCloseTo(line + (i < 2 ? 5 / 400 : 0), 6));
    expect(supplyFigureLines(x, "VA")).toEqual(["1.5 kVA · max 1.5 kVA", "A phase: 505.8 VA · max 505.8 VA"]);
  });
  test("the transformer's load passes up to Mains, and the service socket's 230 VA counts there too", () => {
    const t = by(parts.tx!);
    expect(t.volts).toBe(24);
    expect(t.ratingVa).toBe(100);
    // Seven 24 V lamps, FAULT's and ALARM's relays and RUN's contactor: 35 + 4 + 8 VA at most; and sheet 34's
    // interposing relay on DO1 (v0.8 E338), 1.2 VA.
    expect(t.worstVa).toBeCloseTo(48.2, 6);
    // Lit at rest: lamps 1 to 3, ON 1, ON 2 and FUSED; RUN on.
    expect(t.liveVa).toBeCloseTo(38, 6);
    expect(supplyFigureLines(t, "A")).toEqual(["1.58 A · max 2.01 A of 4.17 A"]);
    // And sheet 14's power supply (E174): the lamp's 6 VA at 90%, the UPS on it adding no draw of its own (v0.9 E516: a
    // device that gives power draws what it gives ÷ its efficiency, and it gives nothing here; its 4 VA was added before);
    // and sheet 34's two 690 W heaters.
    expect(by(parts.inc!).worstVa).toBeCloseTo(48.2 + 230 + 6 / 0.9 + 1380, 6);
  });
});

describe("KS-01: the load at each protective or switching device (E107)", () => {
  const c = sim.compile(p);
  const s = sim.initialState(c);
  const { devices } = supplyLoads(p, c, s);
  const by = (el: Element) => devices.find((x) => x.id === el.id)!;
  test("the secondary breaker is over its 1.5 A rating at rest: a warning, its figure amber; its rating printed from its device", () => {
    const f = by(parts.secondary!);
    expect(deviceFigureLines(f, "A")).toEqual(["1.58 A · max 2.01 A of 1.5 A"]);
    expect(deviceOver(f)).toEqual({ live: true, max: true });
    expect(elementTexts(parts.secondary!, p).rating).toBe("1.5 A type C");
  });
  test("the incomer carries the transformer, the service socket and sheet 14's power supply; the fused terminal's load is read against its 2 A (E167, turning round E107)", () => {
    // Its max with sheet 34's two heaters (v0.8 E338), 6 A; the UPS on sheet 14's power supply adding no draw of its own
    // since v0.9 E516 (it read 1.21 A · max 7.26 A).
    expect(deviceFigureLines(by(parts.incomer!), "A")[0]).toBe("1.19 A · max 7.24 A of 20 A");
    const xf = by(parts.fusedTerminal!);
    expect(xf.fusedTerminal).toBe(true);
    expect(xf.ratedA).toBe(2);
    expect(deviceFigureLines(xf, "A")[0]).toMatch(/ of 2 A$/);
    expect(deviceOver(xf)).toEqual({ live: false, max: false });
    // Loaded past it: amber.
    expect(deviceOver({ ...xf, ratedA: 0.1 })).toEqual({ live: true, max: true });
  });
  test("sheet 9's RCD carries the service socket's 230 VA; the pump's contactor its three lines, read against its coil's device", () => {
    expect(deviceFigureLines(by(parts.rcd!), "A")).toEqual(["1.00 A · max 1.00 A of 6 A"]);
    const km = by(parts.pumpContactor!);
    expect(km.three).toBe(true);
    expect(km.ratedA).toBe(9);
    expect(deviceOver(km)).toEqual({ live: false, max: false });
  });
  test("Check says nothing of loads or ratings", () => {
    expect(checkProject(p).some((f) => /over its rating|max .* is over/.test(f.message))).toBe(false);
  });
});

describe("KS-01 sheet 2: no source, nothing live (E55)", () => {
  test("NEVER LIT stays dark, and Check says nothing supplies S24", () => {
    const s = sim.initialState(sim.compile(p));
    expect(s.lamps[parts.dead!.id]).toBeFalsy();
    expect(checkProject(p).some((f) => /^S24 feeds \d+ parts? and nothing supplies it$/.test(f.message))).toBe(true);
  });
});

describe("KS-01 sheet 3: field wires and colour", () => {
  const page = sheets.field;
  test("field wires: the link between boundary terminals' field sides (E65), the loops out to plant, the incoming legs on sheet 1 (set by hand, E82)", () => {
    for (const s of [wires.boundaryLink!, wires.fieldOut!, wires.fieldBack!, wires.analogueField!]) {
      expect(isFieldWire(page, s)).toBe(true);
      expect(s.colour).toBeUndefined();
    }
    for (const s of [wires.incL!, wires.incN!]) {
      expect(s.field).toBe(true);
      expect(isFieldWire(sheets.current, s)).toBe(true);
      expect(s.colour).toBeUndefined();
    }
  });
  test("24V's red carried through the field loops (E43); the sensor's wire back is *Signals*' pink (v0.9 E921)", () => {
    expect(wires.out!.colour).toBe("Rd");
    expect(wires.back!.colour).toBe("Rd");
    expect(wires.loopBack!.colour).toBe("Rd");
    expect([wires.analogueBack!.colour, !!wires.analogueBack!.colourSet]).toEqual(["Pk", false]);
  });
  test("a field wire takes a colour set by hand and prints it; by itself it has none (E90)", () => {
    const pg = sheets.field;
    const labels = legLabels(p, pg);
    expect(isFieldWire(pg, wires.rs485A!)).toBe(true);
    expect(labels.get(wires.rs485A!.id)?.colour).toBe("Bu/Wh");
    expect(labels.get(wires.rs485B!.id)?.colour).toBe("Wh/Bu");
    expect(labels.get(wires.rs485A!.id)?.number).toBeUndefined();
    expect(wires.boundaryLink!.colour).toBeUndefined();
    // Set back to none by hand: none.
    const copy = parseProject(JSON.parse(JSON.stringify(p)));
    const cpg = copy.pages[2]!;
    setWireColour(copy, cpg.id, [wires.rs485A!.id], "");
    expect(legLabels(copy, cpg).get(wires.rs485A!.id)?.colour).toBeUndefined();
  });
});

describe("KS-01 sheet 3: current through a field link (E78) and round a ring (E79)", () => {
  const page = sheets.field;
  const c = sim.compile(p);
  const rest = sim.initialState(c);
  const f = flowing(page, rest);
  const rail = page.elements.find((e) => e.symbol === "rail" && page.segments.some((x) => x.id === wires.loopOut!.id && (x.from[0] === e.id || x.to[0] === e.id)))!;
  const terminalOf = (s: Segment, side: "from" | "to") => page.elements.find((e) => e.id === s[side][0])!;
  test("LOOPED: current from the rail into the terminal, along the link, and on into +V", () => {
    expect(rest.lamps[parts.looped!.id]).toBe(true);
    expect(away(wires.loopOut!, f(wires.loopOut!), rail)).toBe(1);
    expect(away(wires.boundaryLink!, f(wires.boundaryLink!), terminalOf(wires.loopOut!, "to"))).toBe(1);
    expect(away(wires.loopBack!, f(wires.loopBack!), parts.looped!)).toBe(-1);
  });
  test("RING: fed both ways round, every wire runs towards +V", () => {
    expect(rest.lamps[parts.ring!.id]).toBe(true);
    const tee = terminalOf(wires.ringTee!, "from");
    expect(away(wires.ringFeed!, f(wires.ringFeed!), rail)).toBe(1);
    expect(away(wires.ringTee!, f(wires.ringTee!), tee)).toBe(1);
    expect(away(wires.ringOut!, f(wires.ringOut!), tee)).toBe(1);
    expect(away(wires.ringLink!, f(wires.ringLink!), terminalOf(wires.ringOut!, "to"))).toBe(1);
    expect(away(wires.ringBack!, f(wires.ringBack!), parts.ring!)).toBe(-1);
  });
});

describe("KS-01 sheet 3: a plant terminal that does nothing is crossed out in Simulate (E98)", () => {
  test("the temperature sensor's 1 and 2 have no roles: crossed, saying why; the flow switch's aren't", () => {
    const dead = deadPins(plant.temp!);
    expect([...dead.keys()].sort()).toEqual(["1", "2"]);
    expect(dead.get("1")).toMatch(/has no role: it does nothing in Simulate$/);
    expect(deadPins(plant.flow!).size).toBe(0);
    // A Comms point's terminals aren't crossed: not simulated, by design.
    expect(deadPins(plant.heatMeter1!).size).toBe(0);
  });
});

describe("KS-01 sheet 6: a junction on a wire it isn't joined to (E104)", () => {
  test("Check warns, naming both and picking both; the junctions where wires really join give nothing", () => {
    const f = checkProject(p).filter((x) => /a junction of/.test(x.message));
    expect(f.length).toBe(1);
    expect(f[0]!.level).toBe("warning");
    expect(f[0]!.message).toBe(`Sheet 6: a junction of wire ${numberOf(wires.joinedFeed!)} sits on wire ${numberOf(wires.crossedFeed!)}, which it isn't joined to`);
    expect(f[0]!.ids).toEqual([parts.strayJunction!.id, wires.crossedFeed!.id]);
    expect(f[0]!.pageId).toBe(sheets.check.id);
  });
});

describe("KS-01 sheet 4: a join of supplies through a field link names the link's sheet (E73)", () => {
  test("Sheet 4: Spare 24V S24 is joined to Spare 24V S0V, Show picking the link", () => {
    const f = checkProject(p).find((x) => /S24 is joined to Spare 24V S0V/.test(x.message))!;
    expect(f.message).toMatch(/^Sheet 4: /);
    expect(f.pageId).toBe(sheets.numbers.id);
    expect(f.ids).toEqual([wires.numLink!.id]);
  });
});

describe("KS-01 sheet 4: numbers", () => {
  test("FEED's outgoing wire is numbered from the fuse, where it's fed, not from the contact's end further left (E34)", () => {
    expect(numberOf(wires.fedFrom!)).toBe(parts.feedFuse!.tag.replace(/^F/, ""));
    expect(numberOf(wires.fedFrom!)).not.toBe(parts.fedContact!.tag.replace(/^K/, ""));
  });
  test("the link below the boundary doesn't carry S24's number across: out is S24's, back onto S0V is S0V's (E66)", () => {
    expect(numberOf(wires.numOut!)).toBe(tagOf("S24"));
    expect(numberOf(wires.numBack!)).toBe(tagOf("S0V"));
    expect(wires.numLink!.conductor).toBe(wires.numOut!.conductor);
  });
  test("through the pressure switch: its own number either side", () => {
    expect(numberOf(wires.plantOut!)).toBe(tagOf("24V"));
    expect(numberOf(wires.plantBack!)).not.toBe(tagOf("24V"));
    expect(numberOf(wires.plantBack!)).toMatch(/^4-\d+$/);
  });
});

describe("KS-01 sheet 5: plant and module views", () => {
  const items = (v: Element) => channelItems(plant.uio!, v, (t) => terminalLabel(plant.uio!, t));
  test("the UIO's left view, IO1–IO3: one line for the other, IO4–IO8 (E94, E51)", () => {
    const lines = elsewhereByView(p, parts.uioA!, items(parts.uioA!)).lines;
    expect(lines.map((l) => l.text)).toEqual(["IO4–IO8"]);
  });
  test("the UIO's right view, IO4–IO8: C (5), IO3's and IO4's, drawn on the left with IO3, named on its line (E94, E85)", () => {
    const lines = elsewhereByView(p, parts.uioB!, items(parts.uioB!)).lines;
    expect(lines.map((l) => l.text)).toEqual(["IO1–IO3, C (5)"]);
    expect(String(parts.uioA!.params.show).split(",")).toContain("5");
    expect(String(parts.uioB!.params.show).split(",")).not.toContain("5");
  });
  test("its left view deleted, C (5) moves to the right with IO4 (E94, E85)", () => {
    const copy = parseProject(JSON.parse(JSON.stringify(p)));
    const pg = copy.pages[4]!;
    const right = pg.elements.find((e) => e.id === parts.uioB!.id)!;
    deleteElements(copy, pg.id, [parts.uioA!.id]);
    expect(String(right.params.show).split(",")).toContain("5");
  });
  test("the DI made an 8-way from a 12 (v0.9 E232): eight on its first view, DI9 to DI12 crossed on its second with a wire on one; all drawn (E227), and no terminal on two sheets (E61)", () => {
    expect(parts.diFirst!.params).toMatchObject({ first: 0, count: 8 });
    expect([goneOn(parts.diFirst!), goneOn(parts.diCut!)]).toEqual([[], ["!13", "!14", "!15", "!16", "!17", "!18"]]);
    expect(wires.diCut!.from).toEqual([parts.diCut!.id, "!17"]);
    expect(checkProject(p).filter((f) => /any more/.test(f.message)).map((f) => `${f.level}: ${f.message}`)).toEqual(["warning: Sheet 5: 6 terminals of A5-6A aren't on it any more, 1 wire still on them"]);
    expect(() => placePlantView(parseProject(JSON.parse(JSON.stringify(p))), p.pages[4]!.id, plant.di!.id, [70, 64])).toThrow(/is all drawn: DI1–DI8 on 5-/);
    expect(checkProject(p).some((f) => /shown on more than one sheet|untick it there/.test(f.message))).toBe(false);
  });
  test("corner layouts (E89): top and right, its break on the left; every side, no break and the words a block of their own", () => {
    const zigzags = (el: Element) => localGeometry(el, elementTexts(el, p)).prims.filter((x) => (x.t === "line" && x.pts.length === 4 && x.pts.slice(1).every((q, i) => q[0] !== x.pts[i]![0] && q[1] !== x.pts[i]![1])));
    const corner = parts.cornerMeter!;
    const lay = viewLayout(corner);
    expect(new Set(lay.terms.map((t) => t.side))).toEqual(new Set(["top", "right"]));
    const z = zigzags(corner);
    expect(z).toHaveLength(1);
    // On the left edge, which stands 0.6 out where it's broken (v0.8 E157).
    expect(z[0]!.t === "line" && z[0]!.pts.every((q) => Math.abs(q[0] - (lay.left - 0.6)) <= 0.6 + 1e-9)).toBe(true);
    const every = parts.everySideMeter!;
    expect(new Set(viewLayout(every).terms.map((t) => t.side))).toEqual(new Set(["top", "right", "bottom", "left"]));
    expect(zigzags(every)).toHaveLength(0);
    expect(localGeometry(every, elementTexts(every, p)).prims.filter((x) => x.t === "text" && /POWER BY|OTHERS/.test(x.text)).every((x) => x.t === "text" && x.rating)).toBe(true);
  });
  test("the fan, its power from the panel: its Controls here, its Power on sheet 1, each drawn once (E88, E112)", () => {
    const fan = plant.fan!;
    expect(fan.power).toBe("panel");
    expect(fan.powerPoints).toEqual(["Power"]);
    const views = viewsOf(p, fan.id);
    expect(views.map((v) => v.page.number)).toEqual([1, 5]);
    const power = fan.terminals.filter((t) => ["U", "V", "W", "PE"].includes(fan.pins?.[t]?.id ?? t));
    expect(String(parts.fanPower!.params.show).split(",")).toEqual(power);
    expect(String(parts.fan!.params.show).split(",")).toEqual(fan.terminals.filter((t) => !power.includes(t)));
    expect(parts.fan!.params.shows).toBe("controls");
    const copy = parseProject(JSON.parse(JSON.stringify(p)));
    const pg = copy.pages[4]!;
    expect(() => placePlantView(copy, pg.id, fan.id, [60, 80])).toThrow(/Plant is drawn once, a section at a time: U1-\d+'s Power is on 1-\d+ and its Controls on 5-\d+/);
    expect(duplicateElements(copy, pg.id, [parts.fan!.id], [4, 0])).toEqual([]);
    expect(() => setPlantViewShows(copy, pg.id, parts.fan!.id, "power")).toThrow(/Power is already on 1-\d+/);
    // Its Power runs at rest on L1, L2 and L3, through its X0 terminals, as the duct heater's does.
    const f = flowing(p.pages[0]!, sim.initialState(sim.compile(p)));
    for (const k of ["fanFeedU", "fanFeedV", "fanFeedW", "fanU", "fanV", "fanW"]) expect(f(wires[k]!)).toBeDefined();
  });
});

describe("KS-01 sheet 6 and the whole project: Check", () => {
  const findings = checkProject(p);
  test("the earth block's spare ways aren't listed (E48)", () => {
    expect(findings.some((f) => f.ids.includes(parts.earthBlock!.id))).toBe(false);
  });
  test("spare channels are one info line (E49); the door switch's confirmation is another (E57)", () => {
    expect(findings.filter((f) => f.message.startsWith("Spare: "))).toHaveLength(1);
    const confirmed = findings.filter((f) => f.unconfirm);
    expect(confirmed).toHaveLength(1);
    expect(confirmed[0]!.message).toMatch(/^Door switch Open \(B6-\d+\) to A\S+:DI1: confirmed by hand$/);
    // Taken off, it's what the drawing says: the input's common has nothing on it (v0.9 E927).
    const q = clone(p);
    confirmWiring(q, confirmed[0]!.unconfirm!.plant, confirmed[0]!.unconfirm!.point, false);
    expect(checkProject(q).filter((f) => f.confirm?.plant === confirmed[0]!.unconfirm!.plant).map((f) => f.message.replace(/\d+-\d+A?/g, "#"))).toEqual(["B# Open's return goes nowhere: A#:DI1's common has nothing on it"]);
  });
  test("sheet 49's heat pump: two points on each other's channels, each told which brings it on, and one press puts both right (v0.9 E927)", () => {
    const swapped = (q: Project) => checkProject(q).filter((f) => f.design?.plant === plant.swapped!.id && f.put);
    expect(swapped(p).map((f) => `${f.message.replace(/\d+-\d+/g, "#")} [${putSays(f.put!).label}]`)).toEqual([
      "Heat pump, its two swapped Heating enable (HP-#) is on A#:DO2, which only holds it off: A#:DO1 is what brings it on [Swap with Cooling enable]",
      "Heat pump, its two swapped Cooling enable (HP-#) is on A#:DO1, which only holds it off: A#:DO2 is what brings it on [Swap with Heating enable]",
    ]);
    const q = clone(p);
    const put = swapped(q)[0]!.put!;
    takeChannel(q, put.plant, put.point, put);
    expect(checkProject(q).filter((f) => f.design?.plant === put.plant && (f.put || f.confirm))).toEqual([]);
  });
  test("sheet 48's: each enable offered its own output, not the one that comes back to it through the other's (v0.9 E927 over E859)", () => {
    const hp = plant.heatPump!;
    withElementIndex(p, () => expect(hp.points!.map((q) => wiredTo(p, hp, q)?.channel)).toEqual(["DO1", "DO2"]));
  });
  test("its findings, as the benchmark doc lists them", () => {
    // Pinned whole: a build that changes Check's findings on KS-01 shows here.
    expect(findings.map((f) => `${f.level}: ${f.message.replace(/\d+-\d+/g, "#")}`)).toMatchSnapshot();
  });
});

describe("KS-01 sheet 7: text on the sheet", () => {
  test("ratings dragged apart from their labels (E40); the screen dashed (E67), its cable dragged by itself (E87); the table dragged (E46)", () => {
    expect(parts.fuse!.ratingAt).toEqual([0, 3]);
    expect(parts.screen!.params.screened).toBe(true);
    expect(parts.screen!.ratingAt).toEqual([0, 2]);
    expect(parts.screen!.labelAt ?? null).toBeNull();
    expect(parts.tableCoil!.params.xrefDx).toBe(4);
  });
  test("the Wire sizes table: the supplies', *Supplies*' built-in rows (v0.9 E921, E952), then rows of its own (E38)", () => {
    const rows = elementTexts(parts.sizes!, p).rows!;
    expect(rows.slice(-4)).toEqual([["Signals", "Pk", "0.75mm²"], ["External ELV", "Vt", "0.75mm²"], ["External LV", "Ye", "0.75mm²"], ["Earth", "Gn/Ye", "2.5mm²"]]);
    // A switched line given none has its feed's.
    expect(rows.filter(([n]) => /TWO|JOINED/.test(n!)).map((r) => r[2])).toEqual(["2.5mm²", "1.0mm²"]);
  });
  test("the rail names' numbers line up at the left ends (E39)", () => {
    // But the short one at the top, under the section's title (v0.9 E854).
    const rails = sheets.text.elements.filter((e) => e.symbol === "rail" && e.id !== parts.titledCode!.id);
    const xs = rails.map((r) => {
      const g = localGeometry(r, elementTexts(r, p));
      const num = g.prims.find((q) => q.t === "text" && q.endName === "left" && /^\d+$/.test(q.text))!;
      // Its right edge, against the bar.
      const b = num.t === "text" ? textBounds(num) : null;
      return r.pos[0] + (b ? b.x + b.w : 0);
    });
    expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(0.1);
  });
  const noteTexts = (e: Element) => localGeometry(e, elementTexts(e, p)).prims.filter((q) => q.t === "text") as Extract<Prim, { t: "text" }>[];
  test("a note's heading of each level and its small text (v0.9 E391)", () => {
    const lv = noteTexts(parts.noteLevels!);
    const size = (t: string) => lv.find((q) => q.text === t)!.size;
    const note = textUnits("note");
    expect(size("Title")).toBeCloseTo(note * 2, 6);
    expect(size("Heading")).toBeCloseTo(note * 1.4, 6);
    // ### a heading at the body's size, bold, as Markdown has it; -# small, at the labels' size.
    expect(size("Subheading")).toBeCloseTo(note, 6);
    expect(lv.find((q) => q.text === "Subheading")!.bold).toBe(true);
    expect(size("Small, as labels.")).toBeCloseTo(textUnits("tag"), 6);
  });
  test("a code block's box at Wrap at 1 (v0.9 E392)", () => {
    // The code block's box: as wide as its longest line, though the note wraps at 1.
    const g = localGeometry(parts.noteCode!, elementTexts(parts.noteCode!, p));
    const box = g.prims.find((q) => q.t === "line") as Extract<Prim, { t: "line" }>;
    const xs = box.pts.map((q) => q[0]);
    const widest = Math.max(...noteTexts(parts.noteCode!).map((q) => q.at[0] + textBounds(q).w));
    expect(Math.max(...xs)).toBeGreaterThanOrEqual(widest);
  });
});

describe("KS-01 sheet 8: contacts numbered as the devices in the field are (E75, E83, E151, E154)", () => {
  test("each contact tagged with its pole; each table a row a pole, its kind and place; the relay's fourth pole SPARE", () => {
    const coil = parts.relay!.tag;
    expect(contactTable(p, parts.relay!).map((r) => r[0])).toEqual(["/1", "/1", "/2", "/3", "/4"]);
    expect(contactTable(p, parts.relay!).map((r) => r[1])).toEqual(["NO", "NC", "NC", "CO", ""]);
    expect(contactTable(p, parts.relay!)[4]).toEqual(["/4", "", "SPARE"]);
    expect([parts.relayNo!, parts.relayNc!, parts.relayCo!].map((c) => elementTexts(c, p).tag)).toEqual([`${coil}/1`, `${coil}/2`, `${coil}/3`]);
    // Nothing of a terminal drawn on any part on the sheet.
    for (const e of sheets.contacts.elements) expect(localGeometry(e, elementTexts(e, p)).prims.some((q) => q.t === "text" && q.role === "term")).toBe(false);
  });
  test("v0.9 E880: a second contact set by hand to a pole that's taken is an error, its common on another wire", () => {
    const said = checkProject(p).filter((f) => f.level === "error" && /is used by two contacts/.test(f.message));
    expect(said.map((f) => f.message.replace(/\d+-\d+/g, "#"))).toEqual(["Sheet 8: RELAY (R#): pole /1 is used by two contacts, at # and #, with their commons not on one wire yet: a pole has one common"]);
    expect(said[0]!.ids.sort()).toEqual([parts.relayNo!.id, parts.relayTwice!.id].sort());
  });
  test("relay 11/14, 21/22, 31/32/34; contactor 13/14, 21/22, 31/32/34; timer 15/18, 25/26, 35/36/38, in the wire list", () => {
    const named = (c: Element) => localGeometry(c, "").terminals.map((t) => contactMarkAt(p, c, t.name)).join("/");
    expect([parts.relayNo!, parts.relayNc!, parts.relayCo!].map(named)).toEqual(["11/14", "21/22", "32/34/31"]);
    expect(named(parts.contactorNo!)).toBe("13/14");
    expect(named(parts.timerNo!)).toBe("15/18");
  });
  test("the wire check names each contact's end by its terminal, after its tag and pole; a coil's by the coil's tag", () => {
    const rows = testSheets(p).find((x) => x.key === "wires")!.rows;
    const all = rows.flatMap((r) => [r[2]!, r[3]!]);
    const tag = elementTexts(parts.relayCo!, p).tag;
    expect(new Set(all.filter((x) => x.startsWith(`${tag}:`)))).toEqual(new Set(["31", "32", "34"].map((m) => `${tag}:${m}`)));
    const coil = parts.relay!.tag;
    expect(new Set(all.filter((x) => x.startsWith(`${coil}:`)))).toEqual(new Set([`${coil}:A1`, `${coil}:A2`]));
  });
});

describe("KS-01 sheet 9: in-line parts at 4 units (E95)", () => {
  test("a part cut into a wire (v0.9 E393): the lower contact on its line, a wire on each side; the lamp placed with Alt joins nothing", () => {
    const k = parts.cutContact!;
    const on = (id: string) => sheets.chain.segments.filter((x) => x.from[0] === id || x.to[0] === id);
    const toK = on(k.id);
    expect(toK.map((x) => (x.from[0] === k.id ? x.from[1] : x.to[1])).sort()).toEqual(["13", "14"]);
    // A number either side: its two wires are two conductors, each numbered.
    const [a, b] = toK.map((x) => p.conductors.find((c) => c.id === x.conductor)!);
    expect(a!.id).not.toBe(b!.id);
    expect(a!.number && b!.number).toBeTruthy();
    expect(on(parts.altLamp!.id)).toHaveLength(0);
    // The line drawn first is gone, its two pieces in its place.
    expect(sheets.chain.segments.some((x) => x.id === wires.cutLine!.id)).toBe(false);
  });
  const strokes = (e: Element) => localGeometry(e, elementTexts(e, p)).prims.filter((q) => q.t !== "text");
  test("contacts, buttons, coils, lamps and breakers are 4 units from terminal to terminal", () => {
    for (const e of sheets.chain.elements.filter((x) => ["contact", "pushbutton", "coil", "lamp", "isolator"].includes(x.symbol))) {
      const ys = localGeometry(e, "").terminals.map((t) => t.at[1]);
      expect(Math.max(...ys) - Math.min(...ys)).toBe(4);
    }
  });
  test("an interlock chain of six between the rails, 6 units apart (7 before E153: an upright number needs a line)", () => {
    const chain = sheets.chain.elements.filter((e) => e.pos[0] === parts.chain!.pos[0] && (e.symbol === "contact" || e.symbol === "coil")).map((e) => e.pos[1]).sort((a, b) => a - b);
    expect(chain).toHaveLength(6);
    expect(chain.slice(1).map((y, i) => y - chain[i]!)).toEqual([6, 6, 6, 6, 6]);
  });
  test("no text touches a part's lines: tags, labels, terminal numbers, nor a wire's number and colour", () => {
    const pg = sheets.chain;
    const IN = ["contact", "pushbutton", "coil", "lamp", "isolator"];
    const parts9 = pg.elements.filter((e) => IN.includes(e.symbol));
    // A segment into a box (shrunk a hair), by clipping.
    const hits = (a: [number, number], b: [number, number], r: { x: number; y: number; w: number; h: number }) => {
      const e = 0.04;
      const [x0, x1, y0, y1] = [r.x + e, r.x + r.w - e, r.y + e, r.y + r.h - e];
      let [t0, t1] = [0, 1];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      for (const [pp, q] of [[-dx, a[0] - x0], [dx, x1 - a[0]], [-dy, a[1] - y0], [dy, y1 - a[1]]] as [number, number][]) {
        if (Math.abs(pp) < 1e-12) {
          if (q < 0) return false;
          continue;
        }
        const t = q / pp;
        if (pp < 0) t0 = Math.max(t0, t);
        else t1 = Math.min(t1, t);
        if (t0 > t1) return false;
      }
      return true;
    };
    const lines = parts9.flatMap((e) =>
      strokes(e).flatMap((q) => {
        const pts = q.t === "line" ? q.pts : q.t === "poly" ? [...q.pts, q.pts[0]!] : q.t === "circle" ? Array.from({ length: 33 }, (_, i) => [q.c[0] + q.r * Math.cos((i / 32) * 2 * Math.PI), q.c[1] + q.r * Math.sin((i / 32) * 2 * Math.PI)] as [number, number]) : [];
        return pts.length ? [pts.map((v) => [e.pos[0] + v[0], e.pos[1] + v[1]] as [number, number])] : [];
      }),
    );
    const boxes = parts9.flatMap((e) => localGeometry(e, elementTexts(e, p)).prims.flatMap((q) => (q.t === "text" && q.text.trim() ? [{ s: q.text, r: ((b) => ({ ...b, x: b.x + e.pos[0], y: b.y + e.pos[1] }))(textBounds(q)) }] : [])));
    const labels = legLabels(p, pg);
    for (const seg of pg.segments) {
      const l = labels.get(seg.id);
      if (!l) continue;
      for (const t of wireTexts(seg.points, { ...l, labelAt: seg.labelAt })) boxes.push({ s: t.text, r: textBounds({ t: "text", at: t.at, text: t.text, size: textUnits(t.size), anchor: t.anchor, role: "note", vertical: t.vertical }) });
    }
    const touching = boxes.filter((b) => lines.some((pts) => pts.slice(1).some((q, i) => hits(pts[i]!, q, b.r)))).map((b) => b.s);
    expect(touching).toEqual([]);
  });
  test("the emergency stop's and the key's tags stand clear of their heads; the breaker draws no terminal numbers", () => {
    const tagRight = (e: Element) => {
      const t = localGeometry(e, elementTexts(e, p)).prims.find((q) => q.t === "text" && q.role === "tag")!;
      return t.t === "text" ? textBounds(t).x + textBounds(t).w : 0;
    };
    const leftmost = (e: Element) => Math.min(...strokes(e).flatMap((q) => (q.t === "line" || q.t === "poly" ? q.pts.map((v) => v[0]) : q.t === "circle" ? [q.c[0] - q.r] : q.t === "arc" ? [q.from[0] - q.r] : [])));
    expect(tagRight(parts.estop!)).toBeLessThan(leftmost(parts.estop!));
    expect(tagRight(parts.key!)).toBeLessThan(leftmost(parts.key!));
    expect(localGeometry(parts.mcb!, "").prims.some((q) => q.t === "text" && q.text === "1")).toBe(false);
  });
});

describe("KS-01 sheet 4: a selector's wire numbered from the column of the terminal it's fed from (E93)", () => {
  test("MODE's AUTO pole stands a column right of its tag; the wire on to AUTO takes the pole's column, the first pole's the tag's", () => {
    const tag = parts.modeSelector!.tag;
    const col = tag.split("-")[1]!;
    expect(numberOf(wires.selectorFirstPole!)).toBe(`4-${col}`);
    expect(numberOf(wires.selectorPole!)).toBe(`4-${Number(col) + 1}`);
  });
});

describe("KS-01 sheet 17: a device that takes a range (v0.8.x16, E370)", () => {
  test("TIMED B's timer takes 12 to 240 V, AC or DC: fed 24 V, Check says nothing of what it takes", () => {
    const d = ks.project.devices!.find((x) => x.id === ks.parts.timedB!.device)!;
    expect(d.takes).toEqual({ v: 12, to: 240, kind: "both" });
    expect(checkProject(ks.project).filter((f) => / takes /.test(f.message) && f.message.includes("TIMED B"))).toEqual([]);
  });
});


describe("KS-01 sheet 29: a wire locked blank (E354), a colour across a link (E358)", () => {
  test("LOCAL's legs stay blank through Renumber; FIRST's wire is the column's first, with no letter", () => {
    expect([numberOf(wires.blankL!), numberOf(wires.blankN!)]).toEqual(["", ""]);
    expect(numberOf(wires.blankFirst!)).toMatch(/^29-\d+$/);
  });
  test("the far leg to BROWN takes the brown across the link", () => {
    const far = sheets.blank.segments.find((s) => s.id === wires.acrossFar!.id)!;
    expect([far.colour, far.colourSet]).toEqual(["Bn", undefined]);
  });
});

describe("KS-01 sheet 29: a colour prints once (E360)", () => {
  test("the brown rail's drops print no colour; the grey drop, split by a tee, prints Gy once", () => {
    // Leaving out SIDE's three wires (E356's case), whose colours are set by hand.
    const side = new Set([wires.sideA!.id, wires.sideB!.id, wires.sideRet!.id]);
    const shown = [...legLabels(p, sheets.blank).entries()].filter(([id, l]) => l.colour && !side.has(id)).map(([, l]) => l.colour);
    expect(shown).toEqual(["Gy"]);
  });
});

describe("KS-01 sheet 29: room between two wires' text (E356)", () => {
  test("SIDE's left wire's number sits a clear line under the right wire's colour", async () => {
    const { sheetWireTexts } = await import("../core/wireroom");
    const { wireTextBox } = await import("../core/wires");
    const texts = sheetWireTexts(p, sheets.blank);
    const num = wireTextBox(texts.get(wires.sideA!.id)!.find((t) => t.role === "number")!);
    const bu = wireTextBox(texts.get(wires.sideB!.id)!.find((t) => t.role === "colour")!);
    expect(num.y - (bu.y + bu.h)).toBeGreaterThanOrEqual(bu.h - 0.01);
  });
});

describe("KS-01 sheet 29: field plant drawn in the panel area (E353)", () => {
  test("OUT's fan isn't In the panel: its wires are field wires; IN's is: panel wires", () => {
    expect(isFieldWire(sheets.blank, wires.fanOut!)).toBe(true);
    expect(isFieldWire(sheets.blank, wires.fanIn!)).toBe(false);
  });
});

describe("KS-01 sheet 29: a terminal's box holds its number only (E352); every terminal has an id (E384)", () => {
  test("numbers hidden: COM1, L and N at the edge, the size they are with numbers shown, never turned; no number drawn", () => {
    const viewOf = (id: string) => sheets.blank.elements.find((e) => e.symbol === "plant-view" && e.params.plant === id)!;
    const textsOf = (id: string) => localGeometry(viewOf(id), elementTexts(viewOf(id), p)).prims.filter((x): x is Extract<typeof x, { t: "text" }> => x.t === "text");
    const shown = textsOf(plant.idsShown!.id);
    const hidden = textsOf(plant.idsHidden!.id);
    for (const id of ["COM1", "L", "N"]) {
      const h = hidden.find((t) => t.text === id)!;
      expect([h.size, !!h.vertical]).toEqual([shown.find((t) => t.text === id)!.size, false]);
    }
    expect(hidden.some((t) => ["1", "2", "3"].includes(t.text))).toBe(false);
    expect(viewOf(plant.idsHidden!.id).params.phide).toBe(true);
  });
});

describe("KS-01 sheet 30: a transformer from below (E364); a timer's line (E368)", () => {
  test("FROM BELOW, Primary at Bottom, fed from below: nothing said about it or the Local controls rails", () => {
    expect(checkProject(p).filter((f) => /fed backwards|Local controls|L24|L0 /.test(f.message)).map((f) => f.message)).toEqual([]);
  });
  test("POS1 ESTABLISHED wraps to two lines and its time and code sit under them", () => {
    const k = parts.wrapTimer!;
    const ts = localGeometry(k, elementTexts(k, p)).prims.filter((x): x is Extract<typeof x, { t: "text" }> => x.t === "text");
    const labels = ts.filter((t) => t.role === "label");
    const fn = ts.find((t) => t.text.includes("5s"))!;
    expect(labels.length).toBe(2);
    expect(fn.at[1]).toBeGreaterThan(Math.max(...labels.map((l) => l.at[1])));
  });
});

describe("KS-01 sheet 48: a selector's label on two lines (v0.9 E900)", () => {
  test("HEAT PUMP MODE's positions are under its label's second line", () => {
    const mode = parts.pumpMode!;
    const ts = localGeometry(mode, elementTexts(mode, p)).prims.filter((x): x is Extract<typeof x, { t: "text" }> => x.t === "text");
    const labels = ts.filter((x) => x.role === "label");
    expect(labels.map((x) => x.text)).toEqual(["HEAT PUMP", "MODE"]);
    const under = Math.max(...labels.map((x) => textBounds(x)).map((b) => b.y + b.h));
    for (const word of ["0 HEATING", "I COOLING"]) expect(textBounds(ts.find((x) => x.text === word)!).y).toBeGreaterThanOrEqual(under - 0.01);
  });
});
