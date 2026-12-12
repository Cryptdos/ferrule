/** v0.8.x14 step 4: the network diagram as rows in stacks, on to a next sheet (E325). */
import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import type { Network, Project } from "./model";
import { networkData, networkParts, networkSheetOnly, placeNetworkSheet } from "./network";
import { NET_SHEET_H, networkDiagram, type NetworkData, type NetworkRun } from "./networkdraw";
import type { Prim } from "./symbols";
import { localGeometry } from "./symbols";
import { elementTexts } from "./tags";
import { textUnits } from "./geometry";
import { titleBlock } from "./titleblock";

type Seg = { a: [number, number]; b: [number, number]; prim: number; net?: string };
type Rect = { x0: number; y0: number; x1: number; y1: number; prim: number };

/** The connecting lines (drawn thin) as segments, and the boxes (closed outlines) as rectangles, a set's back box left out. */
function parts(prims: Prim[]): { segs: Seg[]; boxes: Rect[] } {
  const segs: Seg[] = [];
  const boxes: Rect[] = [];
  prims.forEach((p, i) => {
    if (p.t !== "line") return;
    const closed = p.pts.length === 5 && p.pts[0]![0] === p.pts[4]![0] && p.pts[0]![1] === p.pts[4]![1] && p.w === undefined;
    if (closed) {
      // A set's back box: the box after it is its paper-white front.
      const next = prims[i + 1];
      if (next?.t === "poly" && next.bg) return;
      const xs = p.pts.map((q) => q[0]);
      const ys = p.pts.map((q) => q[1]);
      boxes.push({ x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys), prim: i });
      return;
    }
    for (let k = 1; k < p.pts.length; k++) segs.push({ a: p.pts[k - 1] as [number, number], b: p.pts[k] as [number, number], prim: i, net: p.net });
  });
  return { segs, boxes };
}

const E = 0.01;
/** Two segments that cross, each strictly inside the other (a T, or a corner, isn't a crossing); or lie along each other. */
function crossOrShare(s: Seg, t: Seg): boolean {
  const h = (q: Seg) => Math.abs(q.a[1] - q.b[1]) < E;
  const v = (q: Seg) => Math.abs(q.a[0] - q.b[0]) < E;
  const inside = (x: number, p: number, q: number) => x > Math.min(p, q) + E && x < Math.max(p, q) - E;
  if (h(s) && v(t)) return inside(t.a[0], s.a[0], s.b[0]) && inside(s.a[1], t.a[1], t.b[1]);
  if (v(s) && h(t)) return crossOrShare(t, s);
  if (h(s) && h(t) && Math.abs(s.a[1] - t.a[1]) < E) return Math.min(Math.max(s.a[0], s.b[0]), Math.max(t.a[0], t.b[0])) - Math.max(Math.min(s.a[0], s.b[0]), Math.min(t.a[0], t.b[0])) > E;
  if (v(s) && v(t) && Math.abs(s.a[0] - t.a[0]) < E) return Math.min(Math.max(s.a[1], s.b[1]), Math.max(t.a[1], t.b[1])) - Math.max(Math.min(s.a[1], s.b[1]), Math.min(t.a[1], t.b[1])) > E;
  return false;
}
/** A segment through a box's inside. */
function through(s: Seg, r: Rect): boolean {
  const [x0, x1] = [Math.min(s.a[0], s.b[0]), Math.max(s.a[0], s.b[0])];
  const [y0, y1] = [Math.min(s.a[1], s.b[1]), Math.max(s.a[1], s.b[1])];
  return x1 > r.x0 + E && x0 < r.x1 - E && y1 > r.y0 + E && y0 < r.y1 - E;
}
/** Every fault: lines crossing or sharing, of one network or two, and a line through a box. */
function faults(prims: Prim[]): string[] {
  const { segs, boxes } = parts(prims);
  const out: string[] = [];
  for (let i = 0; i < segs.length; i++)
    for (let j = i + 1; j < segs.length; j++) {
      const [s, t] = [segs[i]!, segs[j]!];
      if (s.prim === t.prim) continue;
      if (crossOrShare(s, t)) out.push(`lines ${JSON.stringify([s.a, s.b])} and ${JSON.stringify([t.a, t.b])}`);
    }
  for (const s of segs) for (const r of boxes) if (through(s, r)) out.push(`line ${JSON.stringify([s.a, s.b])} through box ${JSON.stringify(r)}`);
  return out;
}

/** A made-up project's networks: n, LANs and buses in turn, some long, one off a gateway. */
function madeUp(n: number): NetworkData {
  const lans: NetworkRun[] = [];
  const buses: NetworkRun[] = [];
  for (let i = 1; i <= n; i++) {
    const net: Network = { id: `n${i}`, name: `Network ${i}`, protocol: i % 2 ? "BACnet/IP" : "Modbus RTU", kind: i % 2 ? "lan" : "bus" };
    const count = [2, 5, 9, 3, 1, 7][i % 6]!;
    const devices = Array.from({ length: count }, (_v, k) => `D${i}-${k + 1}`);
    const run: NetworkRun = { net, devices, port: `P${i}`, descriptions: devices.map(() => "A device") };
    if (i === 3) devices.push("GW-3");
    (net.kind === "lan" ? lans : buses).push(run);
  }
  // A bus off the gateway on network 3.
  buses.push({ net: { id: "gwbus", name: "Off the gateway", protocol: "M-Bus", kind: "bus" }, devices: ["M-1", "M-2", "M-3"], port: "GW-3 MBUS1", from: "GW-3" });
  return { controller: { tag: "A1", description: "Controller" }, lans, buses, loose: [] };
}

const fixtures: [string, () => Project][] = [
  ["CP-01", () => buildCp01(null).project],
  ["DB-01", () => buildDb01(null).project],
  ["CP-02", () => buildCp02(null).project],
  ["BMS-01", () => buildBms01(null).project],
  ["KS-01", () => buildKs01(null).project],
];

describe("E325: rows in stacks", () => {
  test("the check itself: a crossing and a line through a box are found", () => {
    const x: Prim[] = [
      { t: "line", pts: [[0, 5], [10, 5]], w: 0.1 },
      { t: "line", pts: [[5, 0], [5, 10]], w: 0.1 },
    ];
    expect(faults(x).length).toBe(1);
    const b: Prim[] = [
      { t: "line", pts: [[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]] },
      { t: "line", pts: [[2, -1], [2, 6]], w: 0.1 },
    ];
    expect(faults(b).length).toBe(1);
  });
  test("no two lines of a diagram cross or share, and none runs through a box: every fixture, every part", () => {
    for (const [name, build] of fixtures) {
      const d = networkData(build());
      const n = networkDiagram(d, 146, { height: NET_SHEET_H }).parts;
      for (let part = 1; part <= n; part++) expect([name, part, faults(networkDiagram(d, 146, { height: NET_SHEET_H, part }).prims)]).toEqual([name, part, []]);
      // And drawn whole, as the Network view has it with no height.
      expect([name, faults(networkDiagram(d, 146).prims)]).toEqual([name, []]);
    }
  }, 60_000);
  test("twelve networks: a second stack, then a second sheet; nothing crosses; nothing shrunk", () => {
    const d = madeUp(12);
    const all = networkDiagram(d, 146, { height: NET_SHEET_H });
    expect(all.parts).toBeGreaterThan(1);
    for (let part = 1; part <= all.parts; part++) {
      const r = networkDiagram(d, 146, { height: NET_SHEET_H, part });
      expect([part, faults(r.prims)]).toEqual([part, []]);
      expect(r.w).toBeLessThanOrEqual(146 + 0.01);
      // The controller at the head of every part, and which part it is.
      const t = r.prims.filter((p) => p.t === "text") as Extract<Prim, { t: "text" }>[];
      expect(t.some((x) => x.text === "A1")).toBe(true);
      expect(t.some((x) => x.text === `${part} of ${all.parts}`)).toBe(true);
      // Nothing under 1.8 mm.
      expect(Math.min(...t.map((x) => x.size))).toBeGreaterThanOrEqual(textUnits("detail") - 1e-9);
    }
    // Every network's heading is on one part or another, once.
    const heads = Array.from({ length: all.parts }, (_v, i) => networkDiagram(d, 146, { height: NET_SHEET_H, part: i + 1 }).prims)
      .flat()
      .filter((p) => p.t === "text" && / · \d+ devices?$/.test(p.text)) as Extract<Prim, { t: "text" }>[];
    expect(heads.length).toBe(13);
    // The view: every part, one under the other.
    const view = networkDiagram(d, 146, { height: NET_SHEET_H, part: 0 });
    expect(view.parts).toBe(all.parts);
    expect(faults(view.prims)).toEqual([]);
  });
  test("a second stack: its lines leave the controller above the first stack's, and a gateway's network stays in its gateway's stack", () => {
    const d = madeUp(8);
    const r = networkDiagram(d, 146, { height: NET_SHEET_H, part: 1 });
    const lanes = (r.prims.filter((p) => p.t === "line" && p.pts.length === 3) as Extract<Prim, { t: "line" }>[]).filter((l) => l.pts[0]![0] === Math.max(...r.prims.filter((p) => p.t === "line" && p.pts.length === 3).map((p) => (p as Extract<Prim, { t: "line" }>).pts[0]![0])));
    // Two stacks: some lanes turn far to the right (the second's gutter), and those leave highest.
    const turns = lanes.map((l) => ({ y: l.pts[0]![1], x: l.pts[1]![0] }));
    const far = turns.filter((t) => t.x > 60);
    if (far.length) expect(Math.max(...far.map((t) => t.y))).toBeLessThan(Math.min(...turns.filter((t) => t.x <= 60).map((t) => t.y)));
    // The bus off GW-3: its drop starts at GW-3's box's foot.
    const gw = r.prims.find((p) => p.t === "text" && p.text === "GW-3") as Extract<Prim, { t: "text" }> | undefined;
    if (gw) expect(r.prims.some((p) => p.t === "line" && p.pts.length === 2 && Math.abs(p.pts[0]![0] - gw.at[0]) < 0.01 && p.pts[0]![1] > gw.at[1] && p.net === "gwbus")).toBe(true);
  });
  test("KS-01: one sheet; the gateway's M-Bus the row straight under the gateway's row, dropped from its foot", () => {
    const { project } = buildKs01(null);
    expect(networkParts(project)).toBe(1);
    const d = networkData(project);
    const r = networkDiagram(d, 146, { height: NET_SHEET_H });
    const mbus = project.networks!.find((n) => n.name === "M-Bus from the gateway")!;
    const lan = project.networks!.find((n) => n.name === "LAN through a switch")!;
    const gw = r.prims.find((p) => p.t === "text" && p.text === "U18-60") as Extract<Prim, { t: "text" }>;
    const drop = r.prims.find((p) => p.t === "line" && p.net === mbus.id && p.pts.length === 2 && Math.abs(p.pts[0]![0] - gw.at[0]) < 0.01) as Extract<Prim, { t: "line" }>;
    expect(drop).toBeDefined();
    // Under every box of the LAN's row.
    const lanBoxesBottom = Math.max(...(r.prims.filter((p) => p.t === "line" && p.net === lan.id && p.pts.length === 5) as Extract<Prim, { t: "line" }>[]).map((p) => Math.max(...p.pts.map((q) => q[1]))));
    expect(drop.pts[1]![1]).toBeGreaterThan(lanBoxesBottom);
  });
  test("a switch is a box on its LAN's row, the devices through it after it", () => {
    const { project } = buildKs01(null);
    const r = networkDiagram(networkData(project), 146, { height: NET_SHEET_H });
    const at = (t: string) => (r.prims.find((p) => p.t === "text" && p.text === t) as Extract<Prim, { t: "text" }>).at;
    const [sw, dsp] = [at("U18-33"), at("P18-55")];
    expect(Math.abs(sw[1] - dsp[1])).toBeLessThan(0.01);
    expect(sw[0]).toBeLessThan(dsp[0]);
  });
});

describe("E325: sheets and the PDF", () => {
  function twelve(): Project {
    // KS-01's networks with enough devices put on them to need a second sheet: a set of many on each.
    const { project } = buildKs01(null);
    for (let i = 0; i < 8; i++)
      project.networks!.push({ id: `x${i}`, name: `Extra ${i + 1}`, protocol: "Modbus RTU", kind: "bus", sets: [{ id: `s${i}`, device: "Fan coil", count: 6, tagFrom: `FC${i}-01` }] });
    return project;
  }
  test("Place as sheet makes as many sheets as it needs, each drawing its part", () => {
    const p = twelve();
    const n = networkParts(p);
    expect(n).toBeGreaterThan(1);
    const before = p.pages.length;
    placeNetworkSheet(p);
    const made = p.pages.slice(before);
    expect(made.length).toBe(n);
    expect(made.map((pg) => pg.elements[0]!.params.part ?? 1)).toEqual(Array.from({ length: n }, (_v, i) => i + 1));
    expect(made[1]!.title).toBe(`Network diagram 2 of ${n}`);
    // Each sheet's netmap draws its own part, a sheet high.
    const el = made[1]!.elements[0]!;
    const g = localGeometry(el, elementTexts(el, p));
    expect(g.bbox.h).toBeLessThanOrEqual(NET_SHEET_H + 0.01);
  });
  test("the PDF: a page a part", () => {
    const p = twelve();
    const { project, pages } = networkSheetOnly(p);
    expect(pages.length).toBe(networkParts(p));
    expect(pages.every((id) => project.pages.find((pg) => pg.id === id)!.alone)).toBe(true);
    // Each numbered among the pages printed with it (found checking the built exe's PDF).
    const nos = pages.map((id) => titleBlock(project, project.pages.find((pg) => pg.id === id)!).cells.find((c) => c.label === "Sheet")?.value);
    expect(nos).toEqual(pages.map((_id, i) => `${i + 1} of ${pages.length}`));
  });
});
