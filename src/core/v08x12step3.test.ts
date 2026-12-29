/** v0.8.x12 step 3: the network diagram read down (E294). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { buildCp01 } from "../bench/cp01";
import { newProject, type Network } from "./model";
import { addNetwork, backInPanel, networkData } from "./network";
import { networkDiagram, type NetworkData } from "./networkdraw";
import type { Prim } from "./symbols";
import { textWidth } from "./textwidth";

type Text = Extract<Prim, { t: "text" }>;
const texts = (prims: Prim[]) => prims.filter((x): x is Text => x.t === "text");
const at = (prims: Prim[], s: string) => texts(prims).find((x) => x.text === s)!.at;
const boxes = (prims: Prim[]) => prims.filter((x): x is Extract<Prim, { t: "line" }> => x.t === "line" && x.pts.length === 5);

function bus(n: number): NetworkData {
  const net: Network = { id: "b", name: "Bus 1", protocol: "Modbus RTU", kind: "bus" };
  const devices = Array.from({ length: n }, (_v, i) => `FCU-${String(i + 1).padStart(2, "0")}`);
  return { controller: { tag: "A1", description: "Controller" }, lans: [], buses: [{ net, devices, port: "COM A", descriptions: devices.map(() => "Fan coil unit") }], loose: [] };
}

describe("E294: read down", () => {
  test("the controller at the top left, each network a row to its right (v0.8 E325), its heading clear of every line and box", () => {
    const { project } = buildKs01(null);
    const { prims } = networkDiagram(networkData(project));
    const ctrl = at(prims, "A5-6");
    for (const h of texts(prims).filter((x) => / · \d+ devices?$/.test(x.text))) expect(h.at[0]).toBeGreaterThan(ctrl[0]);
    // A heading's line crosses no line drawn.
    for (const h of texts(prims).filter((x) => / · \d+ devices?$/.test(x.text))) {
      const y = h.at[1] - 0.8;
      const crossing = prims.filter((p) => p.t === "line" && p.pts.some((q, i) => i > 0 && Math.min(q[1], p.pts[i - 1]![1]) < y && Math.max(q[1], p.pts[i - 1]![1]) > y && q[0] > h.at[0] && q[0] < h.at[0] + textWidth(h.text, h.size)));
      expect(crossing).toEqual([]);
    }
  });
  test("each box its tag, description and address", () => {
    const { project } = buildCp01(null);
    const t = texts(networkDiagram(networkData(project)).prims).map((x) => x.text);
    // CP-01's meters are sets since v0.8 E336: its fans are its boxes with descriptions.
    expect(t).toContain("AHU-01-SF");
    expect(t).toContain("Supply air fan, EC");
  });
  test("a bus wraps onto rows and keeps to the sheet; past its rows, the rest counted", () => {
    const r = networkDiagram(bus(18), 146);
    expect(r.w).toBeLessThanOrEqual(146);
    expect(r.h).toBeLessThanOrEqual(90);
    const ys = new Set(texts(r.prims).filter((x) => /^FCU-/.test(x.text)).map((x) => Math.round(x.at[1])));
    expect(ys.size).toBeGreaterThan(1);
    const many = networkDiagram(bus(30), 146);
    expect(texts(many.prims).some((x) => x.text === "… FCU-25 to FCU-30 (6 more)")).toBe(true);
  });
  test("a LAN fans out: a line down to each device, in rows off its trunk", () => {
    const net: Network = { id: "l", name: "LAN 1", protocol: "BACnet/IP", kind: "lan" };
    const devices = Array.from({ length: 10 }, (_v, i) => `D-${i + 1}`);
    const r = networkDiagram({ lans: [{ net, devices }], buses: [], loose: [] }, 146);
    expect(r.h).toBeLessThanOrEqual(90);
    const drops = r.prims.filter((p) => p.t === "line" && p.pts.length === 2 && p.pts[0]![0] === p.pts[1]![0] && Math.abs(p.pts[1]![1] - p.pts[0]![1] - 1.5) < 0.01);
    expect(drops.length).toBe(10);
  });
});

describe("E294 with E295: a run, and back in the panel", () => {
  test("a stacked box for each set, after the meter; the heading counts its devices; back on X20", () => {
    const { project } = buildKs01(null);
    const d = networkData(project);
    const busRun = d.buses.find((b) => b.net.name === "Bus with sets")!;
    expect(busRun.runs?.[0]?.at).toBe(1);
    expect(busRun.back).toMatch(/^X20 : \S+ \S+ \S+$/);
    const { prims } = networkDiagram(d);
    const t = texts(prims).map((x) => x.text);
    expect(t).toContain("U20-9 COM A: Bus with sets · Modbus RTU · 11 devices");
    expect(t).toContain("VAV-S-001 to VAV-S-006");
    expect(t).toContain("6 × VAV controller");
    // Its addresses (*unit 10 to 15*) under it till v0.9 E678 (R58).
    expect(t).not.toContain("unit 10 to 15");
    expect(t).toContain("VAV-S-007 to VAV-S-010");
    expect(t).toContain("back in the panel");
    expect(at(prims, "VAV-S-001 to VAV-S-006")[0]).toBeGreaterThan(at(prims, "P20-36")[0]);
    // Behind each set's box, a second: stacked. Dashed, back in the panel; the site LAN above (E323, v0.8.x13) was
    // dashed for *by others* till v0.9 E678.
    expect(boxes(prims).filter((b) => b.dash).length).toBe(1);
  });
  test("no return drawn, nothing back in the panel", () => {
    const p = newProject("t");
    const net = addNetwork(p, "bus", "Modbus RTU");
    expect(backInPanel(p, net)).toBe("");
  });
});
