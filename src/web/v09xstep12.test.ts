import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "../core/checks";
import { channelFlags, plantFlags } from "./checkdots";

const ks = buildKs01(null);
const p = ks.project;
const findings = checkProject(p);
const sensor = p.plant.find((x) => x.description === "Active sensor, unpowered")!;
const ch = sensor.points!.find((q) => q.name === "Value")!.channel!;

describe("v0.9 E63: a warning leaves a trail down to where it is (KS-01's unpowered active sensor)", () => {
  test("its plant's row, its channel's row and its module's row in Controller are marked", () => {
    const flags = plantFlags(p, findings);
    expect(flags.get(sensor.id)?.level).toBe("warning");
    expect(flags.get(ch.module)?.n).toBeGreaterThan(0);
    expect(channelFlags(p, findings).get(`${ch.module}:${ch.point}`)?.said).toMatch(/isn't powered/);
  });
});
