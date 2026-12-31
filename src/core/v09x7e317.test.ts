/** v0.9 E317: Spare IO wanted, on the controller's page. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject } from "./model";
import { addController, addModule, updateController } from "./controllers";
import { addDesignPoint, allocate, needsLine, spareShares } from "./design";
import { addPlant } from "./ops";
import { designChecks } from "./checks";
import { parseProject } from "./validate";

/** A controller with one 8-channel DI module and a plant with `n` volt-free points on it. */
function panel(n: number) {
  const p = newProject("t");
  const c = addController(p, "Outstation");
  const m = addModule(p, c.id, { type: "di", channels: 8 });
  const it = addPlant(p, "AHU-01", "Air handling unit");
  for (let i = 0; i < n; i++) {
    addDesignPoint(p, it.id, { name: `P${i + 1}`, form: "contact" });
    allocate(p, it.id, `P${i + 1}`, { module: m.id, point: m.points![i]!.name });
  }
  return { p, c };
}

describe("E317: Spare IO wanted", () => {
  test("empty to start; set on the controller, a whole percentage, 0 or empty asking for none", () => {
    const { p, c } = panel(2);
    expect(c.spareWanted).toBeUndefined();
    updateController(p, c.id, { spareWanted: 20 });
    expect(p.controllers![0]!.spareWanted).toBe(20);
    expect(() => updateController(p, c.id, { spareWanted: 95 })).toThrow("0 to 90 %");
    updateController(p, c.id, { spareWanted: null });
    expect(p.controllers![0]!.spareWanted).toBeUndefined();
  });
  test("each spare's share of what's there, below or not", () => {
    const { p, c } = panel(7);
    expect(needsLine(p).spare.DI).toBe(1);
    updateController(p, c.id, { spareWanted: 20 });
    expect(spareShares(p)).toEqual([{ type: "DI", spare: 1, have: 8, share: 13, below: true }]);
    updateController(p, c.id, { spareWanted: 10 });
    expect(spareShares(p)[0]!.below).toBe(false);
  });
  test("Check warns of a kind below it (CK-137), and says nothing with none asked", () => {
    const { p, c } = panel(7);
    expect(designChecks(p).some((f) => f.message.startsWith("Spare DI"))).toBe(false);
    updateController(p, c.id, { spareWanted: 20 });
    expect(designChecks(p).filter((f) => f.message.startsWith("Spare DI")).map((f) => [f.level, f.message])).toEqual([["warning", "Spare DI is 1 of 8, 13 %: below the 20 % of spare IO wanted"]]);
  });
  test("kept in the file", () => {
    const { p, c } = panel(1);
    updateController(p, c.id, { spareWanted: 15 });
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.controllers![0]!.spareWanted).toBe(15);
  });
  test("the setting on the controller's own lines and Suggest's (v0.9 E730, E731); the Needs line's shares, amber below", () => {
    for (const f of ["ModuleSetUp", "SuggestPanel"]) expect(readFileSync(new URL(`../web/components/${f}.svelte`, import.meta.url), "utf8")).toContain('label: "Spare IO wanted"');
    const needs = readFileSync(new URL("../web/components/NeedsLine.svelte", import.meta.url), "utf8");
    // Since v0.9 E359 the number carries the warning: amber below what's wanted (v0.9 E710), red where the points don't fit.
    expect(needs).toContain('<span class="num" class:low={low(t)} title={hint(t)}>{n.spare[t]}</span>');
    expect(needs).toContain(".num.short {");
  });
});
