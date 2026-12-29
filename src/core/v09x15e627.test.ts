import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { updateDesignPoint } from "./design";
import { newProject } from "./model";
import { addPlant } from "./ops";
import { pointsSchedule } from "./schedules";

// v0.9 E627 (ruled 29 Dec 2026, 01:19, as drafted): a point's *Measures* joins its IO type's group and asks only what the
// steps before it haven't said. A named curve is a temperature sensor of that curve; what was typed over it stays.
const web = readFileSync(new URL("../web/components/PointSetUp.svelte", import.meta.url), "utf8");

function sensor() {
  const p = newProject("T");
  const it = addPlant(p, "TT", "Supply air temperature", ["1", "2"], { points: [{ name: "Value", form: "analogue-out", pins: ["1", "2"], roles: { "1": "signal", "2": "return" } }] });
  const q = () => it.points![0]!;
  const sig = (s: string) => updateDesignPoint(p, it.id, "Value", { signal: s });
  return { p, it, q, sig };
}

describe("v0.9 E627: Measures asks only what the IO type hasn't said", () => {
  test("fail first: a named curve is set Temperature, its type the curve, with nothing asked", () => {
    const { q, sig } = sensor();
    sig("10K3A1");
    expect([q().measures, q().sensorType]).toEqual(["Temperature", "10K3A1"]);
  });
  test("a curve changed changes what it filled, never what was typed", () => {
    const { p, it, q, sig } = sensor();
    sig("10K3A1");
    sig("PT1000");
    expect([q().measures, q().sensorType]).toEqual(["Temperature", "PT1000"]);
    // A part number typed over the curve's name stays.
    updateDesignPoint(p, it.id, "Value", { sensorType: "TS-100" });
    sig("NTC 10k");
    expect(q().sensorType).toBe("TS-100");
    // Its own measure typed stays too.
    updateDesignPoint(p, it.id, "Value", { measures: "Water temperature" });
    sig("PT100");
    expect(q().measures).toBe("Water temperature");
  });
  test("Other resistance, a voltage, a current or a potentiometer: nothing filled; a curve's filled type goes with it", () => {
    const { q, sig } = sensor();
    sig("10K3A1");
    sig("Other resistance");
    // What the curve filled as its type goes; what it measures may still be so, and is kept.
    expect(q().sensorType).toBeUndefined();
    expect(q().measures).toBe("Temperature");
    const b = sensor();
    b.sig("0–10 V");
    expect([b.q().measures, b.q().sensorType]).toEqual([undefined, undefined]);
  });
  test("the points schedule prints a named curve as its type, and Temperature, where nothing was typed", () => {
    const p = newProject("T");
    addPlant(p, "TT", "Temperature", ["1", "2"], { points: [{ name: "Value", form: "analogue-out", pins: ["1", "2"], signal: "10K3A1" }] });
    addPlant(p, "HT", "Humidity", ["1", "2"], { points: [{ name: "Value", form: "analogue-out", pins: ["1", "2"], signal: "0–10 V" }] });
    const rows = pointsSchedule(p).filter((r) => r.point === "Value");
    const row = (tag: string) => rows.find((r) => r.tag === tag)!;
    expect([row("TT").measures, row("TT").sensorType]).toEqual(["Temperature", "10K3A1"]);
    expect([row("HT").measures, row("HT").sensorType]).toEqual(["", ""]);
  });
  test("in the IO type's group, asked only where its signal hasn't said; folded with it", () => {
    expect(web).toContain("const asksMeasures = $derived(reading && !!point.signal && !named);");
    expect(web).toContain('...(asksMeasures\n      ? [{ key: "measures", label: "Measures"');
    // *AI · Resistance · 10K3A1 · Temperature*.
    expect(web).toContain('reading ? (point.measures ?? (named ? "Temperature" : "")) : ""].filter(Boolean).join(" · ")');
    // Other resistance asks its curve's code first.
    expect(web).toContain('<label class="field">Curve <input value={point.sensorType ?? ""} placeholder="its code, as its maker has it"');
  });
});
