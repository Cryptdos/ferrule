/** v0.8.x9 step 1, first PR: a fused or switched terminal starts a new number (E219); a loop into an input numbered from its switch (E221). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { buildCp01 } from "../bench/cp01";
import { partedTerminals, refreshConductors } from "./conductors";
import { feeds } from "./feed";
import type { Element, Project } from "./model";
import { renumber } from "./renumber";
import { isOpenableTerminal } from "./sim";

const all = (p: Project) => p.pages.flatMap((pg) => pg.elements);
const byTag = (p: Project, tag: string) => all(p).find((e) => e.tag === tag)!;
const on = (p: Project, el: Element, t: string) => p.conductors.find((c) => c.terminals.some(([i, x]) => i === el.id && x === t))!;

describe("E221: a volt-free loop into an input is numbered from its switch", () => {
  const { project: p } = buildKs01(null);
  const sel = byTag(p, "S6-34");
  test("the wire out of INHIBIT has a feed, INHIBIT's terminal 14, though no current flows back from the input", () => {
    const c = on(p, sel, "14");
    const f = feeds(p).get(c.id);
    expect(f?.el.id).toBe(sel.id);
    expect(f?.terminal).toBe("14");
  });
  test("it reads 6-34 on sheet 6, and on its link end's partner on sheet 5", () => {
    const c = on(p, sel, "14");
    expect(c.number).toBe("6-34");
    const links = c.terminals.map(([i]) => all(p).find((e) => e.id === i)!).filter((e) => e.symbol === "link");
    expect(links.length).toBe(2);
  });
  test("the wire before it, on terminal 6-32, keeps the terminal's number", () => {
    expect(on(p, sel, "13").number).toBe("6-32");
  });
  test("a wire with truly no feed keeps today's rule: nothing on a supply behind it, no feed", () => {
    // The earth block's wire on sheet 6 hangs off no supply's phase.
    const fed = feeds(p);
    const x = byTag(p, "E6-11"); // the earth block, E from v0.9 E288
    const c = p.conductors.find((k) => k.terminals.some(([i]) => i === x.id));
    if (c) expect(fed.get(c.id)).toBeUndefined();
  });
});

describe("E219: a fused or switched terminal on a supply starts a new number", () => {
  test("KS-01 sheet 1: 3 into 1-68, 1-68 out to FUSED", () => {
    const { project: p } = buildKs01(null);
    const t = byTag(p, "1-68");
    expect(isOpenableTerminal(t)).toBe(true);
    expect(partedTerminals(p).has(t.id)).toBe(true);
    expect(on(p, t, "1").number).toBe("3");
    expect(on(p, t, "2").number).toBe("1-68");
    expect(on(p, t, "1").id).not.toBe(on(p, t, "2").id);
  });
  test("a plain terminal is transparent: made plain, the two sides are one wire carrying 3 again", () => {
    const { project: p } = buildKs01(null);
    const t = byTag(p, "1-68");
    t.params.function = "plain";
    refreshConductors(p);
    renumber(p);
    expect(on(p, t, "1").id).toBe(on(p, t, "2").id);
    expect(on(p, t, "2").number).toBe("3");
  });
  test("a switched (disconnect) terminal parts the same way", () => {
    const { project: p } = buildKs01(null);
    const t = byTag(p, "1-68");
    t.params.function = "disconnect";
    refreshConductors(p);
    renumber(p);
    expect(on(p, t, "1").number).toBe("3");
    expect(on(p, t, "2").number).toBe("1-68");
  });
  test("with a supply on neither side, the terminal is one wire with its own number, as before (CP-01's disconnect terminals)", () => {
    const { project: p } = buildCp01(null);
    const t = byTag(p, "12-21");
    expect(isOpenableTerminal(t)).toBe(true);
    expect(partedTerminals(p).has(t.id)).toBe(false);
    expect(on(p, t, "1").id).toBe(on(p, t, "2").id);
    expect(on(p, t, "1").number).toBe("12-21");
  });
  test("CP-01's fused terminals off its 24 V rail: 3 on the rail's side, the terminal's number past it", () => {
    const { project: p } = buildCp01(null);
    // The UI-16's fused terminal is on sheet 32 since v0.8 E344 (the meters' sheet after the modules).
    for (const tag of ["10-6", "10-30", "10-54", "32-33"]) {
      const t = byTag(p, tag);
      expect(partedTerminals(p).has(t.id)).toBe(true);
      const sides = [on(p, t, "1").number, on(p, t, "2").number].sort();
      expect(sides).toEqual([tag, "3"].sort());
    }
  });
});
