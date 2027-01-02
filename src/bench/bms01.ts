/**
 * Fixture BMS-01 (design-v0.4.x §3, step 0): a generic BMS panel, invented
 * throughout, standing in for the private drawing the v0.4.x findings came
 * from. It reproduces the structures those findings were about, so each step
 * of the sprint has a before and after picture:
 *
 * - an incomer, a 24 V power supply and a battery drawn as plant inside the
 *   panel, feeding the 24DC and 0V distributions;
 * - three fire alarm interface relays and an enable circuit two relays deep;
 * - two drives on a serial bus, two fans, two dampers with end switches;
 * - a controller (host, power supply module, DI-16, UIO-16, AO-8, DO-8), each
 *   module on its own sheet with its field devices below the boundary;
 * - comms-only meters on a second bus;
 * - long project tags and four-word descriptions;
 * - two interlocks, one of which needs an exception (all of two conditions);
 * - a door and a backplate GA.
 *
 * Laid out from coordinates and left untidied on purpose: it's the "before"
 * picture. Not shipped in the exe; written to a file by scripts/build-bms01.ts.
 */
import { fillDevicesFromParts, giveDevices } from "./devicefill";
import type { Avoid } from "libavoid-js";
import { colourTheRest } from "./colours";
import { refreshConductors } from "../core/conductors";
import { addController, addModule, placeModulesOnGa } from "../core/controllers";
import { addSystem, allocate, setPlantDesign } from "../core/design";
import { askNever } from "../core/logicops";
import { ENCL, fitScale, gaCandidates } from "../core/ga";
import { isStripCand, layStripAt, withStrips } from "./strips";
import { type Distribution, type Element, type IoPoint, type Page, type PinRole, type ParamValue, type PlantItem, type PlantMark, type Project, newProject } from "../core/model";
import { addNetwork, placeNetworkSheet, putOnNetwork } from "../core/network";
import { arrangeAsNet, ensurePanel,
  addEarthBar,
  addSupply,
  conductorsOf,
  addElement,
  addProjectDevice,
  setDevices,
  addGaDim,
  addGaItem,
  addGaPage,
  addLayoutSheet,
  placeView,
  addPage,
  addPlant,
  addSection,
  connect,
  linkContact,
  pairLinkEnds,
  placePlantView,
  wire,
  setBoundary,
  setManualRoute,
  updateDistribution,
  updateElement,
  updateProjectInfo,
  updateRevision,
  setWireKind,
} from "../core/ops";
import { pointRef } from "../core/points";
import { newDeviceFor } from "../core/devicerows";
import type { ProjectDevice } from "../core/devices";
import { renumber } from "../core/renumber";
import { routePage } from "../core/routing";
import { terminalPoint } from "../core/symbols";
import { syncSetBlocks } from "../core/runs";
import { giveVoltages } from "./voltages";
import { onDrawnChannels } from "./drawnchannels";
import { once } from "./once";

type End = [Element, string];

interface Bms01 {
  project: Project;
  /** Plant by a short name, for tests. */
  plant: Record<string, PlantItem>;
  /** Controller modules by type. */
  modules: Record<"host" | "psu" | "di" | "uio" | "ao" | "do", PlantItem>;
}

function build(avoid: Avoid | null): Bms01 {
  const p = newProject("bms-01", "Example Office Building");
  updateProjectInfo(p, {
    panelName: "BMS-01 AIR HANDLING CONTROL PANEL",
    client: "Example Client",
    jobNo: "J0002",
    drawingNo: "BMS01-E",
    drawnBy: "FERRULE",
    drawnDate: "24/11/26",
  });
  // A fixed serial (v0.8 E7), so the fixture prints the same every build; one added from the project list gets its own.
  p.project.serialNo = "100-2026-004";
  updateRevision(p, 0, { date: "24/11/26", drawnBy: "FERRULE", description: "First issue" });

  // --- Systems and plant ------------------------------------------------------
  const AHU = addSystem(p, "AHU-01 Air handling unit");
  const FIRE = addSystem(p, "Fire alarm interface");
  const METERS = addSystem(p, "Energy metering");
  const sys = (it: PlantItem, s: string) => {
    setPlantDesign(p, it.id, { system: s });
    return it;
  };
  /** A point, each pin's role set by hand in the order of its pins (v0.6 E27). */
  const pt = (name: string, form: IoPoint["form"], pins: string[], roles: PinRole[] = [], more: Partial<IoPoint> = {}): IoPoint => ({
    name,
    form,
    pins,
    ...(roles.length ? { roles: Object.fromEntries(pins.map((t, i) => [t, roles[i]!]).filter(([, r]) => r)) } : {}),
    ...more,
  });

  // Inside the panel: the power supply and its battery, drawn as plant (there's no supply symbol).
  const PSU = addPlant(p, "PSU-01", "24 V DC power supply unit", ["L", "N", "+", "-", "B+", "B-"], {
    points: [
      pt("Mains", "supply-in", ["L", "N"], ["line", "neutral"]),
      pt("24V out", "supply-out", ["+", "-"], ["+v", "0v"]),
      pt("Battery", "powered-out", ["B+", "B-"], ["signal", "return"]),
    ],
  });
  const BAT = addPlant(p, "BAT-01", "Sealed lead acid standby battery", ["+", "-"], { points: [pt("Charge", "supply-in", ["+", "-"], ["+v", "0v"])] });
  // Both are in the panel (T3): not field plant.
  setPlantDesign(p, PSU.id, { inPanel: true });
  setPlantDesign(p, BAT.id, { inPanel: true });

  // Fire alarm interface (by others) and the firemans override.
  const FA = sys(
    addPlant(p, "FA-IF-01", "Fire alarm interface unit by others", ["1", "2", "3", "4"], {
      points: [pt("Healthy", "contact", ["1", "2"], ["common", "no"]), pt("Stage two", "contact", ["3", "4"], ["common", "no"])],
      power: "others",
    }),
    FIRE,
  );
  const FOS = sys(addPlant(p, "FOS-01", "Firemans override key switch", ["1", "2"], { points: [pt("Override", "contact", ["1", "2"], ["common", "no"])] }), FIRE);

  // Drives and fans.
  // The speed's two last of those with a terminal, so its cable's screen has room for one after them (v0.9 E913).
  const driveTerms = ["DI1", "DCOM", "RO1C", "RO1A", "RO2C", "RO2A", "A+", "B-", "AI1", "AGND", "U", "V", "W", "PE"];
  const drive = (tag: string, desc: string) =>
    sys(
      addPlant(p, tag, desc, driveTerms, {
        // Its comms terminals are a serial port (M7).
        pins: { "A+": { group: "Modbus", port: true }, "B-": { group: "Modbus", port: true } },
        points: [
          pt("Enable", "powered-in", ["DI1", "DCOM"], ["signal", "return"]),
          pt("Run", "contact", ["RO1C", "RO1A"], ["common", "no"]),
          pt("Fault", "contact", ["RO2C", "RO2A"], ["common", "no"]),
          pt("Modbus", "comms", ["A+", "B-"]),
          pt("Speed", "analogue-in", ["AI1", "AGND"], ["signal", "return"]),
        ],
      }),
      AHU,
    );
  const SFD = drive("AHU-01-SF-01-VSD", "Supply fan variable speed drive");
  const EFD = drive("AHU-01-EF-01-VSD", "Extract fan variable speed drive");
  // Running follows the enable, so Simulate has something to follow.
  for (const d of [SFD, EFD]) d.points!.find((x) => x.name === "Run")!.follows = [{ ref: pointRef(d.id, "Enable"), on: true }];
  const SF = sys(addPlant(p, "AHU-01-SF-01", "Supply air fan motor", ["U", "V", "W", "PE"]), AHU);
  const EF = sys(addPlant(p, "AHU-01-EF-01", "Extract air fan motor", ["U", "V", "W", "PE"]), AHU);

  // Dampers: 24 V spring return, open when powered, with end switches that follow.
  const damper = (tag: string, desc: string) => {
    const it = sys(
      addPlant(p, tag, desc, ["1", "2", "S1", "S2", "S4", "S5"], {
        points: [pt("Power", "supply-in", ["1", "2"], ["line", "neutral"]), pt("Open", "contact", ["S1", "S2"], ["common", "no"]), pt("Closed", "contact", ["S4", "S5"], ["common", "no"])],
      }),
      AHU,
    );
    const pw = pointRef(it.id, "Power");
    it.points![1]!.follows = [{ ref: pw, on: true }];
    it.points![1]!.delay = 5;
    it.points![2]!.follows = [{ ref: pw, on: false }];
    return it;
  };
  const DMP1 = damper("AHU-01-DMP-01", "Supply air shutoff damper actuator");
  const DMP2 = damper("AHU-01-DMP-02", "Extract air shutoff damper actuator");

  // Sensors, a valve and the airflow switches. Long tags, on purpose.
  const sensor = (tag: string, desc: string) => sys(addPlant(p, tag, desc, ["S", "C"], { points: [pt("Value", "analogue-out", ["S", "C"], ["signal", "return"], { signal: "Resistance" })] }), AHU);
  const TT1 = sensor("AHU-01-TT-01", "Supply air temperature sensor");
  const TT2 = sensor("AHU-01-TT-02", "Extract air temperature sensor");
  const TT3 = sensor("AHU-01-TT-03", "Outside air temperature sensor");
  const HT1 = sensor("AHU-01-HT-01", "Extract air humidity sensor");
  const dps = (tag: string, desc: string) => sys(addPlant(p, tag, desc, ["C", "NO"], { points: [pt("Proven", "contact", ["C", "NO"], ["common", "no"])] }), AHU);
  const DPS1 = dps("AHU-01-DPS-25-44", "Supply fan airflow pressure switch");
  const DPS2 = dps("AHU-01-DPS-25-45", "Extract fan airflow pressure switch");
  const FLT = dps("AHU-01-DPS-25-46", "Supply filter dirty pressure switch");
  const VLV = sys(
    // Numbered 1 to 3 as the maker numbers them; 24, 0 and Y are what's printed beside them (v0.7 E4).
    addPlant(p, "AHU-01-VLV-01", "Heating coil valve actuator", ["1", "2", "3"], {
      pins: { "1": { id: "24" }, "2": { id: "0" }, "3": { id: "Y" } },
      points: [pt("Power", "supply-in", ["1", "2"], ["line", "neutral"]), pt("Position", "analogue-in", ["3", "2"], ["signal", "return"], { signal: "Voltage" })],
    }),
    AHU,
  );

  // Marks (v0.5 A66): a picture, or letters typed.
  for (const [it, mark, markText] of [
    [DMP1, "damper"], [DMP2, "damper"], [VLV, "valve"],
    [TT1, "other", "T"], [TT2, "other", "T"], [TT3, "other", "T"], [HT1, "other", "RH"],
    [DPS1, "other", "ΔP"], [DPS2, "other", "ΔP"], [FLT, "other", "ΔP"],
  ] as [PlantItem, PlantMark, string?][])
    setPlantDesign(p, it.id, { mark, markText });

  // Comms only: meters on their own bus. No pins.
  const meter = (tag: string, desc: string) => {
    const it = sys(addPlant(p, tag, desc), METERS);
    setPlantDesign(p, it.id, { connects: "comms", protocol: "Modbus RTU" });
    return it;
  };
  const M1 = meter("EM-01", "Main incoming energy meter");
  const M2 = meter("EM-02", "Mechanical services energy meter");

  // Networks.
  const drivesBus = addNetwork(p, "bus", "Modbus RTU");
  drivesBus.name = "Drives bus";
  for (const d of [SFD, EFD]) setPlantDesign(p, d.id, { connects: "both", protocol: "Modbus RTU" });
  putOnNetwork(p, [SFD.id, EFD.id], drivesBus.id);
  const metersBus = addNetwork(p, "bus", "Modbus RTU");
  metersBus.name = "Meters bus";
  putOnNetwork(p, [M1.id, M2.id], metersBus.id);

  // --- The controller ------------------------------------------------------------
  const ctrl = addController(p, "Building controller");
  const modules = {
    host: addModule(p, ctrl.id, { type: "host" }),
    psu: addModule(p, ctrl.id, { type: "psu" }),
    di: addModule(p, ctrl.id, { type: "di", channels: 16 }),
    uio: addModule(p, ctrl.id, { type: "uio", channels: 16 }),
    ao: addModule(p, ctrl.id, { type: "ao", channels: 8 }),
    do: addModule(p, ctrl.id, { type: "do", channels: 8 }),
  };
  // Each module is a device (v0.5 A38, A70): its maker and model are the device's.
  const device = (it: PlantItem, part: string, extra: Partial<ProjectDevice> = {}) =>
    setDevices(p, [`plant:${it.id}`], addProjectDevice(p, { name: `Generic ${part}`, maker: "Generic", part, d: 0, ...newDeviceFor(p, `plant:${it.id}`), ...extra }).id);
  device(modules.host, "HC-100");
  device(modules.psu, "PS-24", { takes: { v: 24, kind: "dc" } });
  device(modules.di, "DI-16X");
  device(modules.uio, "UIO-16X");
  device(modules.ao, "AO-8X");
  device(modules.do, "DO-8X");
  // The host's two serial ports: terminals with nothing to simulate.
  modules.host.terminals = ["1", "2", "3", "4", "5", "6"];
  modules.host.pins = {
    "1": { id: "A+", group: "COM A" },
    "2": { id: "B-", group: "COM A" },
    "3": { id: "GND", group: "COM A" },
    "4": { id: "A+", group: "COM B" },
    "5": { id: "B-", group: "COM B" },
    "6": { id: "GND", group: "COM B" },
  };
  for (const pin of Object.values(modules.host.pins)) pin.port = true;
  // The universal inputs taking sensors are analogue.
  for (const q of modules.uio.points!.slice(0, 4)) q.form = "analogue-in";
  // Each channel's pins' roles (v0.6 E27), set by hand by their printed ids, as Generate's pattern would give them.
  const rolesByIds = (it: PlantItem, byId: Record<string, PinRole>, analogue?: Record<string, PinRole>) => {
    for (const q of it.points ?? []) {
      const map = q.form === "analogue-in" && analogue ? analogue : byId;
      const roles = Object.fromEntries(q.pins.map((t) => [t, map[it.pins?.[t]?.id ?? ""]]).filter(([, r]) => r));
      if (Object.keys(roles).length) q.roles = roles;
    }
  };
  // Its device takes 24 V DC, so its input is +V and 0V (v0.9 E611: a power point's roles follow its device), on L and N.
  rolesByIds(modules.psu, { L: "+v", N: "0v" });
  rolesByIds(modules.di, { I: "input", C: "common" });
  rolesByIds(modules.uio, { IO: "input", C: "common" }, { IO: "signal", C: "return" });
  rolesByIds(modules.ao, { VO: "signal", RET: "return" });
  rolesByIds(modules.do, { C: "common", NO: "no" });
  // Points used in the panel's own circuits, not on a channel.
  const panelOnly = (it: PlantItem, ...names: string[]) => {
    for (const q of it.points ?? []) if (names.includes(q.name)) q.goesTo = "panel";
  };
  panelOnly(PSU, "Battery");
  panelOnly(FA, "Healthy", "Stage two");
  panelOnly(FOS, "Override");
  panelOnly(SFD, "Enable");
  panelOnly(EFD, "Enable");
  panelOnly(DMP2, "Open");
  // Each bus is on one of the host's serial ports (T5).
  drivesBus.port = { plant: modules.host.id, group: "COM A" };
  metersBus.port = { plant: modules.host.id, group: "COM B" };
  const ch = (m: PlantItem, name: string) => ({ module: m.id, point: name });
  const al = (it: PlantItem, point: string, m: PlantItem, channel: string) => allocate(p, it.id, point, ch(m, channel));
  al(SFD, "Run", modules.di, "DI1");
  al(SFD, "Fault", modules.di, "DI2");
  al(EFD, "Run", modules.di, "DI3");
  al(EFD, "Fault", modules.di, "DI4");
  al(DPS1, "Proven", modules.di, "DI5");
  al(DPS2, "Proven", modules.di, "DI6");
  al(DMP1, "Open", modules.di, "DI7");
  al(DMP1, "Closed", modules.di, "DI8");
  al(DMP2, "Closed", modules.di, "DI10");
  al(TT1, "Value", modules.uio, "IO1");
  al(TT2, "Value", modules.uio, "IO2");
  al(TT3, "Value", modules.uio, "IO3");
  al(HT1, "Value", modules.uio, "IO4");
  al(FLT, "Proven", modules.uio, "IO5");
  al(SFD, "Speed", modules.ao, "AO1");
  al(EFD, "Speed", modules.ao, "AO2");
  al(VLV, "Position", modules.ao, "AO3");

  // --- Distributions -------------------------------------------------------------
  // Supplies (v0.6 E29): mains, and the 24 V DC controls, each with its conductors.
  const mains = addSupply(p, { name: "Mains", voltage: 230, system: "1ph", conductors: [{ name: "L", colour: "Bn" }, { name: "N", colour: "Bu" }] });
  const controls = addSupply(p, { name: "Controls", voltage: 24, system: "dc", conductors: [{ name: "24DC", colour: "Rd" }, { name: "0V", colour: "Wh" }] });
  const [mL, mN] = conductorsOf(p, mains.id);
  const [cPlus, cZero] = conductorsOf(p, controls.id);
  const D = { L: mL!, N: mN!, V24: cPlus!, V0: cZero! };
  for (const [d, size] of [[D.L, "2.5"], [D.N, "2.5"], [D.V24, "0.75"], [D.V0, "0.75"]] as const) updateDistribution(p, d.id, { size });
  PSU.points![1]!.follows = [{ ref: pointRef(PSU.id, "Mains"), on: true }];
  PSU.points![2]!.follows = [{ ref: pointRef(PSU.id, "Mains"), on: true }];
  // What the supplies give and the loads take (M11): their devices' (v0.5 A38).
  const plantDevice = (items: PlantItem[], name: string, extra: Partial<ProjectDevice>) =>
    setDevices(p, items.map((it) => `plant:${it.id}`), addProjectDevice(p, { name, maker: "", part: "", d: 0, ...newDeviceFor(p, `plant:${items[0]!.id}`), ...extra }).id);
  plantDevice([PSU], "Power supply 24 V DC", { takes: { v: 230, kind: "ac" }, gives: { v: 24, ac: false } });
  plantDevice([DMP1, DMP2], "Damper actuator 24 V", { takes: { v: 24, kind: "both" } });
  plantDevice([VLV], "Valve actuator 24 V", { takes: { v: 24, kind: "both" } });

  // --- Drawing helpers -------------------------------------------------------------
  let page: Page = p.pages[0]!;
  const add = (symbol: string, x: number, y: number, opts: { rot?: 0 | 90 | 180 | 270; label?: string; params?: Record<string, ParamValue> } = {}) =>
    addElement(p, page.id, symbol, [x, y], opts);
  const w = (a: End, b: End) => connect(p, page.id, [a[0].id, a[1]], [b[0].id, b[1]]);
  const tap = (rail: Element, x: number): End => [rail, String(x - rail.pos[0])];
  const bus = (d: Distribution, x: number, y: number, length: number) => add("busbar", x, y, { params: { dist: d.id, length } });
  const rail = (d: Distribution, x: number, y: number, length: number) => add("rail", x, y, { params: { dist: d.id, length, bothEnds: true } });
  const term = (x: number, y: number, fn?: "earth") => add("terminal", x, y, fn ? { params: { function: fn } } : {});
  // The panel boundary and its terminals, the 0 V rails over them and the field devices under
  // them: raised so a plant's other views fit under its tag on the sheet (v0.6 E28).
  const BOUNDARY = 67;
  // A unit higher for views with ids taller than their numbers (v0.7 E4).
  const FIELD = 72;
  // A module placed with nothing named shows every channel still free (v0.8 E94: a view placed by hand starts blank).
  const view = (it: PlantItem, x: number, y: number, show?: string[]) => placePlantView(p, page.id, it.id, [x, y], show);
  const tag = (it: PlantItem) => `{plant:${it.id}.tag}`;
  /** A field device's two pins, out through two boundary terminals 3 apart (v0.6 E1) to two ends in the panel. */
  const field = (a: End, b: End, dev: Element, pa: string, pb: string, x: number) => {
    const ta = term(x, BOUNDARY);
    const tb = term(x + 3, BOUNDARY);
    w(a, [ta, "1"]);
    w([ta, "2"], [dev, pa]);
    w([dev, pb], [tb, "2"]);
    w([tb, "1"], b);
  };
  /** A screened cable's screen across a field device's cores under the boundary, drained to an earth terminal after the last (v0.9 E913). */
  const screened = (dev: Element, pins: string[]) => {
    const xs = pins.map((t) => xOf(dev, t));
    const [x, end] = [Math.min(...xs), Math.max(...xs)];
    return w([add("screen", x, BOUNDARY + 3, { params: { span: end - x, screened: true } }), "E"], [term(end + 3, BOUNDARY, "earth"), "2"]);
  };
  /** A module channel's two pins. */
  const chPins = (m: PlantItem, name: string) => m.points!.find((x) => x.name === name)!.pins;
  const xOf = (v: Element, pin: string) => terminalPoint(v, pin)![0];
  /** A field device's pins out through boundary terminals straight above them, each to its panel end (v0.8 E88). */
  const through = (dev: Element, pins: [string, End][]) =>
    pins.map(([pin, end]) => {
      const t = term(xOf(dev, pin), BOUNDARY);
      w([t, "2"], [dev, pin]);
      if (end) w(end, [t, "1"]);
      return t;
    });
  // Link ends (A27), paired across sheets once both are drawn: plant is drawn once, on one sheet (v0.8 E88),
  // so what's wired to it from a module's sheet or the host's arrives by link ends. Nothing's typed on them: each says
  // what its wire lands on at the other end (v0.9 E860).
  const ends = new Map<string, { from?: Element; to?: Element }>();
  const endOf = (seg: { from: [string, string]; to: [string, string] }) => page.elements.find((e) => e.symbol === "link" && (e.id === seg.from[0] || e.id === seg.to[0]))!;
  const linkOut = (key: string, from: End, x: number, y: number) => {
    const el = endOf(wire(p, page.id, { terminal: [from[0].id, from[1]] }, { free: [x, y] }));
    ends.set(key, { ...ends.get(key), from: el });
    return el;
  };
  const linkIn = (key: string, x: number, y: number, to: End) => {
    const el = endOf(wire(p, page.id, { free: [x, y] }, { terminal: [to[0].id, to[1]] }));
    ends.set(key, { ...ends.get(key), to: el });
    return el;
  };
  /** A row of link ends, level with one another, straight over the terminals or under the pins they're wired to: each one's words on end past its tip, clear of the wires either side (v0.9 E861). In lines so long, where there's less room. */
  const onEnd = (ends: Element[], width = 0) => {
    for (const el of ends) updateElement(p, page.id, el.id, { params: { ptext: "down", ...(width ? { labelWidth: width } : {}) } });
  };

  // ===========================================================================
  // Sheet 1: incoming supply and 24 V DC. No boundary: the power supply and
  // battery are inside the panel.
  page.title = "Incoming supply and 24 V DC";
  addSection(p, page.id, "INCOMING SUPPLY AND 24 V DC", [2, 2, 146, 84]);
  const inc = add("supply", 14, 8, { label: "230V 1PH+N 50Hz SUPPLY", params: { supply: mains.id } });
  const qMain = add("isolator", 14, 18, { label: "MAIN ISOLATOR", params: { poles: 2, aux: 0, operator: "door", rating: "32 A" } });
  const legs = [w([inc, "L"], [qMain, "1"]), w([inc, "N"], [qMain, "3"])];
  // The incoming cable's legs are field wires, set by hand (v0.8 E82), as a drafter would.
  setWireKind(p, page.id, legs.map((x) => x.id), { field: true });
  const bL = bus(D.L, 10, 28, 60);
  const bN = bus(D.N, 10, 31, 60);
  w([qMain, "2"], tap(bL, 14));
  w([qMain, "4"], tap(bN, 17));
  const fPsu = add("isolator", 30, 38, { params: { function: "breaker", poles: 2, operator: "none", rating: "6 A type C" } });
  w(tap(bL, 30), [fPsu, "1"]);
  w(tap(bN, 33), [fPsu, "3"]);
  const psu = view(PSU, 30, 52);
  w([fPsu, "2"], [psu, "L"]);
  w([fPsu, "4"], [psu, "N"]);
  const bat = view(BAT, 70, 52);
  w([psu, "B+"], [bat, "+"]);
  w([psu, "B-"], [bat, "-"]);
  const r24 = rail(D.V24, 20, 70, 120);
  const r0 = rail(D.V0, 20, 80, 120);
  w([psu, "+"], tap(r24, 34));
  w([psu, "-"], tap(r0, 36));
  const h24 = add("lamp", 100, 75, { label: "24V DC HEALTHY", params: { colour: "Gn" } });
  w(tap(r24, 100), [h24, "+V"]);
  w([h24, "-V"], tap(r0, 100));
  const fSock = add("isolator", 52, 38, { params: { function: "breaker", poles: 2, operator: "none", rating: "10 A type C" } });
  w(tap(bL, 52), [fSock, "1"]);
  w(tap(bN, 55), [fSock, "3"]);
  const sock = add("socket", 52, 50, { label: "13A SOCKET" });
  w([fSock, "2"], [sock, "L"]);
  w([fSock, "4"], [sock, "N"]);
  const pe = add("earth", 60, 49, { params: { type: "protective" } });
  w([sock, "E"], [pe, "E"]);

  // ===========================================================================
  // Sheet 2: fire alarm interface. Three relays, and the enable two relays deep.
  page = addPage(p, "Fire alarm interface and enables");
  setBoundary(p, page.id, BOUNDARY);
  addSection(p, page.id, "FIRE ALARM INTERFACE AND AHU-01 ENABLES", [2, 2, 146, BOUNDARY - 4]);
  let c24 = rail(D.V24, 4, 6, 140);
  let c0 = rail(D.V0, 4, BOUNDARY - 8, 140);
  const faView = view(FA, 12, FIELD);
  const fosView = view(FOS, 36, FIELD);
  // Their labels on two short lines, clear of the coil to the left (v0.8 E95: nothing touches a part).
  const kfHealthy = add("coil", 12, 52, { label: "FIRE ALARM\nHEALTHY" });
  const kfStage2 = add("coil", 24, 52, { label: "STAGE TWO\nALARM" });
  const kfOverride = add("coil", 36, 52, { label: "FIREMANS\nOVERRIDE" });
  field(tap(c24, 12), [kfHealthy, "A1"], faView, "1", "2", 12);
  // The stage two pair is the view's second group, wired straight down onto it.
  const stage2X = terminalPoint(faView, "3")![0];
  field(tap(c24, stage2X), [kfStage2, "A1"], faView, "3", "4", stage2X);
  field(tap(c24, 36), [kfOverride, "A1"], fosView, "1", "2", 36);
  for (const k of [kfHealthy, kfStage2, kfOverride]) w([k, "A2"], tap(c0, k.pos[0]));
  // AHU-01 enable: BMS enable relay, then (fire alarm healthy OR firemans override), then the enable relay.
  const kcBms = add("contact", 56, 14);
  const kfH = add("contact", 56, 26);
  const kfO = add("contact", 64, 26);
  const keAhu = add("coil", 56, 52, { label: "AHU-01\nENABLE RELAY" });
  w(tap(c24, 56), [kcBms, "13"]);
  w([kcBms, "14"], [kfH, "13"]);
  w([kcBms, "14"], [kfO, "13"]);
  w([kfH, "14"], [keAhu, "A1"]);
  w([kfO, "14"], [keAhu, "A1"]);
  w([keAhu, "A2"], tap(c0, 56));
  linkContact(p, kfH.id, kfHealthy.id);
  linkContact(p, kfO.id, kfOverride.id);
  const hFire = add("contact", 80, 26);
  const hFireLamp = add("lamp", 80, 52, { label: "FIRE ALARM\nACTIVATED", params: { colour: "Rd" } });
  w(tap(c24, 80), [hFire, "13"]);
  w([hFire, "14"], [hFireLamp, "+V"]);
  w([hFireLamp, "-V"], tap(c0, 80));
  linkContact(p, hFire.id, kfStage2.id);
  const fireSheet = page;

  // ===========================================================================
  // Sheets 3 and 4: each drive and its fan, drawn once with all its terminals (v0.8 E88). Its enable here;
  // its run, fault and speed by link ends from the modules' sheets; its bus in from the host, looped on
  // to the next drive at its terminals.
  const driveSheet = (drv: PlantItem, fan: PlantItem, key: string, enable: (dv: Element) => void, next: string | null) => {
    page = addPage(p, `${tag(drv)} and ${tag(fan)}`);
    setBoundary(p, page.id, BOUNDARY);
    addSection(p, page.id, `${tag(drv)} {plant:${drv.id}.description}`, [2, 2, 146, BOUNDARY - 4]);
    c24 = rail(D.V24, 4, 6, 140);
    c0 = rail(D.V0, 4, BOUNDARY - 8, 140);
    const dv = view(drv, 14, FIELD);
    const fv = view(fan, xOf(dv, "PE") + 10, FIELD);
    for (const t of ["U", "V", "W", "PE"]) w([dv, t], [fv, t]);
    enable(dv);
    // Run, fault and speed in from the module channels' link ends, and the drives' bus in from the host
    // (or the drive before), on to the next to the right.
    const sig = (pins: [string, string], k: string) => {
      const ts = through(dv, pins.map((x) => [x, null as unknown as End]) as [string, End][]);
      onEnd(ts.map((t, i) => linkIn(`${key}-${k}-${i}`, t.pos[0], 26, [t, "1"])));
      return ts;
    };
    sig(["RO1C", "RO1A"], "run");
    sig(["RO2C", "RO2A"], "fault");
    sig(["AI1", "AGND"], "speed");
    // Its drain straight across and up, clear of the motor's wires beside it.
    const at = xOf(dv, "AGND");
    setManualRoute(p, page.id, screened(dv, ["AI1", "AGND"]).id, [[at + 1, BOUNDARY + 3], [at + 3, BOUNDARY + 3], [at + 3, BOUNDARY + 2]]);
    const bus = sig(["A+", "B-"], "bus");
    // On to the next drive, lower than what the bus in from the host says.
    if (next) bus.forEach((t, i) => linkOut(`${next}-bus-${i}`, [t, "1"], 126, 44 + 3 * i));
    return dv;
  };
  const sfd = driveSheet(SFD, SF, "sfd", (dv) => {
    // Supply drive: AHU enable.
    const keS = add("contact", xOf(dv, "DI1"), 20);
    w(tap(c24, xOf(dv, "DI1")), [keS, "13"]);
    through(dv, [["DI1", [keS, "14"]], ["DCOM", tap(c0, xOf(dv, "DCOM"))]]);
    linkContact(p, keS.id, keAhu.id);
  }, "efd");
  const sfdSheet = page;
  // Extract drive: AHU enable and its damper proven open (the damper's own end switch, on sheet 5).
  let kdOpen: Element | null = null;
  const efd = driveSheet(EFD, EF, "efd", (dv) => {
    const keE = add("contact", xOf(dv, "DI1"), 14);
    kdOpen = add("contact", xOf(dv, "DI1"), 28);
    w(tap(c24, xOf(dv, "DI1")), [keE, "13"]);
    w([keE, "14"], [kdOpen, "13"]);
    through(dv, [["DI1", [kdOpen, "14"]], ["DCOM", tap(c0, xOf(dv, "DCOM"))]]);
    linkContact(p, keE.id, keAhu.id);
  }, null);
  void sfd;
  void efd;
  void sfdSheet;

  // ===========================================================================
  // Sheet 5: the dampers, each drawn once with all its terminals (v0.8 E88): powered open from the AHU
  // enable; the extract damper's open switch to the relay the extract drive waits for; the end switches
  // to their DI channels by link ends.
  page = addPage(p, `${tag(DMP1)} and ${tag(DMP2)}`);
  setBoundary(p, page.id, BOUNDARY);
  addSection(p, page.id, "AHU-01 SUPPLY AND EXTRACT DAMPERS", [2, 2, 146, BOUNDARY - 4]);
  c24 = rail(D.V24, 4, 6, 140);
  c0 = rail(D.V0, 4, BOUNDARY - 8, 140);
  const d1 = view(DMP1, 14, FIELD);
  const d2 = view(DMP2, 74, FIELD);
  for (const d of [d1, d2]) {
    const ke = add("contact", xOf(d, "1"), 20);
    w(tap(c24, xOf(d, "1")), [ke, "13"]);
    through(d, [["1", [ke, "14"]], ["2", tap(c0, xOf(d, "2"))]]);
    linkContact(p, ke.id, keAhu.id);
  }
  const sw = (d: Element, k: string, pins: [string, string]) =>
    onEnd(through(d, pins.map((x) => [x, null as unknown as End]) as [string, End][]).map((t, i) => linkIn(`${k}-${i}`, t.pos[0], 34, [t, "1"])));
  sw(d1, "dmp1-open", ["S1", "S2"]);
  sw(d1, "dmp1-closed", ["S4", "S5"]);
  sw(d2, "dmp2-closed", ["S4", "S5"]);
  // The extract damper's open switch, fed from 24 V, to its open relay here, clear to the right.
  const kd = add("coil", 110, 52, { label: `${tag(DMP2)}\nOPEN RELAY` });
  through(d2, [["S1", tap(c24, xOf(d2, "S1"))], ["S2", [kd, "A1"]]]);
  w([kd, "A2"], tap(c0, 110));
  // Its contact is on sheet 4, in the extract drive's enable.
  linkContact(p, kdOpen!.id, kd.id);

  // ===========================================================================
  // Sheet 5: the controller map, host and power supply module.
  page = addPage(p, "Controller: map, host and power supply");
  addSection(p, page.id, "BUILDING CONTROLLER", [2, 2, 146, 84]);
  add("ctrlmap", 6, 8, { params: { ctrl: ctrl.id, width: 120 } });
  c24 = rail(D.V24, 4, BOUNDARY - 10, 80);
  c0 = rail(D.V0, 4, BOUNDARY - 6, 80);
  const host = view(modules.host, 14, 40);
  // COM A: the drives' bus, to the supply drive's terminals by link ends and looped on there to the
  // extract drive's (v0.8 E88: each drive drawn once, on its own sheet).
  onEnd(["1", "2"].map((pin, i) => linkOut(`sfd-bus-${i}`, [host, pin], xOf(host, pin), 46)), 9);
  // Clear of the host, now its name band is inside its outline (v0.8 E144).
  const psuM = view(modules.psu, 52, 40);
  const psuPins = chPins(modules.psu, modules.psu.points![0]!.name);
  w([psuM, psuPins[0]!], tap(c24, 52));
  w([psuM, psuPins[1]!], tap(c0, 56));

  // ===========================================================================
  // Sheets 6–9: one module each, field devices below the boundary.
  const moduleSheet = (m: PlantItem, title: string, wires: { dev: PlantItem | string; point?: string; channel: string; pins?: [string, string] }[], { field = 6, lines = 0 } = {}) => {
    page = addPage(p, title);
    setBoundary(p, page.id, BOUNDARY);
    addSection(p, page.id, title.toUpperCase(), [2, 2, 146, BOUNDARY - 4]);
    const mv = view(m, 8, 30);
    let x = field;
    const out: [string, string][] = [];
    for (const wd of wires) {
      const [sig, com] = chPins(m, wd.channel);
      if (typeof wd.dev === "string") {
        // Drawn on its own sheet (v0.8 E88): the channel's two pins go there by link ends.
        out.push([`${wd.dev}-0`, sig!], [`${wd.dev}-1`, com!]);
        continue;
      }
      const dp = wd.dev.points!.find((q) => q.name === wd.point)!;
      const pins = wd.pins ?? [dp.pins[0]!, dp.pins[1]!];
      const dv = view(wd.dev, x, FIELD);
      devView.set(wd.dev.id, dv);
      through(dv, [[pins[0], [mv, sig!]], [pins[1], [mv, com!]]]);
      // An analogue signal's in a screened cable, its device's other cores with it.
      if (/^analogue/.test(dp.form)) screened(dv, wd.dev.points!.flatMap((q) => q.pins));
      x += 14;
    }
    // Straight under their pins, below the points' names there; a common two channels share has one either side of it.
    onEnd(
      out.map(([key, pin]) => {
        const on = out.filter((o) => o[1] === pin);
        return linkOut(key, [mv, pin], xOf(mv, pin) + (on.length > 1 ? 2 * on.findIndex((o) => o[0] === key) - 1 : 0), 43);
      }),
      lines,
    );
    return page;
  };
  const devView = new Map<string, Element>();
  moduleSheet(modules.di, "Controller: digital inputs", [
    { dev: "sfd-run", channel: "DI1" },
    { dev: "sfd-fault", channel: "DI2" },
    { dev: "efd-run", channel: "DI3" },
    { dev: "efd-fault", channel: "DI4" },
    { dev: DPS1, point: "Proven", channel: "DI5" },
    { dev: DPS2, point: "Proven", channel: "DI6" },
    { dev: "dmp1-open", channel: "DI7" },
    { dev: "dmp1-closed", channel: "DI8" },
    { dev: "dmp2-closed", channel: "DI10" },
  ], { field: 30 });
  moduleSheet(modules.uio, "Controller: universal inputs", [
    { dev: TT1, point: "Value", channel: "IO1" },
    { dev: TT2, point: "Value", channel: "IO2" },
    { dev: TT3, point: "Value", channel: "IO3" },
    { dev: HT1, point: "Value", channel: "IO4" },
    { dev: FLT, point: "Proven", channel: "IO5" },
  ]);
  const aoSheet = moduleSheet(modules.ao, "Controller: analogue outputs", [
    { dev: "sfd-speed", channel: "AO1" },
    { dev: "efd-speed", channel: "AO2" },
    { dev: VLV, point: "Position", channel: "AO3", pins: ["3", "2"] },
  ], { field: 66, lines: 9 });
  // The valve's 24 V on the same sheet, from the panel's rails: its one view, with all its terminals (v0.8 E88).
  {
    page = aoSheet;
    c24 = rail(D.V24, 4, 6, 140);
    c0 = rail(D.V0, 4, BOUNDARY - 8, 140);
    const vv = devView.get(VLV.id)!;
    through(vv, [["1", tap(c24, xOf(vv, "1"))]]);
    void c0;
  }
  // DO-8: DO1 switches the BMS enable relay that heads the AHU enable.
  page = addPage(p, "Controller: digital outputs");
  setBoundary(p, page.id, BOUNDARY);
  addSection(p, page.id, "CONTROLLER: DIGITAL OUTPUTS", [2, 2, 146, BOUNDARY - 4]);
  c24 = rail(D.V24, 4, 6, 140);
  c0 = rail(D.V0, 4, BOUNDARY - 8, 140);
  const dov = view(modules.do, 8, 30);
  const [doC, doNo] = chPins(modules.do, "DO1");
  const kc = add("coil", 60, 52, { label: "AHU-01\nBMS ENABLE RELAY" });
  w(tap(c24, 60), [dov, doC!]);
  w([dov, doNo!], [kc, "A1"]);
  w([kc, "A2"], tap(c0, 60));
  linkContact(p, kcBms.id, kc.id);

  // --- Link ends between sheets ------------------------------------------------------
  for (const [key, e] of ends) {
    if (!e.from || !e.to) throw new Error(`Link ${key} has ${e.from ? "no destination" : "no source"}`);
    pairLinkEnds(p, e.from.id, e.to.id);
  }

  // ===========================================================================
  // Sheet 10: the network diagram.
  placeNetworkSheet(p);

  // --- What's asked of the logic (v0.9 E865) --------------------------------------
  // The supply fan drive is never enabled while the fire alarm isn't healthy,
  // unless the firemans override is on: two conditions, all of them (T1).
  askNever(p, pointRef(SFD.id, "Enable"), [{ ref: pointRef(FA.id, "Healthy"), on: false }, { ref: pointRef(FOS.id, "Override"), on: false }]);
  // The extract fan drive is never enabled before its damper is open.
  askNever(p, pointRef(EFD.id, "Enable"), [{ ref: pointRef(DMP2.id, "Open"), on: false }]);

  // --- Devices: a generic one for each kind of part, and each plant, with none (v0.9 E913) -----
  giveDevices(p, (kind, el) =>
    kind === "relay"
      ? ["Relay 24 V DC, four changeover", { takes: { v: 24, kind: "dc" } }]
      : kind === "lamp"
        ? ["Indicator lamp 22 mm, 24 V DC", { takes: { v: 24, kind: "dc" } }]
        : // The isolator's handle goes through the door.
          el?.params.operator === "door"
          ? ["", { cutout: "22.5" }]
          : undefined,
  );

  // ===========================================================================
  // Sheets 11–12: the backplate and the door, at true scale.
  {
    const encl = { w: 800, h: 1200 };
    // Surfaces of the panel (v0.9 E1), each shown on its layout sheet.
    const back = addGaPage(p, "Backplate", { scale: fitScale(encl.w, encl.h), enclosure: encl, view: "backplate" });
    const backSheet = addLayoutSheet(p, "General arrangement: backplate");
    placeView(p, backSheet.id, back.id);
    // Laid out on the plate, 25 mm in from the enclosure: 750 × 1150, measured from its corner (v0.5 A58).
    addGaItem(p, back.id, { kind: "trunking", x: 0, y: 25, w: 40, h: 1100, depth: 60 });
    addGaItem(p, back.id, { kind: "trunking", x: 710, y: 25, w: 40, h: 1100, depth: 60 });
    const rails = [135, 395, 655, 915];
    // The third rail stops short of the service socket, which is screwed to the plate at its end (v0.9 E219).
    for (const y of rails) {
      addGaItem(p, back.id, { kind: "rail", x: 55, y: y - 17.5, w: y === rails[2] ? 440 : 640, h: 35 });
      // Meeting the uprights (v0.9 E913).
      addGaItem(p, back.id, { kind: "trunking", x: 40, y: y + 70, w: 670, h: 60, depth: 60 });
    }
    // The earth bar under the last trunking, as one commonly found in a panel.
    addEarthBar(p, back.id, [240, 1080]);
    // The panel's own plant with the parts: its power supply and its battery (v0.9 E913).
    const all = gaCandidates(p, () => "").filter((c) => !c.door && !c.modules?.some((m) => Object.values(modules).some((x) => x.id === m.id)));
    for (const c of all.filter((c) => c.refs?.[0] === sock.id)) addGaItem(p, back.id, { kind: "device", x: 525, y: rails[2]! - c.h / 2, w: c.w, h: c.h, refs: c.refs });
    // The strip (v0.9 E397) laid on its rail as blocks, in the order it was listed, at its length as built.
    const cands = withStrips(p, all.filter((c) => c.refs?.[0] !== sock.id));
    let r = 0;
    let x = 65;
    for (const c of cands) {
      if (x + c.w > 685) {
        r++;
        x = 65;
      }
      if (r >= rails.length) break;
      if (isStripCand(c)) layStripAt(p, back.id, c.strip, x, rails[r]!);
      else addGaItem(p, back.id, { kind: "device", x, y: rails[r]! - c.h / 2, w: c.w, h: c.h, refs: c.refs, ...(c.modules ? { module: c.modules[0]!.id } : {}) });
      x += c.w + 5;
    }
    // The controller's modules on the last rail, in rail order.
    // Its corner, so the modules snap onto the rail's middle (v0.8.x11, E287: given the rail's line, they hung onto the
    // trunking under it).
    placeModulesOnGa(p, back.id, Object.values(modules).map((m) => m.id), [65, rails[3]! - 50]);
    const front = addGaPage(p, "Door", { scale: fitScale(encl.w, encl.h), enclosure: encl, view: "door-front", leaves: [{ w: 800, hinge: "left" }] });
    const frontSheet = addLayoutSheet(p, "General arrangement: door front", backSheet.id);
    placeView(p, frontSheet.id, front.id);
    const door = gaCandidates(p, (el) => el.tag).filter((c) => c.door && !c.part);
    door.forEach((c, i) => addGaItem(p, front.id, { kind: "device", x: 120 + i * 80, y: 400, w: c.w, h: c.h, refs: c.refs, cutout: "22.3" }));
    const handle = gaCandidates(p, (el) => el.tag).find((c) => c.part === "handle")!;
    addGaItem(p, front.id, { kind: "device", x: 600, y: 400 - handle.h / 2 + 15, w: handle.w, h: handle.h, refs: handle.refs, part: "handle" });
    addGaItem(p, front.id, { kind: "label", x: 120, y: 200, w: 400, h: 60, text: "BMS-01\nAIR HANDLING CONTROL PANEL", textMm: 10 });
    const items = (p.pages.find((x) => x.id === front.id)!.gaItems ?? []).filter((it) => it.kind === "device");
    if (items.length)
      addGaDim(p, front.id, {
        axis: "h",
        style: "chain",
        points: [{ v: 0, item: ENCL, edge: "start" }, ...items.map((it) => ({ v: it.x + it.w / 2, item: it.id, edge: "mid" as const }))],
        at: 340,
      });
  }

  // --- Finish ---------------------------------------------------------------------
  void fireSheet;
  // Each point that reaches the controller by a relay, on its channel (v0.9 E913), before the wires are routed round the names
  // the modules' sheets print for them: the supply drive's enable on DO1.
  refreshConductors(p);
  onDrawnChannels(p);
  for (const pg of p.pages) routePage(avoid, pg);
  renumber(p);
  refreshConductors(p);
  // Every panel wire has a colour (v0.8 E273): those left without take their supply's, else a signal's pink.
  colourTheRest(p);
  // Its devices say what their parts are drawn with (v0.8 E291).
  fillDevicesFromParts(p);
  // The panel on one canvas (v0.9 E12): its surfaces laid out as a net, as E8's *Unfolded* laid them.
  // The panel (v0.9 E85): its other surfaces with its door and its backplate.
  ensurePanel(p, { d: 300 });
  // Every power point given its voltage (v0.9 E611, required): its device's where it says, else what it is.
  giveVoltages(p, { "BAT-01": "24 V DC" });
  // A network's blocks brought up to their wires, as Ferrule does as it opens one (v0.9 E771).
  syncSetBlocks(p);
  arrangeAsNet(p);
  return {
    project: p,
    plant: { PSU, BAT, FA, FOS, SFD, EFD, SF, EF, DMP1, DMP2, TT1, TT2, TT3, HT1, DPS1, DPS2, FLT, VLV, M1, M2 },
    modules,
  };
}

/** Built once a test run, each test given a copy (E851). */
export const buildBms01 = once("bms01", build);
