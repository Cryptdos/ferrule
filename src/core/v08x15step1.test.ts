import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
// KS-01 without its network concept (v0.9 E661 to E677): the diagram as drawn before the Draft (v0.9 E666), its cases.
import { networkData } from "./network";
import { NET_SHEET_H, networkDiagram } from "./networkdraw";
import type { Prim } from "./symbols";
import { faults } from "./netfaults.testkit";

/** Where a text is drawn on the diagram. */
const at = (prims: Prim[], t: string) => (prims.find((p) => p.t === "text" && p.text === t) as Extract<Prim, { t: "text" }>).at;

describe("E332: a switch is a layer", () => {
  test("KS-01: ETH A to the switch; what's through it a row under it; the M-Bus under the gateway", () => {
    const { project } = buildKs01(null, { concept: false });
    const r = networkDiagram(networkData(project), 146, { height: NET_SHEET_H });
    const [sw, dsp, gw] = [at(r.prims, "U18-33"), at(r.prims, "P18-55"), at(r.prims, "U18-60")];
    // The display and the gateway are on one row, under the switch's.
    expect(Math.abs(dsp[1] - gw[1])).toBeLessThan(0.01);
    expect(dsp[1]).toBeGreaterThan(sw[1] + 4);
    // The M-Bus is under the gateway's row; nothing crosses.
    const mbus = r.prims.find((p) => p.t === "text" && p.text.includes("M-Bus") && p.at[1] > gw[1]);
    expect(mbus).toBeDefined();
    expect(faults(r.prims)).toEqual([]);
  });

  test("a switch through a switch is a layer further down, its devices under it; nothing crosses", () => {
    const { project } = buildKs01(null, { concept: false });
    const d = networkData(project);
    const run = d.lans.find((n) => (n.switches ?? []).length)!;
    // A second switch through the first, a device moved through it.
    const first = run.switches![0]!;
    run.switches!.push({ tag: "U18-90", description: "Edge switch", via: 0 });
    const k = run.devices.findIndex((_t, i) => (run.via?.[i] ?? -1) === 0);
    run.via![k] = 1;
    const r = networkDiagram(d, 146, { height: NET_SHEET_H });
    const [a, b, dev] = [at(r.prims, first.tag), at(r.prims, "U18-90"), at(r.prims, run.devices[k]!)];
    expect(b[1]).toBeGreaterThan(a[1] + 4);
    expect(dev[1]).toBeGreaterThan(b[1] + 4);
    expect(faults(r.prims)).toEqual([]);
  });
});
