/** v0.7 step 1: fixes and small tweaks (design-v0.7.md §4). */
import { describe, expect, test } from "bun:test";
import { newProject, PLANT_MARKS } from "./model";
import { addElement, connect, setBoundary, setWireKind, updateElement } from "./ops";
import { endNameRects, labelBlockRect, localGeometry, markPrims, terminalPoint } from "./symbols";
import { elementTexts } from "./tags";
import { parseProject } from "./validate";
import { legLabels } from "./wires";

function project() {
  const p = newProject("t");
  return { p, pg: p.pages[0]!.id };
}

describe("v0.7 step 1", () => {
  test("E5: a boundary terminal's number isn't in its label block; a terminal by itself still moves its number", () => {
    const { p, pg } = project();
    setBoundary(p, pg, 80);
    const t = addElement(p, pg, "terminal", [20, 80]);
    updateElement(p, pg, t.id, { label: "500 mA" });
    expect(t.params.onBlock).toBe(true);
    const g = localGeometry(t, elementTexts(t, p));
    const num = g.prims.find((x) => x.t === "text" && x.role === "tag")!;
    expect(num.t === "text" && num.block).toBe(false);
    // The block is the label alone: it starts right of the cell.
    expect(labelBlockRect(t, g)!.x).toBeGreaterThan(t.pos[0]);
    // Dragging the label moves the label and leaves the number where it was.
    updateElement(p, pg, t.id, { labelAt: [3, 2] });
    const moved = localGeometry(t, elementTexts(t, p));
    const at = (geo: typeof g, role: string) => geo.prims.find((x) => x.t === "text" && x.role === role) as { at: number[] };
    expect(at(moved, "tag").at).toEqual(at(g, "tag").at);
    expect(at(moved, "label").at).toEqual([at(g, "label").at[0]! + 3, at(g, "label").at[1]! + 2]);
    // A terminal by itself: number and label move together, as before.
    const free = addElement(p, pg, "terminal", [40, 40]);
    updateElement(p, pg, free.id, { label: "500 mA" });
    const fg = localGeometry(free, elementTexts(free, p));
    updateElement(p, pg, free.id, { labelAt: [2, 0] });
    const fm = localGeometry(free, elementTexts(free, p));
    expect(at(fm, "tag").at).toEqual([at(fg, "tag").at[0]! + 2, at(fg, "tag").at[1]!]);
  });

  test("E10: Meter is Energy meter, and a Usage meter is the same box with m³", () => {
    expect(PLANT_MARKS.map((m) => m.label)).toEqual(["Fan", "Pump", "Valve", "Damper", "Energy meter", "Usage meter", "Power supply", "Battery", "ΔP", "Other"]);
    const words = (mark: string) => markPrims(mark, 0, 0).flatMap((x) => (x.t === "text" ? [x.text] : []));
    expect(words("meter")).toEqual(["kWh"]);
    expect(words("usage-meter")).toEqual(["m³"]);
    const box = (mark: string) => markPrims(mark, 0, 0).filter((x) => x.t !== "text");
    expect(box("usage-meter")).toEqual(box("meter"));
    // Kept through a save.
    const p = newProject("t");
    p.plant.push({ id: "pl", tag: "", description: "", terminals: {}, points: [], mark: "usage-meter" } as unknown as (typeof p.plant)[number]);
    expect(parseProject(JSON.parse(JSON.stringify(p))).plant[0]!.mark).toBe("usage-meter");
  });

  test("E11, as v0.8 E90 has it: a field wire prints a colour set by hand, not one left on it; a panel wire prints its own", () => {
    const { p, pg } = project();
    setBoundary(p, pg, 60);
    const a = addElement(p, pg, "terminal", [20, 40]);
    const b = addElement(p, pg, "terminal", [20, 50]);
    const field = addElement(p, pg, "terminal", [30, 70]);
    const c = addElement(p, pg, "terminal", [30, 40]);
    const panel = connect(p, pg, [a.id, "2"], [b.id, "1"]);
    const out = connect(p, pg, [c.id, "2"], [field.id, "1"]);
    panel.colour = "Bn";
    // Left on a wire that's a field wire by where it's drawn, not set by hand: not printed, even asked for (v0.8 E90).
    out.colour = "Bn";
    const page = p.pages[0]!;
    expect(legLabels(p, page).get(panel.id)?.colour).toBe("Bn");
    expect(legLabels(p, page).get(out.id)?.colour).toBeUndefined();
    setWireKind(p, pg, [out.id], { showColour: true });
    expect(legLabels(p, page).get(out.id)?.colour).toBeUndefined();
    // Set by hand: it prints (v0.8 E90), and is kept through a save (E92) with the tick.
    out.colourSet = true;
    expect(legLabels(p, page).get(out.id)?.colour).toBe("Bn");
    const read = parseProject(JSON.parse(JSON.stringify(p))).pages[0]!.segments.find((s) => s.id === out.id)!;
    expect(read.showColour).toBe(true);
    expect(read.colour).toBe("Bn");
    expect(read.colourSet).toBe(true);
    // Held back on a panel wire by hand, as before.
    setWireKind(p, pg, [panel.id], { showColour: false });
    expect(legLabels(p, page).get(panel.id)?.colour).toBeUndefined();
    // The colour itself is still on the wire.
    expect(out.colour).toBe("Bn");
  });

  test("E13: a rail's name at each end is dragged by itself and put back by itself", () => {
    const { p, pg } = project();
    const rail = addElement(p, pg, "rail", [10, 10]);
    updateElement(p, pg, rail.id, { params: { name: "24V", bothEnds: true, length: 30 } });
    const rects = () => endNameRects(rail, localGeometry(rail, elementTexts(rail, p)));
    const before = rects();
    expect(before.map((r) => r.end)).toEqual(["left", "right"]);
    updateElement(p, pg, rail.id, { nameAt: { end: "left", at: [1, -2] } });
    const after = rects();
    expect(after[0]!.r.x).toBeCloseTo(before[0]!.r.x + 1);
    expect(after[0]!.r.y).toBeCloseTo(before[0]!.r.y - 2);
    // The right one hasn't moved.
    expect(after[1]!.r).toEqual(before[1]!.r);
    updateElement(p, pg, rail.id, { nameAt: { end: "right", at: [0, -1.5] } });
    expect(rail.namesAt).toEqual({ left: [1, -2], right: [0, -1.5] });
    expect(parseProject(JSON.parse(JSON.stringify(p))).pages[0]!.elements[0]!.namesAt).toEqual({ left: [1, -2], right: [0, -1.5] });
    // Each goes back by itself; with both back, nothing is kept.
    updateElement(p, pg, rail.id, { nameAt: { end: "left", at: null } });
    expect(rail.namesAt).toEqual({ right: [0, -1.5] });
    updateElement(p, pg, rail.id, { nameAt: { end: "right", at: null } });
    expect(rail.namesAt).toBeUndefined();
    expect(rects()).toEqual(before);
  });

  test("E18: a fused, disconnect or switched fuse terminal's upper connection is 3 units above it, the fuse 0.66 by 1.5 (v0.8 E27)", () => {
    const { p, pg } = project();
    for (const fn of ["fuse", "disconnect", "fuse-disconnect"]) {
      const t = addElement(p, pg, "terminal", [20, 40]);
      updateElement(p, pg, t.id, { params: { function: fn } });
      // 1 unit of lead and 3 of wire for the fuse or knife: 1 higher than the 37 it was.
      expect(terminalPoint(t, "1")).toEqual([20, 36]);
    }
    const t = addElement(p, pg, "terminal", [40, 40]);
    updateElement(p, pg, t.id, { params: { function: "fuse" } });
    const box = localGeometry(t, elementTexts(t, p)).prims.find((x) => x.t === "line" && x.pts.length === 5)!;
    const pts = box.t === "line" ? box.pts : [];
    const xs = pts.map((q) => q[0]);
    const ys = pts.map((q) => q[1]);
    // 0.66 by 1.5 since v0.8 E27, the size of a switched fuse's.
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(0.66);
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(1.5);
  });
});

describe("v0.7 step 1: E17, current returns the right way where loads share a return", () => {
  async function rig(withLamp: boolean) {
    const { addSupply, conductorsOf, addPlant, placePlantView } = await import("./ops");
    const { refreshConductors } = await import("./conductors");
    const sim = await import("./sim");
    const { flowOnPage } = await import("./flow");
    const p = newProject("e17");
    const s = addSupply(p, { name: "Mains", voltage: 230, system: "1ph", conductors: [{ name: "L", colour: "Bn" }, { name: "N", colour: "Bu" }] });
    void conductorsOf(p, s.id);
    const pg = p.pages[0]!;
    const inc = addElement(p, pg.id, "supply", [10, 4], { params: { supply: s.id } });
    const q = addElement(p, pg.id, "isolator", [20, 20], { params: { poles: 2, aux: 0 } });
    connect(p, pg.id, [inc.id, "L"], [q.id, "1"]);
    connect(p, pg.id, [inc.id, "N"], [q.id, "3"]);
    const psu = addPlant(p, "PSU-01", "Power supply", ["L", "N", "E"], {
      points: [{ name: "Mains", form: "supply-in", pins: ["L", "N", "E"], roles: { L: "line", N: "neutral", E: "earth" } }],
    });
    const view = placePlantView(p, pg.id, psu.id, [40, 50]);
    connect(p, pg.id, [q.id, "2"], [view.id, "L"]);
    const back = connect(p, pg.id, [q.id, "4"], [view.id, "N"]);
    if (withLamp) {
      const lamp = addElement(p, pg.id, "lamp", [20, 45]);
      connect(p, pg.id, [q.id, "2"], [lamp.id, "+V"]);
      connect(p, pg.id, [lamp.id, "-V"], [q.id, "4"]);
    }
    refreshConductors(p);
    const c = sim.compile(p);
    let st = sim.initialState(c);
    // The breaker closed, so the panel is live.
    if (!flowOnPage(pg, c, st).size) st = sim.toggle(c, st, q.id);
    return { flow: flowOnPage(pg, c, st), back };
  }

  test("the leg from the power supply's N runs back to the breaker's pole, with the lamp and without", async () => {
    for (const withLamp of [false, true]) {
      const { flow, back } = await rig(withLamp);
      expect(flow.has(back.id)).toBe(true);
      // The wire is drawn from the breaker's 4 to the power supply's N; current runs the other way.
      expect(flow.get(back.id)).toBe(-1);
    }
  });
});
