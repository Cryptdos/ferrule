/**
 * The CP-02 fixture (docs/benchmark-cp02.md): what code can judge of it.
 * Layout and readability are judged by eye on the printed sheets.
 */
import { sheetsOf } from "../core/panel";
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { checkProject } from "../core/checks";
import { withElementIndex } from "../core/elementindex";
import { resolveFields } from "../core/fields";
import { AREA_UNITS, MIN_TEXT_MM, UNIT_MM } from "../core/geometry";
import { pointRef } from "../core/points";
import { renumber } from "../core/renumber";
import { compile, conditionMet, hold, initialState, toggle } from "../core/sim";
import { localGeometry } from "../core/symbols";
import { displayTag, elementTexts } from "../core/tags";
import { doorDevicePart, doorLegendText } from "../core/ga";
import { parseProject } from "../core/validate";
import { wiringOf } from "../core/wiring";
import { buildCp02 } from "./cp02";

await AvoidLib.load();
const ex = buildCp02(AvoidLib.getInstance());
const p = ex.project;
const X = ex.parts;

describe("CP-02 fixture", () => {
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

  test("nothing on its cover is on anything else: the notes stand clear of the table over them (v0.9 E834)", () => {
    const cover = p.pages[0]!;
    const box = cover.elements.map((e) => ({ e, b: localGeometry(e, elementTexts(e, p)).bbox })).map(({ e, b }) => ({ e, x: e.pos[0] + b.x, y: e.pos[1] + b.y, w: b.w, h: b.h }));
    expect(box.map((q) => q.e.symbol).sort()).toEqual(["contents", "text", "text", "text", "text", "wiresizes"]);
    for (const [i, a] of box.entries())
      for (const b of box.slice(i + 1)) {
        const over = Math.min(a.x + a.w, b.x + b.w) > Math.max(a.x, b.x) && Math.min(a.y + a.h, b.y + b.h) > Math.max(a.y, b.y);
        expect({ over, a: a.e.symbol, b: b.e.symbol }).toEqual({ over: false, a: a.e.symbol, b: b.e.symbol });
      }
  });

  test("34 sheets: the original's 31 in order, a module over two sheets for the valves, the door's legend plates in a detail, and the cut list (v0.8 E382)", () => {
    expect(sheetsOf(p).map((pg) => resolveFields(pg.title, p))).toEqual([
      "Cover sheet",
      "Power and control supplies",
      "Pressurisation units and smoke extract",
      "Lifts 1 to 3 alarms",
      "Lifts 4 to 6 alarms",
      "Lift 7 alarms",
      "Heat pump 1",
      "Heat pump 2",
      "Air handling unit 1",
      "Air handling unit 2",
      "Extract fans 1 and 2",
      "Extract fan 3 and door curtain",
      "Trace heating",
      "UPS, small power and comms",
      "Controller",
      "Universal inputs 1, part 1",
      "Universal inputs 1, part 2",
      "Universal inputs 2, part 1",
      "Universal inputs 2, part 2",
      "Digital inputs 1, part 1",
      "Digital inputs 1, part 2",
      "Digital inputs 2, part 1",
      "Digital inputs 2, part 2",
      "Digital inputs 3, part 1",
      "Digital inputs 3, part 2",
      "Digital inputs 4, part 1",
      "Digital inputs 4, part 2",
      "Digital outputs 1, part 1",
      "Digital outputs 1, part 2",
      "Digital outputs 2",
      "General arrangement: door",
      "Door: legend plates",
      "General arrangement: backplate",
      "Cut list",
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

  test("CCT switched to FCCT, FCCT to PCCT, and LT, each a switched line", () => {
    const byName = (n: string) => p.distributions.find((d) => d.name === n)!;
    expect(byName("FCCT").from).toBe(byName("CCT").id);
    expect(byName("PCCT").from).toBe(byName("FCCT").id);
    expect(byName("LT").from).toBe(byName("CCT").id);
  });

  test("the door-interlocked isolator, the emergency stop's head, the UPS's output a supply of its own", () => {
    expect(X.qInc!.params.operator).toBe("door");
    expect(X.estop!.params.head).toBe("estop");
    const out = ex.plant.UPS!.points!.find((q) => q.name === "Output")!;
    expect([out.form, out.join, out.follows!.map((c) => c.on)]).toEqual(["supply-out", "or", [true, false]]);
  });

  test("the controller: a power supply, a host, two universal, four digital input and two digital output modules", () => {
    expect(ex.modules.map((m) => m.module!.type)).toEqual(["psu", "host", "uio", "uio", "di", "di", "di", "di", "do", "do"]);
    const msgs = checkProject(p).map((m) => m.message);
    expect(msgs.filter((m) => /goes to a channel and has none|isn't wired straight/.test(m))).toEqual([]);
  });

  test("the network has its addresses (E22): the controller and the display on the BMS network", () => {
    const lan = p.networks!.find((n) => n.name === "BMS network")!;
    expect(lan.settings?.subnet).toBe("192.168.20.0/24");
    expect(ex.modules[1]!.addresses?.[lan.id]?.ip).toBe("192.168.20.10");
    expect(ex.plant.DSP!.addresses?.[lan.id]?.ip).toBe("192.168.20.11");
  });

  test("revisions to As built, each with its status (E31)", () => {
    expect(p.revisions.map((r) => `${r.rev} ${r.status}`)).toEqual(["A For approval", "B Issued for construction", "C As built"]);
  });

  test("checks: no errors; six warnings, the door isolator's handle with no cut-out set (v0.9 E6), the analogue signals' reference (v0.8 E341), and 25 unscreened (E342); its notes the ones the benchmark lists, the modules' spares one of them", () => {
    const found = checkProject(p);
    expect(found.filter((m) => m.level === "error").map((m) => m.message)).toEqual([]);
    const all = found.filter((m) => m.level === "warning").map((m) => m.message);
    // Every analogue signal out to the field through X3 and X6 with no cable screen (E342: right by the rule; plan §6).
    const bare = all.filter((m) => / with no screen$/.test(m));
    expect(bare).toHaveLength(25);
    // A terminal on a supply by its supply's number since v0.9 E483 (*X3:4*, the 0 V's).
    expect(bare.every((m) => /'s signal leaves the panel on X[36]:(\d+-\d+|\d+), X[36]:(\d+-\d+|\d+) with no screen$/.test(m))).toBe(true);
    const warnings = all.filter((m) => !bare.includes(m));
    // The universal modules' commons are on the 24 V DC 0 V rail; the toilet fan's speed returns to the controls' 0 V,
    // and the 24 V AC pressure transmitters' signals to G0: nothing joins those to the DC 0 V on the drawing (E341,
    // right by the drawing; to rule, plan §6).
    expect(warnings.map((m) => m.replace(/ \(\d+-\d+\)/, ""))).toEqual([
      "Toilet extract fan (by others) Speed (EF-01)'s signal has no reference: its Return doesn't reach A18-7:IO11's common or 0 V",
      "Air handling unit 1 remote pressure sensor 1 Value (AHU-01-PT-01)'s signal has no reference: its Return doesn't reach A16-7:IO13's common or 0 V",
      "Air handling unit 1 remote pressure sensor 2 Value (AHU-01-PT-02)'s signal has no reference: its Return doesn't reach A16-7:IO14's common or 0 V",
      "Air handling unit 2 remote pressure sensor 1 Value (AHU-02-PT-01)'s signal has no reference: its Return doesn't reach A18-7:IO5's common or 0 V",
      "Air handling unit 2 remote pressure sensor 2 Value (AHU-02-PT-02)'s signal has no reference: its Return doesn't reach A18-7:IO6's common or 0 V",
      // Its isolator's device gives no cut-out (v0.9 E6, CK-114): left as found, the user's call (plan §6).
      "Door: Q2-7's handle has no cut-out set: give its device a cut-out",
    ]);
    const notes = [...new Set(found.filter((m) => m.level === "info").map((m) => m.message.replace(/(Sheet \d+|Backplate|Door)((,|:) rail \d+)?: /, "").replace(/^Output .*/, "Output … (spare)").replace(/\d+(\.\d+)? of 830 mm used \(\d+%\), (\d+ devices?( and \d+ strips?)?|\d+ strips?)/, "rail fill")))];
    expect(notes).toEqual([
      "73 items have a fixed tag or a locked number",
      // UL and UN were the local rails this said; they're the UPS's supply now, marked with their names (v0.8 E232).
      "Spare: 17 controller channels",
      // Heat pump 2's two enables, each by its relay behind the other's interlock (v0.9 E859, E890).
      "EMERGENCY STOP (ES-2-47) is drawn in the field but isn't plant in Design's table",
      // A number between drops 3 apart, too long for the gap either side and its wire too short to write it along
      // (v0.8 E153, E220): Check says so. 8-39, 14-57A and 15-22 fit at 2.0 mm.
      // A number with no room on its wire's left nor along it (E238) still sits on a wire. Heat pump 2's did too, its wire
      // back through both contacts' tags beside it, till they were drawn clear of it (v0.9 E898).
      "wire 12-29's number sits on a wire: slide it clear along its wire",
      // The earth points the job needs, always said (v0.8 E230).
      "5 earth connections on the drawing; the layout's bars have 10 ways",
      "2 loads don't say what supply they take (a coil, lamp or plant supply in with no device, or a device that doesn't say): Check can't compare them with what feeds them",
      // Each rail's fill, its strips named apart since v0.9 E397.
      "rail fill",
      // A rail with less than 20% spare (v0.9 E9), a rule of thumb: two now, the strips on their rails counted.
      "18% spare, less than 20%",
      // 12% since v0.9 E485, its strips' fused screw blocks 8 mm wide (15% before).
      "12% spare, less than 20%",
    ]);
  });

  test("heat pump 2's isolation valves: driven from the digital outputs through its mode relays, their end switches to the inputs", () => {
    const valves = p.plant.filter((x) => /^HP-02-MV-0\d$/.test(x.tag));
    expect(valves.length).toBe(4);
    // By the mode relays and by themselves, nothing confirmed by hand (v0.9 E927); heat pump 2's two enables, each behind the other's interlock, the same.
    const hp = p.plant.find((x) => x.tag === "HP-02")!;
    withElementIndex(p, () => { for (const [it, name] of [...valves.map((v) => [v, "Drive open"] as const), [hp, "Heating"] as const, [hp, "Cooling"] as const]) expect(wiringOf(p, it, it.points!.find((q) => q.name === name)!).kind).toMatch(/^(direct|via)$/); });
    expect(p.plant.some((x) => x.points?.some((q) => q.confirmed))).toBe(false);
    expect(checkProject(p).filter((f) => /goes to a channel and has none|isn't wired straight/.test(f.message))).toEqual([]);
  });

  test("the door's legends each its part's label, shown in a detail at 1:5 (v0.8 E184: the device's own legend, no plate under it)", () => {
    const door = p.pages.find((x) => x.ga?.view === "door-front")!;
    const devices = (door.gaItems ?? []).filter((it) => doorDevicePart(p, it) && it.part !== "handle");
    expect(devices.length).toBeGreaterThan(50);
    expect(devices.map((it) => doorLegendText(p, doorDevicePart(p, it)!.el))).toContain("TH-01 FAULT");
    expect((door.gaItems ?? []).filter((it) => it.kind === "label").length).toBe(2);
    const detail = (door.gaItems ?? []).find((it) => it.kind === "detail")!;
    const frame = p.pages.flatMap((pg) => pg.gaItems ?? []).find((it) => it.kind === "frame" && it.detail)!;
    expect(frame.detail).toBe(detail.id);
    expect(frame.zoom).toBe(0.2);
  });

  test("it saves and opens again unchanged", () => {
    const json = JSON.parse(JSON.stringify(p));
    expect(JSON.parse(JSON.stringify(parseProject(JSON.parse(JSON.stringify(p)))))).toEqual(json);
  });
});

describe("CP-02 simulation", () => {
  const c = compile(p);
  const pt = (it: { id: string }, point: string) => `plant:${it.id}:${point}`;
  const healthy = (s = initialState(c)) => {
    s = toggle(c, s, pt(ex.plant.FAI!, "Healthy"));
    s = toggle(c, s, pt(ex.plant.PU1!, "Healthy"));
    return toggle(c, s, pt(ex.plant.PU2!, "Healthy"));
  };
  const lampOf = (k: string) => p.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "lamp" && e.label.replace(/\n/g, " ") === k)!;
  /** Turn a selector to a position: Off is where it rests, then Hand, then Auto. */
  const turn = (s: ReturnType<typeof initialState>, sel: { id: string }, steps: number) => {
    for (let i = 0; i < steps; i++) s = toggle(c, s, sel.id);
    return s;
  };

  test("at rest the fire alarm isn't healthy: its relay out, its lamp lit, FCCT dead", () => {
    const s = initialState(c);
    expect(s.energised[X.kFR!.id]).toBeFalsy();
    expect(s.lamps[lampOf("FIRE ALARM ACTIVATED").id]).toBe(true);
    expect(s.lamps[X.hLive!.id]).toBe(true);
    expect(s.lamps[X.hHealthy!.id]).toBe(true);
  });

  test("hand-off-auto: Hand runs the air handling unit; Auto runs it on the controller's output", () => {
    let s = healthy();
    expect(s.energised[X.kFR!.id] && s.energised[X.kES!.id]).toBe(true);
    s = turn(s, selOn(9), 1);
    expect(s.energised[X.ahu1run!.id]).toBe(true);
    // On along its face (v0.8 E365): Hand, Off, then Auto.
    s = turn(s, selOn(9), 1);
    expect(s.energised[X.ahu1run!.id]).toBeFalsy();
    s = turn(s, selOn(9), 1);
    expect(s.energised[X.ahu1run!.id]).toBeFalsy();
    s = toggle(c, s, pt(ex.modules[9]!, "DO1"));
    expect(s.energised[X.ahu1run!.id]).toBe(true);
  });

  test("the fire alarm drops FCCT: a unit in Hand stops", () => {
    let s = turn(healthy(), selOn(9), 1);
    expect(s.energised[X.ahu1run!.id]).toBe(true);
    s = toggle(c, s, pt(ex.plant.FAI!, "Healthy"));
    expect(s.energised[X.kFR!.id]).toBeFalsy();
    expect(s.energised[X.ahu1run!.id]).toBeFalsy();
    expect(s.lamps[lampOf("FIRE ALARM ACTIVATED").id]).toBe(true);
  });

  test("the emergency stop latches and drops FCCT; released, the unit in Hand runs again", () => {
    let s = turn(healthy(), selOn(9), 1);
    s = toggle(c, s, X.estop!.id);
    expect(s.energised[X.kES!.id]).toBeFalsy();
    expect(s.energised[X.ahu1run!.id]).toBeFalsy();
    expect(s.lamps[lampOf("EMERGENCY STOP ACTIVATED").id]).toBe(true);
    s = toggle(c, s, X.estop!.id);
    expect(s.energised[X.ahu1run!.id]).toBe(true);
  });

  test("a pressurisation unit alarm drops PCCT: the heat pump in Hand stops, the air handling unit doesn't", () => {
    let s = turn(turn(healthy(), selOn(7), 1), selOn(9), 1);
    expect(s.energised[X.hp1!.id] && s.energised[X.ahu1run!.id]).toBe(true);
    s = toggle(c, s, pt(ex.plant.PU1!, "Healthy"));
    expect(s.energised[X.hp1!.id]).toBeFalsy();
    expect(s.energised[X.ahu1run!.id]).toBe(true);
  });

  test("the UPS carries on with the mains off, until its battery fails (its fault clicked on)", () => {
    const sw = pt(ex.plant.NSW!, "Power");
    const on = (s: ReturnType<typeof initialState>) => conditionMet(c, s, { ref: sw, on: true });
    let s = initialState(c);
    expect(on(s)).toBe(true);
    s = toggle(c, s, X.qInc!.id);
    expect(s.lamps[X.hLive!.id]).toBeFalsy();
    expect(on(s)).toBe(true);
    s = toggle(c, s, pt(ex.plant.UPS!, "Fault"));
    expect(on(s)).toBe(false);
  });

  test("the lamp test lights every lamp while it's held", () => {
    const lamps = p.pages.flatMap((pg) => pg.elements).filter((e) => e.symbol === "lamp" && e.params.testPin === true);
    expect(lamps.length).toBeGreaterThan(40);
    // Each lamp's test terminal its dot on its right (v0.8 E142): wired to the LT rail two units right of the lamp, or on
    // sheets 2 and 11 fed from it by name, with no wire.
    let byName = 0;
    for (const pg of p.pages)
      for (const l of pg.elements.filter((e) => e.symbol === "lamp" && e.params.testPin === true)) {
        const seg = pg.segments.find((sg) => (sg.to[0] === l.id && sg.to[1] === "LT") || (sg.from[0] === l.id && sg.from[1] === "LT"));
        if (l.params.testRail) {
          expect([seg, [2, 11].includes(pg.number)]).toEqual([undefined, true]);
          byName++;
          continue;
        }
        const rail = pg.elements.find((e) => e.id === (seg!.from[0] === l.id ? seg!.to[0] : seg!.from[0]))!;
        expect(rail.pos[0] + Number(seg!.from[0] === l.id ? seg!.to[1] : seg!.from[1])).toBe(l.pos[0] + 2);
      }
    expect(byName).toBeGreaterThan(5);
    const s = hold(c, initialState(c), X.pbLT!.id, true);
    expect(lamps.filter((l) => !s.lamps[l.id]).map((l) => l.label)).toEqual([]);
  });

  test("the heat pump 2 enables: heating or cooling by its selector in Hand, each through its flow switch", () => {
    let s = turn(healthy(), X.selHOA2!, 1);
    expect(s.energised[X.kHeat!.id]).toBe(true);
    expect(s.energised[X.kCool!.id]).toBeFalsy();
    s = toggle(c, s, X.selMode!.id);
    expect(s.energised[X.kCool!.id]).toBe(true);
    expect(s.energised[X.kHeat!.id]).toBeFalsy();
    expect(conditionMet(c, s, { ref: pointRef(ex.plant.HP2!.id, "Cooling"), on: true })).toBe(false);
    s = toggle(c, s, pt(p.plant.find((x) => x.tag === "HP-02-DPS-01")!, "Proven"));
    expect(conditionMet(c, s, { ref: pointRef(ex.plant.HP2!.id, "Cooling"), on: true })).toBe(true);
  });
});

/** The hand-off-auto selector on a sheet. */
function selOn(sheet: number) {
  return p.pages[sheet - 1]!.elements.find((e) => e.symbol === "selector")!;
}
