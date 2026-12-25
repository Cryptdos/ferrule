/** v0.9.x7 PR 7: seven more models brought up to the same standard (E276). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject, type Element, type GaItem } from "./model";
import { addElement, addGaItem, addProjectDevice, ensurePanel, linkContact, setDevices, updateProjectDevice } from "./ops";
import { parseProjectDevices } from "./devices";
import { panelPlates } from "./ga";
import { contactorModel, earthBarModel, earthBlockModel, fuseModel, switchModel, thermostatModel, timerModel, trunkingModel } from "./partmodels";
import { TONE } from "./models3d";
import { panel3d } from "./panel3d";
import { bounds, type Solid } from "./solids";

const flat = (ss: Solid[]): Solid[] => ss.flatMap((s) => (s.t === "group" ? [s, ...flat(s.parts)] : [s]));
const of = (ss: Solid[], c: string) => flat(ss).filter((s) => "c" in s && s.c === c);
const words = (ss: Solid[]) => flat(ss).flatMap((s) => (s.t === "text" ? [s.s] : []));
const glows = (ss: Solid[]) => flat(ss).flatMap((s) => (s.t !== "group" && s.t !== "text" && s.t !== "paths" && s.glow ? [[s.glow, s.c, s.on]] : []));
const groups = (ss: Solid[]) => flat(ss).filter((s): s is Extract<Solid, { t: "group" }> => s.t === "group");

describe("v0.9 E276: seven more models to the same standard", () => {
  test("trunking: light grey, a finger 6.5 and a slot 5.5, a line across each where it breaks off, its lid over them", () => {
    const m = trunkingModel({ w: 120, h: 60, d: 60 });
    // Ten fingers a side along 120 mm, each with its line.
    expect(of(m, "#a7abad").length).toBe(20);
    const fingers = of(m, "#c9cccd").filter((s) => s.t === "box" && s.x[1] - s.x[0] === 6.5);
    expect(fingers.length).toBe(20);
    expect(of(m, "#d6d9da").length).toBe(3);
  });
  test("an earth bar: brass on two metal stand-offs, a screw on its washer at each way, proud of the bar, no wire holes", () => {
    const m = earthBarModel({ w: 270, h: 15, d: 30 }, [[50, 7.5], [72, 7.5], [94, 7.5]], [[11, 7.5], [259, 7.5]], 3.4);
    expect(of(m, "#c9a24a").length).toBe(1);
    expect(of(m, "#b9bec2").filter((s) => s.t === "turned" && s.sides === 6).length).toBe(2);
    expect(of(m, "#d5d8db").length).toBe(3);
    const bar = of(m, "#c9a24a")[0] as Extract<Solid, { t: "box" }>;
    expect(Math.max(...of(m, "#c9cdd1").map((s) => bounds([s]).z[1]))).toBeGreaterThan(bar.z[1] + 2);
  });
  test("an earth block: a brass bar screwed flat, a screw a terminal in one row or two, its wire's hole in its side", () => {
    const single = earthBlockModel({ w: 58, h: 16, d: 20 }, 6, false);
    const double = earthBlockModel({ w: 58, h: 26, d: 20 }, 12, true);
    const screws = (m: Solid[]) => of(m, "#c9cdd1").length;
    // Its terminals' screws and the two that fix it.
    expect([screws(single), screws(double)]).toEqual([8, 14]);
    expect(of(single, "#2a2210").length).toBe(12);
    expect(of(double, "#2a2210").length).toBe(12);
    expect(Math.round(bounds(double).x[1])).toBe(58);
  });
  test("a contactor: dark grey, what's built in by its device marked on it, more contacts on a block of 2 or 4, its carrier going in", () => {
    const bare = contactorModel({ w: 45, h: 80, d: 86 });
    expect(of(bare, "#4a5157").length).toBeGreaterThan(0);
    expect(words(bare)).toEqual(expect.arrayContaining(["1/L1", "3/L2", "5/L3", "2/T1", "4/T2", "6/T3", "A1", "A2", "Contactor"]));
    expect(words(bare).some((w) => /NO|NC/.test(w))).toBe(false);
    const carrier = groups(bare).find((g) => g.key === "plunger")!;
    expect(carrier.to!.dz!).toBeLessThan(0);
    const both = contactorModel({ w: 45, h: 80, d: 86 }, { builtIn: "nonc", more: [{ kind: "no", nums: ["53", "54"] }, { kind: "nc", nums: ["61", "62"] }, { kind: "no", nums: ["73", "74"] }], coil: "24 V AC", rated: "9 A  AC-3" });
    expect(words(both)).toEqual(expect.arrayContaining(["13NO", "14NO", "21NC", "22NC", "24 V AC", "9 A  AC-3", "53", "54", "61", "62", "73", "74", "2 NO  1 NC"]));
    // A block standing proud of its depth, as one fitted to it does; none without contacts past what's built in.
    expect(bounds(both).z[1]).toBeGreaterThan(86 + 20);
    expect(bounds(bare).z[1]).toBeLessThan(86 + 4);
  });
  test("in a panel: a built-in NO takes the first NO drawn, the rest on its block, numbered as the schematic numbers them", () => {
    const p = newProject("t");
    ensurePanel(p);
    const pg = p.pages[0]!;
    const plate = panelPlates(p)[0]!;
    const coil = addElement(p, pg.id, "coil", [10, 10], { params: { type: "contactor" } });
    const mains = addElement(p, pg.id, "isolator", [20, 10], { params: { function: "contactor", poles: 3 } });
    linkContact(p, mains.id, coil.id);
    const drawn: Element[] = ["no", "no", "nc"].map((k, i) => addElement(p, pg.id, "contact", [30 + i * 10, 10], { params: { contact: k } }));
    for (const c of drawn) linkContact(p, c.id, coil.id);
    const d = addProjectDevice(p, { name: "C", maker: "", part: "", kind: "contactor", w: 45, h: 80, d: 86, takes: { v: 24, kind: "ac" } });
    setDevices(p, [`el:${coil.id}`], d.id);
    updateProjectDevice(p, d.id, { builtInAux: "no" });
    const it: GaItem = addGaItem(p, plate.id, { kind: "device", x: 40, y: 40, w: 45, h: 80, refs: [coil.id] });
    const m = panel3d(p)!.blocks.find((b) => b.id === it.id)!.model!;
    expect(words(m)).toEqual(expect.arrayContaining(["13NO", "14NO", "24 V AC", "1 NO  1 NC"]));
  });
  test("its device's Built-in auxiliaries: a contactor's alone, none to start", () => {
    const [c, r] = parseProjectDevices([
      { id: "c", name: "C", kind: "contactor", w: 45, h: 80, d: 86, builtInAux: "nonc" },
      { id: "r", name: "R", kind: "relay", w: 16, h: 80, d: 60, builtInAux: "no" },
    ]);
    expect([c!.builtInAux, r!.builtInAux]).toEqual(["nonc", undefined]);
    const dp = readFileSync(new URL("../web/components/DeviceProps.svelte", import.meta.url), "utf8");
    // A selection row of its page's grid since v0.9 E415, its terminals in its why.
    expect(dp).toContain('[opt("", "None"), opt("no", "1 NO"), opt("nc", "1 NC"), opt("nonc", "1 NO + 1 NC")]');
    expect(dp).toContain("(1 NO is 13 14, 1 NC 21 22)");
  });
  test("a modular switch: the MCB's body, one wide red handle in a dark window, its strip green while it's off and red while it's on", () => {
    const m = switchModel({ w: 72, h: 85, d: 70 }, 4, "63 A");
    expect(glows(m)).toEqual([]);
    // Its strip changes colour, giving no light (v0.9 E348).
    expect(flat(m).some((s) => s.t === "box" && s.shows === "closed" && s.c === "#2a9a4b" && s.on === "#d22a1f")).toBe(true);
    const toggle = groups(m).find((g) => g.key === "toggle")!;
    expect(toggle.to!.dy!).toBeLessThan(0);
    expect(of(toggle.parts, TONE.red).length).toBe(1);
    expect(words(m)).toEqual(expect.arrayContaining(["63 A", "Isolator"]));
  });
  test("a fuse holder: light grey, a carrier a pole with its label, no blown-fuse light; open, its carriers stand out", () => {
    const m = fuseModel({ w: 36, h: 85, d: 66 }, 2, "2 A", "10 x 38");
    expect(glows(m)).toEqual([]);
    const carriers = groups(m).find((g) => g.key === "blown")!;
    expect(carriers.to!.dz!).toBeGreaterThan(0);
    expect(words(m).filter((w) => w === "10 x 38" || w === "2 A").length).toBe(4);
    expect(of(m, "#f07f1f").length).toBe(1);
  });
  test("a timer relay: bright orange, its tables, three dials, U green while it's supplied and R red while its output's on", () => {
    const m = timerModel({ w: 22.5, h: 85, d: 65 });
    expect(of(m, "#f07a1e").length).toBeGreaterThan(1);
    expect(glows(m).map(([k, , on]) => [k, on])).toEqual([["coil", "#35e06a"], ["timed", "#ff3b2e"]]);
    expect(words(m)).toEqual(expect.arrayContaining(["U", "R", "A1", "A2", "15", "18"]));
    expect(Math.round(bounds(m).x[1])).toBe(23);
  });
  test("a panel thermostat: a model of its own, its dial red for heating and blue for cooling, its two terminals at its foot", () => {
    const heat = thermostatModel({ w: 33, h: 60, d: 43 }, "nc");
    const cool = thermostatModel({ w: 33, h: 60, d: 43 }, "no");
    expect(of(heat, TONE.red).length).toBeGreaterThan(0);
    expect(of(cool, TONE.blue).length).toBeGreaterThan(0);
    expect(words(heat)).toEqual(expect.arrayContaining(["°C", "Heating (NC)", "1", "2"]));
    expect(words(cool)).toContain("Cooling (NO)");
  });
});
