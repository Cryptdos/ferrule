/** v0.8.x9 step 7c: in Simulate, a door device works its schematic part (E223). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { doorDevicePart } from "./ga";
import { compile } from "./sim";

const canvas = readFileSync(new URL("../web/components/Canvas.svelte", import.meta.url), "utf8");

describe("E223: a door device is a click on its part", () => {
  const { project: p, sheets } = buildKs01(null);
  const circuit = compile(p);
  const inputs = new Map(circuit.inputs.map((i) => [i.el, i.kind]));
  const parts = (sheets.doorFront.gaItems ?? []).flatMap((it) => {
    const dp = doorDevicePart(p, it);
    return dp ? [dp] : [];
  });
  const of = (label: string) => parts.find((d) => d.el.label === label)!;
  test("on KS-01's door, the push button, the emergency stop, the selectors and the isolator's handle are Simulate's inputs", () => {
    expect(inputs.get(of("LAMP TEST").el.id)).toBe("press");
    expect(inputs.get(of("MODE").el.id)).toBe("select");
    expect(inputs.has(of("EMERGENCY STOP").el.id)).toBe(true);
    expect(inputs.has(of("INHIBIT").el.id)).toBe(true);
    expect(of("DOOR ISOLATOR").kind).toBe("handle");
    expect(inputs.get(of("DOOR ISOLATOR").el.id)).toBe("toggle");
  });
  test("a lamp isn't clicked: it lights as its part does", () => {
    expect(inputs.has(of("RUNNING").el.id)).toBe(false);
    expect(canvas).toContain('dp.kind !== "lamp" && sim!.isInput(dp.el.id)');
  });
  test("the click goes to the part on the door, not through a frame on a sheet (v0.9 E205), and the hint box reads it", () => {
    expect(canvas).toContain("const there = sim ? doorPartAt(pt) : null;");
    expect(canvas).toContain("const hit = hitElement(at) ?? doorPartAt(at);");
    expect(canvas).toMatch(/if \(pg\.ga!\.view === "door-front"\) for \(const it of pg\.gaItems/);
    expect(canvas).not.toMatch(/for \(const v of frameViews\) if \(v\.page\.ga\?\.view === "door-front"\)/);
  });
  test("outlined in orange over the door, so a plate doesn't hide it", () => {
    const over = canvas.slice(canvas.indexOf("{#snippet over()}"));
    expect(over).toContain('class="sim-input door"');
  });
});
