/** v0.9 E882: which way the current's drawn never goes by a way through a load. */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addElement, connect } from "./ops";
import { controlBusbars } from "./testing";
import * as sim from "./sim";
import { flowOnPage } from "./flow";

/** A lamp straight on the line, and a relay with a lamp beside it fed through `n` contacts in a row, everything made. */
function fed(n: number, turned = false) {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const page = p.pages[0]!;
  const { cct, ov } = controlBusbars(p, pg);
  const short = addElement(p, pg, "lamp", [8, 60]);
  connect(p, pg, [cct.id, "8"], [short.id, "+V"]);
  connect(p, pg, [short.id, "-V"], [ov.id, "8"]);
  const contacts = Array.from({ length: n }, (_, i) => addElement(p, pg, "contact", [16 + 6 * i, 30]));
  connect(p, pg, [cct.id, "16"], [contacts[0]!.id, "13"]);
  contacts.slice(1).forEach((x, i) => connect(p, pg, [contacts[i]!.id, "14"], [x.id, "13"]));
  const last = contacts[n - 1]!;
  const relay = addElement(p, pg, "coil", [60, 60]);
  const lamp = addElement(p, pg, "lamp", [68, 60]);
  // Drawn either way round: which end a wire was started from says nothing about its current.
  const wire = (a: [string, string], b: [string, string]) => connect(p, pg, ...(turned ? ([b, a] as const) : ([a, b] as const)));
  wire([last.id, "14"], [relay.id, "A1"]);
  wire([relay.id, "A1"], [lamp.id, "+V"]);
  connect(p, pg, [relay.id, "A2"], [ov.id, "60"]);
  connect(p, pg, [lamp.id, "-V"], [ov.id, "68"]);
  const c = sim.compile(p);
  let s = sim.initialState(c);
  for (const x of contacts) s = sim.toggle(c, s, x.id);
  expect([s.energised[relay.id], s.lamps[lamp.id], s.lamps[short.id]]).toEqual([true, true, true]);
  const f = flowOnPage(page, c, s);
  const way = (a: string, b: string) => {
    const x = page.segments.find((q) => [q.from[0], q.to[0]].includes(a) && [q.from[0], q.to[0]].includes(b))!;
    const v = f.get(x.id);
    return v === undefined ? 0 : x.from[0] === a ? v : -v;
  };
  return { feed: contacts.slice(1).map((x, i) => way(contacts[i]!.id, x.id)), relay: way(last.id, relay.id), lamp: way(relay.id, lamp.id), back: way(relay.id, ov.id) };
}

describe("v0.9 E882: current runs from the line to the load however many contacts are in its feed", () => {
  for (const n of [1, 2, 3, 4, 6])
    test(`${n} contact${n > 1 ? "s" : ""} in a row, beside a lamp straight on the line`, () => {
      for (const turned of [false, true]) expect(fed(n, turned)).toEqual({ feed: Array(n - 1).fill(1), relay: 1, lamp: 1, back: 1 });
    });
  test("two loads in series: on through the first and into the second", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const { cct, ov } = controlBusbars(p, pg);
    const s1 = addElement(p, pg, "contact", [20, 30]);
    const [h1, h2] = [addElement(p, pg, "lamp", [20, 45]), addElement(p, pg, "lamp", [30, 60])];
    connect(p, pg, [cct.id, "20"], [s1.id, "13"]);
    connect(p, pg, [s1.id, "14"], [h1.id, "+V"]);
    connect(p, pg, [h1.id, "-V"], [h2.id, "+V"]);
    connect(p, pg, [h2.id, "-V"], [ov.id, "30"]);
    const c = sim.compile(p);
    const s = { ...sim.toggle(c, sim.initialState(c), s1.id), lamps: { [h1.id]: true, [h2.id]: true } };
    const d = sim.currentFlow(c, s).dist;
    const at = (id: string, t: string) => d.get(c.nodes.get(`${id}:${t}`)!)!;
    expect(at(h1.id, "+V")).toBeLessThan(at(h2.id, "+V"));
    expect(at(h2.id, "+V")).toBeLessThan(at(h2.id, "-V"));
  });
});
