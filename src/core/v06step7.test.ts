/** v0.6 step 7: Check and schedules (design-v0.6.md §4). */
import { describe, expect, test } from "bun:test";
import { FORMAT_VERSION, newProject, type Project } from "./model";
import { addElement, addProjectDevice, addSupply, connect, conductorsOf, updateDistribution, updateProjectDevice } from "./ops";
import { checkProject } from "./checks";
import { compile } from "./sim";
import { loadText, supplyLoads } from "./supplyload";
import { formatTakes, givesOf, parseProjectDevices, takesList } from "./devices";

/** Mains 230 V single phase (L, N) and Controls 24 V AC (CCT, 0V), each on rails. */
function panel() {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const mains = addSupply(p, { name: "Mains", voltage: 230, system: "1ph" });
  const controls = addSupply(p, { name: "Controls", voltage: 24, system: "1ph" });
  const [L, N] = conductorsOf(p, mains.id);
  const [CCT, OV] = conductorsOf(p, controls.id);
  for (const [d, name] of [[L, "L"], [N, "N"], [CCT, "CCT"], [OV, "0V"]] as const) updateDistribution(p, d!.id, { name });
  const rail = (dist: string, y: number) => addElement(p, pg, "rail", [0, y], { params: { dist, length: 140 } });
  const r = { L: rail(L!.id, 6), N: rail(N!.id, 86), CCT: rail(CCT!.id, 14), OV: rail(OV!.id, 78) };
  return { p, pg, r };
}
const device = (p: Project, d: Parameters<typeof updateProjectDevice>[2]) => {
  const dev = addProjectDevice(p, { name: "Device", maker: "", part: "", kind: "", w: 10, h: 10, d: 10 });
  updateProjectDevice(p, dev.id, d);
  return dev;
};
const findings = (p: Project, re: RegExp) => checkProject(p).filter((f) => re.test(f.message)).map((f) => `${f.level}: ${f.message}`);

describe("v0.6 step 7: E30, supplies and devices check each other", () => {
  test("AC or DC starts with nothing picked; a voltage with none is kept and left out of every check", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(26);
    expect(takesList({ v: 230 })).toEqual([]);
    expect(givesOf({ v: 24 })).toBeUndefined();
    expect(formatTakes({ v: 230 })).toBe("230 V");
    expect(parseProjectDevices([{ id: "d", name: "Filter", maker: "", part: "", kind: "", w: 1, h: 1, d: 1, takes: { v: 230 } }])[0]!.takes).toEqual({ v: 230 });
  });

  test("a load against the supply it's fed from, read from the supply's conductors: no Incoming supply needed", () => {
    const { p, pg, r } = panel();
    const k = addElement(p, pg, "coil", [20, 40]);
    connect(p, pg, [r.CCT.id, "20"], [k.id, "A1"]);
    connect(p, pg, [k.id, "A2"], [r.OV.id, "20"]);
    const coil = device(p, { takes: { v: 24 } });
    k.device = coil.id;
    expect(findings(p, /takes/)).toEqual([]);
    updateProjectDevice(p, coil.id, { takes: { v: 24, kind: "ac" } });
    expect(findings(p, /takes/)).toEqual([]);
    // Moved onto the mains: a warning.
    const k2 = addElement(p, pg, "coil", [60, 40]);
    connect(p, pg, [r.L.id, "60"], [k2.id, "A1"]);
    connect(p, pg, [k2.id, "A2"], [r.N.id, "60"]);
    k2.device = coil.id;
    expect(findings(p, /takes/)).toEqual([expect.stringMatching(/^warning: K.* takes 24 V AC; it's fed from Mains, 230 V AC$/)]);
  });

  test("a transformer's output against what it feeds, through a fuse", () => {
    const { p, pg, r } = panel();
    const t = addElement(p, pg, "transformer", [80, 40]);
    connect(p, pg, [r.L.id, "80"], [t.id, "P1"]);
    connect(p, pg, [t.id, "P2"], [r.N.id, "80"]);
    const f = addElement(p, pg, "fuse", [100, 30]);
    connect(p, pg, [t.id, "S1"], [f.id, "1"]);
    connect(p, pg, [f.id, "2"], [r.CCT.id, "100"]);
    connect(p, pg, [t.id, "S2"], [r.OV.id, "84"]);
    const dev = device(p, { takes: { v: 230, kind: "ac" }, gives: { v: 24, ac: true } });
    t.device = dev.id;
    expect(findings(p, /gives \d|takes \d/)).toEqual([]);
    updateProjectDevice(p, dev.id, { gives: { v: 24, ac: false } });
    expect(findings(p, /gives/)).toEqual([expect.stringMatching(/^warning: T.* gives 24 V DC; its output is wired to Controls, 24 V AC$/)]);
  });

  test("supplies joined: a feed onto another supply is an error, straight or through a fuse; returns bonded, nothing", () => {
    const { p, pg, r } = panel();
    const dc = addSupply(p, { name: "DC", voltage: 24, system: "dc" });
    const [, dcov] = conductorsOf(p, dc.id);
    const bdc = addElement(p, pg, "rail", [0, 70], { params: { dist: dcov!.id, length: 140 } });
    connect(p, pg, [r.OV.id, "130"], [bdc.id, "130"]);
    expect(findings(p, /is joined to/)).toEqual([]);
    connect(p, pg, [r.L.id, "10"], [r.CCT.id, "10"]);
    expect(findings(p, /is joined to/)).toEqual(["error: Sheet 1: Mains L is joined to Controls CCT"]);
  });

  test("a changeover choosing between two feeds isn't a join: it's a switch", () => {
    const { p, pg, r } = panel();
    const k = addElement(p, pg, "contact", [40, 40], { params: { contact: "co" } });
    connect(p, pg, [r.L.id, "40"], [k.id, "11"]);
    connect(p, pg, [k.id, "14"], [r.CCT.id, "44"]);
    expect(findings(p, /is joined to/)).toEqual([]);
  });

  test("a small mock-up with nothing filled in: no comparison, only the count of loads that don't say", () => {
    const { p, pg, r } = panel();
    const k = addElement(p, pg, "coil", [20, 40]);
    connect(p, pg, [r.CCT.id, "20"], [k.id, "A1"]);
    connect(p, pg, [k.id, "A2"], [r.OV.id, "20"]);
    expect(findings(p, /takes|gives|returns to|is joined/)).toEqual([]);
  });

  test("a return to another supply (on trial): a coil from CCT back to N; bonded by a wire, nothing", () => {
    const { p, pg, r } = panel();
    const k = addElement(p, pg, "coil", [20, 40]);
    connect(p, pg, [r.CCT.id, "20"], [k.id, "A1"]);
    connect(p, pg, [k.id, "A2"], [r.N.id, "20"]);
    expect(findings(p, /returns to/)).toEqual([expect.stringMatching(/^warning: K.* is fed from Controls CCT and returns to Mains N$/)]);
    connect(p, pg, [r.OV.id, "120"], [r.N.id, "120"]);
    expect(findings(p, /returns to/)).toEqual([]);
  });
});

describe("v0.6 step 7: E30, Simulate's figures don't change", () => {
  test("a transformer whose Gives has AC or DC still to pick still gives its load in amps", () => {
    const { p, pg, r } = panel();
    const t = addElement(p, pg, "transformer", [80, 40]);
    connect(p, pg, [r.L.id, "80"], [t.id, "P1"]);
    connect(p, pg, [t.id, "P2"], [r.N.id, "80"]);
    const dev = device(p, { gives: { v: 24 } });
    t.device = dev.id;
    const s = supplyLoads(p, compile(p)).supplies.find((x) => x.id === t.id);
    expect(s?.gives).toEqual({ v: 24 });
    expect(loadText(48, s?.gives)).toBe("2.00 A");
  });
});
