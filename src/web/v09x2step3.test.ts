import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "../core/checks";
import { channelFlags, markOf } from "./checkdots";
import { channelMark } from "./pointstatus";

describe("v0.9 E68: one mark, the steps left and Check's finding together", () => {
  test("steps left alone: their count, amber; a finding alone: a !, in Check's colour", () => {
    expect(markOf(3, ["3 still to set", "Signal", "Sensor", "Channel"])).toEqual({ text: "3", level: "warning", said: "3 still to set\nSignal\nSensor\nChannel" });
    expect(markOf(0, [], { level: "warning", said: "its plant's Power isn't powered" })).toEqual({ text: "!", level: "warning", said: "Check: its plant's Power isn't powered" });
    expect(markOf(0, [], { level: "error", said: "no channel" })?.level).toBe("error");
  });
  test("both: the count, in Check's colour (red for an error), its hover saying both; neither: no mark", () => {
    expect(markOf(2, ["2 still to set", "Signal", "Channel"], { level: "error", said: "no channel" })).toEqual({ text: "2", level: "error", said: "2 still to set\nSignal\nChannel\nCheck: no channel" });
    expect(markOf(0, [])).toBeUndefined();
  });
  test("KS-01's unpowered active sensor: one mark on Value's channel, from its warning", () => {
    const p = buildKs01(null).project;
    const sensor = p.plant.find((x) => x.description === "Active sensor, unpowered")!;
    const pt = (sensor.points ?? []).find((q) => q.name === "Value")!;
    const mk = channelMark(p, { plant: sensor, point: pt }, channelFlags(p, checkProject(p)).get(`${pt.channel!.module}:${pt.channel!.point}`));
    expect(mk?.level).toBe("warning");
    expect(mk?.said).toContain("Check: ");
  });
});
