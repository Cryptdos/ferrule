/** v0.8.x8 step 9a: devices edited in the Devices window, over Simulate too (E160, E161, E164). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { compile } from "./sim";
import { noDrawLoads, supplyLoads } from "./supplyload";
import { updateProjectDevice } from "./ops";

describe("E164: the no draw set line opens Devices on the draws not set", () => {
  test("KS-01: its loads with no draw split into devices to type in and loads with no device", () => {
    const { project: p } = buildKs01(null);
    const loads = supplyLoads(p, compile(p)).loads;
    const none = loads.filter((l) => !l.drawn);
    const { devices, bare } = noDrawLoads(p, loads);
    expect(devices.length).toBeGreaterThan(0);
    expect(bare.length).toBeGreaterThan(0);
    // Each device once, a project device whose draw isn't set.
    expect(new Set(devices).size).toBe(devices.length);
    for (const id of devices) expect(p.devices!.find((d) => d.id === id)!.va ?? 0).toBe(0);
    expect(bare.length).toBeLessThan(none.length);
    // One typed: the count falls by the loads that use it.
    updateProjectDevice(p, devices[0]!, { va: 3 });
    const after = supplyLoads(p, compile(p)).loads.filter((l) => !l.drawn);
    expect(after.length).toBeLessThan(none.length);
    expect(noDrawLoads(p, supplyLoads(p, compile(p)).loads).devices).not.toContain(devices[0]);
  });
});
