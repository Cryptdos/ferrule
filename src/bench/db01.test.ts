/**
 * The DB-01 fixture (docs/benchmark-db01.md): what code can judge of it.
 * Layout and readability are judged by eye on the printed sheets.
 */
import { sheetsOf } from "../core/panel";
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { checkProject } from "../core/checks";
import { elementDevice } from "../core/ga";
import { resolveFields } from "../core/fields";
import { AREA_UNITS, MIN_TEXT_MM, UNIT_MM } from "../core/geometry";
import { pointRef } from "../core/points";
import { renumber } from "../core/renumber";
import { billOfMaterials } from "../core/schedules";
import { compile, conditionMet, initialState, toggle } from "../core/sim";
import { localGeometry } from "../core/symbols";
import { displayTag, elementTexts } from "../core/tags";
import { parseProject } from "../core/validate";
import { legWire } from "../core/wires";
import { buildDb01 } from "./db01";

await AvoidLib.load();
const ex = buildDb01(AvoidLib.getInstance());
const p = ex.project;
const sheet = (n: number) => p.pages[n - 1]!;

describe("DB-01 fixture", () => {
  test("every part, wire and section sits inside the drawing area, and no text is under 1.8 mm", () => {
    const out: string[] = [];
    for (const pg of p.pages) {
      if (pg.ga) continue;
      for (const e of pg.elements) {
        const g = localGeometry(e, elementTexts(e, p));
        const b = g.bbox;
        const [x0, y0, x1, y1] = [e.pos[0] + b.x, e.pos[1] + b.y, e.pos[0] + b.x + b.w, e.pos[1] + b.y + b.h];
        if (x0 < -0.01 || y0 < -0.01 || x1 > AREA_UNITS.w + 0.01 || y1 > AREA_UNITS.h + 0.01) out.push(`sheet ${pg.number} ${e.symbol} ${displayTag(e, p)}`);
        for (const t of g.prims) if (t.t === "text" && t.text && t.size * UNIT_MM < MIN_TEXT_MM - 1e-6) out.push(`sheet ${pg.number} ${e.symbol} text "${t.text}"`);
      }
      for (const s of pg.segments) for (const [x, y] of s.points) if (x < 0 || y < 0 || x > AREA_UNITS.w || y > AREA_UNITS.h) out.push(`sheet ${pg.number} wire ${s.id}`);
    }
    expect(out).toEqual([]);
  });

  test("the original's 14 sheets in its order, five of them spare", () => {
    expect(sheetsOf(p).map((pg) => (pg.ga && !pg.elements.length && !pg.gaItems?.length ? "(spare)" : resolveFields(pg.title, p)))).toEqual([
      "Cover sheet",
      "Revision list",
      "General arrangement: door",
      "General arrangement: backplate",
      "(spare)",
      "(spare)",
      "(spare)",
      "(spare)",
      "(spare)",
      "Mains incomer",
      "Way 1: toilet AHU, metered",
      "Way 2: spare",
      "Ways 3 and 4: extract fan, heater",
      "Ways 5 and 6: spare",
    ]);
  });

  test("every number is the tool's own: renumbering again changes nothing", () => {
    const before = JSON.stringify(p);
    const again = parseProject(JSON.parse(before));
    renumber(again);
    expect(JSON.stringify(again.pages)).toBe(JSON.stringify(parseProject(JSON.parse(before)).pages));
    for (const pg of p.pages) for (const el of pg.elements) expect(displayTag(el, p).endsWith("?")).toBe(false);
    expect(p.conductors.filter((c) => !c.number)).toEqual([]);
  });

  test("a distribution block for each line and the neutral on the incomer's sheet, its tails on them (v0.9 E913); a rail for each and an earth bar on every distribution sheet, named at both ends", () => {
    const blocks = sheet(10).elements.filter((e) => e.symbol === "busbar");
    expect(blocks.map((b) => p.distributions.find((d) => d.id === b.params.dist)!.name)).toEqual(["L1", "L2", "L3", "N"]);
    const onIt = (id: string) => sheet(10).segments.filter((s) => s.from[0] === id || s.to[0] === id);
    for (const b of blocks) expect(onIt(b.id).map((s) => s.ownSize)).toEqual(["120"]);
    for (const n of [11, 12, 13, 14]) {
      const rails = sheet(n).elements.filter((e) => e.symbol === "rail");
      expect(rails.map((r) => p.distributions.find((d) => d.id === r.params.dist)?.name ?? r.params.name)).toEqual(["L1", "L2", "L3", "N", "E"]);
      for (const r of rails) expect(r.params.bothEnds).toBe(true);
    }
  });

  test("six ways: the metered way, the fan, the split way and three spares; every breaker rated, and on the backplate (v0.9 E913)", () => {
    const breakers = p.pages.flatMap((pg) => pg.elements).filter((e) => e.symbol === "isolator" && e.params.function === "breaker");
    expect(breakers.map((b) => [elementDevice(p, b)!.name, b.label].filter(Boolean).join(": "))).toEqual(["Circuit breaker, 3 pole, 20 A type C", "Circuit breaker, 3 pole, 16 A type C: SPARE", "Circuit breaker, 3 pole, 4 A type B", "Circuit breaker, 1 pole, 6 A type B", "Circuit breaker, 1 pole, 6 A type B: SPARE", "Circuit breaker, 1 pole, 6 A type B: SPARE", "Circuit breaker, 3 pole, 16 A type C: SPARE", "Circuit breaker, 3 pole, 16 A type C: SPARE"]);
    const laid = p.pages.find((x) => x.ga?.view === "backplate")!.gaItems!.flatMap((it) => it.refs ?? []);
    for (const e of [...breakers, ...sheet(10).elements.filter((x) => x.symbol === "busbar")]) expect(laid).toContain(e.id);
    expect(ex.parts.qInc!.params.poles).toBe(4);
  });

  test("the meter passes each line and the neutral through: the way's wires keep their numbers and colours across it", () => {
    const em = ex.parts.em!;
    const wireAt = (pin: string) => sheet(11).segments.find((s) => (s.from[0] === em.id && s.from[1] === pin) || (s.to[0] === em.id && s.to[1] === pin))!;
    const number = (pin: string) => p.conductors.find((c) => c.terminals.some(([el, t]) => el === em.id && t === pin))!.number;
    for (const [a, b] of [["1", "2"], ["3", "4"], ["5", "6"], ["7", "8"]] as const) {
      expect(number(a)).toBe(number(b));
      expect(wireAt(a).colour).toBe(wireAt(b).colour);
    }
    expect(ex.plant.EM!.points!.filter((q) => q.form === "through").map((q) => q.name)).toEqual(["L1", "L2", "L3", "N"]);
  });

  test("the meter's comms port is on the metering bus, at unit 1", () => {
    const net = p.networks!.find((n) => n.name === "Metering bus")!;
    expect(net.protocol).toBe("Modbus RTU");
    expect(ex.plant.EM!.network).toBe(net.id);
    expect(ex.plant.EM!.addresses?.[net.id]?.unit).toBe("1");
  });

  test("the thermostat is a temperature switch in the panel, tagged TS (v0.9 E288), on the backplate and the bill of materials", () => {
    expect(ex.parts.stat!.params.operatedBy).toBe("temperature");
    expect(displayTag(ex.parts.stat!, p)).toMatch(/^TS-/);
    const back = p.pages.find((x) => x.ga?.view === "backplate")!;
    expect((back.gaItems ?? []).some((it) => it.refs?.includes(ex.parts.stat!.id))).toBe(true);
    expect(billOfMaterials(p).some((r) => r.tags.split(" ").includes(displayTag(ex.parts.stat!, p)))).toBe(true);
  });

  test("the three-phase loads take 230 V to earth, and Check finds them fed right", () => {
    expect(checkProject(p).filter((f) => /takes|don't say what supply/.test(f.message))).toEqual([]);
  });

  test("the cover's wire sizes, the revision list's status, the door's label plate and panel data", () => {
    expect(sheet(1).elements.some((e) => e.symbol === "wiresizes")).toBe(true);
    expect(p.revisions[0]!.status).toBe("Issued for construction");
    const door = p.pages.find((x) => x.ga?.view === "door-front")!;
    expect((door.gaItems ?? []).filter((it) => it.kind === "label").map((it) => it.text!.split("\n")[0])).toEqual(["DANGER 400 VOLTS"]);
    expect((door.gaItems ?? []).some((it) => it.part === "handle")).toBe(true);
    // The panel data is the project's (v0.9 E14), a table showing it on the door's layout sheet.
    expect(door.elements.some((e) => e.symbol === "paneldata")).toBe(false);
    expect(p.pages.some((x) => !x.surface && x.elements.some((e) => e.symbol === "paneldata"))).toBe(true);
    expect(JSON.parse(String(p.panelData)).ip.value).toBe("IP66");
    expect(door.elements.some((e) => e.symbol === "text" && e.label === "RAIN HOOD")).toBe(true);
  });

  test("the incomer's wires are 120mm², every other power wire its supply's 2.5mm²", () => {
    const inc = p.pages.flatMap((pg) => pg.segments.filter((s) => s.from[0] === ex.parts.qInc!.id || s.to[0] === ex.parts.qInc!.id).map((s) => ({ pg, s })));
    expect(inc.length).toBe(8);
    for (const { pg, s } of inc) expect([s.ownSize, legWire(p, pg, s).size]).toEqual(["120", "120"]);
    expect(p.distributions.filter((d) => d.supply === p.supplies[0]!.id).map((d) => d.size)).toEqual(["2.5", "2.5", "2.5", "2.5"]);
  });

  test("checks: no errors and no warnings (v0.9 E913, R62); its notes are the ones the benchmark lists", () => {
    const found = checkProject(p);
    expect(found.filter((m) => m.level !== "info").map((m) => m.message)).toEqual([]);
    const notes = found.filter((m) => m.level === "info").map((m) => m.message.replace(/(Sheet \d+|Backplate|Door): /, "")).filter((m, i, a) => a.indexOf(m) === i);
    expect(notes).toEqual([
      "3 items have a fixed tag or a locked number",
      // The earth points the job needs, always said (v0.8 E230).
      "3 earth connections on the drawing; the layout's bars have 10 ways",
      // Wire 13-10's number, between a breaker's poles 3 apart, fits at 2.0 mm (v0.8 E220): no finding.
      "rail 1: 447 of 680 mm used (66%), 8 devices",
      "rail 2: 324 of 680 mm used (48%), 8 devices",
      // Its strip laid on rail 3 as blocks (v0.9 E397), counted at its length and named apart.
      "rail 3: 70.5 of 680 mm used (10%), 1 strip",
    ].map((m) => m.replace(/Sheet \d+: /, "")));
  });

  test("the bill of materials has every part in the board", () => {
    const items = billOfMaterials(p).map((r) => r.item);
    // Its strip by what's laid on its rail (v0.9 E397): screw blocks, as its generic devices had them, each by its full
    // name since v0.9 E565 (its short code first from v0.9 E490).
    expect(items).toEqual(expect.arrayContaining(["Energy meter, three phase, 100 A direct, Modbus RTU, 230 V AC", "Enclosure heater 30 W, 230 V", "Screw, feed-through, 2.5 mm², beige", "Screw, earth, 2.5 mm², green and yellow", "End bracket, 8 mm"]));
  });

  test("it saves and opens again unchanged", () => {
    const json = JSON.parse(JSON.stringify(p));
    expect(JSON.parse(JSON.stringify(parseProject(JSON.parse(JSON.stringify(p)))))).toEqual(json);
  });
});

describe("DB-01 simulation", () => {
  const c = compile(p);
  const on = (plantId: string, point: string, s = initialState(c)) => conditionMet(c, s, { ref: pointRef(plantId, point), on: true });

  test("a supply through the meter: the toilet AHU and the extract fan are powered at rest", () => {
    expect(on(ex.plant.AHU!.id, "Power")).toBe(true);
    expect(on(ex.plant.EF!.id, "Power")).toBe(true);
  });

  test("the heater runs only while its thermostat is made", () => {
    let s = initialState(c);
    expect(on(ex.plant.HTR!.id, "Power", s)).toBe(false);
    s = toggle(c, s, ex.parts.stat!.id);
    expect(on(ex.plant.HTR!.id, "Power", s)).toBe(true);
    s = toggle(c, s, ex.parts.stat!.id);
    expect(on(ex.plant.HTR!.id, "Power", s)).toBe(false);
  });

  test("the main isolator off: nothing is powered", () => {
    const s = toggle(c, initialState(c), ex.parts.qInc!.id);
    expect(on(ex.plant.AHU!.id, "Power", s)).toBe(false);
    expect(on(ex.plant.EF!.id, "Power", s)).toBe(false);
  });
});
