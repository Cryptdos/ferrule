/**
 * Parts as revised after the first review: lamp terminals and test pin,
 * isolator NC auxiliaries, timer functions, off-page directions, cable
 * screens, grouped plant terminals and wire colours.
 */
import { controlBusbars } from "./testing";
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import {
  addElement,
  addPlant,
  connect,
  formatTerminalSpec,
  linkContact,
  pairLinkEnds,
  parseTerminalSpec,
  placePlantView,
  setWireColour,
  updateElement,
} from "./ops";
import { refreshConductors } from "./conductors";
import { compile, initialState, press, advance, stepTimer, timerEvent, toggle } from "./sim";
import { localGeometry, paramApplies, viewLayout, requireSymbol, terminalNames } from "./symbols";
import { textUnits } from "./geometry";
import { textWidth } from "./textwidth";
import { displayTag } from "./tags";
import { contactTable, linkedTarget } from "./xref";

function sheet() {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const add = (s: string, x: number, y: number, params = {}) => addElement(p, pg, s, [x, y], { params });
  return { p, pg, add };
}

describe("lamps", () => {
  test("V+ and V-, with an optional test terminal: a stub out of its right side ending in a dot (v0.8 E142)", () => {
    const { add } = sheet();
    expect(terminalNames(add("lamp", 10, 10))).toEqual(["+V", "-V"]);
    const t = add("lamp", 20, 10, { testPin: true });
    expect(terminalNames(t)).toEqual(["LT", "+V", "-V"]);
    const g = localGeometry(t, "");
    const tt = g.terminals.find((x) => x.name === "LT")!;
    expect(tt.at).toEqual([2, 0]);
    expect(tt.dir).toBe("right");
    expect(g.prims.some((x) => x.t === "circle" && x.fill && x.c[0] === 2 && x.c[1] === 0)).toBe(true);
  });

  test("the test terminal lights the lamp", () => {
    const { p, pg, add } = sheet();
    const { cct: cct, ov: ov } = controlBusbars(p, pg, 10, 80);
    const lt = add("pushbutton", 30, 20);
    const h = add("lamp", 40, 60, { testPin: true });
    connect(p, pg, [cct.id, "30"], [lt.id, "13"]);
    connect(p, pg, [lt.id, "14"], [h.id, "LT"]);
    connect(p, pg, [h.id, "-V"], [ov.id, "40"]);
    const c = compile(p);
    let s = initialState(c);
    expect(s.lamps[h.id]).toBe(false);
    s = toggle(c, s, lt.id); // hold the lamp test button
    expect(s.lamps[h.id]).toBe(true);
  });

});

describe("isolators", () => {
  test("NC auxiliaries number on after the NOs: 13/14 then 21/22", () => {
    const { add } = sheet();
    const q = add("isolator", 10, 10, { poles: 3, aux: 1, auxNc: 1 });
    expect(terminalNames(q)).toEqual(["1", "2", "3", "4", "5", "6", "13", "14", "21", "22"]);
  });

  test("only a switch-disconnector has an operator", () => {
    const { add } = sheet();
    const op = requireSymbol("isolator").params.find((x) => x.key === "operator")!;
    expect(paramApplies(op, add("isolator", 10, 10, { function: "isolator" }))).toBe(true);
    expect(paramApplies(op, add("isolator", 20, 10, { function: "breaker" }))).toBe(false);
    expect(paramApplies(op, add("isolator", 30, 10, { function: "contactor" }))).toBe(false);
    // A breaker set to a rotary handle before still draws no handle.
    const b = add("isolator", 40, 10, { function: "breaker", operator: "turn" });
    const plain = localGeometry(add("isolator", 50, 10, { function: "breaker" }), "").prims;
    expect(localGeometry(b, "").prims).toEqual(plain);
  });

  test("A47: an isolator's operator can't be none; one that says none is drawn with a rotary handle", () => {
    const { add } = sheet();
    const op = requireSymbol("isolator").params.find((x) => x.key === "operator")!;
    expect(op.options!.map((o) => o.value)).toEqual(["turn", "door", "key"]);
    const turn = localGeometry(add("isolator", 50, 10, { function: "isolator", operator: "turn" }), "").prims;
    const none = localGeometry(add("isolator", 60, 10, { function: "isolator", operator: "none" }), "").prims;
    expect(none.length).toBe(turn.length);
  });

  test("a contactor's auxiliaries follow its coil, NC opening", () => {
    const { p, pg, add } = sheet();
    const { cct: cct, ov: ov } = controlBusbars(p, pg, 10, 80);
    const s = add("pushbutton", 10, 20);
    const k = add("coil", 10, 60);
    connect(p, pg, [cct.id, "10"], [s.id, "13"]);
    connect(p, pg, [s.id, "14"], [k.id, "A1"]);
    connect(p, pg, [k.id, "A2"], [ov.id, "10"]);
    const q = add("isolator", 40, 30, { function: "contactor", poles: 3, aux: 0, auxNc: 1 });
    linkContact(p, q.id, k.id);
    const h = add("lamp", 70, 60);
    connect(p, pg, [cct.id, "70"], [q.id, "11"]);
    connect(p, pg, [q.id, "12"], [h.id, "+V"]);
    connect(p, pg, [h.id, "-V"], [ov.id, "70"]);
    // Main first, then the auxiliary by its pole (v0.8 E154).
    expect(contactTable(p, k).map((r) => r.slice(0, 2).join(" ").trim())).toEqual(["Main", "/1 NC"]);
    const c = compile(p);
    let st = initialState(c);
    expect(st.lamps[h.id]).toBe(true);
    st = toggle(c, st, s.id);
    expect(st.energised[k.id]).toBe(true);
    expect(st.lamps[h.id]).toBe(false);
  });
});

describe("timer functions", () => {
  const run = (mode: Parameters<typeof stepTimer>[0], edges: [number, boolean][], until: number, delay = 5) => {
    // Step a lone timer through energise/de-energise edges, sampling once a second.
    let done = false;
    let since: number | undefined;
    const out: number[] = [];
    for (let t = 0; t <= until; t++) {
      const e = edges.filter(([at]) => at <= t).at(-1)?.[1] ?? false;
      ({ done, since } = stepTimer(mode, delay, e, done, since, t));
      out.push(done ? 1 : 0);
    }
    return out.join("");
  };
  test("on-delay, off-delay, both", () => {
    expect(run("on", [[1, true], [12, false]], 14)).toBe("000000111111000");
    expect(run("off", [[1, true], [4, false]], 12)).toBe("0111111110000");
    expect(run("on-off", [[1, true], [8, false]], 15)).toBe("0000001111111000");
  });
  test("interval: on for the time, then off while still energised", () => {
    expect(run("interval", [[1, true], [12, false]], 13, 3)).toBe("01110000000000");
  });
  test("cyclic, ON first and OFF first", () => {
    expect(run("flash-on", [[0, true]], 9, 2)).toBe("1100110011");
    expect(run("flash-off", [[0, true]], 9, 2)).toBe("0011001100");
  });
  test("the next change of a flasher, and none for a timed-out on-delay", () => {
    expect(timerEvent("flash-on", 2, 0, 3)).toBe(4);
    expect(timerEvent("on", 5, 0, 7)).toBeNull();
    expect(timerEvent("on", 5, 0, 2)).toBe(5);
  });
  test("a flasher drives its contact in the simulator", () => {
    const { p, pg, add } = sheet();
    const { cct: cct, ov: ov } = controlBusbars(p, pg, 10, 80);
    const kt = add("coil", 10, 60, { type: "timer", mode: "flash-on", time: "1s" });
    connect(p, pg, [cct.id, "10"], [kt.id, "A1"]);
    connect(p, pg, [kt.id, "A2"], [ov.id, "10"]);
    const tc = add("contact", 40, 30);
    linkContact(p, tc.id, kt.id);
    const h = add("lamp", 40, 60);
    connect(p, pg, [cct.id, "40"], [tc.id, "13"]);
    connect(p, pg, [tc.id, "14"], [h.id, "+V"]);
    connect(p, pg, [h.id, "-V"], [ov.id, "40"]);
    const c = compile(p);
    let s = initialState(c);
    expect(s.lamps[h.id]).toBe(true);
    s = advance(c, s, 1);
    expect(s.lamps[h.id]).toBe(false);
    s = advance(c, s, 1);
    expect(s.lamps[h.id]).toBe(true);
    void press;
  });
});

describe("link ends", () => {
  test("pairing turns the other one round so one goes and one comes; small open arrowheads, struck through until linked (v0.8 E148)", () => {
    const { p, add } = sheet();
    const a = add("link", 10, 10);
    const b = add("link", 50, 10);
    pairLinkEnds(p, a.id, b.id);
    expect(b.params.source).toBe(false);
    expect(linkedTarget(p, a)).toBe(b.id);
    expect(linkedTarget(p, b)).toBe(a.id);
    // Coming and going drawn the two ways: a source's head points away from its wire, a destination's back into it.
    const lines = (el: typeof a) => localGeometry(el, "").prims.filter((x): x is Extract<typeof x, { t: "line" }> => x.t === "line");
    const apex = (el: typeof a) => lines(el)[0]!.pts[1]![1];
    expect(apex(a)).toBeGreaterThan(0);
    expect(apex(b)).toBe(0);
    const struck = (el: typeof a) => lines(el).length > 1;
    expect([struck(a), struck(b)]).toEqual([false, false]);
    pairLinkEnds(p, a.id, null);
    expect([struck(a), struck(b)]).toEqual([true, true]);
  });
});

// *Cable* with *Screened* ticked since v0.9 E687 (*Cable screen* before).
describe("a screened cable", () => {
  test("a rounded rectangle across its cores, a point for its drain at each end, no tail, no tag, no body for wires to route round (v0.2.1 notes 13, 25)", () => {
    const { p, add } = sheet();
    const s = add("screen", 10, 10, { span: 6, screened: true });
    const g = localGeometry(s, "W1");
    expect(g.body.w).toBe(0);
    expect(g.terminals.map((t) => [t.name, t.dir, t.at[1]])).toEqual([
      ["E", "right", 0],
      ["E2", "left", 0],
    ]);
    // On whole units, at the ends of the outline: no tail.
    expect(g.terminals.map((t) => t.at[0])).toEqual([7, -1]);
    expect(g.prims.filter((x) => x.t === "line")).toHaveLength(1);
    expect(g.prims.some((x) => x.t === "text" && x.text === "W1")).toBe(false);
    expect(displayTag(s, p)).toBe("");
  });
});

describe("plant pins and points (quick entry)", () => {
  test("written as one line and read back", () => {
    const spec = parseTerminalSpec("L N E | ENABLE: 1 2 | 0-10V: 3, 4 | FAULT: 5 6");
    // L, N and E are ids, numbered on from the highest number typed (v0.7 E4).
    expect(spec.terminals).toEqual(["7", "8", "9", "1", "2", "3", "4", "5", "6"]);
    expect(spec.terminals.slice(0, 3).map((t) => spec.pins[t]?.id)).toEqual(["L", "N", "E"]);
    expect(spec.points.map((g) => g.name)).toEqual(["ENABLE", "0-10V", "FAULT"]);
    expect(spec.points.map((g) => g.form)).toEqual(["powered-in", "analogue-in", "contact"]);
    expect(formatTerminalSpec(spec)).toBe("L N E | ENABLE: 1 2 | 0-10V: 3 4 | FAULT: 5 6");
  });

  test("the box is as wide as its terminals, with room for each group name", () => {
    const { p, pg } = sheet();
    const spec = parseTerminalSpec("1 2 | ENABLE: 3 4 | 0-10V: 5 6");
    const item = addPlant(p, "SF-01", "SUPPLY FAN", spec.terminals, { points: spec.points, info: "MODEL X\n7.5kW" });
    const v = placePlantView(p, pg, item.id, [20, 90]);
    const lay = viewLayout(v);
    const xs = lay.terms.map((t) => t.x);
    expect(xs[0]).toBe(0);
    // 3 units apart within a group, as poles are (v0.6 E1); more between groups.
    expect(xs.slice(0, 2)).toEqual([0, 3]);
    for (let i = 1; i < xs.length; i++) expect(xs[i]! - xs[i - 1]!).toBeGreaterThanOrEqual(3);
    expect(lay.right - lay.left).toBeLessThan(xs.at(-1)! + 8);
    // Group names don't overlap.
    const nameW = (n: string) => textWidth(n, textUnits("tag"));
    const spans = lay.groups.map((g) => [(g.x0 + g.x1) / 2 - nameW(g.name) / 2, (g.x0 + g.x1) / 2 + nameW(g.name) / 2]);
    for (let i = 1; i < spans.length; i++) expect(spans[i]![0]).toBeGreaterThan(spans[i - 1]![1]);
    // Information lines go under the box.
    const g = localGeometry(v, "SF-01");
    const texts = g.prims.filter((x) => x.t === "text").map((x) => (x.t === "text" ? x.text : ""));
    expect(texts).toContain("MODEL X");
    expect(texts).toContain("7.5kW");
    expect(g.prims.some((x) => x.t === "text" && x.text === "ENABLE")).toBe(true);
    // Numbers alone are one row of square boxes, 2 deep (v0.7 E4), then 3 for the group names
    // and 1.1 more for the groups' brackets (v0.6 E1, lowered after v0.6).
    expect(g.body.h).toBeCloseTo(2 + 3 + 1.1, 6);
  });

  test("the same ids in two points are terminals of their own: R1: C NO NC | R2: C NO NC (v0.7 E4)", () => {
    const spec = parseTerminalSpec("R1: C NO NC | R2: C NO NC");
    // Each its own number; the ids repeat.
    expect(spec.terminals).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(formatTerminalSpec(spec)).toBe("R1: C NO NC | R2: C NO NC");
    const { p, pg } = sheet();
    const item = addPlant(p, "", "DPS", spec.terminals, { points: spec.points, pins: spec.pins, prefix: "DPS" });
    const v = placePlantView(p, pg, item.id, [20, 90]);
    const lay = viewLayout(v);
    expect(lay.terms.map((t) => t.pinId)).toEqual(["C", "NO", "NC", "C", "NO", "NC"]);
    expect(lay.terms.map((t) => t.name)).toEqual(["1", "2", "3", "4", "5", "6"]);
  });

  test("a plant whose power is by others gets a break on its left", () => {
    const { p, pg } = sheet();
    const item = addPlant(p, "", "LIFT 2", ["1", "2"], { prefix: "LIFT", power: "others" });
    const v = placePlantView(p, pg, item.id, [20, 90]);
    const texts = localGeometry(v, "").prims.filter((x) => x.t === "text").map((x) => (x.t === "text" ? x.text : ""));
    expect(texts).toContain("POWER BY");
  });
});

describe("wire colour", () => {
  test("held by the leg, written as a code, kept through rewiring; cleared by an empty one (v0.6 E4)", () => {
    const { p, pg, add } = sheet();
    const a = add("coil", 10, 10);
    const b = add("lamp", 10, 30);
    const s = connect(p, pg, [a.id, "A2"], [b.id, "+V"]);
    setWireColour(p, pg, [s.id], "bu");
    refreshConductors(p);
    expect(s.colour).toBe("Bu");
    expect("colour" in p.conductors.find((x) => x.id === s.conductor)!).toBe(false);
    setWireColour(p, pg, [s.id], "");
    expect(s.colour).toBeUndefined();
    void updateElement;
  });
});

describe("wire text placement", () => {
  test("A26: one label, number then colour in the reading direction, whichever end the wire was drawn from", () => {
    const { wireTexts, wireTextBox } = require("./wires") as typeof import("./wires");
    const down: [number, number][] = [
      [10, 10],
      [10, 40],
    ];
    const t = wireTexts(down, { number: "17-38", colour: "Bu" });
    expect(t.map((x) => [x.role, x.text])).toEqual([["number", "17-38"], ["colour", "Bu"]]);
    const [num, colour] = t as [any, any];
    // Upright beside a vertical leg (v0.8 E153): the number on its left, ending against it (v0.8 E238); the colour
    // across on its right, level with it (v0.8 E272), both centred on the wire's middle.
    expect(t.every((x) => !x.vertical)).toBe(true);
    expect([num.anchor, colour.anchor]).toEqual(["end", "start"]);
    expect(num.at[0]).toBe(9.55);
    expect(colour.at[0]).toBe(10.45);
    expect(Math.abs(num.at[1] - wireTextBox(num).h / 2 - 25)).toBeLessThan(0.01);
    // Drawn the other way, the same label in the same place.
    const up = wireTexts([[10, 40], [10, 10]], { number: "17-38", colour: "Bu" });
    expect(up).toEqual(t);
    // On a horizontal run, the number over it and the colour under it, beside the same point, either way it was drawn.
    const across = wireTexts([[40, 10], [10, 10]], { number: "17-38", colour: "Bu" });
    expect(across[0]!.at[0]).toBeCloseTo(across[1]!.at[0]);
    expect(across[0]!.at[1]).toBe(9.65);
    expect(across[1]!.at[1]).toBeGreaterThan(10);
    // One or the other alone prints alone, its line centred mid-wire.
    const one = wireTexts(down, { number: "17-38" })[0]!;
    expect(one.at[1] - wireTextBox(one).h / 2).toBeCloseTo(25);
    const c = wireTexts(down, { colour: "Bu" });
    expect(c.map((x) => x.role)).toEqual(["colour"]);
    expect(c[0]!.at[1] - wireTextBox(c[0]!).h / 2).toBeCloseTo(25);
  });

  test("on a wire no longer than its text, the text is centred on it (T6)", () => {
    const { wireTexts } = require("./wires") as typeof import("./wires");
    const short: [number, number][] = [
      [10, 10],
      [13, 10],
    ];
    const t = wireTexts(short, { number: "1-24", colour: "Bk" });
    const lo = Math.min(...t.map((x) => x.at[0]));
    const hi = Math.max(...t.map((x) => x.at[0]));
    expect(Math.abs((lo + hi) / 2 - 11.5)).toBeLessThan(0.6);
    // A number on its own on a very short wire still prints, centred.
    const n = wireTexts([[10, 10], [11.5, 10]], { number: "1-24" });
    expect(n.length).toBe(1);
    expect(n[0]!.at[0]).toBe(10.75);
    // A first leg too short for the text: the longest leg, centred.
    const bend = wireTexts([[10, 10], [10, 11], [30, 11]], { number: "1-24", colour: "Bk" });
    expect(bend.every((x) => !x.vertical && x.at[0] > 15 && x.at[0] < 25)).toBe(true);
  });

  test("colour codes are written with a capital first letter", () => {
    const { colourCode } = require("./wirecolours") as typeof import("./wirecolours");
    expect(colourCode("BU")).toBe("Bu");
    expect(colourCode("gnye")).toBe("GnYe");
    expect(colourCode("Blue")).toBe("Blue");
    expect(colourCode("RD")).toBe("Rd");
  });
});
