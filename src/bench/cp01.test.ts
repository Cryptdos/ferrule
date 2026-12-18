/**
 * The CP-01 example (docs/benchmark-cp01.md): what code can judge of it.
 * Layout and readability are judged by eye on the printed sheets.
 */
import { sheetCount, sheetsOf, surfacesOf } from "../core/panel";
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { checkProject } from "../core/checks";
import { resolveFields } from "../core/fields";
import { AREA_UNITS, MIN_TEXT_MM, UNIT_MM } from "../core/geometry";
import { renumber } from "../core/renumber";
import { localGeometry } from "../core/symbols";
import { displayTag, elementTexts } from "../core/tags";
import { parseProject } from "../core/validate";
import { buildCp01 } from "./cp01";

await AvoidLib.load();
const ex = buildCp01(AvoidLib.getInstance());
const p = ex.project;
const sheet = (n: number) => p.pages[n - 1]!;

describe("CP-01 example", () => {
  test("every part, wire and section sits inside the drawing area, and no text is under 1.8 mm", () => {
    const out: string[] = [];
    for (const pg of p.pages) {
      if (pg.ga) continue;
      for (const e of pg.elements) {
        const g = localGeometry(e, elementTexts(e, p));
        const b = g.bbox;
        const [x0, y0, x1, y1] = [e.pos[0] + b.x, e.pos[1] + b.y, e.pos[0] + b.x + b.w, e.pos[1] + b.y + b.h];
        if (x0 < -0.01 || y0 < -0.01 || x1 > AREA_UNITS.w + 0.01 || y1 > AREA_UNITS.h + 0.01) out.push(`sheet ${pg.number} ${e.symbol} ${displayTag(e, p)} [${[x0, y0, x1, y1].map((v) => v.toFixed(1))}]`);
        for (const t of g.prims) if (t.t === "text" && t.text && t.size * UNIT_MM < MIN_TEXT_MM - 1e-6) out.push(`sheet ${pg.number} ${e.symbol} text "${t.text}" ${(t.size * UNIT_MM).toFixed(2)} mm`);
      }
      for (const s of pg.segments) for (const [x, y] of s.points) if (x < 0 || y < 0 || x > AREA_UNITS.w || y > AREA_UNITS.h) out.push(`sheet ${pg.number} wire ${s.id} at ${x},${y}`);
      for (const s of pg.sections) if (s.rect[0] + s.rect[2] > AREA_UNITS.w || s.rect[1] + s.rect[3] > AREA_UNITS.h) out.push(`sheet ${pg.number} section ${s.label}`);
    }
    expect(out).toEqual([]);
  });

  test("the original's 36 sheets in its order: its label sheet is the door's label plates, a spare sheet the network diagram; the meters' bus after the controller's modules (v0.8 E336, E344)", () => {
    expect(sheetsOf(p).map((pg) => (pg.ga && !pg.elements.length && !pg.gaItems?.length ? "(spare)" : resolveFields(pg.title, p)))).toEqual([
      "Cover sheet",
      "Revisions and symbols",
      "General arrangement: door",
      "(spare)",
      "General arrangement: backplate",
      "(spare)",
      "(spare)",
      "Power",
      "Power distribution",
      "Fire alarm interface",
      "Fan control",
      "AHU-01-SF Supply air fan, EC",
      "AHU-01-DMP-01 Inlet air damper actuator",
      "AHU-01-EF Extract air fan, EC",
      "AHU-01-DMP-02 Extract air damper actuator",
      "AHU-01-TW Thermal wheel drive",
      "PEF-01 Pantry extract fan unit 1, twin fan, 230 V",
      "PEF-02 Pantry extract fan unit 2, twin fan, 230 V",
      "TEF-01 Toilet extract fan unit 1, twin fan, 400 V",
      "TEF-02 Toilet extract fan unit 2, twin fan, 400 V",
      "Network diagram",
      "(spare)",
      "Controller",
      "Controller: modules",
      "Meters bus",
      "Digital inputs 1, part 1",
      "Digital inputs 1, part 2",
      "Digital inputs 2, part 1",
      "Digital inputs 2, part 2",
      "Digital inputs 3, part 1",
      "Digital inputs 3, part 2",
      "Universal inputs, part 1",
      "Universal inputs, part 2",
      "Analogue outputs 1",
      "Analogue outputs 2",
      "Digital outputs 1",
      "Digital outputs 2",
    ]);
  });

  test("every tag, terminal and wire number is generated", () => {
    const before = JSON.stringify(p);
    const again = parseProject(JSON.parse(before));
    renumber(again);
    // Renumbering again changes nothing: all numbers are the tool's own.
    expect(JSON.stringify(again.pages)).toBe(JSON.stringify(parseProject(JSON.parse(before)).pages));
    for (const pg of p.pages) for (const el of pg.elements) expect(displayTag(el, p).endsWith("?")).toBe(false);
    expect(p.conductors.filter((c) => !c.number)).toEqual([]);
  });

  test("names come from plant data: a stamped sheet names its own plant", () => {
    const tags = /AHU-01-|PEF-0|TEF-0|FA-0|FOS-0/;
    for (const pg of p.pages) {
      expect(pg.title).not.toMatch(tags);
      for (const s of pg.sections) expect(s.label).not.toMatch(tags);
      for (const el of pg.elements) expect(el.label).not.toMatch(tags);
    }
    expect(resolveFields(sheet(14).sections[0]!.label, p)).toBe("AHU-01-EF Extract air fan, EC");
    expect(resolveFields(sheet(20).sections[0]!.label, p)).toBe("TEF-02 Toilet extract fan unit 2, twin fan, 400 V");
  });

  test("the AHU's fans, its dampers and the four fan units are each stamped from one template", () => {
    const shape = (n: number) =>
      sheet(n)
        .elements.map((e) => `${e.symbol}@${e.pos.join(",")}`)
        .sort()
        .join(" ");
    // The fans differ only by where the bus comes in and goes on (v0.8 E205): the supply fan's three terminals from
    // the controller, and link ends in the field. The rest is the template's.
    const noBus = (n: number) => shape(n).split(" ").filter((x) => !/^(terminal@(56|59|62),60|link@)/.test(x)).join(" ");
    expect(noBus(14)).toBe(noBus(12));
    expect(shape(15)).toBe(shape(13));
    for (const n of [18, 19, 20]) expect(shape(n)).toBe(shape(17));
    expect(p.templates.map((t) => t.name)).toEqual(["AHU fan", "Damper", "Extract fan unit"]);
    // Each stamped unit's contacts are its own relays': the toilet units take their own fire alarm group's.
    const coilsOf = (n: number) =>
      sheet(n)
        .elements.filter((e) => e.symbol === "contact")
        .map((e) => e.links[0])
        .sort();
    expect(coilsOf(17)).not.toEqual(coilsOf(19));
    expect(new Set([17, 18, 19, 20].map((n) => coilsOf(n).join())).size).toBe(4);
  });

  test("the controller: a power supply, a host and eight IO modules with a spare slot, every channel used allocated", () => {
    const ctrl = p.controllers![0]!;
    expect(ctrl.slots.map((s) => (s.spare ? "spare" : p.plant.find((x) => x.id === s.module)!.module!.type))).toEqual(["psu", "host", "di", "di", "di", "uio", "ao", "ao", "do", "do", "spare"]);
    expect(ex.modules.map((m) => m.module!.channels ?? 0)).toEqual([0, 0, 16, 16, 16, 16, 8, 8, 8, 8]);
    // Every field point that goes to a channel has one, and it's wired straight to it (or confirmed through its relay).
    const msgs = checkProject(p).map((m) => m.message);
    expect(msgs.filter((m) => /goes to a channel and has none|isn't wired straight/.test(m))).toEqual([]);
  });

  test("checks: no errors, no warnings; the modules' spare channels one info line (v0.8 E49)", () => {
    const found = checkProject(p);
    expect(found.filter((m) => m.level === "error").map((m) => m.message)).toEqual([]);
    expect(found.filter((m) => m.level === "warning").map((m) => m.message)).toEqual([]);
    const spare = found.filter((m) => /^Spare:/.test(m.message));
    expect(spare.map((m) => `${m.level} ${m.message} ${m.ids.length}`)).toEqual(["info Spare: 23 controller channels 0"]);
  });

  test("the door has its lamps, its touchscreen and its label plates; the backplate has every panel part", () => {
    const door = p.pages.find((x) => x.ga?.view === "door-front")!;
    const items = door.gaItems ?? [];
    expect(items.filter((it) => it.kind === "device" && it.refs?.length).length).toBe(2);
    expect(items.some((it) => it.module === ex.plant.HMI!.id)).toBe(true);
    expect(items.filter((it) => it.kind === "label").map((it) => it.text!.split("\n")[0])).toEqual(["CP-01", "DANGER 230 VOLTS", "24V UPS CIRCUIT LIVE WHEN MAIN ISOLATOR OFF", "PANEL LIVE", "24V HEALTHY"]);
    // Nothing waits in the layout workbench's list: everything in the panel is on a GA sheet.
    expect(checkProject(p).filter((m) => /aren't on a layout sheet/.test(m.message))).toEqual([]);
  });

  test("revision B is clouded on the thermal wheel's sheet", () => {
    expect(p.revisions.map((r) => r.description)).toEqual(["First issue", "Thermal wheel fault to the BMS"]);
    expect(p.revisions[1]!.clouds.map((cl) => cl.pageId)).toEqual([sheet(16).id]);
  });

  test("it saves and opens again unchanged", () => {
    const json = JSON.parse(JSON.stringify(p));
    expect(JSON.parse(JSON.stringify(parseProject(JSON.parse(JSON.stringify(p)))))).toEqual(json);
  });
});

describe("CP-01 simulation", async () => {
  const { compile, initialState, toggle, advance, judge } = await import("../core/sim");
  const c = compile(p);
  const pt = (tag: string, point: string) => `plant:${p.plant.find((x) => x.tag === tag || x.id === tag)!.id}:${point}`;
  const R = ex.relays;
  const doOf = (i: number, ch: string) => pt(ex.modules[8 + i]!.id, ch);
  const lamp = (label: string) => sheet(8).elements.find((e) => e.symbol === "lamp" && e.label.replace(/\n/g, " ") === label)!;

  test("at rest: the panel live and 24 V healthy lamps on, no fan relay in", () => {
    const s = initialState(c);
    expect(s.lamps[lamp("PANEL LIVE").id]).toBe(true);
    expect(s.lamps[lamp("24V CONTROL CIRCUIT HEALTHY").id]).toBe(true);
    expect(s.energised[R.kSF!.id] || s.energised[R.kEF!.id]).toBeFalsy();
  });

  test("the supply fan runs on fire alarm healthy and the BMS's enable, once its damper is open", () => {
    let s = toggle(c, initialState(c), pt("FA-01", "Healthy"));
    expect(s.energised[R.healthy!.id]).toBe(true);
    // The BMS opens the inlet damper and enables the fan.
    s = toggle(c, s, doOf(0, "DO1"));
    s = toggle(c, s, doOf(0, "DO2"));
    expect(s.energised[R.dmp1!.id] && s.energised[R.sf!.id]).toBe(true);
    // Not until the damper's end switch makes.
    expect(s.energised[R.kSF!.id]).toBeFalsy();
    s = advance(c, s, 5);
    expect(s.energised[R.kOpen!.id]).toBe(true);
    expect(s.energised[R.kSF!.id]).toBe(true);
    // The fire alarm goes unhealthy: the fan stops.
    s = toggle(c, s, pt("FA-01", "Healthy"));
    expect(s.energised[R.kSF!.id]).toBe(false);
  });

  test("the firemans override opens both dampers and runs both fans, with no BMS and no fire alarm", () => {
    let s = toggle(c, initialState(c), pt("FOS-01", "Override"));
    expect(s.energised[R.override!.id]).toBe(true);
    s = advance(c, s, 5);
    expect(s.energised[R.kSF!.id]).toBe(true);
    expect(s.energised[R.kEF!.id]).toBe(true);
  });

  test("the example's own expectations hold, at rest and with the fans running: its two interlocks and two of its own", () => {
    expect(p.expectations.map((e) => (e.interlock ? "interlock" : e.kind))).toEqual(["interlock", "interlock", "should", "should"]);
    let s = initialState(c);
    for (const e of p.expectations) expect(judge(c, s, e)).toBe("ok");
    s = toggle(c, s, pt("FOS-01", "Override"));
    s = advance(c, s, 5);
    for (const e of p.expectations) expect(judge(c, s, e)).toBe("ok");
  });
});
