import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "../core/checks";
import { setUpFlag, setUpMark } from "./checkdots";
import { stepsLeft } from "./pointstatus";

describe("v0.9 E68: one mark on a point's Set up", () => {
  test("steps left alone: their count, amber", () => {
    // A line a step since v0.9 E599.
    expect(setUpMark(["Signal", "Sensor", "Channel"])).toEqual({ text: "3", level: "warning", said: "3 still to set\nSignal\nSensor\nChannel" });
  });
  test("a finding alone: a !, in Check's colour", () => {
    expect(setUpMark([], { level: "warning", said: "its plant's Power isn't powered" })).toEqual({ text: "!", level: "warning", said: "Check: its plant's Power isn't powered" });
    expect(setUpMark([], { level: "error", said: "no channel" })?.level).toBe("error");
  });
  test("both: the count, in Check's colour (red for an error), its hover saying both", () => {
    expect(setUpMark(["Signal", "Channel"], { level: "error", said: "no channel" })).toEqual({ text: "2", level: "error", said: "2 still to set\nSignal\nChannel\nCheck: no channel" });
    expect(setUpMark(["Signal", "Channel"], { level: "warning", said: "x" })?.level).toBe("warning");
  });
  test("neither: no mark", () => {
    expect(setUpMark([])).toBeUndefined();
  });
  test("KS-01's unpowered active sensor: one mark on Value's Set up, from its warning", () => {
    const p = buildKs01(null).project;
    const findings = checkProject(p);
    const sensor = p.plant.find((x) => x.description === "Active sensor, unpowered")!;
    const pt = (sensor.points ?? []).find((q) => q.name === "Value")!;
    const mk = setUpMark(stepsLeft(p, sensor, pt).names, setUpFlag(findings, sensor.id, "Value"));
    expect(mk?.level).toBe("warning");
    expect(mk?.said).toContain("Check: ");
  });
});
