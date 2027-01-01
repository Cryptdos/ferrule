/** v0.9 E916: the *Terminals* schedule says what's at the far end of a terminal's wires, in the Terminals window's words. */
import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { endName, panelSaid, terminalRows, terminalsDo } from "./schedules";

const cp01 = buildCp01(null).project;
const of = (p: Project, strip: string) => Object.fromEntries(terminalRows(p).filter((r) => r.row.strip === strip).map((r) => [r.row.terminal, [r.row.external, r.row.internal]]));

describe("v0.9 E916: a terminal's wires followed to the part at their far end", () => {
  test("CP-01's X2: through the link arrows to the controller, a screen's drain *Screen*", () => {
    expect(of(cp01, "X2")).toMatchObject({
      "12-27": ["Screen", "Earth"],
      "12-29": ["AHU-01-SF:D+ · Modbus", "A24-17:TX/RX+ (1)"],
      "12-30": ["AHU-01-SF:D- · Modbus", "A24-17:TX/RX- (2)"],
      "12-32": ["AHU-01-SF:0V · Modbus", "A24-17:RET (3)"],
      "16-24": ["AHU-01-TW:3 · Speed", "A24-57:VO (10) · AO4"],
      // Several on a side, each once; the supply its panel side's on by its line.
      "13-25": ["AHU-01-DMP-01:3 · Drive open", "R36-7/1:14, R10-22/1:14"],
      "13-22": ["AHU-01-DMP-01:2 · Power, AHU-01-DMP-01:S1 · Open", "24DC 3"],
    });
  });
  test("a supply once, after the parts: looped on to a neighbour, by its name alone where its wires are marked with it", () => {
    const ks = buildKs01(null).project;
    expect(of(ks, "X0")).toMatchObject({ "1-54": ["U1-51:3 · Alarm", "X0:1-51, 24V 3"], "10-11": ["P10-11:S", "UL"], "6-21": ["", "E6-11:8, Earth"] });
  });
  test("on every example, no link, tee or drain's point is an end; each side what the window says", () => {
    for (const p of [cp01, buildCp02(null).project, buildDb01(null).project, buildBms01(null).project, buildKs01(null).project]) {
      const does = terminalsDo(p);
      for (const { id, row } of terminalRows(p)) {
        expect(`${row.external}, ${row.internal}`).not.toMatch(/link:|\(junction\)|screen:/);
        expect([row.external, row.internal]).toEqual([does(id).field.join(", "), panelSaid(does(id))]);
      }
    }
  }, 200000);
  test("a screen's end is Screen wherever an end's named, whichever of its two points", () => {
    const screen = cp01.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "screen")!;
    expect([endName(cp01, screen, "E"), endName(cp01, screen, "E2")]).toEqual(["Screen", "Screen"]);
  });
});
