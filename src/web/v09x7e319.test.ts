/** v0.9 E319: Design's pattern as a rule (R54), and a point's IO type in place of its Group and Form. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { IO_TYPES } from "../core/iotype";

const rules = readFileSync(new URL("../../docs/rules.md", import.meta.url), "utf8");

describe("E319: R54, Design's pattern", () => {
  test("in rules.md under G, P1 to P24 (P24 since v0.9 E469); those of the fly-out and its steps struck, not lost (v0.9 E705)", () => {
    const at = rules.indexOf("**R54. Design follows its pattern, P1 to P24**");
    expect(at).toBeGreaterThan(rules.indexOf("## G. The interface"));
    expect(at).toBeLessThan(rules.indexOf("## H. Files"));
    const gone = [9, 14, 15];
    for (let i = 1; i <= 24; i++) expect([i, rules.includes(`  - **P${i}.**`), rules.includes(`  - ~~**P${i}.**`) || !gone.includes(i)]).toEqual([i, !gone.includes(i), true]);
  });
});

describe("E319: a point's IO type", () => {
  test("the trade's code and name, a plain line under it", () => {
    expect(IO_TYPES.map((t) => [t.value, t.label, t.plain])).toEqual([
      ["AI", "Analogue input", "gives the controller a measurement"],
      ["DI", "Digital input", "tells the controller on or off"],
      ["DO", "Digital output", "the controller switches it"],
      ["AO", "Analogue output", "the controller drives it"],
      ["PWR", "Power", "power into or out of the plant"],
      ["COMMS", "Comms", "RS-485, Modbus, BACnet and the like"],
    ]);
  });
});
