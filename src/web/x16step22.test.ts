/** v0.8.x16 step 22: E346, what's still to set of a point, and its terminals' roles. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { addDesignPoint, updateDesignPoint } from "../core/design";
import { stepsLeft } from "./pointstatus";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("E346: the steps still to set", () => {
  const { project: p } = buildCp01(null);
  const sf = p.plant.find((x) => x.tag === "AHU-01-SF")!;
  test("a point set up has none left; a new one has its IO type and its Signal (v0.9 E319; *What kind* went into it with v0.9 E797)", () => {
    const speed = sf.points!.find((q) => q.name === "Speed")!;
    expect(stepsLeft(p, sf, speed)).toMatchObject({ left: 0, names: [] });
    const pt = addDesignPoint(p, sf.id);
    expect(stepsLeft(p, sf, pt)).toEqual({ left: 2, of: 2, names: ["IO type", "Signal"] });
  });
  test("an analogue output's Signal, its Channel and its Terminals count till they're set", () => {
    const pt = addDesignPoint(p, sf.id);
    updateDesignPoint(p, sf.id, pt.name, { form: "analogue-out" });
    const q = sf.points!.find((x) => x.name === pt.name)!;
    const s = stepsLeft(p, sf, q);
    // IO type, Signal, Channel, Terminals: how it's powered only where its signal leaves two (v0.9 E319),
    // and never where it goes: it's its channel to start.
    expect(s.of).toBe(4);
    expect(s.names).toEqual(["Signal", "Channel", "Terminals"]);
    updateDesignPoint(p, sf.id, pt.name, { form: "contact" });
    const names = () => stepsLeft(p, sf, sf.points!.find((x) => x.name === pt.name)!).names;
    expect(names()).toContain("Channel");
    updateDesignPoint(p, sf.id, pt.name, { goesTo: "panel" });
    expect(names()).not.toContain("Channel");
  });
});

describe("E346: a point's panel", () => {
  test("roles as chips, no drop-down", () => {
    const t = src("PointTerminals.svelte");
    expect(t).toContain('<div class="pinrole chips" role="group"');
    expect(t).not.toContain('<select value={point.roles?.[x] ?? ""}');
  });
});
