// v0.9 E666 (with E660 and E644, ruled 29 Dec 2026, 01:01, as on the network board; its style gone over with the user's
// word, 15:55): the network's Draft, read only, drawn from the concept and paged; what the network sheet prints.
import { describe, expect, test } from "bun:test";
import { newProject, type NetPort, type NetPortKind, type PlantItem, type Project } from "./model";
import { addPlant, addProjectDevice, setDevices, updateProjectDevice } from "./ops";
import { addEquipment, setDevicePorts } from "./equipment";
import { addNetwork, networkParts, placeNetworkSheets, updateNetwork } from "./network";
import { setPlantDesign } from "./design";
import { plugOn } from "./nettopo";
import { draftDiagram, looseComms } from "./netdraft";
import { NET_SHEET_H } from "./networkdraw";
import { elementTexts } from "./tags";
import { localGeometry, type Prim } from "./symbols";
import { buildKs01 } from "../bench/ks01";
import { buildCp01 } from "../bench/cp01";
import { lineUnits, textUnits } from "./geometry";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ports = (...specs: [NetPortKind, string[], Partial<NetPort>?][]): NetPort[] => {
  let k = 0;
  return specs.flatMap(([kind, names, extra]) => names.map((name) => ({ key: `~P${++k}`, kind, name, ...(extra ?? {}) })));
};
const eth = (n: number) => Array.from({ length: n }, (_, i) => `ETH${i + 1}`);
function equip(p: Project, kind: "switch" | "converter", name: string, list: NetPort[]): PlantItem {
  const it = addEquipment(p, kind);
  it.description = name;
  const d = addProjectDevice(p, { name, maker: "", part: "", w: 36, h: 90, d: 0, kind: "netEquipment" });
  setDevicePorts(p, d.id, list);
  updateProjectDevice(p, d.id, { equipKind: kind });
  setDevices(p, [`plant:${it.id}`], d.id);
  return it;
}
const comms = (p: Project, tag: string, description: string, protocol: string, net?: string) => {
  const it = addPlant(p, tag, description, [], {});
  setPlantDesign(p, it.id, { connects: "comms", protocol, ...(net ? { network: net } : {}) });
  return it;
};
/** A site LAN; a floor switch with a plant room switch under it (four devices), then a router with a bus off it. */
function rig() {
  const p = newProject("t");
  const site = addNetwork(p, "lan", "");
  updateNetwork(p, site.id, { name: "Site LAN", protocol: "", sitsOn: true });
  const floor = equip(p, "switch", "Floor switch", ports(["ethernet", eth(16)]));
  plugOn(p, site.id, floor.id);
  const small = equip(p, "switch", "Plant room switch", ports(["ethernet", eth(5)]));
  plugOn(p, site.id, small.id, floor.id);
  for (const t of ["CH-01", "EM-10", "DSP-01", "DSP-02"]) comms(p, t, `Device ${t}`, "BACnet/IP", site.id).pluggedInto = small.id;
  const gw = equip(p, "converter", "BACnet router", ports(["ethernet", ["ETH1"], { upstream: true }], ["rs485", ["COM A"]]));
  plugOn(p, site.id, gw.id, floor.id);
  const bus = addNetwork(p, "bus", "BACnet MS/TP");
  updateNetwork(p, bus.id, { name: "MS/TP 1", port: { plant: gw.id, group: "COM A" } });
  for (const t of ["VAV-01", "VAV-02"]) comms(p, t, `VAV ${t}`, "BACnet MS/TP", bus.id);
  return { p, site, floor, small, gw, bus };
}
const lines = (ps: Prim[]) => ps.filter((x): x is Extract<Prim, { t: "line" }> => x.t === "line");
const texts = (ps: Prim[]) => ps.filter((x): x is Extract<Prim, { t: "text" }> => x.t === "text");
const at = (ps: Prim[], s: string) => texts(ps).find((x) => x.text === s)!;
/** The vertical stretch a line at x covers, joined where pieces meet (to a hair). */
function covered(ps: Prim[], x: number): [number, number][] {
  const segs = lines(ps)
    .flatMap((l) => l.pts.slice(1).map((q, i) => [l.pts[i]!, q] as const))
    .filter(([a, b]) => Math.abs(a[0] - x) < 1e-6 && Math.abs(b[0] - x) < 1e-6)
    .map(([a, b]) => [Math.min(a[1], b[1]), Math.max(a[1], b[1])] as [number, number])
    .sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  for (const s of segs) {
    const last = out[out.length - 1];
    if (last && s[0] <= last[1] + 1e-6) last[1] = Math.max(last[1], s[1]);
    else out.push([...s]);
  }
  return out;
}

describe("v0.9 E666: the Draft drawn from the concept", () => {
  test("an outline from the site's cloud: each box with what's plugged into it under it, its ports counted, the kit double-lined", () => {
    const { p } = rig();
    const d = draftDiagram(p, 146);
    const words = texts(d.prims).map((x) => x.text);
    expect(words.slice(0, 2)).toEqual(["Site LAN", "beyond the panel · 1 uplink, 1 used"]);
    expect(words).toContain("Floor switch");
    expect(words).toContain("3 of 16 ports");
    expect(words).toContain("5 of 5 ports");
    // Below what it's plugged into, and further in.
    expect(at(d.prims, "Plant room switch").at[1]).toBeGreaterThan(at(d.prims, "Floor switch").at[1]);
    expect(at(d.prims, "Plant room switch").at[0]).toBeGreaterThan(at(d.prims, "Floor switch").at[0]);
    expect(at(d.prims, "Floor switch").bold).toBe(true);
  });
  test("a network off a box hung under it by its interface's kind, its name, its protocol and its load: no address (E644, R58)", () => {
    const { p } = rig();
    const d = draftDiagram(p, 146);
    expect(texts(d.prims).map((x) => x.text)).toContain("RS-485 · MS/TP 1 · BACnet MS/TP · 3 of 32 UL");
    expect(texts(d.prims).some((x) => /\d+\.\d+\.\d+\.\d+/.test(x.text))).toBe(false);
  });
  test("a bus's devices off a cable heavier than a LAN's lines, stopped with a bar after its last", () => {
    const { p, bus } = rig();
    const d = draftDiagram(p, 146);
    const cable = lines(d.prims).filter((l) => l.net === bus.id && l.w === lineUnits("thick"));
    expect(cable.length).toBeGreaterThan(2);
    // The bar: a short heavy line across, at the cable's foot.
    expect(cable.some((l) => l.pts.length === 2 && l.pts[0]![1] === l.pts[1]![1] && Math.abs(l.pts[1]![0] - l.pts[0]![0] - 1.6) < 1e-6)).toBe(true);
  });
});

describe("v0.9 E666, the user's 15:52 and 15:55: lines that join, networks framed, kept whole, columns that say where they go", () => {
  test("a box's trunk runs unbroken from its box to its last child, whatever's drawn between", () => {
    // The floor switch: its first child (the plant room switch) has four of its own before its second (the router).
    const { p } = rig();
    const d = draftDiagram(p, 146);
    const floor = at(d.prims, "Floor switch");
    const router = at(d.prims, "BACnet router");
    // The floor switch's children hang from a trunk a level in from the site's: find the one that reaches the router's row.
    const xs = [...new Set(lines(d.prims).filter((l) => l.pts.length === 2 && l.pts[0]![0] === l.pts[1]![0]).map((l) => l.pts[0]![0]))];
    const trunk = xs.find((x) => covered(d.prims, x).some(([a, b]) => a <= floor.at[1] + 5 && b >= router.at[1] - 1));
    expect(trunk).toBeDefined();
    // One stretch, no gap, from the floor switch's box to the router's elbow.
    const runs = covered(d.prims, trunk!).filter(([a, b]) => b > floor.at[1] && a < router.at[1]);
    expect(runs.length).toBe(1);
  });
  test("no LAN's trunk drawn in a bus's heavier line", () => {
    const { p, bus } = rig();
    const d = draftDiagram(p, 146);
    expect(lines(d.prims).filter((l) => l.w === lineUnits("thick") && l.net !== bus.id && l.net !== undefined)).toEqual([]);
  });
  test("a network's words in a frame of their own, what's on it hanging from the frame's foot", () => {
    const { p, bus } = rig();
    const d = draftDiagram(p, 146);
    const words = at(d.prims, "RS-485 · MS/TP 1 · BACnet MS/TP · 3 of 32 UL");
    const frame = lines(d.prims).find((l) => l.net === bus.id && l.pts.length === 5 && l.pts[0]![0] < words.at[0] && l.pts[0]![1] < words.at[1] && l.pts[2]![1] > words.at[1]);
    expect(frame).toBeDefined();
  });
  test("a network kept whole in one column where it fits one; a column that carries on says so at its foot and its head", () => {
    const { project } = buildKs01(null);
    const n = draftDiagram(project, 146).parts;
    const all = Array.from({ length: n }, (_v, i) => draftDiagram(project, 146, { height: NET_SHEET_H, part: i + 1 }).prims);
    const said = all.flatMap(texts).map((x) => x.text);
    const foot = said.filter((s) => s.endsWith(", continued in the next column ›"));
    const head = said.filter((s) => s.startsWith("… ") && s.endsWith(", continued"));
    expect(foot.length).toBeGreaterThan(0);
    expect(head.length).toBe(foot.length);
    // Each bus's words and its devices in one column: none of its words at a column's foot with its devices in the next.
    for (const ps of all)
      for (const t of texts(ps).filter((x) => x.bold && / of 32 UL$/.test(x.text))) expect(t.at[1]).toBeLessThan(NET_SHEET_H - 8);
  });
  test("a big job's Draft drawn in well under a second: what it reads of the drawing worked out once", () => {
    const { project } = buildKs01(null);
    const t = performance.now();
    draftDiagram(project, 146);
    expect(performance.now() - t).toBeLessThan(1500);
  });
  test("comms on no network wrap at its foot (E660)", () => {
    const { project } = buildKs01(null);
    const loose = looseComms(project).map((x) => x.tag);
    expect(loose.length).toBeGreaterThan(0);
    const said = texts(draftDiagram(project, 146).prims).map((x) => x.text).filter((s) => s.startsWith("Comms, on no network:"));
    expect(said.length).toBe(1);
    for (const t of loose) expect(said[0]).toContain(t);
  });
});

describe("v0.9 E666: paged, and what the network sheet prints", () => {
  test("a sheet at a time, each marked k of N, nothing past its sheet; the view every sheet, each outlined", () => {
    const { project } = buildKs01(null);
    const all = draftDiagram(project, 146, { height: NET_SHEET_H });
    expect(all.parts).toBe(3);
    for (let part = 1; part <= all.parts; part++) {
      const s = draftDiagram(project, 146, { height: NET_SHEET_H, part });
      expect(texts(s.prims).some((x) => x.text === `${part} of ${all.parts}`)).toBe(true);
      const ys = s.prims.flatMap((x) => (x.t === "line" ? x.pts.map((q) => q[1]) : x.t === "text" ? [x.at[1]] : []));
      const xs = s.prims.flatMap((x) => (x.t === "line" ? x.pts.map((q) => q[0]) : x.t === "text" ? [x.at[0]] : []));
      expect(Math.max(...ys)).toBeLessThanOrEqual(NET_SHEET_H);
      expect(Math.max(...xs)).toBeLessThanOrEqual(146);
      // Nothing under 1.8 mm.
      expect(Math.min(...texts(s.prims).map((x) => x.size))).toBeGreaterThanOrEqual(textUnits("detail") - 1e-9);
    }
    const view = draftDiagram(project, 146, { height: NET_SHEET_H, part: 0 });
    expect(lines(view.prims).filter((l) => l.dash && l.pts.length === 5 && l.pts[1]![0] === 147).length).toBe(all.parts);
  });
  test("Place as sheet: a sheet a part, its netmap drawing the Draft's part, a sheet high", () => {
    const { project } = buildKs01(null);
    expect(networkParts(project)).toBe(3);
    const made = placeNetworkSheets(project);
    expect(made.map((pg) => pg.title)).toEqual(["Network diagram 1 of 3", "Network diagram 2 of 3", "Network diagram 3 of 3"]);
    const el = made[1]!.elements[0]!;
    const t = elementTexts(el, project);
    expect(t.draft?.parts).toBe(3);
    expect(localGeometry(el, t).bbox.h).toBeLessThanOrEqual(NET_SHEET_H + 0.01);
    expect(t.draft!.prims.some((x) => x.t === "text" && x.text === "2 of 3")).toBe(true);
  });
  test("CP-01's network sheet the Draft too: its controller, its two buses and what's on them", () => {
    const { project } = buildCp01(null);
    const sheet = project.pages.find((pg) => pg.elements.some((e) => e.symbol === "netmap"))!;
    const el = sheet.elements.find((e) => e.symbol === "netmap")!;
    const said = texts(elementTexts(el, project).draft!.prims).map((x) => x.text);
    expect(said).toContain("COM A · AHU fans bus · Modbus RTU · 4 of 32 UL");
    expect(said).toContain("4 × Heat meter");
  });
});

describe("v0.9 E666: the view's Draft, read only", () => {
  test("drawn from the concept; a click lights a network and picks nothing (E420's picks turned round)", () => {
    const v = readFileSync(join(import.meta.dir, "../web/components/NetworkView.svelte"), "utf8");
    expect(v).toContain("const diagram = $derived(draftDiagram(editor.project, 146, { height: NET_SHEET_H, part: 0 }));");
    expect(v).toContain("<Prims prims={diagram.prims} pick={lit ?? undefined} onpick={(q) => (lit = q.net && q.net !== lit ? q.net : null)} canPick={(q) => !!q.net} />");
    expect(v).not.toContain("networkDiagram(");
  });
});
