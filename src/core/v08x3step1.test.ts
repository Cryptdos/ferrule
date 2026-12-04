/** v0.8.x3 step 1: what carries current in Simulate (E77, E81). */
import { describe, expect, test } from "bun:test";
/** Building CP-02 takes longer than bun's 5 s default on a slow machine (v0.8.x3 step 0). */
const CP02_TIMEOUT = 30_000;
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import type { Element, Page, Segment } from "./model";
import * as sim from "./sim";
import { flowOnPage } from "./flow";

const wiresOn = (page: Page, el: Element, pin: string): Segment[] =>
  page.segments.filter((x) => (x.from[0] === el.id && x.from[1] === pin) || (x.to[0] === el.id && x.to[1] === pin));

describe("v0.8 E77: a lamp shows current only on the side that lights it", () => {
  test("CP-02: at rest, no lamp's LT wire carries current; lamp test held, every one does, and a lamp lit through LT alone shows none on +V", () => {
    const p = buildCp02(null).project;
    const c = sim.compile(p);
    const rest = sim.initialState(c);
    const pb = p.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "pushbutton" && e.label === "LAMP TEST")!;
    const held = sim.hold(c, rest, pb.id, true);
    let litAtRest = 0;
    let ltOnly = 0;
    for (const page of p.pages) {
      const lamps = page.elements.filter((e) => e.symbol === "lamp" && e.params.testPin === true);
      if (!lamps.length) continue;
      const fr = flowOnPage(page, c, rest);
      const fh = flowOnPage(page, c, held);
      for (const l of lamps) {
        for (const x of wiresOn(page, l, "LT")) {
          expect(fr.has(x.id)).toBe(false);
          expect(fh.has(x.id)).toBe(true);
        }
        if (rest.lamps[l.id]) litAtRest++;
        else {
          ltOnly++;
          for (const x of wiresOn(page, l, "+V")) expect(fh.has(x.id)).toBe(false);
        }
      }
    }
    // Sheet 2's three lit at rest through +V; sheet 11's lit through LT alone.
    expect(litAtRest).toBeGreaterThanOrEqual(3);
    expect(ltOnly).toBeGreaterThanOrEqual(6);
  }, CP02_TIMEOUT);
});

describe("v0.8 E81: current on every phase of a three-phase load", () => {
  test("DB-01 way 1: L1, L2 and L3 run into the air handling unit, N back; it's powered as before", () => {
    const p = buildDb01(null).project;
    const page = p.pages.find((x) => x.title.startsWith("Way 1"))!;
    // The unit's view: its terminals L1, L2, L3, N and E are 1 to 5.
    const ahu = page.elements.find((e) => e.symbol === "plant-view" && String(e.params.show) === "1,2,3,4,5")!;
    const c = sim.compile(p);
    const s = sim.initialState(c);
    const f = flowOnPage(page, c, s);
    for (const [t, pin] of [["L1", "1"], ["L2", "2"], ["L3", "3"], ["N", "4"]] as const) {
      const [x] = wiresOn(page, ahu, pin);
      expect(f.has(x!.id)).toBe(true);
      // Into the load on its lines, out of it on N.
      const into = (x!.to[0] === ahu.id ? 1 : -1) * f.get(x!.id)!;
      expect(into).toBe(t === "N" ? -1 : 1);
    }
  });

  test("a three-phase Power input with no Neutral: its Lines load against each other, and it shows powered", async () => {
    const { newProject } = await import("./model");
    const { addElement, addPlant, addSupply, connect, placePlantView } = await import("./ops");
    const p = newProject("T");
    const s3 = addSupply(p, { name: "M", voltage: 400, system: "3ph" });
    const pg = p.pages[0]!;
    const inc = addElement(p, pg.id, "supply", [10, 6], { params: { supply: s3.id } });
    const m = addPlant(p, "", "Motor", ["L1", "L2", "L3"], { points: [{ name: "Power", form: "supply-in", pins: ["1", "2", "3"], roles: { "1": "line", "2": "line", "3": "line" } }] });
    const v = placePlantView(p, pg.id, m.id, [12, 40]);
    const page = p.pages[0]!;
    ["L1", "L2", "L3"].forEach((t, i) => connect(p, pg.id, [inc.id, t], [v.id, String(i + 1)]));
    const c = sim.compile(p);
    const st = sim.initialState(c);
    expect(c.states.get(`plant:${m.id}:Power`)!(st)).toBe(true);
    const f = flowOnPage(page, c, st);
    for (const pin of ["1", "2", "3"]) expect(f.has(wiresOn(page, v, pin)[0]!.id)).toBe(true);
  });
});
