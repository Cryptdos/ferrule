/** v0.8.x6 step 4 (E123): a supply's voltage picked from a list or typed; three phase reads 230 V to neutral, not 231. */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { SUPPLY_SYSTEMS, toNeutral, VOLTAGES_OFFERED } from "./model";
import { voltageAcross } from "./supplies";

await AvoidLib.load();

describe("E123: a three-phase supply's voltage to neutral, worked out in one place", () => {
  test("the nominal one: 400 gives 230, 415 gives 240, 380 gives 220; any other its voltage over √3, to the volt", () => {
    expect(toNeutral(400)).toBe(230);
    expect(toNeutral(415)).toBe(240);
    expect(toNeutral(380)).toBe(220);
    expect(toNeutral(690)).toBe(398);
    expect(toNeutral(208)).toBe(120);
  });
  test("Check reads it: line to neutral 230 on 400, 400 between lines", () => {
    expect(voltageAcross({ voltage: 400, system: "3ph-n" }, "l1", "neutral")).toBe(230);
    expect(voltageAcross({ voltage: 400, system: "3ph-n" }, "l1", "l2")).toBe(400);
  });
  test("a 400 V lamp between L1 and N on KS-01's three-phase supply: fed from Three phase, 230 V AC", () => {
    const k = buildKs01(AvoidLib.getInstance());
    const p = k.project;
    const dev = p.devices!.find((d) => d.id === k.parts.phaseLamp1!.device)!;
    dev.takes = { v: 400, kind: "ac" };
    const msg = checkProject(p).find((f) => f.ids.includes(k.parts.phaseLamp1!.id))?.message;
    expect(msg).toMatch(/takes 400 V AC; it's fed from Three phase, 230 V AC$/);
  });
});

describe("E123: Voltage offers the usual ones, and takes any number typed", () => {
  test("single phase 230 and 110; three phase 400; DC and AC control 24, 12, 48 and 110", () => {
    expect(VOLTAGES_OFFERED["1ph"]).toEqual([230, 110]);
    expect(VOLTAGES_OFFERED["3ph"]).toEqual([400]);
    expect(VOLTAGES_OFFERED["3ph-n"]).toEqual([400]);
    for (const s of ["dc", "dc-split", "ac-control"] as const) expect(VOLTAGES_OFFERED[s]).toEqual([24, 12, 48, 110]);
    for (const s of SUPPLY_SYSTEMS) expect(VOLTAGES_OFFERED[s.value].length).toBeGreaterThan(0);
  });
});
