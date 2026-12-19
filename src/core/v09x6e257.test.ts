/** v0.9 E257: a drive's motor cable is in the band of what it gives, or of what feeds it. */
import { describe, expect, test } from "bun:test";
import { newProject, type PinRole } from "./model";
import { addElement, addPlant, addProjectDevice, addSupply, conductorsOf, connect, placePlantView } from "./ops";
import { cableSchedule } from "./schedules";
import { motorPlant } from "./testing";

/** The review's drive: 400 V in, its motor on U V W, an enable and a 0–10 V speed, each core through a terminal but the motor's. */
function drive(gives?: { v: number; ac: boolean }, volts = 400) {
  const p = newProject("x");
  const pg = p.pages[0]!.id;
  const s = addSupply(p, { name: "Mains", voltage: volts, system: "3ph-n" });
  const inc = addElement(p, pg, "supply", [10, 4], { params: { supply: s.id } });
  const rails = conductorsOf(p, s.id).map((d, i) => addElement(p, pg, "rail", [4, 10 + i * 3], { params: { dist: d.id, length: 80 } }));
  (["L1", "L2", "L3", "N"] as const).forEach((t, i) => connect(p, pg, [inc.id, t], [rails[i]!.id, String(6 + i * 3)]));
  const roles = (o: Record<string, PinRole>) => o;
  const it = addPlant(p, "", "Supply fan drive", ["L1", "L2", "L3", "PE", "U", "V", "W", "EN", "COM", "AI", "GND"], {
    prefix: "T",
    points: [
      { name: "Mains", form: "supply-in", pins: ["L1", "L2", "L3", "PE"], roles: roles({ L1: "line", L2: "line", L3: "line", PE: "earth" }) },
      { name: "Motor", form: "supply-out", pins: ["U", "V", "W"], roles: roles({ U: "line", V: "line", W: "line" }) },
      { name: "Enable", form: "dry-in", pins: ["EN", "COM"], roles: roles({ EN: "input", COM: "common" }) },
      { name: "Speed", form: "analogue-in", pins: ["AI", "GND"], roles: roles({ AI: "signal", GND: "return" }) },
    ],
  });
  if (gives) it.device = addProjectDevice(p, { name: "Drive", maker: "", part: "", kind: "plant", w: 1, h: 1, d: 1, gives }).id;
  const v = placePlantView(p, pg, it.id, [20, 60]);
  const via = (t: string, to?: [string, string]) => {
    const x = addElement(p, pg, "terminal", [20 + 3 * "L1 L2 L3 PE U V W EN COM AI GND".split(" ").indexOf(t), 40], { params: t === "PE" ? { function: "earth" } : {} });
    connect(p, pg, [x.id, "2"], [v.id, t]);
    if (to) connect(p, pg, to, [x.id, "1"]);
  };
  ["L1", "L2", "L3"].forEach((t, i) => via(t, [rails[i]!.id, String(20 + i * 3)]));
  ["PE", "EN", "COM", "AI", "GND"].forEach((t) => via(t));
  const m = motorPlant(p, pg, [70, 60], { description: "Supply fan" });
  ["U", "V", "W"].forEach((t) => connect(p, pg, [v.id, t], [m.view.id, t]));
  return cableSchedule(p).map((c) => `${c.description}: ${c.cable.replace(/, to .*/, ", to the other")}, ${c.cores.length}`);
}

describe("v0.9 E257: a drive's motor cable isn't extra-low voltage", () => {
  test("its device says nothing: its output is in its power input's band, so its motor's cable is low voltage, and its own", () => {
    expect(drive()).toEqual(["Supply fan: Low voltage, to the other, 3", "Supply fan drive: Low voltage, 4", "Supply fan drive: Extra-low voltage, 4"]);
  });
  test("its device says what it gives: that", () => {
    expect(drive({ v: 400, ac: true })[0]).toBe("Supply fan: Low voltage, to the other, 3");
    expect(drive({ v: 24, ac: true })[0]).toBe("Supply fan: Extra-low voltage, to the other, 3");
  });
  test("fed at an extra-low voltage, so is what it gives", () => {
    expect(drive(undefined, 48)[0]).toBe("Supply fan: Extra-low voltage, to the other, 3");
  });
});
