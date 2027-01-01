/**
 * v0.9 E893: an output in Auto, fed and fed back through a hand-off-auto's two poles, isn't said to switch everything else on
 * the rail. A load counts through a pole that's on a way from its supply to it, not through any loop on that supply.
 */
import { describe, expect, test } from "bun:test";
import { checkProject } from "./checks";
import { addController, addModule } from "./controllers";
import { newProject } from "./model";
import { addElement, addPlant, addProjectDevice, addSwitchedLine, connect, placePlantView } from "./ops";
import { renumber } from "./renumber";
import { compile, initialState, settle } from "./sim";
import { powerRows } from "./simpanel";
import { highestPole, supplyLoads } from "./supplyload";
import { controlBusbars } from "./testing";
import { waysThrough } from "./waysthrough";

const link = (a: string, b: string) => ({ a, b });

describe("the links between two nodes", () => {
  test("in series every one; in parallel each; a loop off a node on the way, none of it; the way back the same", () => {
    const feed = link("supply", "rail");
    const [one, two] = [link("rail", "mid"), link("rail", "mid")];
    const on = link("mid", "lamp");
    const loop = [link("rail", "x"), link("x", "y"), link("y", "rail")];
    const own = link("mid", "mid");
    const through = waysThrough([feed, one, two, on, ...loop, own]);
    for (const [a, b] of [["supply", "lamp"], ["lamp", "supply"]] as const) {
      expect([feed, one, two, on].map((l) => through(l, a, b))).toEqual([true, true, true, true]);
      expect([...loop, own].map((l) => through(l, a, b))).toEqual([false, false, false, false]);
    }
    // To something in the loop, either way round it.
    expect(loop.map((l) => through(l, "supply", "y"))).toEqual([true, true, true]);
    expect([one, two, on].map((l) => through(l, "supply", "y"))).toEqual([false, false, false]);
    // Nowhere to go, nothing joining them, or a link it wasn't given.
    expect(through(feed, "rail", "rail")).toBe(false);
    expect(through(feed, "supply", "elsewhere")).toBe(false);
    expect(through(link("supply", "rail"), "supply", "lamp")).toBe(false);
  });

  test("two rings that share a node are each their own; a way as long as a drawing's is no trouble", () => {
    const ring = (n: string, at: string) => [link(at, `${n}1`), link(`${n}1`, `${n}2`), link(`${n}2`, at)];
    const [a, b] = [ring("a", "s"), ring("b", "s")];
    const through = waysThrough([...a, ...b]);
    expect([...a, ...b].map((l) => through(l, "a1", "s"))).toEqual([true, true, true, false, false, false]);
    expect([...a, ...b].map((l) => through(l, "a1", "b2"))).toEqual([true, true, true, true, true, true]);
    const long = Array.from({ length: 20000 }, (_, i) => link(`n${i}`, `n${i + 1}`));
    const far = waysThrough(long);
    expect([far(long[0]!, "n0", "n20000"), far(long[19999]!, "n0", "n20000"), far(long[19999]!, "n0", "n19999")]).toEqual([true, true, false]);
  });
});

describe("v0.9 E893: an output in Auto switches its own relay", () => {
  /** A fuse, a 3 A heater on its rail, and a fan's relay: Hand straight to it, Auto out through an output of 2 A at most. */
  function fan() {
    const p = newProject("t");
    const pg = p.pages[0]!;
    const w = (a: [string, string], b: [string, string]) => connect(p, pg.id, a, b);
    const { cct, ov } = controlBusbars(p, pg.id, 6, 80, 140);
    const fuse = addElement(p, pg.id, "fuse", [10, 12], { params: { rating: "6A" } });
    const fused = addSwitchedLine(p, String(cct.params.dist), { name: "FCCT" });
    const rail = addElement(p, pg.id, "rail", [6, 20], { params: { dist: fused.id, length: 120 } });
    w([cct.id, "10"], [fuse.id, "1"]);
    w([fuse.id, "2"], [rail.id, "4"]);
    const heater = addPlant(p, "", "Trace heater", ["+", "-"], { prefix: "E", points: [{ name: "Power", form: "supply-in", pins: ["+", "-"], roles: { "+": "+v", "-": "0v" } }] });
    heater.device = addProjectDevice(p, { name: "Trace heater", maker: "Maker A", part: "TH-72", kind: "plant", w: 50, h: 50, d: 20, va: 72 }).id;
    const hv = placePlantView(p, pg.id, heater.id, [20, 50]);
    w([rail.id, "14"], [hv.id, "+"]);
    w([hv.id, "-"], [ov.id, "23"]);
    const sel = addElement(p, pg.id, "selector", [50, 30], { params: { positions: "3", poles: 2, made: "1;2" } });
    w([rail.id, "44"], [sel.id, "13"]);
    w([rail.id, "47"], [sel.id, "23"]);
    const ctrl = addController(p, "c");
    const mod = addModule(p, ctrl.id, { type: "do", channels: 1, pattern: { ids: "C NO", group: "DO#", form: "contact", roles: { C: "common", NO: "no" }, outType: "relay", maxA: 2 } });
    const mv = placePlantView(p, pg.id, mod.id, [80, 30]);
    const [c, no] = mod.points![0]!.pins;
    const k = addElement(p, pg.id, "coil", [48, 60]);
    w([sel.id, "24"], [mv.id, c!]);
    w([mv.id, no!], [k.id, "A1"]);
    w([sel.id, "14"], [k.id, "A1"]);
    w([k.id, "A2"], [ov.id, "48"]);
    renumber(p);
    return { p, out: `plant:${mod.id}:DO1`, sel, k, heater, fuse };
  }

  test("its relay and nothing more: the heater's 3 A on the same rail isn't its, at most or live, by hand or in Auto", () => {
    const { p, out, sel, k, fuse } = fan();
    const c = compile(p);
    expect(checkProject(p).filter((f) => /:DO1 switches/.test(f.message)).map((f) => f.message)).toEqual([]);
    for (const at of [0, 1, 2]) {
      const s = settle(c, { ...initialState(c), inputs: { [sel.id]: at, [out]: 1 } });
      const L = supplyLoads(p, c, s);
      const d = L.devices.find((x) => x.id === out)!;
      expect(d.output!.feeds).toEqual([c.names.get(k.id)!]);
      expect([highestPole(d.poles.worst), highestPole(d.poles.live)].every((a) => a < 0.5)).toBe(true);
      // The fuse they're both under carries the heater all the same.
      const f = L.devices.find((x) => x.id === fuse.id)!;
      expect(highestPole(f.poles.worst)).toBeCloseTo(3, 1);
    }
  });

  test("in Simulate's Power, what feeds what, the heater's under the fuse and not under the output", () => {
    const { p, out, fuse, heater } = fan();
    const c = compile(p);
    const rows = powerRows(p, c, supplyLoads(p, c).tree);
    expect(rows.find((r) => r.ref === `plant:${heater.id}:Power`)!.parent).toBe(fuse.id);
    expect(rows.find((r) => r.ref === out)!.parent).toBe(fuse.id);
  });

  test("wired so it does switch the heater, it's still said", () => {
    const { p } = fan();
    // The heater moved off the rail onto the relay's side of the output.
    const pg = p.pages[0]!;
    const hv = pg.elements.find((e) => e.symbol === "plant-view" && e.pos[0] === 20)!;
    const k = pg.elements.find((e) => e.symbol === "coil")!;
    const seg = pg.segments.find((s) => [s.from, s.to].some((r) => r[0] === hv.id) && [s.from, s.to].some((r) => r[1] === "+"))!;
    pg.segments = pg.segments.filter((s) => s !== seg);
    connect(p, pg.id, [hv.id, "+"], [k.id, "A1"]);
    expect(checkProject(p).filter((f) => /:DO1 switches/.test(f.message)).map((f) => f.message).join()).toMatch(/:DO1 switches .*Trace heater Power .* at most, over its 2 A/);
  });
});
