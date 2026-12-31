import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "../core/checks";
import { channelFlags, plantFlags, setUpFlag, shortWords } from "./checkdots";

const ks = buildKs01(null);
const p = ks.project;
const findings = checkProject(p);
const sensor = p.plant.find((x) => x.description === "Active sensor, unpowered")!;
const ch = sensor.points!.find((q) => q.name === "Value")!.channel!;

describe("v0.9 E63: a warning leaves a trail down to where it is (KS-01's unpowered active sensor)", () => {
  test("a line carries the warning's words, shortened to its reason", () => {
    const f = findings.find((x) => x.design?.plant === sensor.id && /active voltage sensor/.test(x.message))!;
    expect(shortWords(f.message)).toBe("its plant's Power isn't powered, and powers it");
    expect(shortWords("a".repeat(30) + " " + "b".repeat(40))).toMatch(/…$/);
  });
  test("its point's Set up is marked (one mark with its count since v0.9 E68)", () => {
    expect(setUpFlag(findings, sensor.id, "Value")?.level).toBe("warning");
  });
  test("its plant's row, its channel's row and its module's row in Controller are marked", () => {
    const flags = plantFlags(p, findings);
    expect(flags.get(sensor.id)?.level).toBe("warning");
    expect(flags.get(ch.module)?.n).toBeGreaterThan(0);
    expect(channelFlags(p, findings).get(`${ch.module}:${ch.point}`)?.said).toMatch(/isn't powered/);
  });
});
