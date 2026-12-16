import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "../core/checks";
import { channelFlags, plantFlags, setUpFlag, shortWords } from "./checkdots";

const steps = readFileSync(join(import.meta.dir, "components/Steps.svelte"), "utf8");
const ks = buildKs01(null);
const p = ks.project;
const findings = checkProject(p);
const sensor = p.plant.find((x) => x.description === "Active sensor, unpowered")!;
const ch = sensor.points!.find((q) => q.name === "Value")!.channel!;

describe("v0.9 E65: a step's header folds it", () => {
  test("the open step's header is a button that folds every step; a folded one's line opens it", () => {
    expect(steps).toContain('<button class="shead" onclick={() => (open = NONE)}');
    expect(steps).toContain("if (open === NONE) return;");
    expect(steps).toContain('<button class="line" onclick={() => (open = s.key)}');
  });
});

describe("v0.9 E63: a warning leaves a trail down to where it is (KS-01's unpowered active sensor)", () => {
  test("the step's line carries the warning's words, shortened to its reason", () => {
    const f = findings.find((x) => x.design?.plant === sensor.id && /active 0–10 V sensor/.test(x.message))!;
    expect(shortWords(f.message)).toBe("its plant's Power isn't powered, and powers it");
    expect(shortWords("a".repeat(30) + " " + "b".repeat(40))).toMatch(/…$/);
    expect(steps).toContain('{#if s.flag}<span class="fwords {s.flag.level}"');
  });
  test("its point's Set up is marked (one mark with its count since v0.9 E68)", () => {
    expect(setUpFlag(findings, sensor.id, "Value")?.level).toBe("warning");
    expect(readFileSync(join(import.meta.dir, "components/DesignTable.svelte"), "utf8")).toContain('{#if mk}<span class="d {mk.level}">{mk.text}</span>{/if}');
  });
  test("its plant's row, its channel's row and its module's row in Controller are marked", () => {
    const flags = plantFlags(p, findings);
    expect(flags.get(sensor.id)?.level).toBe("warning");
    expect(flags.get(ch.module)?.n).toBeGreaterThan(0);
    expect(channelFlags(p, findings).get(`${ch.module}:${ch.point}`)?.said).toMatch(/isn't powered/);
  });
});
