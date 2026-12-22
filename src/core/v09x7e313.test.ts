/** v0.9 E313: resistance sensors, the curves controllers read, by name. */
import { describe, expect, test } from "bun:test";
import { everyCap } from "./devices";
import { signalsOffered } from "./design";
import { FORMAT_VERSION, READ_GROUPS, RESISTANCE_CURVES, isSignal, newProject, signalFamily } from "./model";
import { addPlant } from "./ops";
import { parseProject } from "./validate";

describe("E313: the curves", () => {
  test("RTDs and thermistors, by name, then Other resistance", () => {
    expect(RESISTANCE_CURVES.map((g) => [g.label, g.list])).toEqual([
      ["RTDs", ["PT100", "PT1000", "Ni1000", "Ni1000 TK5000"]],
      ["Thermistors", ["NTC 10k", "NTC 20k", "10K3A1", "10K4A1", "20K6A1", "2.2K3A1", "3K3A1", "30K6A1", "50K6A1", "100K6A1"]],
    ]);
    expect(READ_GROUPS[2]!.list).toEqual([...RESISTANCE_CURVES.flatMap((g) => g.list), "Other resistance"]);
    for (const s of ["10K3A1", "Ni1000 TK5000", "100K6A1"]) {
      expect(isSignal(s)).toBe(true);
      expect(signalFamily(s)).toBe("passive");
    }
  });

  test("offered to a plant's analogue output; a module device ticks them as it does any; kept in a file", () => {
    const p = newProject("t");
    const it = addPlant(p, "TT-1", "Room temperature", ["1", "2"], { points: [{ name: "Value", form: "analogue-out", pins: ["1", "2"] }] });
    expect(signalsOffered(p, it, it.points![0]!)).toContain("10K3A1");
    expect(everyCap().ai).toContain("10K3A1");
    it.points![0]!.signal = "10K3A1";
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.plant[0]!.points![0]!.signal).toBe("10K3A1");
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(119);
  });

  test("no maker's name or code among them (R45)", () => {
    const all = RESISTANCE_CURVES.flatMap((g) => g.list).join(" ");
    for (const code of ["SAT", "STA", "TAC", "SIE"]) expect(all.includes(code)).toBe(false);
  });
});
