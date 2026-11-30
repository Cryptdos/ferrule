/** v0.7 step 4: parts and plant (design-v0.7.md §4). */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addElement, connect, linkContact, updateElement } from "./ops";
import { isolatorAux, localGeometry, requireSymbol } from "./symbols";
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
