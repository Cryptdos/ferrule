/** v0.8.x16 step 22: E346, a point's set-up a drill-down in its fly-out, and three buttons on its row. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { checkProject } from "../core/checks";
import { addDesignPoint, updateDesignPoint } from "../core/design";
import { expectationDot, interlockDot, interlocksApply, stepsLeft } from "./pointstatus";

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
    // IO type, Signal, Channel, Terminals, In Simulate: how it's powered only where its signal leaves two (v0.9 E319),
    // where it goes only of a digital one: an analogue one always goes straight to its channel (v0.9 E797).
    expect(s.of).toBe(5);
    expect(s.names).toEqual(["Signal", "Channel", "Terminals"]);
    updateDesignPoint(p, sf.id, pt.name, { form: "contact" });
    const names = () => stepsLeft(p, sf, sf.points!.find((x) => x.name === pt.name)!).names;
    expect(names()).toContain("Channel");
    updateDesignPoint(p, sf.id, pt.name, { goesTo: "panel" });
    expect(names()).not.toContain("Channel");
  });
});

describe("E346: the Expectations and Interlocks dots", () => {
  test("a count, blue; red on an error, amber on a warning; Interlocks none on Comms and Through", () => {
    const { project: p } = buildCp01(null);
    const findings = checkProject(p);
    const sf = p.plant.find((x) => x.tag === "AHU-01-SF")!;
    const enable = sf.points!.find((q) => q.name === "Enable")!;
    const d = expectationDot(p, sf, enable, findings);
    expect(d.n).toBeGreaterThan(0);
    expect(["count", "warning", "error"]).toContain(d.level);
    // An expectation's finding colours its dot.
    const ex = p.expectations.find((x) => !x.interlock && x.point === `plant:${sf.id}:Enable`)!;
    const warned = expectationDot(p, sf, enable, [{ level: "warning", message: "on no sheet", ids: [], expectation: ex.id }]);
    expect(warned.level).toBe("warning");
    const erred = expectationDot(p, sf, enable, [{ level: "error", message: "isn't on the drawing", ids: [], expectation: ex.id }]);
    expect(erred.level).toBe("error");
    expect(interlockDot(p, sf, enable, []).level).toMatch(/count|none/);
    const modbus = sf.points!.find((q) => q.form === "comms");
    if (modbus) expect(interlocksApply(modbus)).toBe(false);
  });
});

describe("E346: a point's panel", () => {
  test("roles as chips, no drop-down", () => {
    const t = src("PointTerminals.svelte");
    expect(t).toContain('<div class="pinrole chips" role="group"');
    expect(t).not.toContain('<select value={point.roles?.[x] ?? ""}');
  });
  test("its tabs at its panel's head, each with its dot (v0.9 E705; a fly-out's before)", () => {
    const f = src("RowPanel.svelte");
    for (const t of [">Expectations {@render dotOf(exp)}</button>", ">Interlocks {@render dotOf(il)}</button>"]) expect(f).toContain(t);
  });
});
