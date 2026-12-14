/** v0.8.x16 step 9: a selector steps in the order of its positions (E365); a transformer's primary at the bottom (E364); a timer's line of its own (E368). */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addElement } from "./ops";
import * as sim from "./sim";

describe("E365: Simulate steps a selector in the order of its positions", () => {
  test("a three position goes I, 0, II, 0, I: never from I to II without 0; Shift-click steps back", () => {
    const p = newProject("E365");
    const pg = p.pages[0]!.id;
    const sel = addElement(p, pg, "selector", [20, 20], { params: { positions: "3", poles: 1 } });
    const c = sim.compile(p);
    let s = sim.initialState(c);
    const seq: number[] = [s.inputs[sel.id] ?? 0];
    for (let i = 0; i < 8; i++) {
      s = sim.toggle(c, s, sel.id);
      seq.push(s.inputs[sel.id]!);
    }
    for (let i = 1; i < seq.length; i++) expect(new Set([seq[i - 1], seq[i]])).not.toEqual(new Set([1, 2]));
    // From 0 it goes to I first, back through 0 to II, and so on: the face's order, turning at the ends.
    expect(seq).toEqual([0, 1, 0, 2, 0, 1, 0, 2, 0]);
    const back = sim.toggle(c, s, sel.id, true);
    // The last step was II to 0, on towards I: back, it returns to II.
    expect(back.inputs[sel.id]).toBe(2);
  });
});

import { checkProject } from "./checks";
import { addSupply, conductorsOf, connect, updateDistribution, updateElement } from "./ops";

describe("E364: a transformer drawn with its primary at the bottom", () => {
  /** The mains from an Incoming supply on rails at the top; a transformer wired to them at its lower terminals, its
   * upper ones to the 24 V rails, which feed a lamp. */
  function fedFromBelow() {
    const p = newProject("E364");
    const pg = p.pages[0]!.id;
    const mains = addSupply(p, { name: "Mains", voltage: 230, system: "1ph" });
    const ctl = addSupply(p, { name: "Controls", voltage: 24, system: "1ph" });
    const [L, N] = conductorsOf(p, mains.id);
    const [CCT, OV] = conductorsOf(p, ctl.id);
    for (const [d, name] of [[L, "L"], [N, "N"], [CCT, "CCT"], [OV, "0V"]] as const) updateDistribution(p, d!.id, { name });
    const inc = addElement(p, pg, "supply", [10, 4], { params: { supply: mains.id } });
    const rail = (dist: string, y: number) => addElement(p, pg, "rail", [4, y], { params: { dist, length: 100 } });
    const rL = rail(L!.id, 12);
    const rN = rail(N!.id, 15);
    connect(p, pg, [inc.id, "L"], [rL.id, "6"]);
    connect(p, pg, [inc.id, "N"], [rN.id, "9"]);
    const rC = rail(CCT!.id, 40);
    const r0 = rail(OV!.id, 70);
    const t = addElement(p, pg, "transformer", [40, 30]);
    connect(p, pg, [t.id, "S1"], [rL.id, "36"]);
    connect(p, pg, [t.id, "S2"], [rN.id, "39"]);
    connect(p, pg, [t.id, "P1"], [rC.id, "36"]);
    connect(p, pg, [t.id, "P2"], [r0.id, "39"]);
    const h = addElement(p, pg, "lamp", [70, 55]);
    connect(p, pg, [rC.id, "66"], [h.id, "+V"]);
    connect(p, pg, [h.id, "-V"], [r0.id, "66"]);
    return { p, pg, t };
  }
  const supplyFindings = (p: ReturnType<typeof newProject>) => checkProject(p).filter((f) => /fed backwards|nothing supplies it/.test(f.message)).map((f) => f.message);

  test("fed at its lower terminals: one warning that says so, in place of what it should feed", () => {
    const { p } = fedFromBelow();
    expect(supplyFindings(p)).toEqual([expect.stringMatching(/ looks fed backwards: Primary at Bottom turns it$/)]);
  });

  test("Primary at Bottom: its terminals change places, its wires stay where they are (E366), and Check is quiet", () => {
    const { p, pg, t } = fedFromBelow();
    updateElement(p, pg, t.id, { params: { primary: "bottom" } });
    const on = (name: string) => p.pages[0]!.segments.some((s) => (s.from[0] === t.id && s.from[1] === name) || (s.to[0] === t.id && s.to[1] === name));
    expect(["P1", "P2", "S1", "S2"].map(on)).toEqual([true, true, true, true]);
    expect(supplyFindings(p)).toEqual([]);
  });
});

import { localGeometry, textBounds } from "./symbols";
import { elementTexts } from "./tags";

describe("E368: a timer's time and code are a text of their own", () => {
  const timer = (label: string, labelWidth: number, labelAt?: [number, number]) => {
    const p = newProject("E368");
    const el = addElement(p, p.pages[0]!.id, "coil", [40, 40], { label, params: { type: "timer", mode: "on", time: "5s", code: "A", labelWidth } });
    if (labelAt) el.labelAt = labelAt;
    const texts = localGeometry(el, elementTexts(el, p)).prims.filter((x): x is Extract<typeof x, { t: "text" }> => x.t === "text");
    return { el, texts, fn: texts.find((t) => t.text.includes("5s"))!, label: texts.filter((t) => t.role === "label") };
  };
  const over = (a: ReturnType<typeof textBounds>, b: ReturnType<typeof textBounds>) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

  test("under a label of one, two and three lines, never drawn over it", () => {
    for (const [label, lines] of [["ENABLE", 1], ["POS1 ESTABLISHED", 2], ["POS1 ESTABLISHED AND HELD", 3]] as const) {
      const { fn, label: ls } = timer(label, 6);
      expect(ls.length).toBe(lines);
      for (const l of ls) expect(over(textBounds(fn), textBounds(l))).toBe(false);
      expect(fn.at[1]).toBeGreaterThan(Math.max(...ls.map((l) => l.at[1])));
    }
  });

  test("its own text, moved by itself (ratingAt); with the label moved and it not, it keeps under the label", () => {
    const { fn } = timer("ENABLE", 0);
    expect(fn.rating).toBe(true);
    const moved = timer("ENABLE", 0, [0, 6]);
    expect(moved.fn.at[1] - fn.at[1]).toBeCloseTo(6);
  });
});
