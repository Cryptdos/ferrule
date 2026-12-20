import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildKs01 } from "../bench/ks01";
import { deviceRows, deviceSuits, whyNot } from "./devicerows";
import { suitsKind } from "./devices";
import { addProjectDevice, setDevices } from "./ops";

const ks = buildKs01(null);
const p = ks.project;
const rows = deviceRows(p);

describe("v0.9 E49, E32: a part is offered only devices of its kind", () => {
  test("a device suiting Anything isn't offered to a module, a terminal or network equipment", () => {
    const any = { kind: "" };
    for (const k of ["module", "terminal", "fuseTerminal", "netEquipment", "plant", "relay"]) expect(suitsKind(any, k)).toBe(false);
    const mod = rows.find((r) => r.group === "controller")!;
    expect(deviceSuits(any, mod)).toBe(false);
    const strip = rows.find((r) => r.group === "strips")!;
    expect(deviceSuits(any, strip)).toBe(false);
    expect(whyNot(p, [mod], any)).toMatch(/suits Anything/);
  });

  test("each Device list uses the one rule (no list keeps its own `|| !d.kind`)", () => {
    // Draft's *Device* box and Design's *Device* step read theirs from one place (v0.9 E225).
    for (const f of ["newdevice", "NetworkView", "StripWindow"]) {
      const src = readFileSync(join(import.meta.dir, f === "newdevice" ? "../web/newdevice.ts" : `../web/components/${f}.svelte`), "utf8");
      expect(src).not.toContain("|| !d.kind");
      // A strip's terminals ask the rule's own words, which use it (v0.9 E178).
      expect(src).toContain(f === "StripWindow" ? "terminalDeviceProblem(" : "suitsKind(");
    }
  });

  test("KS-01's filter fan and energy meter suit a plant, and its plants are still offered them", () => {
    const fan = p.devices!.find((d) => d.name === "Filter fan 120 mm")!;
    const meter = p.devices!.find((d) => d.name.startsWith("Energy meter"))!;
    expect([fan.kind, meter.kind]).toEqual(["plant", "plant"]);
    const plant = rows.find((r) => r.group === "plant")!;
    expect(deviceSuits(fan, plant)).toBe(true);
    expect(deviceSuits(meter, plant)).toBe(true);
    // Never a module's or a terminal's.
    expect(deviceSuits(fan, rows.find((r) => r.group === "controller")!)).toBe(false);
    expect(deviceSuits(meter, rows.find((r) => r.group === "strips")!)).toBe(false);
  });

  test("the op refuses a device suiting Anything for a part with a kind", () => {
    const q = buildKs01(null).project;
    const any = addProjectDevice(q, { maker: "", name: "Anything at all", part: "", kind: "", w: 50, h: 50, d: 50 });
    const mod = deviceRows(q).find((r) => r.group === "controller")!;
    expect(() => setDevices(q, [mod.key], any.id)).toThrow(/doesn't suit/);
  });
});
