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
  test("a point set up has none left; a new one has its IO type and What kind (v0.9 E319, were Group and Form)", () => {
    const speed = sf.points!.find((q) => q.name === "Speed")!;
    expect(stepsLeft(p, sf, speed)).toEqual({ left: 0, of: 6, names: [] });
    const pt = addDesignPoint(p, sf.id);
    expect(stepsLeft(p, sf, pt)).toEqual({ left: 2, of: 2, names: ["IO type", "What kind"] });
  });
  test("an analogue output's Signal and Sensor, and its Channel, count till they're set", () => {
    const pt = addDesignPoint(p, sf.id);
    updateDesignPoint(p, sf.id, pt.name, { form: "analogue-out" });
    const q = sf.points!.find((x) => x.name === pt.name)!;
    const s = stepsLeft(p, sf, q);
    // IO type, What kind, Signal, Goes to, Channel, Terminals, In Simulate (v0.9 E319: its sensor's kind only where its
    // signal leaves two): What kind, Signal, Channel and Terminals still to set.
    expect(s.of).toBe(7);
    expect(s.names).toEqual(["What kind", "Signal", "Channel", "Terminals"]);
    updateDesignPoint(p, sf.id, pt.name, { goesTo: "panel" });
    expect(stepsLeft(p, sf, sf.points!.find((x) => x.name === pt.name)!).of).toBe(6);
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

describe("E346: the fly-out and the row", () => {
  test("IO type → What kind → Signal → Powered → Goes to → Channel → Terminals → In Simulate, as chips and cards (v0.9 E319)", () => {
    const s = src("PointSetUp.svelte");
    const order = ['key: "io"', 'key: "kind"', 'key: "signal"', 'key: "sensor"', 'key: "goes"', 'key: "channel"', 'key: "terms"', 'key: "sim"'].map((k) => s.indexOf(k));
    expect(order.every((x, i) => x > 0 && (i === 0 || x > order[i - 1]!))).toBe(true);
    // One drop-down since v0.9 E61: the signal, a list grouped by family.
    expect(s.slice(s.indexOf("</script>")).match(/<select/g)).toHaveLength(1);
    expect(s).toContain('<select class="sigs" aria-label="Signal"');
    // A resistance sets Passive by itself; a form of another type lets its channel go.
    // The op sets the one kind left since v0.9 E61 (a resistance Passive), not the fly-out.
    expect(s).toContain("updateDesignPoint(p, id, name, { signal: s });");
    expect(s).toContain("if (point.channel && pointType(f) !== was) allocate(p, id, name, null);");
    expect(s).toContain("{refused.length} free that don't take it");
  });
  test("roles as chips, no drop-down", () => {
    const t = src("PointTerminals.svelte");
    expect(t).toContain('<div class="pinrole chips" role="group"');
    expect(t).not.toContain('<select value={point.roles?.[x] ?? ""}');
  });
  test("three tabs at its head, each with its dot; three buttons on its row, the open one outlined", () => {
    const f = src("PointFly.svelte");
    for (const t of [">Set up{#if mark}", ">Expectations {@render dotOf(exp)}", ">Interlocks {@render dotOf(il)}"]) expect(f).toContain(t);
    const table = src("DesignTable.svelte");
    expect(table).toContain('class:open={pointPicked && editor.pointTab === "setup"}');
    expect(table).toContain('class:open={pointPicked && editor.pointTab === "expectations"}');
    expect(table).toContain('class:open={pointPicked && editor.pointTab === "interlocks"}');
    expect(table).toContain('{:else}<span class="ib blank"></span>{/if}');
  });
  test("the same fly-out in Controller for a plant's point from Unallocated", () => {
    expect(src("ControllerView.svelte")).toContain("<PointFly {editor} plant={picked.plant} point={picked.point}");
    expect(src("PlantPage.svelte")).toContain("<PointFly {editor} {plant} {point} onclose={closePoint} />");
  });
});
