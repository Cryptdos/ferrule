/** v0.6 step 7: Check and schedules (design-v0.6.md §4). */
import { describe, expect, test } from "bun:test";
import { FORMAT_VERSION, newProject, portsMate, type Project } from "./model";
import { addElement, addPage, addPlant, addProjectDevice, addSupply, connect, conductorsOf, ethernetGroups, pairLinkEnds, placePlantView, setBoundary, setConductorCable, updateDistribution, updatePin, updateProjectDevice } from "./ops";
import { addNetwork, networkChain, networkData, updateNetwork } from "./network";
import { parseProject } from "./validate";
import { formatQuickEntry, printedPin } from "./points";
import { localGeometry, portPrims } from "./symbols";
import { elementTexts } from "./tags";
import { isFieldWire, legLabels, showsNumberByDefault, wireTexts } from "./wires";
import { buildCp01 } from "../bench/cp01";
import { renumber } from "./renumber";
import { cableCsvRows, cableSchedule, namedCables, plantPointsSchedule, pointsSchedule } from "./schedules";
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
    // AC or DC isn't picked: its device doesn't say, and is named (v0.9 E929).
    expect(findings(p, /takes/)).toEqual([expect.stringMatching(/^warning: Device doesn't say what supply it takes, so what feeds R\? can't be checked/)]);
    updateProjectDevice(p, coil.id, { takes: { v: 24, kind: "ac" } });
    expect(findings(p, /takes/)).toEqual([]);
    // Moved onto the mains: a warning.
    const k2 = addElement(p, pg, "coil", [60, 40]);
    connect(p, pg, [r.L.id, "60"], [k2.id, "A1"]);
    connect(p, pg, [k2.id, "A2"], [r.N.id, "60"]);
    k2.device = coil.id;
    expect(findings(p, /takes/)).toEqual([expect.stringMatching(/^warning: R.* takes 24 V AC; it's fed from Mains, 230 V AC$/)]);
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

  test("a small mock-up with nothing filled in: no comparison, only the one line for what has no device (v0.9 E929)", () => {
    const { p, pg, r } = panel();
    const k = addElement(p, pg, "coil", [20, 40]);
    connect(p, pg, [r.CCT.id, "20"], [k.id, "A1"]);
    connect(p, pg, [k.id, "A2"], [r.OV.id, "20"]);
    expect(findings(p, /takes|gives|returns to|is joined/)).toEqual([expect.stringMatching(/^warning: 1 of 1 thing has no device yet/)]);
  });

  test("a return to another supply (on trial): a coil from CCT back to N; bonded by a wire, nothing", () => {
    const { p, pg, r } = panel();
    const k = addElement(p, pg, "coil", [20, 40]);
    connect(p, pg, [r.CCT.id, "20"], [k.id, "A1"]);
    connect(p, pg, [k.id, "A2"], [r.N.id, "20"]);
    expect(findings(p, /returns to/)).toEqual([expect.stringMatching(/^warning: R.* is fed from Controls CCT and returns to Mains N$/)]);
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
    expect(loadText(48, "A", s?.volts)).toBe("2.00 A");
  });
});

/**
 * A fan coil unit's two field devices, rebuilt on scratch sheets (v0.6 E43,
 * E44): a fan with L, N, E and five control cores, a condense pump with L, N
 * and a safety switch on CCT, its two cores carried to sheet 1 by link ends.
 */
function fanCoil() {
  const { p, pg, r } = panel();
  for (const [d, tag] of [["L", "1"], ["N", "2"], ["CCT", "4"], ["0V", "5"]] as const) updateDistribution(p, p.distributions.find((x) => x.name === d)!.id, { tag });
  const pg2 = addPage(p, "Field").id;
  setBoundary(p, pg, 60);
  const fan = addPlant(p, "SF1", "Fan", ["L", "N", "E", "EN", "RUN", "CTRL", "FB", "COM"], {
    points: [
      { name: "Power", form: "supply-in", pins: ["L", "N", "E"], roles: { L: "line", N: "neutral", E: "earth" } },
      { name: "Enable", form: "powered-in", pins: ["EN"], roles: { EN: "signal" } },
      { name: "Running", form: "powered-out", pins: ["RUN"], roles: { RUN: "signal" } },
      { name: "Speed", form: "analogue-in", pins: ["CTRL"], roles: { CTRL: "signal" } },
      { name: "Feedback", form: "analogue-out", pins: ["FB"], roles: { FB: "signal" } },
    ],
  });
  const pump = addPlant(p, "P1", "Condense pump", ["L", "N", "C", "NC", "NO"], {
    points: [
      { name: "Power", form: "supply-in", pins: ["L", "N"], roles: { L: "line", N: "neutral" } },
      { name: "Safety Switch", form: "contact", pins: ["C", "NC", "NO"], roles: { C: "common", NC: "nc", NO: "no" } },
    ],
  });
  const fv = placePlantView(p, pg, fan.id, [20, 80]);
  const pv = placePlantView(p, pg2, pump.id, [20, 80]);
  // The fan: L through a contact, N and E straight; its control on CCT, 0V and terminals.
  const k = addElement(p, pg, "contact", [12, 30]);
  connect(p, pg, [r.L.id, "12"], [k.id, "13"]);
  connect(p, pg, [k.id, "14"], [fv.id, "L"]);
  connect(p, pg, [r.N.id, "24"], [fv.id, "N"]);
  const pe = addElement(p, pg, "earth", [30, 70]);
  connect(p, pg, [pe.id, "E"], [fv.id, "E"]);
  const k2 = addElement(p, pg, "contact", [40, 30]);
  connect(p, pg, [r.CCT.id, "40"], [k2.id, "13"]);
  connect(p, pg, [k2.id, "14"], [fv.id, "EN"]);
  connect(p, pg, [r.OV.id, "70"], [fv.id, "COM"]);
  for (const [i, pin] of ["RUN", "CTRL", "FB"].entries()) {
    const x = addElement(p, pg, "terminal", [50 + 4 * i, 66]);
    connect(p, pg, [x.id, "2"], [fv.id, pin]);
  }
  // The pump: L through a fuse, N straight; its safety switch's C to CCT and NC to a coil, by link ends.
  const f = addElement(p, pg, "fuse", [100, 30]);
  connect(p, pg, [r.L.id, "100"], [f.id, "1"]);
  const la = addElement(p, pg, "link", [100, 50]);
  const lb = addElement(p, pg2, "link", [10, 10]);
  pairLinkEnds(p, la.id, lb.id);
  connect(p, pg, [f.id, "2"], [la.id, "1"]);
  connect(p, pg2, [lb.id, "1"], [pv.id, "L"]);
  const na = addElement(p, pg, "link", [104, 84]);
  const nb = addElement(p, pg2, "link", [14, 10]);
  pairLinkEnds(p, na.id, nb.id);
  connect(p, pg, [r.N.id, "104"], [na.id, "1"]);
  connect(p, pg2, [nb.id, "1"], [pv.id, "N"]);
  const ca = addElement(p, pg, "link", [110, 20]);
  const cb = addElement(p, pg2, "link", [18, 10]);
  pairLinkEnds(p, ca.id, cb.id);
  connect(p, pg, [r.CCT.id, "110"], [ca.id, "1"]);
  connect(p, pg2, [cb.id, "1"], [pv.id, "C"]);
  const coil = addElement(p, pg, "coil", [120, 46]);
  const da = addElement(p, pg, "link", [120, 30]);
  const db = addElement(p, pg2, "link", [22, 10]);
  pairLinkEnds(p, da.id, db.id);
  connect(p, pg, [da.id, "1"], [coil.id, "A1"]);
  connect(p, pg, [coil.id, "A2"], [r.OV.id, "120"]);
  connect(p, pg2, [db.id, "1"], [pv.id, "NC"]);
  renumber(p);
  return { p, fan, pump, coil };
}

describe("v0.6 step 7: E43 field cables, E44 plant points, E45 the points tab", () => {
  test("the fan coil unit: four cables, split by band, earth with the low-voltage one", () => {
    const { p } = fanCoil();
    const cables = cableSchedule(p);
    expect(cables.map((c) => `${c.plant} ${c.cable}: ${c.cores.map((k) => `${k.core}=${k.plantTerminal}`).join(" ")}`)).toEqual([
      "P1 Low voltage: 1=L 2=N",
      "P1 Extra-low voltage: 1=C 2=NC",
      "SF1 Low voltage: 1=L 2=N E=E",
      "SF1 Extra-low voltage: 1=EN 2=RUN 3=CTRL 4=FB 5=COM",
    ]);
    // A core's panel end is its real end, through link ends: the pump's L lands on the fuse.
    const pumpLv = cables[0]!;
    expect(pumpLv.cores[0]!.panelEnd).toMatch(/^F.*:2$/);
    expect(pumpLv.cores[1]!.panelEnd).toBe("N 2");
    // Its CSV: one line a core, the cable's columns on each.
    expect(cableCsvRows(cables)).toHaveLength(2 + 2 + 3 + 5);
  });

  test("a field device with only extra-low cores: one cable, its earth in it", () => {
    const { p, pg, r } = panel();
    const tt = addPlant(p, "TT1", "Sensor", ["S", "C", "E"], { points: [{ name: "Temp", form: "analogue-out", pins: ["S"], roles: { S: "signal" } }] });
    const v = placePlantView(p, pg, tt.id, [40, 60]);
    connect(p, pg, [r.OV.id, "40"], [v.id, "C"]);
    const x = addElement(p, pg, "terminal", [50, 50]);
    connect(p, pg, [x.id, "2"], [v.id, "S"]);
    const pe = addElement(p, pg, "earth", [60, 50]);
    connect(p, pg, [pe.id, "E"], [v.id, "E"]);
    expect(cableSchedule(p).map((c) => `${c.cable}: ${c.cores.map((k) => k.core).join(" ")}`)).toEqual(["Extra-low voltage: 1 2 E"]);
  });

  test("plant points says what each terminal is wired to: no link ends, by terminal", () => {
    const { p, coil } = fanCoil();
    const row = plantPointsSchedule(p).find((r) => r.point === "Safety Switch")!;
    expect(row.wiredTo).toBe(`C → CCT 4 · NC → ${coil.tag}:A1`);
    expect(row.wiredTo).not.toMatch(/link/);
  });

  test("the points schedule is unchanged, for the Points tab", () => {
    const { p } = fanCoil();
    expect(pointsSchedule(p).some((r) => r.tag === "SF1" && r.point === "Speed")).toBe(true);
  });
});

/**
 * A compact controller with KNX terminals, two Ethernet ports among them and a
 * USB service port (v0.6 E48): wired to a switch, and on to the next
 * controller by a link end.
 */
function ports() {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const pg2 = addPage(p, "Next").id;
  // Numbered as the maker numbers them (v0.7 E4): what's read is each terminal's id.
  const a1 = addPlant(p, "A1", "Compact controller", ["11", "12", "21", "22", "31", "32"]);
  for (const [t, id, group] of [["11", "+", "KNX"], ["12", "-", "KNX"], ["21", "ETHERNET 1", "LAN"], ["22", "ETHERNET 2", "LAN"], ["31", "D1", "IN"], ["32", "USB SERVICE", "SERVICE"]] as const) updatePin(p, a1.id, t, { id, group });
  updatePin(p, a1.id, "21", { shownAs: "ethernet", number: "" });
  updatePin(p, a1.id, "22", { shownAs: "ethernet", number: "" });
  updatePin(p, a1.id, "32", { shownAs: "usb-b", number: "" });
  const sw = addPlant(p, "U2", "Network switch", ["P1", "P2", "P3", "P4"]);
  for (const t of ["P1", "P2", "P3", "P4"]) updatePin(p, sw.id, t, { group: "LAN", shownAs: "ethernet" });
  const a2 = addPlant(p, "A2", "Compact controller", ["1"]);
  updatePin(p, a2.id, "1", { id: "ETHERNET 1", group: "LAN", shownAs: "ethernet" });
  const v1 = placePlantView(p, pg, a1.id, [20, 60]);
  const vs = placePlantView(p, pg, sw.id, [20, 20]);
  const v2 = placePlantView(p, pg2, a2.id, [20, 60]);
  return { p, pg, pg2, a1, sw, a2, v1, vs, v2 };
}

describe("v0.6 step 7: E48, a terminal shown as a port, a wire as a cable", () => {
  test("a port needs no number: kept under its name, printed without the ~; a terminal still needs one", () => {
    const { p, a1 } = ports();
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(27);
    expect(a1.terminals).toEqual(["11", "12", "~ETHERNET1", "~ETHERNET2", "31", "~USBSERVICE"]);
    expect(printedPin("~ETHERNET1")).toBe("ETHERNET1");
    // The quick-entry line keeps it, ~ and all.
    // Each terminal by its id, a port by its key (v0.7 E4).
    expect(formatQuickEntry(a1)).toBe("+ - ~ETHERNET1 ~ETHERNET2 D1 ~USBSERVICE");
    // Since v0.8 E31 a terminal may be left with no number (Check says so), and a port can't be given one.
    updatePin(p, a1.id, "31", { number: "" });
    expect(a1.terminals).toContain("~#1");
    updatePin(p, a1.id, "~#1", { number: "31" });
    expect(() => updatePin(p, a1.id, "~USBSERVICE", { number: "40" })).toThrow(/A port has no number/);
    // Made a terminal again, it takes the next number.
    updatePin(p, a1.id, "~ETHERNET2", { shownAs: null });
    expect(a1.terminals).toContain("32");
    expect(a1.pins?.["32"]?.shownAs).toBeUndefined();
    // Kept in the file.
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.plant.find((x) => x.tag === "A1")!.pins?.["~ETHERNET1"]).toEqual({ id: "ETHERNET 1", group: "LAN", shownAs: "ethernet" });
  });

  test("the port's symbol takes the box and number, in the terminal's own place: the view's layout doesn't change", () => {
    const { p, a1, v1 } = ports();
    const before = localGeometry(v1, elementTexts(v1, p));
    const boxes = (g: typeof before) => g.prims.filter((x) => x.t === "text" && x.role === "term").map((x) => (x as { text: string }).text);
    expect(boxes(before)).toEqual(["11", "12", "31"]);
    expect(before.terminals.map((t) => t.name)).toEqual(a1.terminals);
    // Shown as a terminal again, every one has its box: the places are the same.
    for (const t of a1.terminals.filter((x) => a1.pins?.[x]?.shownAs)) updatePin(p, a1.id, t, { shownAs: null });
    const after = localGeometry(v1, elementTexts(v1, p));
    expect(after.terminals.map((t) => t.at)).toEqual(before.terminals.map((t) => t.at));
    expect(portPrims("ethernet", [0, 0], "up").length).toBeGreaterThan(0);
  });

  test("Cat6 on both wires: printed beside the label, once a sheet; the cables list has both", () => {
    const { p, pg, pg2, v1, vs, v2 } = ports();
    connect(p, pg, [v1.id, "~ETHERNET1"], [vs.id, "P1"]);
    const la = addElement(p, pg, "link", [60, 10]);
    const lb = addElement(p, pg2, "link", [20, 30]);
    pairLinkEnds(p, la.id, lb.id);
    connect(p, pg, [vs.id, "P2"], [la.id, "1"]);
    connect(p, pg2, [lb.id, "1"], [v2.id, "~ETHERNET1"]);
    renumber(p);
    const page = p.pages[0]!;
    for (const s of page.segments) setConductorCable(p, s.conductor, "Cat6");
    const labels = legLabels(p, page);
    expect([...labels.values()].filter((l) => l.cable === "Cat6")).toHaveLength(2);
    expect(wireTexts([[0, 0], [20, 0]], { number: "1-21", cable: "Cat6" }).map((t) => t.role)).toEqual(["number", "cable"]);
    const named = namedCables(p);
    // The far end through the link end: A2's port on the next sheet, by its name.
    expect(named.map((c) => `${c.cable}: ${c.cores.map((k) => `${k.from} → ${k.to}`).join("; ")}`)).toEqual(["Cat6: A1:ETHERNET 1 (1-11) → U2:P1 (1-11)", "Cat6: U2:P2 (1-11) → A2:ETHERNET 1 (2-11)"]);
    // The cable is the whole wire's: renumbering and redrawing keep it.
    renumber(p);
    expect(p.conductors.filter((c) => c.cable === "Cat6")).toHaveLength(2);
  });

  test("a cable screen's Cable: a cable of the cores it crosses", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const a = addElement(p, pg, "terminal", [20, 20]);
    const b = addElement(p, pg, "terminal", [23, 20]);
    const c = addElement(p, pg, "terminal", [20, 60]);
    const d = addElement(p, pg, "terminal", [23, 60]);
    connect(p, pg, [a.id, "2"], [c.id, "1"]);
    connect(p, pg, [b.id, "2"], [d.id, "1"]);
    addElement(p, pg, "screen", [20, 40], { params: { span: 3, cable: "2-pair screened" } });
    const named = namedCables(p);
    expect(named).toHaveLength(1);
    expect(named[0]!.cable).toBe("2-pair screened");
    expect(named[0]!.cores.map((k) => k.core)).toEqual(["1", "2"]);
  });

  test("ports that can't take one lead: a USB port wired to an Ethernet port warns; Ethernet to Ethernet doesn't", () => {
    expect(portsMate("ethernet", "ethernet")).toBe(true);
    expect(portsMate("usb-a", "usb-b")).toBe(true);
    expect(portsMate("usb-a", "usb-a")).toBe(false);
    expect(portsMate("usb-c", "usb-micro-b")).toBe(true);
    expect(portsMate("usb-b", "ethernet")).toBe(false);
    const { p, pg, v1, vs } = ports();
    connect(p, pg, [v1.id, "~ETHERNET1"], [vs.id, "P1"]);
    const msgs = () => checkProject(p).filter((f) => /no one lead/.test(f.message)).map((f) => `${f.level}: ${f.message}`);
    expect(msgs()).toEqual([]);
    connect(p, pg, [v1.id, "~USBSERVICE"], [vs.id, "P3"]);
    expect(msgs()).toEqual(["warning: Sheet 1: a wire joins A1:USB SERVICE, a USB-B port, to U2:P3, an Ethernet port: no one lead fits both"]);
  });

  test("Ethernet wires to a switch put a device on that LAN: the Network view reads them", () => {
    const { p, pg, pg2, sw, v1, vs, v2 } = ports();
    const lan = addNetwork(p, "lan", "BACnet/IP");
    updateNetwork(p, lan.id, { port: { plant: sw.id, group: "LAN" } });
    expect(ethernetGroups(sw)).toEqual(["LAN"]);
    connect(p, pg, [v1.id, "~ETHERNET1"], [vs.id, "P1"]);
    const la = addElement(p, pg, "link", [60, 10]);
    const lb = addElement(p, pg2, "link", [20, 30]);
    pairLinkEnds(p, la.id, lb.id);
    connect(p, pg, [vs.id, "P2"], [la.id, "1"]);
    connect(p, pg2, [lb.id, "1"], [v2.id, "~ETHERNET1"]);
    const chain = networkChain(p, lan);
    expect(chain.drawn).toBe(true);
    expect(chain.devices.map((d) => d.tag).sort()).toEqual(["A1", "A2"]);
    expect(networkData(p).lans[0]!.devices.sort()).toEqual(["A1", "A2"]);
  });
});

describe("after v0.6: a field leg of another colour", () => {
  test("doesn't print its wire's number unless Show number is ticked, and the tick says what prints (DR-25)", () => {
    const p = buildCp01(null).project;
    // A filter switch on the first DI module's sheet: a pink panel wire to its boundary terminal, a core on to the switch.
    const page = p.pages.find((pg) => pg.title === "Digital inputs 1, part 1")!;
    const dps = p.plant.find((x) => x.tag === "AHU-01-DPS-01")!;
    const view = page.elements.find((e) => e.symbol === "plant-view" && e.params.plant === dps.id)!;
    const field = page.segments.find((x) => isFieldWire(page, x) && [x.from, x.to].some(([id, t]) => id === view.id && t === "1"))!;
    const c = p.conductors.find((x) => x.id === field.conductor)!;
    const panel = page.segments.find((x) => x.conductor === c.id && x.id !== field.id)!;
    // The field leg's colour cleared: it differs from the leg the number sits on, but it's a field wire.
    delete field.colour;
    expect(legLabels(p, page).get(field.id)?.number).toBeUndefined();
    expect(showsNumberByDefault(p, page, field.id)).toBe(false);
    field.showNumber = true;
    expect(legLabels(p, page).get(field.id)?.number).toBe(c.number);
    // A panel leg of another colour: the wire lands on its boundary terminal, which says its number, so on this sheet
    // it prints none by default (v0.8 E270), and its tick says so; ticked, it prints.
    delete field.showNumber;
    field.field = false;
    expect(legLabels(p, page).get(field.id)?.number).toBeUndefined();
    expect(showsNumberByDefault(p, page, field.id)).toBe(false);
    field.showNumber = true;
    expect(legLabels(p, page).get(field.id)?.number).toBe(c.number);
    expect(legLabels(p, page).get(panel.id)?.number).toBeUndefined();
  });
});
