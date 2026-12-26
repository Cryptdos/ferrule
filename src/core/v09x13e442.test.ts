import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { FERRULE_LETTERS, partLetters } from "./designations";
import { requireSymbol } from "./symbols";
import { displayTag } from "./tags";

// v0.9 E442 (ruled 25 Dec 2026, 15:37, as suggested): T for timers (R1-12 a relay, T1-12 a timer), read at a glance (R53),
// turning round E288's letter for a timer; Renumber gives T to each timer's coil and its contacts follow.
describe("v0.9 E442: a timer's letter is T", () => {
  test("Ferrule's one set of letters: T a timer, R a relay; the coil's Type says so", () => {
    expect(FERRULE_LETTERS.timer).toBe("T");
    expect(FERRULE_LETTERS.relay).toBe("R");
    expect(partLetters("timer", { symbol: "coil", params: { type: "timer" } })).toBe("T");
    expect(requireSymbol("coil").params.find((p) => p.key === "type")!.options!.find((o) => o.value === "timer")!.label).toBe("Timer (T)");
  });
  test("KS-01's timers read T, their contacts with them; the letters document says T", () => {
    const { project } = buildKs01(null);
    const timers = project.pages.flatMap((pg) => pg.elements.filter((e) => e.symbol === "coil" && e.params.type === "timer"));
    expect(timers.length).toBeGreaterThan(0);
    for (const t of timers) expect(displayTag(t, project)).toMatch(/^T/);
    expect(readFileSync(new URL("../../docs/designations.md", import.meta.url), "utf8")).toContain("| Timer relay (a coil and its contacts) | **T** |");
  });
});
