/** v0.7 step 4: parts and plant (design-v0.7.md §4). */
import { describe, expect, test } from "bun:test";
import { setPlantDesign } from "./design";
import { newProject } from "./model";
import { addElement, addPlant, connect, linkContact, placePlantView, updateDistribution, updateElement } from "./ops";
import { refreshConductors } from "./conductors";
import { checkProject } from "./checks";
import { roleProblems } from "./points";
import { PLANT_CLASSES, POINT_FORMS, POINT_ROLES, plantLabel } from "./model";
import { updatePlant } from "./ops";
import { parseProject } from "./validate";
import { contactName, isolatorAux, localGeometry, requireSymbol } from "./symbols";
import { legendEntries } from "./annotations";
import { elementTexts } from "./tags";
import { renumber } from "./renumber";
import { controlBusbars } from "./testing";
import * as sim from "./sim";

function sheet() {
  const p = newProject("t");
  return { p, pg: p.pages[0]!.id };
}
const texts = (el: Parameters<typeof localGeometry>[0], p: ReturnType<typeof sheet>["p"]) =>
  localGeometry(el, elementTexts(el, p)).prims.flatMap((x) => (x.t === "text" ? [x.text] : []));

describe("v0.7 step 4: E23, overload relay and motor protection breaker", () => {
  test("two more functions: an overload relay (F) with 95-96 and 97-98 and its setting; a motor protection breaker (Q)", () => {
    const { p, pg } = sheet();
    const ol = addElement(p, pg, "isolator", [20, 40], { params: { function: "overload", poles: 3, aux: 1, auxNc: 1, rating: "2.5 to 4 A" } });
    const mp = addElement(p, pg, "isolator", [60, 40], { params: { function: "mpcb", poles: 3 } });
    const def = requireSymbol("isolator");
    expect(def.params.find((x) => x.key === "function")!.options!.map((o) => o.value)).toEqual(expect.arrayContaining(["overload", "mpcb"]));
    expect([def.kind(ol), def.kind(mp)]).toEqual(["breaker", "isolator"]);
    renumber(p);
    expect(ol.tag.startsWith("F")).toBe(true);
    expect(mp.tag.startsWith("Q")).toBe(true);
    expect(isolatorAux(ol).map((a) => [a.a, a.b, a.nc])).toEqual([["95", "96", true], ["97", "98", false]]);
    expect(texts(ol, p)).toContain("2.5 to 4 A");
    // No operator on an overload relay: no handle drawn.
    expect(localGeometry(ol, "").body.x).toBeGreaterThan(-1);
  });

  test("a direct-on-line starter: tripping the overload drops the contactor and lights the trip lamp", () => {
    const { p, pg } = sheet();
    const { cct, ov } = controlBusbars(p, pg, 10, 80);
    const ol = addElement(p, pg, "isolator", [60, 40], { params: { function: "overload", poles: 3, aux: 1, auxNc: 1 } });
    const k = addElement(p, pg, "coil", [20, 60]);
    const run = addElement(p, pg, "isolator", [100, 40], { params: { function: "contactor", poles: 3 } });
    linkContact(p, run.id, k.id);
    const trip = addElement(p, pg, "lamp", [40, 60]);
    // 95-96 in the coil's circuit, 97-98 to the trip lamp.
    connect(p, pg, [cct.id, "20"], [ol.id, "95"]);
    connect(p, pg, [ol.id, "96"], [k.id, "A1"]);
    connect(p, pg, [k.id, "A2"], [ov.id, "20"]);
    connect(p, pg, [cct.id, "40"], [ol.id, "97"]);
    connect(p, pg, [ol.id, "98"], [trip.id, "+V"]);
    connect(p, pg, [trip.id, "-V"], [ov.id, "40"]);
    const c = sim.compile(p);
    let s = sim.initialState(c);
    expect([s.energised[k.id], !!s.lamps[trip.id]]).toEqual([true, false]);
    s = sim.toggle(c, s, ol.id);
    expect([!!s.energised[k.id], !!s.lamps[trip.id]]).toEqual([false, true]);
    // Reset: clicked again.
    s = sim.toggle(c, s, ol.id);
    expect([s.energised[k.id], !!s.lamps[trip.id]]).toEqual([true, false]);
    void updateElement;
  });
});

describe("v0.7 step 4: E24, emergency stop and key heads", () => {
  test("a push button's head: Push, Emergency stop, Key; the stop and the key latch in Simulate, a push is held", () => {
    const { p, pg } = sheet();
    const { cct, ov } = controlBusbars(p, pg, 10, 80);
    const mk = (head: string, x: number) => {
      const b = addElement(p, pg, "pushbutton", [x, 30], { params: { head, poles: 1, pole1: "nc" } });
      const l = addElement(p, pg, "lamp", [x, 50]);
      connect(p, pg, [cct.id, String(x)], [b.id, "11"]);
      connect(p, pg, [b.id, "12"], [l.id, "+V"]);
      connect(p, pg, [l.id, "-V"], [ov.id, String(x)]);
      return { b, l };
    };
    const push = mk("push", 20);
    const stop = mk("estop", 40);
    const key = mk("key", 60);
    const c = sim.compile(p);
    const kinds = Object.fromEntries(c.inputs.map((i) => [i.el, i.kind]));
    expect([kinds[push.b.id], kinds[stop.b.id], kinds[key.b.id]]).toEqual(["press", "toggle", "toggle"]);
    let s = sim.initialState(c);
    expect(!!s.lamps[stop.l.id]).toBe(true);
    // A click puts the stop in and it stays in; another lets it out.
    s = sim.toggle(c, s, stop.b.id);
    expect(!!s.lamps[stop.l.id]).toBe(false);
    s = sim.toggle(c, s, stop.b.id);
    expect(!!s.lamps[stop.l.id]).toBe(true);
    // The pictures differ; poles and numbering don't.
    const shapes = (el: typeof push.b) => JSON.stringify(localGeometry(el, "").prims.filter((x) => x.t !== "text"));
    expect(new Set([shapes(push.b), shapes(stop.b), shapes(key.b)]).size).toBe(3);
    expect(localGeometry(stop.b, "").terminals.map((t) => t.name)).toEqual(["11", "12"]);
  });

  test("a selector's head: Knob or Key; only the picture changes", () => {
    const { p, pg } = sheet();
    const knob = addElement(p, pg, "selector", [20, 30]);
    const key = addElement(p, pg, "selector", [40, 30], { params: { head: "key" } });
    expect(localGeometry(key, "").prims.some((x) => x.t === "circle")).toBe(true);
    expect(localGeometry(knob, "").prims.some((x) => x.t === "circle")).toBe(false);
    expect(localGeometry(key, "").terminals).toEqual(localGeometry(knob, "").terminals.map((t) => ({ ...t })));
  });
});

describe("v0.7 step 4: E25, a contact worked by a quantity", () => {
  test("Operated by is only on a contact no coil works; it's tagged B and drawn with its mark", () => {
    const { p, pg } = sheet();
    const plain = addElement(p, pg, "contact", [20, 40]);
    const ps = addElement(p, pg, "contact", [40, 40], { params: { operatedBy: "pressure" } });
    const ts = addElement(p, pg, "contact", [60, 40], { params: { contact: "nc", operatedBy: "temperature" } });
    const ls = addElement(p, pg, "contact", [80, 40], { params: { operatedBy: "level" } });
    const pos = addElement(p, pg, "contact", [100, 40], { params: { contact: "co", operatedBy: "position" } });
    const param = requireSymbol("contact").params.find((x) => x.key === "operatedBy")!;
    expect(param.label).toBe("Operated by");
    expect(param.options!.map((o) => o.label)).toEqual(["Nothing", "Pressure", "Temperature", "Level", "Flow", "Position"]);
    expect(param.when!(ps, p)).toBe(true);
    renumber(p);
    expect(plain.tag.startsWith("K")).toBe(true);
    for (const el of [ps, ts, ls, pos]) expect(el.tag).toMatch(/^B\d/);
    expect(texts(ps, p)).toContain("p");
    expect(texts(ts, p)).toContain("θ");
    expect(localGeometry(ls, "").prims.some((x) => x.t === "circle")).toBe(true);
    // The terminals don't change with what works it.
    expect(localGeometry(ps, "").terminals).toEqual(localGeometry(plain, "").terminals);
    expect(localGeometry(pos, "").terminals.map((t) => t.name)).toEqual(["12", "14", "11"]);
    expect([contactName(ps), contactName(ts), contactName(pos)]).toEqual(["Pressure switch NO", "Temperature switch NC", "Position switch, changeover"]);
    expect(legendEntries(p).map((e) => e.name)).toEqual(expect.arrayContaining(["Contact NO", "Pressure switch NO", "Level switch NO"]));
    // Check doesn't ask for its coil: what works it is the quantity (found drawing DB-01, step 8).
    const noCoil = checkProject(p).filter((f) => f.message.includes("isn't driven by a coil"));
    expect(noCoil.map((f) => f.ids)).toEqual([[plain.id]]);
  });

  test("linking it to a coil clears it: the contact takes the coil's tag, with its pole (v0.8 E151), and plain shape", () => {
    const { p, pg } = sheet();
    const k = addElement(p, pg, "coil", [20, 60]);
    const c = addElement(p, pg, "contact", [40, 40], { params: { operatedBy: "flow" } });
    const before = localGeometry(c, "").prims.length;
    linkContact(p, c.id, k.id);
    expect(c.params.operatedBy).toBeUndefined();
    expect(requireSymbol("contact").params.find((x) => x.key === "operatedBy")!.when!(c, p)).toBe(false);
    expect(localGeometry(c, "").prims.length).toBeLessThan(before);
    renumber(p);
    expect(elementTexts(c, p).tag).toBe(`${k.tag}/1`);
  });

  test("in Simulate it's clicked as any unlinked contact, named by what works it", () => {
    const { p, pg } = sheet();
    const { cct, ov } = controlBusbars(p, pg, 10, 80);
    const ts = addElement(p, pg, "contact", [40, 40], { params: { operatedBy: "temperature" } });
    const fan = addElement(p, pg, "lamp", [40, 60]);
    connect(p, pg, [cct.id, "40"], [ts.id, "13"]);
    connect(p, pg, [ts.id, "14"], [fan.id, "+V"]);
    connect(p, pg, [fan.id, "-V"], [ov.id, "40"]);
    const c = sim.compile(p);
    expect(c.inputs.find((i) => i.el === ts.id)).toMatchObject({ kind: "toggle", label: "Temperature switch NO" });
    let s = sim.initialState(c);
    expect(!!s.lamps[fan.id]).toBe(false);
    s = sim.toggle(c, s, ts.id);
    expect(!!s.lamps[fan.id]).toBe(true);
  });
});

describe("v0.7 step 4: E26, a plant point that passes power through", () => {
  /** A control supply carried through an inline meter's L and N to a lamp: CCT → 1, 2 → lamp, lamp → 3, 4 → 0V. */
  const meterCircuit = (opts: { roles?: boolean } = {}) => {
    const { p, pg } = sheet();
    const { cct, ov } = controlBusbars(p, pg, 10, 80);
    const roles = (a: string, b: string) => (opts.roles === false ? {} : { roles: { [a]: "in" as const, [b]: "out" as const } });
    const meter = addPlant(p, "EM1", "Energy meter", ["1", "2", "3", "4"], {
      points: [
        { name: "L", form: "through", pins: ["1", "2"], ...roles("1", "2") },
        { name: "N", form: "through", pins: ["4", "3"], ...roles("4", "3") },
      ],
    });
    const view = placePlantView(p, pg, meter.id, [40, 30]);
    const lamp = addElement(p, pg, "lamp", [80, 55]);
    const w1 = connect(p, pg, [cct.id, "40"], [view.id, "1"]);
    const w2 = connect(p, pg, [view.id, "2"], [lamp.id, "+V"]);
    const w3 = connect(p, pg, [lamp.id, "-V"], [view.id, "3"]);
    const w4 = connect(p, pg, [view.id, "4"], [ov.id, "40"]);
    return { p, pg, cct, ov, meter, view, lamp, w: [w1, w2, w3, w4] };
  };

  test("a new power form, Through, with the roles In and Out", () => {
    expect(POINT_FORMS.find((f) => f.value === "through")).toMatchObject({ label: "Through", group: "power" });
    expect(POINT_FORMS.find((f) => f.value === "through")!.side).toBeUndefined();
    expect(POINT_ROLES.through.map((r) => r.label)).toEqual(["In", "Out"]);
    const { meter } = meterCircuit({ roles: false });
    expect(roleProblems(meter, meter.points![0]!)).toContain("It needs an In and an Out to carry power through");
    expect(roleProblems(meterCircuit().meter, meterCircuit().meter.points![0]!)).toEqual([]);
  });

  test("numbering: the wire beyond carries the supply's tag, as through a terminal (NU-7)", () => {
    const { p, view, lamp } = meterCircuit();
    renumber(p);
    const at = (id: string, t: string) => p.conductors.find((c) => c.terminals.some(([e, n]) => e === id && n === t))!;
    const cctTag = String(p.distributions.find((d) => d.name === "CCT")!.tag);
    const ovTag = String(p.distributions.find((d) => d.name === "0V")!.tag);
    // In and Out are one conductor: the meter's wire and the lamp's are the same number.
    expect(at(view.id, "1").id).toBe(at(lamp.id, "+V").id);
    expect([at(view.id, "1").number, at(lamp.id, "+V").number]).toEqual([cctTag, cctTag]);
    expect([at(lamp.id, "-V").number, at(view.id, "4").number]).toEqual([ovTag, ovTag]);
  });

  test("with no roles set it joins nothing: the wire beyond is a new potential", () => {
    const { p, view, lamp } = meterCircuit({ roles: false });
    renumber(p);
    const at = (id: string, t: string) => p.conductors.find((c) => c.terminals.some(([e, n]) => e === id && n === t))!;
    expect(at(view.id, "1").id).not.toBe(at(lamp.id, "+V").id);
  });

  test("colour: a wire drawn beyond takes the supply's colour; colouring the supply fills it (DR-27)", () => {
    const { p, pg } = sheet();
    const { cct } = controlBusbars(p, pg, 10, 80);
    updateDistribution(p, cct.params.dist as string, { colour: "Rd" });
    const meter = addPlant(p, "EM1", "Energy meter", ["1", "2"], { points: [{ name: "L", form: "through", pins: ["1", "2"], roles: { "1": "in", "2": "out" } }] });
    // In the panel (v0.8 E353: plant that isn't has field wires, which take no colour by themselves, E90).
    setPlantDesign(p, meter.id, { inPanel: true });
    const view = placePlantView(p, pg, meter.id, [40, 30]);
    const lamp = addElement(p, pg, "lamp", [80, 55]);
    connect(p, pg, [cct.id, "40"], [view.id, "1"]);
    const beyond = connect(p, pg, [view.id, "2"], [lamp.id, "+V"]);
    expect(beyond.colour).toBe("Rd");
    // A load's power input passes nothing on.
    const other = addPlant(p, "EM3", "Meter", ["1", "2"], { points: [{ name: "Power", form: "supply-in", pins: ["1", "2"], roles: { "1": "line", "2": "neutral" } }] });
    const ov2 = placePlantView(p, pg, other.id, [40, 60]);
    connect(p, pg, [cct.id, "80"], [ov2.id, "1"]);
    expect(connect(p, pg, [ov2.id, "2"], [lamp.id, "-V"]).colour ?? "").toBe("");
  });

  test("Simulate: current carries on through, on its own pins, to light the lamp; a plant view is never wired across itself", () => {
    const { p, pg, lamp, view } = meterCircuit();
    refreshConductors(p);
    const c = sim.compile(p);
    expect(!!sim.initialState(c).lamps[lamp.id]).toBe(true);
    expect(c.inputs.some((i) => i.label.includes("EM1"))).toBe(false);
    expect(() => connect(p, pg, [view.id, "1"], [view.id, "2"])).toThrow("across itself");
  });

  test("a three-phase meter has a Through point for each line; Check asks nothing of them as signals", () => {
    const { p, pg } = sheet();
    const m = addPlant(p, "EM2", "Energy meter, three phase", ["1", "2", "3", "4", "5", "6"], {
      points: ["L1", "L2", "L3"].map((n, i) => ({ name: n, form: "through" as const, pins: [String(2 * i + 1), String(2 * i + 2)], roles: { [String(2 * i + 1)]: "in" as const, [String(2 * i + 2)]: "out" as const } })),
    });
    const v = placePlantView(p, pg, m.id, [40, 30]);
    expect(requireSymbol("plant-view").bridged!(v, p)).toEqual([["1", "2"], ["3", "4"], ["5", "6"]]);
    expect(checkProject(p).filter((f) => /EM2/.test(f.message) && /signal|channel|Output|Input/.test(f.message))).toEqual([]);
  });
});

describe("v0.7 step 4: E28, plant has a class and no default prefix", () => {
  test("the classes, each said in plant terms", () => {
    expect(PLANT_CLASSES.map((c) => `${c.letter} ${c.label}`)).toEqual([
      "B Sensor, switch or meter",
      "G Fan or pump",
      "M Motor or actuator",
      "Q Valve, damper or isolator",
      "T Drive or power supply",
      "C Battery",
      "E Heater or light",
      "K Controller",
      "P Indicator or display",
      "X Socket or junction",
    ]);
  });

  test("no default: plant with no class and no tag shows ?, Renumber leaves it, and Check counts it", () => {
    const { p, pg } = sheet();
    const fan = addPlant(p, "", "Supply fan", ["1", "2"]);
    const sensor = addPlant(p, "", "Room sensor", ["1", "2"]);
    expect([fan.prefix, plantLabel(fan)]).toEqual(["", "?"]);
    placePlantView(p, pg, fan.id, [20, 30]);
    placePlantView(p, pg, sensor.id, [60, 30]);
    renumber(p);
    expect([fan.tag, sensor.tag]).toEqual(["", ""]);
    expect(checkProject(p).filter((f) => /no class or tag/.test(f.message)).map((f) => [f.level, f.message, f.ids.length])).toEqual([
      ["warning", "2 plant items have no class or tag: pick a Prefix or type a tag in Design (Supply fan, Room sensor)", 2],
    ]);
    // A class picked: Renumber tags it from where it's drawn.
    updatePlant(p, fan.id, { prefix: "G" });
    updatePlant(p, sensor.id, { prefix: "b" });
    renumber(p);
    expect(fan.tag).toMatch(/^G1-\d+$/);
    expect(sensor.tag).toMatch(/^B1-\d+$/);
    expect(checkProject(p).some((f) => /no class or tag/.test(f.message))).toBe(false);
    // Cleared again: back to ?.
    updatePlant(p, fan.id, { prefix: "" });
    renumber(p);
    expect(plantLabel(fan)).toBe("?");
  });

  test("Other is typed; a typed tag is kept exactly as typed, and gives its letters", () => {
    const { p, pg } = sheet();
    const sef = addPlant(p, "", "Safety extract fan", ["1"], { prefix: "sef" });
    const ahu = addPlant(p, "AHU-01", "Air handling unit", ["1"]);
    placePlantView(p, pg, sef.id, [20, 30]);
    placePlantView(p, pg, ahu.id, [60, 30]);
    renumber(p);
    expect(sef.tag).toMatch(/^SEF-1-\d+$/);
    expect([ahu.tag, ahu.prefix]).toEqual(["AHU-01", "AHU"]);
    expect(checkProject(p).some((f) => /no class or tag/.test(f.message))).toBe(false);
  });

  test("a file's plant with no prefix stays without one when opened", () => {
    const { p } = sheet();
    addPlant(p, "", "Damper actuator", ["1"]);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.plant[0]!.prefix).toBe("");
  });
});
