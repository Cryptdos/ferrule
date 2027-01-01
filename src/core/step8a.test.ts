/**
 * Step 8a (controller.md phase 1): IO points for plant, and expectations.
 */
import { happened } from "./logicask";
import { askNever, changeNever } from "./logicops";
import { describe, expect, test } from "bun:test";
import { checkProject } from "./checks";
import { newProject, type Project } from "./model";
import {
  addElement,
  addPlant,
  connect,
  linkContact,
  placePlantView,
  setQuickEntry,
  updatePin,
  updatePoint,
} from "./ops";
import { formatQuickEntry, parseQuickEntry, pointRef } from "./points";
import { advance, compile, initialState, toggle } from "./sim";
import { localGeometry, viewLayout } from "./symbols";
import { controlBusbars, conductor, rolesAsGuessed } from "./testing";
import { parseProject } from "./validate";

function project() {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  return { p, pg };
}

const roundTrip = (p: Project) => parseProject(JSON.parse(JSON.stringify(p)));

describe("pins and points", () => {
  test("quick entry guesses each point's form; editing it keeps what unchanged points had", () => {
    const q = parseQuickEntry("Mains: L N PE | Run: 1 2 | Running: C NO NC | Speed 0-10V: 3 4");
    expect(q.points.map((x) => [x.name, x.form])).toEqual([
      ["Mains", "supply-in"],
      ["Run", "powered-in"],
      ["Running", "contact"],
      ["Speed 0-10V", "analogue-in"],
    ]);
    const { p } = project();
    const item = addPlant(p, "SF-01", "Fan", q.terminals, { points: q.points });
    updatePoint(p, item.id, "Running", { form: "contact", follows: [{ ref: pointRef(item.id, "Run"), on: true }], delay: 5 });
    setQuickEntry(p, item.id, "Mains: L N PE | Run: 1 2 | Running: C NO NC | Fault: 5 6");
    const running = item.points!.find((x) => x.name === "Running")!;
    expect(running.follows).toEqual([{ ref: pointRef(item.id, "Run"), on: true }]);
    expect(running.delay).toBe(5);
    // One the line leaves out stays, with no terminals (v0.9 E292).
    expect(item.points!.map((x) => [x.name, x.pins.length])).toEqual([["Mains", 3], ["Run", 2], ["Running", 3], ["Fault", 2], ["Speed 0-10V", 0]]);
    expect(formatQuickEntry(item)).toBe("Mains: L N PE | Run: 1 2 | Running: C NO NC | Fault: 5 6");
  });

  test("a pin's id and group are drawn when present: ids in a row of boxes under the numbers", () => {
    const { p, pg } = project();
    const item = addPlant(p, "", "Relay module", ["61", "62", "64"], { prefix: "U", points: [{ name: "Fault", form: "contact", pins: ["61", "62", "64"] }] });
    updatePin(p, item.id, "61", { id: "C", group: "R1" });
    updatePin(p, item.id, "62", { id: "NC", group: "R1" });
    updatePin(p, item.id, "64", { id: "NO", group: "R1" });
    const v = placePlantView(p, pg, item.id, [20, 90]);
    const lay = viewLayout(v);
    expect(lay.idH).toBeGreaterThan(0);
    expect(lay.terms.map((t) => [t.name, t.pinId])).toEqual([
      ["61", "C"],
      ["62", "NC"],
      ["64", "NO"],
    ]);
    // The run is labelled by its group, else its point.
    expect(lay.groups.map((g) => g.name)).toEqual(["R1"]);
    const texts = localGeometry(v, "U?").prims.filter((x) => x.t === "text").map((x) => (x.t === "text" ? x.text : ""));
    expect(texts).toEqual(expect.arrayContaining(["61", "C", "NO", "R1"]));
    // C, NO and NC by id: the contact closes 61–64 when operated.
    const pt = item.points![0]!;
    expect(pt.pins).toEqual(["61", "62", "64"]);
  });

  test("renumbering a pin carries its wire, point and labels with it", () => {
    const { p, pg } = project();
    const { cct } = controlBusbars(p, pg);
    const item = addPlant(p, "", "DPS", ["C", "NO"], { prefix: "DPS", points: [{ name: "Proven", form: "contact", pins: ["C", "NO"] }] });
    const v = placePlantView(p, pg, item.id, [20, 90]);
    connect(p, pg, [cct.id, "20"], [v.id, "C"]);
    // C and NO are ids on 1 and 2 (v0.7 E4); C's number made 11.
    updatePin(p, item.id, "C", { number: "11", id: "C" });
    expect(item.terminals).toEqual(["11", "2"]);
    expect(item.points![0]!.pins).toEqual(["11", "2"]);
    expect(p.pages[0]!.segments.some((s) => s.to[0] === v.id && s.to[1] === "11")).toBe(true);
    expect(String(v.params.show)).toBe("11,2");
  });

  test("points, pins and what's asked of them survive saving and loading", () => {
    const { p, pg } = project();
    const item = addPlant(p, "", "DPS", ["C", "NO"], { prefix: "DPS", points: [{ name: "Proven", form: "contact", pins: ["C", "NO"] }], pins: { C: { id: "COM" } } });
    const k = addElement(p, pg, "coil", [40, 40]);
    askNever(p, k.id, [{ ref: pointRef(item.id, "Proven"), on: true }]);
    const back = roundTrip(p);
    expect(back.plant[0]!.points).toEqual(item.points);
    // C was given its id COM; NO is its own id (v0.7 E4).
    expect(back.plant[0]!.pins).toEqual({ "1": { id: "COM" }, "2": { id: "NO" } });
    expect(back.logic).toEqual(p.logic!);
  });

});

describe("simulating points", () => {
  test("a dry input is on when its loop is closed; a powered input when there's a voltage across it", () => {
    const { p, pg } = project();
    const { cct, ov } = controlBusbars(p, pg);
    const item = addPlant(p, "", "Fire alarm", ["1", "2", "3", "4"], {
      prefix: "FA",
      points: [
        { name: "Fan running", form: "dry-in", pins: ["1", "2"] },
        { name: "Fan enable", form: "powered-in", pins: ["3", "4"] },
      ],
    });
    const v = placePlantView(p, pg, item.id, [60, 90]);
    // A volt-free contact across the dry input, and a switched 24 V across the powered one.
    const k = addElement(p, pg, "contact", [60, 40]);
    connect(p, pg, [v.id, "1"], [k.id, "13"]);
    connect(p, pg, [k.id, "14"], [v.id, "2"]);
    const sw = addElement(p, pg, "contact", [80, 30]);
    connect(p, pg, [cct.id, "80"], [sw.id, "13"]);
    connect(p, pg, [sw.id, "14"], [v.id, "3"]);
    connect(p, pg, [v.id, "4"], [ov.id, "82"]);
    const c = compile(rolesAsGuessed(p));
    const dry = pointRef(item.id, "Fan running");
    const powered = pointRef(item.id, "Fan enable");
    let s = initialState(c);
    expect([c.states.get(dry)!(s), c.states.get(powered)!(s)]).toEqual([false, false]);
    s = toggle(c, s, k.id);
    expect(c.states.get(dry)!(s)).toBe(true);
    s = toggle(c, s, sw.id);
    expect(c.states.get(powered)!(s)).toBe(true);
  });

  test("what a relay proves comes in once its plant has caught up; always on while it's in is said only at rest (v0.9 E866)", () => {
    const { p, pg } = project();
    const { cct, ov } = controlBusbars(p, pg);
    // A fan: run input from the panel; its airflow switch is proven 5 s after it runs.
    const fan = addPlant(p, "", "Fan", ["1", "2"], { prefix: "SF", points: [{ name: "Run", form: "powered-in", pins: ["1", "2"] }] });
    const dps = addPlant(p, "", "DPS", ["C", "NO"], { prefix: "DPS", points: [{ name: "Proven", form: "contact", pins: ["C", "NO"] }] });
    updatePoint(p, dps.id, "Proven", { follows: [{ ref: pointRef(fan.id, "Run"), on: true }], delay: 5 });
    const fv = placePlantView(p, pg, fan.id, [40, 90]);
    const dv = placePlantView(p, pg, dps.id, [80, 90]);
    const k = addElement(p, pg, "coil", [20, 60]);
    const sw = addElement(p, pg, "contact", [20, 30]);
    connect(p, pg, [cct.id, "20"], [sw.id, "13"]);
    connect(p, pg, [sw.id, "14"], [k.id, "A1"]);
    connect(p, pg, [k.id, "A2"], [ov.id, "20"]);
    const kc = addElement(p, pg, "contact", [40, 30]);
    linkContact(p, kc.id, k.id);
    connect(p, pg, [cct.id, "40"], [kc.id, "13"]);
    connect(p, pg, [kc.id, "14"], [fv.id, "1"]);
    connect(p, pg, [fv.id, "2"], [ov.id, "42"]);
    // A proving relay from the DPS.
    const pr = addElement(p, pg, "coil", [80, 60]);
    connect(p, pg, [cct.id, "80"], [dv.id, "C"]);
    connect(p, pg, [dv.id, "NO"], [pr.id, "A1"]);
    connect(p, pg, [pr.id, "A2"], [ov.id, "80"]);
    // The proving relay always in while the fan's run relay is: not till the DPS has caught up, and not said till then.
    askNever(p, pr.id, [{ ref: k.id, on: true }], { always: true });
    const q = rolesAsGuessed(p);
    const c = compile(q);
    let s = toggle(c, initialState(c), sw.id);
    expect(c.states.get(pointRef(fan.id, "Run"))!(s)).toBe(true);
    expect([s.energised[pr.id], happened(q, c, s)]).toEqual([false, []]);
    s = advance(c, s, 5);
    expect([s.energised[pr.id], happened(q, c, s)]).toEqual([true, []]);
    // Never on while it is, it has happened: nothing keeps it out.
    changeNever(p, p.logic!.never[0]!.id, { always: false });
    const r = rolesAsGuessed(p);
    expect(happened(r, c, s).map((n) => n.ref)).toEqual([pr.id]);
  });

  test("a DC UPS: its output follows mains or battery; a fuse in BAT+ takes the backup away; battery and UPS share the bus", () => {
    const { p, pg } = project();
    const dc = conductor(p, "24V DC", "dc+", { voltage: 24 });
    const ov = conductor(p, "0V DC", "dc0", { voltage: 0 });
    // Mains from an incoming supply through an MCB, so it can be switched off.
    const sup = addElement(p, pg, "supply", [10, 6], { params: { system: "1ph-n" } });
    const q = addElement(p, pg, "isolator", [10, 14], { params: { poles: 2, function: "mcb" } });
    connect(p, pg, [sup.id, "L"], [q.id, "1"]);
    connect(p, pg, [sup.id, "N"], [q.id, "3"]);
    const ups = addPlant(p, "", "DC UPS", ["L", "N", "BAT+", "BAT-", "+V", "-V", "11", "12", "14"], {
      prefix: "G",
      points: [
        { name: "Mains", form: "supply-in", pins: ["L", "N"] },
        { name: "Battery", form: "powered-in", pins: ["BAT+", "BAT-"] },
        { name: "Output", form: "supply-out", pins: ["+V", "-V"] },
        { name: "AC fail", form: "contact", pins: ["11", "14", "12"] },
      ],
    });
    const bat = addPlant(p, "", "Battery", ["+", "-"], {
      prefix: "GB",
      points: [{ name: "Charge", form: "supply-out", pins: ["+", "-"] }],
    });
    updatePoint(p, ups.id, "Output", { follows: [{ ref: pointRef(ups.id, "Mains"), on: true }, { ref: pointRef(ups.id, "Battery"), on: true }], join: "or" });
    updatePoint(p, ups.id, "AC fail", { follows: [{ ref: pointRef(ups.id, "Mains"), on: false }] });
    const uv = placePlantView(p, pg, ups.id, [40, 90]);
    const bv = placePlantView(p, pg, bat.id, [100, 90]);
    connect(p, pg, [q.id, "2"], [uv.id, "L"]);
    connect(p, pg, [q.id, "4"], [uv.id, "N"]);
    const f = addElement(p, pg, "fuse", [100, 60]);
    connect(p, pg, [bv.id, "+"], [f.id, "1"]);
    connect(p, pg, [f.id, "2"], [uv.id, "BAT+"]);
    connect(p, pg, [bv.id, "-"], [uv.id, "BAT-"]);
    // A load on the 24 V DC bus, drawn as busbars on the UPS's distributions.
    const plus = addElement(p, pg, "rail", [0, 30], { params: { dist: dc.id, length: 60 } });
    const minus = addElement(p, pg, "rail", [0, 70], { params: { dist: ov.id, length: 60 } });
    // The UPS output wired to them, and the battery's + to the bus too (v0.5 A57: wired, not picked).
    connect(p, pg, [uv.id, "+V"], [plus.id, "50"]);
    connect(p, pg, [uv.id, "-V"], [minus.id, "50"]);
    connect(p, pg, [bv.id, "+"], [plus.id, "56"]);
    const h = addElement(p, pg, "lamp", [30, 50]);
    connect(p, pg, [plus.id, "30"], [h.id, "+V"]);
    connect(p, pg, [h.id, "-V"], [minus.id, "30"]);
    const c = compile(rolesAsGuessed(p));
    const charge = pointRef(bat.id, "Charge");
    let s = initialState(c);
    // Mains on: the UPS output feeds the bus; AC fail is off.
    expect(s.lamps[h.id]).toBe(true);
    expect(c.states.get(pointRef(ups.id, "AC fail"))!(s)).toBe(false);
    // Battery charged too: feeding the same bus from both isn't a short.
    s = toggle(c, s, charge);
    expect(s.short).toBe(false);
    // Mains off: AC fail, and the battery holds the output up.
    s = toggle(c, s, q.id);
    expect(c.states.get(pointRef(ups.id, "AC fail"))!(s)).toBe(true);
    expect(s.lamps[h.id]).toBe(true);
    // Blow the BAT+ fuse: the backup is gone.
    s = toggle(c, s, f.id);
    expect(c.states.get(pointRef(ups.id, "Battery"))!(s)).toBe(false);
    expect(s.lamps[h.id]).toBe(false);
  });

  test("a never statement comes true", () => {
    const { p, pg } = project();
    const { cct, ov } = controlBusbars(p, pg);
    const coil = (x: number) => {
      const sw = addElement(p, pg, "contact", [x, 30]);
      const k = addElement(p, pg, "coil", [x, 60]);
      connect(p, pg, [cct.id, String(x)], [sw.id, "13"]);
      connect(p, pg, [sw.id, "14"], [k.id, "A1"]);
      connect(p, pg, [k.id, "A2"], [ov.id, String(x)]);
      return { sw, k };
    };
    const a = coil(20);
    const b = coil(40);
    askNever(p, a.k.id, [{ ref: b.k.id, on: true }]);
    const q = rolesAsGuessed(p);
    const c = compile(q);
    let s = toggle(c, initialState(c), a.sw.id);
    expect(happened(q, c, s)).toEqual([]);
    s = toggle(c, s, b.sw.id);
    expect(happened(q, c, s).map((n) => n.ref)).toEqual([a.k.id]);
  });
});

describe("checks", () => {
  test("a dry input on a live conductor is an error; unwired inputs warn; unwired outputs are spare", () => {
    const { p, pg } = project();
    const { cct, ov } = controlBusbars(p, pg);
    const h = addElement(p, pg, "lamp", [20, 50]);
    connect(p, pg, [cct.id, "20"], [h.id, "+V"]);
    connect(p, pg, [h.id, "-V"], [ov.id, "20"]);
    const item = addPlant(p, "", "Fire alarm", ["1", "2", "3", "4", "5", "6"], {
      prefix: "FA",
      points: [
        { name: "Fan running", form: "dry-in", pins: ["1", "2"] },
        { name: "Damper shut", form: "dry-in", pins: ["3", "4"] },
        { name: "Alarm", form: "contact", pins: ["5", "6"] },
      ],
    });
    const v = placePlantView(p, pg, item.id, [60, 90]);
    connect(p, pg, [cct.id, "60"], [v.id, "1"]);
    const k = addElement(p, pg, "coil", [40, 40]);
    askNever(p, pointRef(item.id, "Fan running"), [{ ref: k.id, on: true }]);
    p.pages[0]!.elements = p.pages[0]!.elements.filter((e) => e.id !== k.id);
    const found = checkProject(p).map((f) => `${f.level}: ${f.message}`);
    expect(found).toContainEqual(expect.stringMatching(/^error: Fire alarm Fan running \(FA\?\) takes a volt-free contact, and its .+ is wired to .+, which puts a voltage on it/));
    expect(found).toContainEqual(expect.stringMatching(/^warning: Input Fire alarm Damper shut \(FA\?\) isn't wired/));
    expect(found).toContainEqual(expect.stringMatching(/^info: Output Fire alarm Alarm \(FA\?\) isn't wired to anything \(spare\)/));
    expect(found).toContainEqual(expect.stringMatching(/^warning: .*Fan running .*is never on while something that's gone: take it away in Logic, or ask it again/));
  });
});
