/**
 * The CP-02 fixture (docs/benchmark-cp02.md): a 33-sheet BMS control panel,
 * redrawn generically from a set the user supplied. Every name in it is
 * invented: the building, the client, the plant, the makers and the parts.
 *
 * Drawn entirely through the core operations, as the editor and the MCP
 * tools draw. Tags, terminal and wire numbers come from Renumber.
 *
 * - A door-interlocked isolator; a control transformer with a breaker on
 *   each side giving CCT and 0 V; CCT switched to FCCT through the fire
 *   alarm and emergency stop relays, and FCCT to PCCT through the two
 *   pressurisation units' healthy relays; a lamp test onto every lamp.
 * - Volt-free alarms (lifts, pressurisation units, trace heating) each
 *   through a relay to a lamp and a digital input.
 * - Heat pumps, air handling units, extract fans and a door curtain on
 *   hand-off-auto selectors, Auto through a digital output, each with an
 *   enable relay, its lamp, a fault relay and filter or flow switches.
 * - A UPS in the panel, its output carrying on from its battery, feeding a
 *   socket, a network transformer and a 24 V DC power supply; a network switch and a
 *   display; a controller with two universal, four digital input and two
 *   digital output modules (E22's addresses on the network).
 * - Heat pump 2's isolation valves on the first output module's second sheet.
 * - The door with its lamps, selectors and legend plates, a detail of the
 *   plates at 1:5, and the backplate.
 */
import { fillDevicesFromParts, giveDevices } from "./devicefill";
import { isStripCand, layStripAt, withStrips } from "./strips";
import type { Avoid } from "libavoid-js";
import { colourTheRest } from "./colours";
import { setAddress, setNetworkSetting } from "../core/addresses";
import { refreshConductors } from "../core/conductors";
import { addController, addModule, placeModulesOnGa } from "../core/controllers";
import { addSystem, allocate, setPlantDesign } from "../core/design";
import { deviceRows, newDeviceFor } from "../core/devicerows";
import type { ProjectDevice } from "../core/devices";
import { ENCL, detailSpace, fitScale, gaCandidates } from "../core/ga";
import { type Element, type IoPoint, type Page, type ParamValue, type PinRole, type PlantItem, type PlantMark, type Project, newProject } from "../core/model";
import type { ModulePattern } from "../core/modules";
import { addNetwork, putOnNetwork } from "../core/network";
import { pointRef } from "../core/points";
import { arrangeAsNet, ensurePanel,
  addEarthBar,
  addElement,
  addGaItem,
  addGaPage,
  addLayoutSheet,
  placeView,
  addPage,
  addPlant,
  addProjectDevice,
  addRevision,
  addSection,
  addSupply,
  addSwitchedLine,
  conductorsOf,
  connect,
  linkContact,
  pairLinkEnds,
  placePlantView,
  setBoundary,
  setDevices,
  setFlip,
  setGroupSide,
  updateDistribution,
  updateElement,
  setLampTestFeed,
  updateProjectInfo,
  updateRevision,
  wire,
  setWireKind,
  setWireLabelAt,
  setManualRoute,
  setStripSettings,
} from "../core/ops";
import { renumber } from "../core/renumber";
import { routePage } from "../core/routing";
import { localGeometry, terminalPoint } from "../core/symbols";
import { syncSetBlocks } from "../core/runs";
import { slideCodesClear } from "./railcodes";
import { giveVoltages } from "./voltages";
import { once } from "./once";
import { putOnChannel } from "../core/wiredchannels";
import { onDrawnChannels } from "./drawnchannels";
import { staysLivePlate } from "./liveplate";

type End = [Element, string];

interface Cp02 {
  project: Project;
  /** Plant by a short name, for tests. */
  plant: Record<string, PlantItem>;
  /** The controller's modules, in rail order. */
  modules: PlantItem[];
  /** Parts by a short name, for tests. */
  parts: Record<string, Element>;
}

// The panel boundary and where field devices hang below it.
const B = 58;
const F = 66;
// Rails across the top of a control sheet, and the 0 V rail above the boundary.
const Y = { cct: 5, fcct: 7, pcct: 9, lt: 11, v0: 52 };
// Coils and lamps sit on the 0 V rail; the contacts that feed lamps above them.
const COIL_Y = 46;
// Lamps above the coils' contact lists, which are drawn beside each coil.
const LAMP_Y = 30;
const LAMP_CONTACT_Y = 23;
/**
 * Parts set a unit or two off their row (v0.8 E95), by sheet, part and x: with the parts at 4 units, these
 * keep their wires as clear of other parts' text as they were at 6.
 */
const NUDGE: Record<string, number> = { "3:coil:20": -2, "11:coil:30": -1, "11:coil:62": 1, "12:coil:62": 1 };
// A relay's lamp is this far right of its coil, clear of the coil's contact list.
const LAMP_DX = 12;
// Module sheets: the boundary, and their field devices under it.
const MB = 66;
const MF = 74;

function build(avoid: Avoid | null): Cp02 {
  const p = newProject("cp-02", "Example Tower");
  updateProjectInfo(p, {
    panelName: "CP-02 PLANT ROOM CONTROL PANEL",
    client: "Example Client",
    jobNo: "J0005",
    drawingNo: "CP02-E",
    drawnBy: "FERRULE",
    drawnDate: "25/09/26",
  });
  // A fixed serial (v0.8 E7), so the fixture prints the same every build; one added from the project list gets its own.
  p.project.serialNo = "100-2026-003";
  updateRevision(p, 0, { date: "25/09/26", drawnBy: "FERRULE", description: "First issue", status: "For approval" });
  addRevision(p, { date: "28/10/26", drawnBy: "FERRULE", description: "Issued for construction", status: "Issued for construction" });
  addRevision(p, { date: "12/11/26", drawnBy: "FERRULE", description: "As built", status: "As built" });

  // --- Systems --------------------------------------------------------------------
  const SYS = {
    life: addSystem(p, "Life safety"),
    lifts: addSystem(p, "Lifts"),
    heat: addSystem(p, "Heat pumps"),
    air: addSystem(p, "Air handling"),
    extract: addSystem(p, "Extract and door curtain"),
    trace: addSystem(p, "Trace heating"),
    met: addSystem(p, "Metering and supplies"),
  };
  const sys = (it: PlantItem, s: string) => {
    setPlantDesign(p, it.id, { system: s });
    return it;
  };
  /** A point, each pin's role set by hand in the order of its pins. */
  const pt = (name: string, form: IoPoint["form"], pins: string[], roles: (PinRole | "")[] = [], more: Partial<IoPoint> = {}): IoPoint => ({
    name,
    form,
    pins,
    ...(roles.length ? { roles: Object.fromEntries(pins.map((t, i) => [t, roles[i]!]).filter(([, r]) => r)) } : {}),
    ...more,
  });
  const marked = (it: PlantItem, mark: PlantMark, markText?: string) => {
    setPlantDesign(p, it.id, { mark, markText });
    return it;
  };
  const contactPt = (name: string, a: string, b: string) => pt(name, "contact", [a, b], ["common", "no"]);
  /** Points the panel's own circuits use, not a channel. */
  const panelOnly = (it: PlantItem, ...names: string[]) => {
    for (const q of it.points ?? []) if (names.includes(q.name)) q.goesTo = "panel";
    return it;
  };

  // --- Plant ------------------------------------------------------------------------
  // In the panel: the UPS the mains pass through, the 24 V DC power supply, the network switch, the display.
  // The UPS: mains in, and its output a supply of its own that stays on from its battery. The output
  // follows the mains in, or the UPS not faulted: click its fault on to stand for a flat battery.
  const UPS = addPlant(p, "UPS-01", "Uninterruptible power supply, 230 V, 1 kVA", ["1", "3", "2", "4", "5", "6"], {
    pins: { "1": { id: "L", group: "IN" }, "3": { id: "N", group: "IN" }, "2": { id: "L", group: "OUT" }, "4": { id: "N", group: "OUT" }, "5": { id: "C", group: "FAULT" }, "6": { id: "NO", group: "FAULT" } },
    points: [pt("Mains in", "supply-in", ["1", "3"], ["line", "neutral"]), pt("Output", "supply-out", ["2", "4"], ["line", "neutral"]), contactPt("Fault", "5", "6")],
  });
  UPS.points![1]!.follows = [
    { ref: `plant:${UPS.id}:Mains in`, on: true },
    { ref: `plant:${UPS.id}:Fault`, on: false },
  ];
  UPS.points![1]!.join = "or";
  const PSU = marked(
    addPlant(p, "PSU-01", "24 V DC 60 W power supply", ["L", "N", "E", "+", "-"], {
      points: [pt("Mains", "supply-in", ["L", "N", "E"], ["line", "neutral", "earth"]), pt("24V out", "supply-out", ["+", "-"], ["+v", "0v"])],
    }),
    "power-supply",
  );
  const NSW = addPlant(p, "NSW-01", "Network switch, five ports, 24 V AC", ["G", "G0", "~P1", "~P2", "~P3", "~P4", "~P5"], {
    pins: Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`~P${n}`, { id: `PORT ${n}`, group: "Ethernet", shownAs: "ethernet" }])),
    points: [pt("Power", "supply-in", ["G", "G0"], ["line", "neutral"])],
  });
  const DSP = addPlant(p, "DSP-01", "Touchscreen display, on the door", ["+", "-", "~ETH"], {
    pins: { "~ETH": { id: "ETH", group: "Ethernet", shownAs: "ethernet" } },
    points: [pt("Power", "supply-in", ["+", "-"], ["+v", "0v"])],
  });
  for (const it of [UPS, PSU, NSW, DSP]) setPlantDesign(p, it.id, { inPanel: true });
  // E324 (v0.8.x13): the switch is network equipment, its five ports as they were drawn.
  NSW.equipment = "switch";
  NSW.ports = [1, 2, 3, 4, 5].map((i) => ({ key: `~P${i}`, kind: "ethernet" as const, name: `PORT ${i}` }));
  PSU.points![1]!.follows = [{ ref: `plant:${PSU.id}:Mains`, on: true }];

  // In the field.
  // A remote stop, healthy till it's pressed (v0.9 E913: plant, as all that's drawn in the field is).
  const ES = panelOnly(sys(addPlant(p, "ES-01", "Emergency stop, plant room door", ["1", "2"], { points: [contactPt("Healthy", "1", "2")] }), SYS.life), "Healthy");
  const FAI = panelOnly(sys(addPlant(p, "FAI-01", "Fire alarm interface (by others)", ["1", "2"], { points: [contactPt("Healthy", "1", "2")] }), SYS.life), "Healthy");
  const SEF = panelOnly(sys(addPlant(p, "SEF-01", "Firefighters smoke extract (by others)", ["1", "2"], { power: "others", points: [contactPt("Running", "1", "2")] }), SYS.life), "Running");
  const pu = (tag: string, desc: string) => panelOnly(sys(addPlant(p, tag, desc, ["1", "2"], { power: "others", points: [contactPt("Healthy", "1", "2")] }), SYS.heat), "Healthy");
  const PU = [pu("PU-01", "Heating pressurisation unit (by others)"), pu("PU-02", "Chilled water pressurisation unit (by others)")];
  const lift = (n: number) =>
    panelOnly(
      sys(addPlant(p, `LIFT-${n}`, `Lift ${n} (by others)`, ["1", "2", "3", "4"], { power: "others", points: [contactPt("Non-critical fault", "1", "2"), contactPt("Critical fault", "3", "4")] }), SYS.lifts),
      "Non-critical fault",
      "Critical fault",
    );
  const LIFT = [1, 2, 3, 4, 5, 6, 7].map(lift);
  const dps = (tag: string, desc: string, s: string) => marked(panelOnly(sys(addPlant(p, tag, desc, ["1", "2"], { points: [contactPt("Proven", "1", "2")] }), s), "Proven"), "delta-p");
  /** Plant by others, enabled by the panel joining two terminals, with a volt-free fault. */
  const enabled = (tag: string, desc: string, s: string, mark?: PlantMark, more: IoPoint[] = [], extraPins: string[] = []) => {
    const it = sys(
      addPlant(p, tag, desc, ["1", "2", "3", "4", ...extraPins], { power: "others", points: [pt("Enable", "dry-in", ["1", "2"], ["common", "input"]), contactPt("Fault", "3", "4"), ...more] }),
      s,
    );
    if (mark) marked(it, mark);
    return panelOnly(it, "Enable", "Fault");
  };
  const HP1 = enabled("HP-01", "Air source heat pump 1 (by others)", SYS.heat, "pump");
  const HP2 = sys(
    addPlant(p, "HP-02", "Air source heat pump 2, heating and cooling (by others)", ["1", "2", "3", "4", "5", "6"], {
      power: "others",
      points: [pt("Heating", "dry-in", ["1", "2"], ["common", "input"]), pt("Cooling", "dry-in", ["3", "4"], ["common", "input"]), contactPt("Fault", "5", "6")],
    }),
    SYS.heat,
  );
  marked(panelOnly(HP2, "Heating", "Cooling", "Fault"), "pump");
  // Heat pump 2's isolation valves: 24 V AC, driven open, an end switch made once open.
  const isoValve = (n: number, what: string) => {
    const it = marked(
      panelOnly(
        sys(
          addPlant(p, `HP-02-MV-0${n}`, `Heat pump 2 ${what} isolation valve`, ["G", "G0", "Y", "S1", "S2"], {
            points: [pt("Power", "supply-in", ["G", "G0"], ["line", "neutral"]), pt("Drive open", "powered-in", ["Y", "G0"], ["signal", "return"]), contactPt("Open", "S1", "S2")],
          }),
          SYS.heat,
        ),
        "Open",
      ),
      "valve",
    );
    it.points![2]!.follows = [{ ref: pointRef(it.id, "Drive open"), on: true }];
    it.points![2]!.delay = 10;
    return it;
  };
  const MV = [isoValve(1, "heating flow"), isoValve(2, "heating return"), isoValve(3, "chilled flow"), isoValve(4, "chilled return")];
  const HP_DP = [dps("HP-01-DPS-01", "Heat pump 1 chilled water flow switch", SYS.heat), dps("HP-01-DPS-02", "Heat pump 1 heating water flow switch", SYS.heat), dps("HP-02-DPS-01", "Heat pump 2 flow switch", SYS.heat)];
  const AHU = [enabled("AHU-01", "Air handling unit 1 (by others)", SYS.air), enabled("AHU-02", "Air handling unit 2 (by others)", SYS.air)];
  const AHU_DP = AHU.map((a, i) => [
    dps(`AHU-0${i + 1}-DPS-01`, `Air handling unit ${i + 1} supply panel filter switch`, SYS.air),
    dps(`AHU-0${i + 1}-DPS-02`, `Air handling unit ${i + 1} supply bag filter switch`, SYS.air),
    dps(`AHU-0${i + 1}-DPS-03`, `Air handling unit ${i + 1} extract panel filter switch`, SYS.air),
  ]);
  const EF1 = enabled("EF-01", "Toilet extract fan (by others)", SYS.extract, "fan", [pt("Speed", "analogue-in", ["5", "6"], ["signal", "return"], { signal: "Voltage" })], ["5", "6"]);
  const EF = [EF1, enabled("EF-02", "Accessible toilet extract fan (by others)", SYS.extract, "fan"), enabled("EF-03", "Store extract fan (by others)", SYS.extract, "fan")];
  const EF_DP = EF.map((f, i) => dps(`EF-0${i + 1}-DPS`, `${f.description.replace(" (by others)", "")} airflow switch`, SYS.extract));
  const DC = enabled("DC-01", "Terrace door curtain (by others)", SYS.extract);
  const th = (n: number, where: string) => panelOnly(sys(addPlant(p, `TH-0${n}`, `${where} trace heating (by others)`, ["1", "2"], { power: "others", points: [contactPt("Fault", "1", "2")] }), SYS.trace), "Fault");
  const TH = [th(1, "Roof"), th(2, "Accessible toilet"), th(3, "Toilet"), th(4, "Store")];
  const sb = (n: number) => sys(addPlant(p, `SB-0${n}`, `Incoming supply breaker ${n} status (by others)`, ["1", "2"], { points: [contactPt("Closed", "1", "2")] }), SYS.met);
  const SB = [sb(1), sb(2)];
  const wm = (n: number, where: string) => marked(sys(addPlant(p, `WM-0${n}`, `${where} water meter`, ["1", "2"], { points: [{ ...contactPt("Pulse", "1", "2"), signal: "Pulse" }] }), SYS.met), "usage-meter");
  const WM = [wm(1, "Toilet"), wm(2, "Accessible toilet"), wm(3, "Store")];
  const ATS = sys(
    addPlant(p, "ATS-04", "Lift 4 transfer switch (by others)", ["1", "2", "3", "4", "5", "6", "7", "8"], {
      power: "others",
      points: [contactPt("On primary", "1", "2"), contactPt("On secondary", "3", "4"), contactPt("On bypass", "5", "6"), contactPt("Off", "7", "8")],
    }),
    SYS.lifts,
  );
  // Sensors on the universal inputs.
  const temp = (tag: string, desc: string, s: string) => marked(sys(addPlant(p, tag, desc, ["S", "C"], { points: [pt("Value", "analogue-out", ["S", "C"], ["signal", "return"], { signal: "Resistance" })] }), s), "other", "T");
  const flow = (tag: string, desc: string) =>
    marked(
      sys(
        addPlant(p, tag, desc, ["+", "S", "0V"], {
          points: [pt("Power", "supply-in", ["+", "0V"], ["+v", "0v"]), pt("Value", "analogue-out", ["S", "0V"], ["signal", "return"], { signal: "Current" })],
        }),
        SYS.heat,
      ),
      "usage-meter",
    );
  const dpt = (tag: string, desc: string) =>
    marked(
      sys(
        addPlant(p, tag, desc, ["G", "G0", "S"], {
          points: [pt("Power", "supply-in", ["G", "G0"], ["line", "neutral"]), pt("Value", "analogue-out", ["S", "G0"], ["signal", "return"], { signal: "Voltage" })],
        }),
        SYS.air,
      ),
      "delta-p",
    );
  const FLOW = [flow("HP-01-FM-01", "Heat pump 1 chilled water flow meter"), flow("HP-01-FM-02", "Heat pump 1 heating water flow meter"), flow("HP-02-FM-01", "Heat pump 2 chilled water flow meter"), flow("HP-02-FM-02", "Heat pump 2 heating water flow meter")];
  const hpTemps = (n: number) => [
    temp(`HP-0${n}-TT-01`, `Heat pump ${n} heating flow temperature`, SYS.heat),
    temp(`HP-0${n}-TT-02`, `Heat pump ${n} heating return temperature`, SYS.heat),
    temp(`HP-0${n}-TT-03`, `Heat pump ${n} chilled flow temperature`, SYS.heat),
    temp(`HP-0${n}-TT-04`, `Heat pump ${n} chilled return temperature`, SYS.heat),
  ];
  const HP_TT = [hpTemps(1), hpTemps(2)];
  const ahuTemps = (n: number) => [
    temp(`AHU-0${n}-TT-01`, `Air handling unit ${n} supply temperature`, SYS.air),
    temp(`AHU-0${n}-TT-02`, `Air handling unit ${n} return temperature`, SYS.air),
    temp(`AHU-0${n}-TT-03`, `Air handling unit ${n} on heat recovery temperature`, SYS.air),
    temp(`AHU-0${n}-TT-04`, `Air handling unit ${n} off heat recovery temperature`, SYS.air),
  ];
  const AHU_TT = [ahuTemps(1), ahuTemps(2)];
  const AHU_PT = [1, 2].map((n) => [dpt(`AHU-0${n}-PT-01`, `Air handling unit ${n} remote pressure sensor 1`), dpt(`AHU-0${n}-PT-02`, `Air handling unit ${n} remote pressure sensor 2`)]);

  // --- The controller -----------------------------------------------------------------------
  const ctrl = addController(p, "Plant room controller");
  // Its device takes 24 V AC, so G and G0 are Line and Neutral (v0.9 E611: a power point's roles follow its device).
  const psuM = addModule(p, ctrl.id, { type: "psu", pattern: { ids: "G G0 ⊥", roles: { G: "line", G0: "neutral", "⊥": "earth" } } });
  const host = addModule(p, ctrl.id, { type: "host" });
  host.terminals = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "~ETHERNET1", "~ETHERNET2", "~USB"];
  host.pins = {
    ...Object.fromEntries(
      [1, 2, 3].flatMap((k) =>
        ["+", "-", "GND"].map((id, i) => [String(3 * (k - 1) + i + 1), { id, group: `RS-485 ${k}`, port: true }]),
      ),
    ),
    "~ETHERNET1": { id: "PRIMARY", group: "Ethernet", shownAs: "ethernet" },
    "~ETHERNET2": { id: "SECONDARY", group: "Ethernet", shownAs: "ethernet" },
    "~USB": { id: "USB", group: "USB", shownAs: "usb-a" },
  };
  const uioPattern: Partial<ModulePattern> = { ids: "IO C", group: "IO#", roles: { IO: "input", C: "common" } };
  const UIO = [addModule(p, ctrl.id, { type: "uio", channels: 16, pattern: uioPattern }), addModule(p, ctrl.id, { type: "uio", channels: 16, pattern: uioPattern })];
  const diPattern: Partial<ModulePattern> = { ids: "DI C", group: "DI#", roles: { DI: "input", C: "common" } };
  const DI = [0, 1, 2, 3].map(() => addModule(p, ctrl.id, { type: "di", channels: 16, pattern: diPattern }));
  const doPattern: Partial<ModulePattern> = { ids: "NC COM NO", group: "DO#", form: "contact", roles: { NC: "nc", COM: "common", NO: "no" } };
  const DO = [addModule(p, ctrl.id, { type: "do", channels: 8, pattern: doPattern }), addModule(p, ctrl.id, { type: "do", channels: 8, pattern: doPattern })];
  const modules = [psuM, host, ...UIO, ...DI, ...DO];
  // Universal inputs taking sensors are analogue: a signal and its return.
  for (const m of UIO)
    for (const q of m.points ?? []) {
      q.form = "analogue-in";
      q.roles = Object.fromEntries(q.pins.map((t) => [t, m.pins?.[t]?.id === "IO" ? "signal" : "return"]));
    }
  // The second module's channel 11 is an output: the toilet extract fan's speed.
  {
    const q = UIO[1]!.points!.find((x) => x.name === "IO11")!;
    q.form = "analogue-out";
  }
  const device = (it: PlantItem, part: string, extra: Partial<ProjectDevice> = {}) =>
    setDevices(p, [`plant:${it.id}`], addProjectDevice(p, { name: `Generic ${part}`, maker: "Generic", part, d: 0, ...newDeviceFor(p, `plant:${it.id}`), ...extra }).id);
  device(psuM, "PS-24AC", { takes: { v: 24, kind: "ac" }, va: 20 }); // the whole controller's (v0.9 E959)
  device(host, "HC-300");
  for (const m of UIO) device(m, "UIO-16X");
  for (const m of DI) device(m, "DI-16X");
  for (const m of DO) device(m, "DO-8X");

  // --- Supplies ---------------------------------------------------------------------------
  const mains = addSupply(p, { name: "Mains", voltage: 230, system: "1ph", conductors: [{ name: "L", colour: "Bn" }, { name: "N", colour: "Bu" }] });
  const controls = addSupply(p, { name: "Controls", voltage: 24, system: "1ph", conductors: [{ name: "CCT", colour: "Rd" }, { name: "0V", colour: "Bk" }] });
  // All that's off the UPS is orange, as it stays live with the isolator off (v0.9 E913, ruled 1 Jan 2027): UL and UN, and
  // what's made from them, G and the 24 V DC; a plate over the isolator says so.
  const network = addSupply(p, { name: "Network", voltage: 24, system: "1ph", conductors: [{ name: "G", colour: "Og" }, { name: "G0", colour: "Bk" }] });
  const dc = addSupply(p, { name: "24V DC", voltage: 24, system: "dc", conductors: [{ name: "+24V", colour: "Og" }, { name: "0VDC", colour: "Wh" }] });
  const [mL, mN] = conductorsOf(p, mains.id);
  const [cCCT, c0] = conductorsOf(p, controls.id);
  const [nG, nG0] = conductorsOf(p, network.id);
  const [d24, d0] = conductorsOf(p, dc.id);
  const FCCT = addSwitchedLine(p, cCCT!.id, { name: "FCCT", colour: "Rd" });
  const PCCT = addSwitchedLine(p, FCCT.id, { name: "PCCT", colour: "Rd" });
  const LT = addSwitchedLine(p, cCCT!.id, { name: "LT", colour: "Rd" });
  // The UPS's output (v0.8 E232): a supply of its own, UL and UN each ticked *Mark with name*, so every wire on them
  // reads UL or UN, the drops on sheet 14 too, and their numbers aren't printed.
  const upsOut = addSupply(p, { name: "UPS", voltage: 230, system: "1ph", conductors: [{ name: "UL", colour: "Og" }, { name: "UN", colour: "Og" }] });
  const [uL, uN] = conductorsOf(p, upsOut.id);
  for (const d of [uL!, uN!]) updateDistribution(p, d.id, { markWithName: true });
  const D = { L: mL!, N: mN!, CCT: cCCT!, V0: c0!, FCCT, PCCT, LT, G: nG!, G0: nG0!, V24: d24!, VDC0: d0!, UL: uL!, UN: uN! };
  for (const [d, size] of [
    [D.L, "2.5"],
    [D.N, "2.5"],
    [D.CCT, "1.0"],
    [D.V0, "1.0"],
    [D.G, "1.0"],
    [D.G0, "1.0"],
    [D.V24, "0.75"],
    [D.VDC0, "0.75"],
    [D.UL, "2.5"],
    [D.UN, "2.5"],
  ] as const)
    updateDistribution(p, d.id, { size });

  // --- Networks (E22) -----------------------------------------------------------------------
  const lan = addNetwork(p, "lan", "BACnet/IP");
  lan.name = "BMS network";
  putOnNetwork(p, [DSP.id], lan.id);
  lan.port = { plant: host.id, group: "Ethernet" };
  setNetworkSetting(p, lan.id, "subnet", "192.168.20.0/24");
  setNetworkSetting(p, lan.id, "gateway", "192.168.20.1");
  setAddress(p, host.id, lan.id, "ip", "192.168.20.10");
  setAddress(p, DSP.id, lan.id, "ip", "192.168.20.11");
  setPlantDesign(p, DSP.id, { connects: "comms", protocol: "BACnet/IP" });

  // --- Drawing helpers -----------------------------------------------------------------------
  let page: Page = p.pages[0]!;
  const add = (symbol: string, x: number, y: number, opts: { rot?: 0 | 90 | 180 | 270; label?: string; params?: Record<string, ParamValue>; sizeRows?: { name: string; colour: string; size: string }[] } = {}) =>
    addElement(p, page.id, symbol, [x, y + (NUDGE[`${p.pages.indexOf(page) + 1}:${symbol}:${x}`] ?? 0)], opts);
  const w = (a: End, b: End) => connect(p, page.id, [a[0].id, a[1]], [b[0].id, b[1]]);
  const tap = (rail: Element, x: number): End => [rail, String(x - rail.pos[0])];
  const rail = (d: { id: string }, x: number, y: number, length: number) => add("rail", x, y, { params: { dist: d.id, length, bothEnds: true } });
  // A module placed with nothing named shows every channel still free (v0.8 E94: a view placed by hand starts blank).
  const view = (it: PlantItem, x: number, y: number, show?: string[]) => placePlantView(p, page.id, it.id, [x, y], show);
  const xOf = (v: Element, pin: string) => terminalPoint(v, pin)![0];
  const text = (x: number, y: number, s: string, size = "note", align = "start", width = 0) => {
    const mark = size === "title" ? "# " : size === "heading" ? "## " : "";
    return add("text", x, y, { label: s.split("\n").map((l) => (l && mark ? mark + l : l)).join("\n"), params: { align, ...(width ? { width } : {}) } });
  };
  let strip = "X1";
  // Every fused one 1 A, in the field's sensors' and valves' supplies.
  const term = (x: number, y = B, fn = "plain") => add("terminal", x, y, { params: { function: fn, strip, ...(fn === "fuse" ? { rating: "1A" } : {}) } });
  /** A pin of a field device, out through a boundary terminal straight above it to a panel end. */
  const out = (from: End, v: Element, pin: string, fn = "plain", y = B) => {
    const t = term(xOf(v, pin), y, fn);
    w(from, [t, "1"]);
    w([t, "2"], [v, pin]);
    return t;
  };
  /** A screened cable's screen across its cores under the boundary, drained to an earth terminal after the last (v0.9 E913). */
  const drained = (x: number, span: number, y = MB) => w([add("screen", x, y + 3, { params: { span, screened: true } }), "E"], [term(x + span + 3, y, "earth"), "2"]);
  /** A contact's two terminals, top then bottom, whatever its pole numbers. */
  const ends = (c: Element): [string, string] => {
    const ts = [...localGeometry(c, "").terminals].sort((a, b) => a.at[1] - b.at[1]);
    return [ts[0]!.name, ts[ts.length - 1]!.name];
  };
  const contact = (x: number, y: number, of: Element | null, kind: "no" | "nc" = "no") => {
    const c = add("contact", x, y, kind === "no" ? {} : { params: { contact: kind } });
    if (of) linkContact(p, c.id, of.id);
    return c;
  };
  // Link ends (A27): out to bare paper, or in from it. Paired across sheets once both are drawn; nothing typed on them, so
  // each says what its wire lands on at the other end (v0.9 E860).
  const links = new Map<string, { from?: Element; to?: Element }>();
  const endOf = (seg: { from: [string, string]; to: [string, string] }) => page.elements.find((e) => e.symbol === "link" && (e.id === seg.from[0] || e.id === seg.to[0]))!;
  const linkOut = (key: string, from: End, x: number, y: number) => {
    const el = endOf(wire(p, page.id, { terminal: [from[0].id, from[1]] }, { free: [x, y] }));
    links.set(key, { ...links.get(key), from: el });
    return el;
  };
  const linkIn = (key: string, x: number, y: number, to: End) => {
    const el = endOf(wire(p, page.id, { free: [x, y] }, { terminal: [to[0].id, to[1]] }));
    links.set(key, { ...links.get(key), to: el });
    return el;
  };

  /** Its words over its place, where one line would run onto the next wire; up a line, clear of its own wire's bend. */
  const twoLines = (el: Element) => updateElement(p, page.id, el.id, { params: { labelWidth: 8 }, labelAt: [0, -1.3] });
  /** Its words on end, past its tip, where there's no room beside it (v0.9 E861); in lines so long, where there's less past it. */
  const onEnd = (el: Element, width = 0) => updateElement(p, page.id, el.id, { params: { ptext: "down", ...(width ? { labelWidth: width } : {}) } });

  // A control sheet's rails.
  type Rails = { cct: Element; fcct: Element; pcct: Element; lt: Element; v0: Element };
  let R: Rails;
  const controlSheet = (title: string, boundary = true) => {
    page = addPage(p, title);
    if (boundary) setBoundary(p, page.id, B);
    // The rails run two units further right, and the section with them, so a lamp at their end taps LT on its right (v0.8 E44).
    addSection(p, page.id, title.toUpperCase(), [2, 2, 147, (boundary ? B : 88) - 4]);
    R = {
      cct: rail(D.CCT, 10, Y.cct, 134),
      fcct: rail(D.FCCT, 10, Y.fcct, 134),
      pcct: rail(D.PCCT, 10, Y.pcct, 134),
      lt: rail(D.LT, 10, Y.lt, 134),
      v0: rail(D.V0, 10, Y.v0, 134),
    };
    return page;
  };
  // Relays aren't labelled, as the original's aren't: their contacts say where they are.
  const coil = (x: number, _label: string) => {
    const k = add("coil", x, COIL_Y);
    w([k, "A2"], tap(R.v0, x));
    return k;
  };
  /** A lamp on the 0 V rail, with its lamp test terminal on the LT rail, tapped on its right (v0.8 E44). */
  const lamp = (x: number, label: string, colour = "Rd", y = LAMP_Y) => {
    const h = add("lamp", x, y, { label, params: { colour, testPin: true } });
    w([h, "-V"], tap(R.v0, x));
    w(tap(R.lt, x + 2), [h, "LT"]);
    return h;
  };
  /** A lamp fed from CCT through a contact of a relay. */
  const lampOn = (x: number, of: Element, kind: "no" | "nc", label: string, colour = "Rd") => {
    const c = contact(x, LAMP_CONTACT_Y, of, kind);
    const [top, bottom] = ends(c);
    w(tap(R.cct, x), [c, top]);
    const h = lamp(x, label, colour);
    w([c, bottom], [h, "+V"]);
    return h;
  };
  /** A volt-free contact in the field, fed from a rail out through a terminal and back through another to a relay. */
  const relayFrom = (v: Element, cPin: string, noPin: string, coilX: number, label: string, feed: Element = R.cct) => {
    out(tap(feed, xOf(v, cPin)), v, cPin);
    const tb = term(xOf(v, noPin));
    w([v, noPin], [tb, "2"]);
    const k = coil(coilX, label);
    w([tb, "1"], [k, "A1"]);
    return k;
  };
  /** An alarm: the field contact to a relay, the relay to a lamp. */
  const alarm = (v: Element, cPin: string, noPin: string, coilX: number, label: string, lampLabel: string, kind: "no" | "nc" = "no") => {
    const k = relayFrom(v, cPin, noPin, coilX, label);
    lampOn(coilX + LAMP_DX, k, kind, lampLabel);
    return k;
  };
  /**
   * A hand-off-auto selector at x, its common from a feed: Hand straight to the enable relay,
   * Auto out to a digital output's contact and back. Its enabled lamp beside the relay.
   */
  const hoa = (x: number, feed: End, doKey: string, label: string, lampLabel = `${label.split("\n")[0]}\nENABLED`) => {
    // Two poles (v0.8 E363, in place of a changeover): pole 1 made in Hand, pole 2 in Auto, both from the feed.
    const sel = add("selector", x, 22, { label: `${label.split("\n")[0]}\nHAND-OFF-AUTO`, params: { positions: "3", poles: 2, made: "1;2", table: false, pos1: "HAND", pos0: "OFF", pos2: "AUTO" } });
    w(feed, [sel, "13"]);
    w(feed, [sel, "23"]);
    const k = coil(x - 2, label);
    w([sel, "14"], [k, "A1"]);
    // Auto's path out to the controller and back, left of the selector: the way out hard by it, its words clear of what's
    // further left; the way back's on two lines, clear of Hand's wire (v0.9 E860).
    linkOut(`${doKey}-out`, [sel, "24"], x - 4, 30);
    twoLines(linkIn(`${doKey}-back`, x - 10, 35, [k, "A1"]));
    const h = lamp(x - 2 + LAMP_DX, lampLabel, "Gn");
    w([k, "A1"], [h, "+V"]);
    return { sel, k };
  };
  /** The panel joining a plant's enable terminals through a contact (or contacts in series). */
  const enableOut = (v: Element, through: Element[], x: number) => {
    const cs = through.map((of, i) => contact(x, 20 + i * 8, of));
    for (let i = 1; i < cs.length; i++) w([cs[i - 1]!, ends(cs[i - 1]!)[1]], [cs[i]!, ends(cs[i]!)[0]]);
    out([cs[0]!, ends(cs[0]!)[0]], v, "1", "disconnect");
    out([cs[cs.length - 1]!, ends(cs[cs.length - 1]!)[1]], v, "2", "disconnect");
    return cs;
  };
  const allRelays: Record<string, Element> = {};

  // ===========================================================================
  // Sheet 1: cover.
  page.title = "Cover sheet";
  // *Supplies*' rows, and a row added by hand (v0.8 E38).
  add("wiresizes", 6, 6, { sizeRows: [{ name: "Earth", colour: "GnYe", size: "2.5" }] });
  // Its contents beside them, between them and the title (v0.9 E858).
  addElement(p, page.id, "contents", [37, 6]);
  // Under the table's last row, its note and all: the supplies it lists have grown since (v0.9 E834).
  addElement(p, page.id, "text", [6, 57], {
    params: { width: 66 },
    label: [
      "## Rails",
      "CCT: 24 V AC control, from the control transformer.",
      "FCCT: CCT while the fire alarm is healthy and the emergency stop out: it drops on either.",
      "PCCT: FCCT while both pressurisation units are healthy: the heat pumps run on it.",
      "LT: lamp test, onto every lamp.",
      "",
      "## Construction notes",
      "Mains in and cables out at the top. All cables low smoke zero halogen.",
      "Every control core marked at both ends with its wire number.",
      // Their colours by short codes (v0.9 E953).
      `{supply:${D.UL.id}.Colour} wires are off the UPS, and {supply:external-elv.colour} ones from outside the panel: both stay live with its isolator off.`,
    ].join("\n"),
  });
  text(110, 30, "{project:title}", "title", "middle");
  text(110, 42, "{project:panelName}", "heading", "middle");
  text(110, 56, "CLIENT: {project:client}\nJOB No.: {project:jobNo}\nDRAWING No.: {project:drawingNo}\nSHEETS: {sheets}   REVISION: {rev}", "note", "middle");

  // ===========================================================================
  // Sheet 2: power. The door-interlocked isolator, the control transformer, CCT, FCCT, PCCT, the lamp test.
  page = addPage(p, "Power and control supplies");
  setBoundary(p, page.id, B);
  addSection(p, page.id, "POWER AND CONTROL SUPPLIES", [2, 2, 146, B - 4]);
  // The mains rails named at their left only: CCT's rails start where they end.
  const bL = add("rail", 4, 5, { params: { dist: D.L.id, length: 36 } });
  const bN = add("rail", 4, 7, { params: { dist: D.N.id, length: 36 } });
  R = {
    cct: rail(D.CCT, 48, Y.cct, 94),
    fcct: rail(D.FCCT, 48, Y.fcct, 94),
    pcct: rail(D.PCCT, 48, Y.pcct, 94),
    lt: rail(D.LT, 48, Y.lt, 94),
    v0: rail(D.V0, 48, Y.v0, 94),
  };
  const qInc = add("isolator", 12, 26, { label: "DOOR\nINTERLOCKED\nISOLATOR", params: { poles: 2, aux: 0, operator: "door", rating: "40 A", labelWidth: 7 } });
  const inc = add("supply", 12, 42, { params: { supply: mains.id } });
  setFlip(p, page.id, [inc.id], true);
  text(4, 48, "230V 1PH+N 50Hz SUPPLY\n(BY OTHERS), IN AT THE TOP");
  const legs = [w([inc, "L"], [qInc, "2"]), w([inc, "N"], [qInc, "4"])];
  // The incoming cable's legs are field wires, set by hand (v0.8 E82), as a drafter would.
  setWireKind(p, page.id, legs.map((x) => x.id), { field: true });
  w([qInc, "1"], tap(bL, 12));
  w([qInc, "3"], tap(bN, 15));
  // The control transformer, a breaker on each side, and the panel live lamp.
  const fPri = add("isolator", 26, 16, { params: { function: "breaker", poles: 2, operator: "none", rating: "6 A type D" } });
  w(tap(bL, 26), [fPri, "1"]);
  w(tap(bN, 29), [fPri, "3"]);
  const hLive = add("lamp", 40, 22, { label: "PANEL LIVE", params: { colour: "Ye" } });
  w([fPri, "2"], [hLive, "+V"]);
  w([hLive, "-V"], [fPri, "4"]);
  const tx1 = add("transformer", 26, 30, { label: "TX1", params: { rating: "230/24 V 300 VA" } });
  w([fPri, "2"], [tx1, "P1"]);
  w([fPri, "4"], [tx1, "P2"]);
  w([tx1, "E"], [add("earth", 34, 35, { params: { type: "protective" } }), "E"]);
  const fSec = add("isolator", 26, 42, { params: { function: "breaker", poles: 1, operator: "none", rating: "10 A type D" } });
  w([tx1, "S1"], [fSec, "1"]);
  w([fSec, "2"], tap(R.cct, 50));
  w([tx1, "S2"], tap(R.v0, 50));
  const hHealthy = lamp(58, "CONTROL CIRCUIT\nHEALTHY", "Wh");
  w(tap(R.cct, 58), [hHealthy, "+V"]);
  // The fire alarm healthy relay, through the fire alarm's contact in the field.
  strip = "X1";
  const fai = view(FAI, 64, F);
  const kFR = relayFrom(fai, "1", "2", 72, "FIRE ALARM\nHEALTHY");
  lampOn(72 + LAMP_DX, kFR, "nc", "FIRE ALARM\nACTIVATED");
  // The emergency stop relay, through the stop in the field.
  const kES = relayFrom(view(ES, 90, F), "1", "2", 98, "EMERGENCY STOP\nHEALTHY");
  lampOn(98 + LAMP_DX, kES, "nc", "EMERGENCY STOP\nACTIVATED");
  // FCCT: CCT through both healthy relays. PCCT: FCCT through both pressurisation units' healthy relays (sheet 3).
  const cFR = contact(120, 18, kFR);
  const cES = contact(120, 28, kES);
  w(tap(R.cct, 120), [cFR, ends(cFR)[0]]);
  w([cFR, ends(cFR)[1]], [cES, ends(cES)[0]]);
  w([cES, ends(cES)[1]], tap(R.fcct, 122));
  const pccFeed = { a: contact(130, 18, null), b: contact(130, 28, null) };
  w(tap(R.fcct, 130), [pccFeed.a, ends(pccFeed.a)[0]]);
  w([pccFeed.a, ends(pccFeed.a)[1]], [pccFeed.b, ends(pccFeed.b)[0]]);
  w([pccFeed.b, ends(pccFeed.b)[1]], tap(R.pcct, 132));
  // The lamp test: CCT onto LT while it's held.
  const pbLT = add("pushbutton", 140, 40, { label: "LAMP TEST" });
  w(tap(R.cct, 140), [pbLT, "13"]);
  w([pbLT, "14"], tap(R.lt, 141));
  const powerSheet = page;

  // ===========================================================================
  // Sheet 3: the pressurisation units' healthy relays and the smoke extract's running relay.
  controlSheet("Pressurisation units and smoke extract");
  const pu1 = view(PU[0]!, 12, F);
  const kPU1 = alarm(pu1, "1", "2", 20, `${"{plant:" + PU[0]!.id + ".tag}"}\nHEALTHY`, "HEATING\nPRESSURISATION\nALARM", "nc");
  const pu2 = view(PU[1]!, 46, F);
  const kPU2 = alarm(pu2, "1", "2", 54, `${"{plant:" + PU[1]!.id + ".tag}"}\nHEALTHY`, "CHILLED WATER\nPRESSURISATION\nALARM", "nc");
  linkContact(p, pccFeed.a.id, kPU1.id);
  linkContact(p, pccFeed.b.id, kPU2.id);
  const sef = view(SEF, 90, F);
  const kSEF = relayFrom(sef, "1", "2", 98, "SMOKE EXTRACT\nRUNNING");
  Object.assign(allRelays, { kPU1, kPU2, kSEF, kFR, kES });

  // ===========================================================================
  // Sheets 4 to 6: the lifts' alarms, two relays and two lamps each.
  const liftRelays: Element[][] = [];
  for (const group of [[0, 1, 2], [3, 4, 5], [6]]) {
    controlSheet(group.length === 1 ? `Lift ${group[0]! + 1} alarms` : `Lifts ${group[0]! + 1} to ${group[group.length - 1]! + 1} alarms`);
    group.forEach((n, i) => {
      const x0 = 11 + i * 45;
      const v = view(LIFT[n]!, x0, F);
      const kN = alarm(v, "1", "2", x0 + 13, `LIFT ${n + 1}\nNON-CRITICAL`, `LIFT ${n + 1}\nNON-CRITICAL\nFAULT`);
      const kC = alarm(v, "3", "4", x0 + 29, `LIFT ${n + 1}\nCRITICAL`, `LIFT ${n + 1}\nCRITICAL\nFAULT`);
      liftRelays.push([kN, kC]);
    });
  }

  // ===========================================================================
  // Sheet 7: heat pump 1. Hand-off-auto on PCCT; enabled through both flow switches; its fault.
  strip = "X2";
  controlSheet("Heat pump 1");
  const hp1 = view(HP1, 12, F);
  const hp1Run = hoa(36, tap(R.pcct, 35), "do-hp1", "HP-01\nENABLE");
  const hpFault1 = alarm(hp1, "3", "4", 56, "HP-01\nFAULT", "HP-01\nFAULT");
  const dp1 = view(HP_DP[0]!, 76, F);
  const kDP1 = relayFrom(dp1, "1", "2", 84, "HP-01 CHW\nFLOW");
  const dp2 = view(HP_DP[1]!, 98, F);
  const kDP2 = relayFrom(dp2, "1", "2", 106, "HP-01 LTHW\nFLOW");
  enableOut(hp1, [hp1Run.k, kDP1, kDP2], 14);
  Object.assign(allRelays, { hp1: hp1Run.k, hpFault1, kDP1, kDP2 });

  // ===========================================================================
  // Sheet 8: heat pump 2. Hand-off-auto on PCCT, a heating and cooling selector in Hand;
  // heating and cooling each through the flow switch; its fault.
  controlSheet("Heat pump 2");
  const hp2 = view(HP2, 80, F);
  // Hand, Off, Auto and Heat, Cool as poles made in each position (v0.8 E363, in place of changeovers).
  const selHOA2 = add("selector", 36, 18, { label: "HP-02\nHAND-OFF-AUTO", params: { positions: "3", poles: 2, made: "1;2", table: false, pos1: "HAND", pos0: "OFF", pos2: "AUTO" } });
  const hp2Feed = tap(R.pcct, 35);
  w(hp2Feed, [selHOA2, "13"]);
  w(hp2Feed, [selHOA2, "23"]);
  const selMode = add("selector", 36, 28, { label: "HP-02\nHEAT-COOL", params: { positions: "2", poles: 2, made: "0;1", pos1: "COOLING", pos0: "HEATING" } });
  w([selHOA2, "14"], [selMode, "11"]);
  w([selHOA2, "14"], [selMode, "23"]);
  const kHeat = coil(30, "HP-02\nHEATING");
  const kCool = coil(44, "HP-02\nCOOLING");
  // Heating and cooling can't be in together (v0.9 E859): each relay's closed contact in the wire back from the other's
  // output, on the pole each has spare. Both outputs are fed from the one wire and each comes back to its own relay: without
  // these, in Hand, the relay that's in fed back through its own output and on through the other's to the other relay. Before
  // the coils (as they were first), whichever relay was in kept the other out, so turned from Auto to Cooling by hand with
  // both outputs on, heating held itself in by that way round (E862).
  w([selMode, "12"], [kHeat, "A1"]);
  w([selMode, "24"], [kCool, "A1"]);
  const locked = (k: Element, by: Element, x: number) => {
    const c = contact(x, 38, by, "nc");
    Object.assign(c.params, { pole: 4, poleByHand: true });
    w([c, ends(c)[1]], [k, "A1"]);
    return [c, ends(c)[0]] as End;
  };
  // The ways out short of a lamp's test wire, their words ending before it, one under the other; the ways back over their
  // contacts, either side of the relays (v0.9 E860).
  linkOut("do-hp2h-out", [selHOA2, "24"], 48, 16);
  linkOut("do-hp2c-out", [selHOA2, "24"], 48, 20);
  twoLines(linkIn("do-hp2h-back", 24, 34, locked(kHeat, kCool, 24)));
  twoLines(linkIn("do-hp2c-back", 52, 34, locked(kCool, kHeat, 52)));
  // The lamps level with the relays, each fed just over them, by hand: over the two contact tables, moved down for them.
  const overhead = (k: Element, h: Element, y: number) => {
    const seg = w([k, "A1"], [h, "+V"]);
    const [a, b] = [terminalPoint(k, "A1")!, terminalPoint(h, "+V")!];
    seg.points = [a, [a[0], y], [b[0], y], b];
    seg.route = "manual";
    return seg;
  };
  kHeat.params.xrefDy = -1;
  kCool.params.xrefDy = -1;
  const fed = overhead(kHeat, lamp(59, "HP-02\nHEATING", "Gn", 47), 43);
  // Its number between the two relays, clear of the wire over it.
  setWireLabelAt(p, page.id, fed.id, 8 / 31);
  overhead(kCool, lamp(68, "HP-02\nCOOLING", "Gn", 47), 42);
  const hpFault2 = alarm(hp2, "5", "6", 100, "HP-02\nFAULT", "HP-02\nFAULT");
  const dp3 = view(HP_DP[2]!, 120, F);
  const kDP3 = relayFrom(dp3, "1", "2", 128, "HP-02\nFLOW");
  {
    // Each pair a chain 7 apart (v0.8 E95), fed back up the side its tags aren't on, by hand, clear of the colour beside it.
    const pair = (k: Element, x: number, top: string, foot: string) => {
      const c = [contact(x, 20, k), contact(x, 27, kDP3)];
      w([c[0]!, ends(c[0]!)[1]], [c[1]!, ends(c[1]!)[0]]);
      const t = out([c[0]!, ends(c[0]!)[0]], hp2, top, "disconnect");
      const back = page.segments.find((q) => [q.from[0], q.to[0]].includes(c[0]!.id) && [q.from[0], q.to[0]].includes(t.id))!;
      const [a, b] = [terminalPoint(c[0]!, ends(c[0]!)[0])!, terminalPoint(t, "1")!];
      back.points = [a, [a[0], a[1] - 2], [a[0] + 2, a[1] - 2], [a[0] + 2, 43], [b[0], 43], b];
      if (back.from[0] !== c[0]!.id) back.points.reverse();
      back.route = "manual";
      out([c[1]!, ends(c[1]!)[1]], hp2, foot, "disconnect");
    };
    pair(kHeat, xOf(hp2, "1") - 3, "1", "2");
    pair(kCool, xOf(hp2, "3"), "4", "3");
  }
  Object.assign(allRelays, { kHeat, kCool, hpFault2, kDP3 });

  // ===========================================================================
  // Sheets 9 and 10: the air handling units. Hand-off-auto on FCCT; enable; fault; three filter switches.
  const ahuRelays: Record<string, Element>[] = [];
  AHU.forEach((a, i) => {
    controlSheet(`Air handling unit ${i + 1}`);
    const v = view(a, 12, F);
    const run = hoa(36, tap(R.fcct, 35), `do-ahu${i + 1}`, `AHU-0${i + 1}\nENABLE`);
    enableOut(v, [run.k], 14);
    const fault = alarm(v, "3", "4", 56, `AHU-0${i + 1}\nFAULT`, `AHU-0${i + 1}\nFAULT`);
    const filters = AHU_DP[i]!.map((d, j) => {
      const dv = view(d, 70 + j * 26, F);
      return alarm(dv, "1", "2", 78 + j * 26, `AHU-0${i + 1}\nFILTER ${j + 1}`, `AHU-0${i + 1}\n${["SUPPLY PANEL", "SUPPLY BAG", "EXTRACT PANEL"][j]}\nFILTER DIRTY`);
    });
    ahuRelays.push({ run: run.k, fault, f1: filters[0]!, f2: filters[1]!, f3: filters[2]! });
  });

  // ===========================================================================
  // Sheets 11 and 12: the extract fans and the door curtain. Hand-off-auto on FCCT through the
  // smoke extract's relay (stopped while it runs); enable; fault; flow failed while enabled and not proven.
  strip = "X3";
  const fanRelays: Record<string, Element>[] = [];
  const fan = (i: number, x0: number) => {
    const f = EF[i]!;
    const v = view(f, x0, F, ["1", "2", "3", "4", ...(i === 0 ? ["5", "6"] : [])]);
    const cSmoke = contact(x0 + 21, 14, kSEF, "nc");
    w(tap(R.fcct, x0 + 21), [cSmoke, ends(cSmoke)[0]]);
    const run = hoa(x0 + 22, [cSmoke, ends(cSmoke)[1]], `do-ef${i + 1}`, `EF-0${i + 1}\nENABLE`);
    enableOut(v, [run.k], x0 + 6);
    const fault = alarm(v, "3", "4", x0 + 34, `EF-0${i + 1}\nFAULT`, `EF-0${i + 1}\nFAULT`);
    const dv = view(EF_DP[i]!, x0 + 46, F);
    const kFlow = relayFrom(dv, "1", "2", x0 + 52, `EF-0${i + 1}\nFLOW`);
    // The flow switch's feed comes down under the fault lamp's column (v0.8 E95): drawn round by hand, as
    // the router drew it at 6 units, left of the relays on the first fan and right on the second.
    if (i < 2) {
      const x = xOf(dv, "1");
      const feed = page.segments.find((s) => s.to[1] === "1" && page.elements.find((e) => e.id === s.to[0])?.pos[0] === x && page.elements.find((e) => e.id === s.from[0])?.symbol === "rail")!;
      const jog = i === 0 ? x - 7 : x + 4;
      setManualRoute(p, page.id, feed.id, [[x, Y.cct], [jog, Y.cct], [jog, B - 8 + i], [x, B - 8 + i], [x, B - 2]]);
    }
    // Flow failed: enabled, and the flow switch not made.
    const cF = contact(x0 + 64, LAMP_CONTACT_Y, kFlow, "nc");
    w([run.k, "A1"], [cF, ends(cF)[0]]);
    const hF = lamp(x0 + 64, `EF-0${i + 1}\nFLOW FAILED`);
    w([cF, ends(cF)[1]], [hF, "+V"]);
    fanRelays.push({ run: run.k, fault, flow: kFlow });
    return v;
  };
  controlSheet("Extract fans 1 and 2");
  const ef1 = fan(0, 10);
  // The toilet fan's speed, 0–10 V from the controller (sheet 19), through screened cable.
  {
    const t = term(xOf(ef1, "5"));
    // Straight over its terminal, its words on end between the wires either side (v0.9 E861).
    onEnd(linkIn("speed-EF1", xOf(ef1, "5"), 48, [t, "1"]));
    w([t, "2"], [ef1, "5"]);
    // Its return on the 0 V the module's common is on (v0.9 E913), and its cable's screen on an earth terminal after it.
    const x = xOf(ef1, "6");
    out([add("rail", x, 54, { params: { dist: D.VDC0.id, length: 2, drawsAs: "feed" } }), "0"], ef1, "6");
    drained(xOf(ef1, "5"), x - xOf(ef1, "5"), B);
    // Its fault's way back to its relay under the 0 V rail, as it went before that return was there, clear of the relays' contact lists.
    const { fault } = fanRelays[0]!;
    const [from, to] = [xOf(ef1, "4"), fault!.pos[0]];
    const back = page.segments.find((s) => s.to[0] === fault!.id && s.to[1] === "A1")!;
    setManualRoute(p, page.id, back.id, [[from, B - 2], [from, B - 3], [to - 4, B - 3], [to - 4, COIL_Y - 3], [to, COIL_Y - 3], [to, terminalPoint(fault!, "A1")![1]]]);
  }
  fan(1, 78);
  controlSheet("Extract fan 3 and door curtain");
  fan(2, 10);
  const dcV = view(DC, 76, F);
  const dcRun = hoa(98, tap(R.fcct, 97), "do-dc", "DC-01\nENABLE");
  enableOut(dcV, [dcRun.k], 82);
  const dcFault = alarm(dcV, "3", "4", 112, "DC-01\nFAULT", "DC-01\nFAULT");

  // ===========================================================================
  // Sheet 13: the trace heating faults.
  strip = "X4";
  controlSheet("Trace heating");
  const thRelays = TH.map((t, i) => {
    const v = view(t, 12 + i * 32, F);
    return alarm(v, "1", "2", 20 + i * 32, `{plant:${t.id}.tag}\nFAULT`, `{plant:${t.id}.tag}\nFAULT`);
  });

  // ===========================================================================
  // Sheet 14: small power and comms. The UPS the mains pass through; the socket; the network
  // transformer and its 24 V AC; the 24 V DC power supply; the network switch and the display.
  page = addPage(p, "UPS, small power and comms");
  addSection(p, page.id, "UPS, SMALL POWER AND COMMS", [2, 2, 146, 84]);
  // Under the sheet's title, clear of it (v0.9 E913).
  const l14 = rail(D.L, 6, 7, 30);
  const n14 = rail(D.N, 6, 9, 30);
  const ups = view(UPS, 10, 18);
  // Mains in and its fault contact on the top, the output on the bottom: a view's groups face one side or
  // two opposite sides (v0.8 E25).
  setGroupSide(p, page.id, ups.id, "OUT", "bottom");
  ups.pos[0] += 10 - xOf(ups, "1");
  w(tap(l14, xOf(ups, "1")), [ups, "1"]);
  w(tap(n14, xOf(ups, "3")), [ups, "3"]);
  const ul = add("rail", 6, 42, { params: { dist: D.UL.id, length: 136, bothEnds: true } });
  const un = add("rail", 6, 44, { params: { dist: D.UN.id, length: 136, bothEnds: true } });
  // Its tag and description beside the output's wires, clear of them.
  updateElement(p, page.id, ups.id, { labelAt: [11, 0] });
  w([ups, "2"], tap(ul, xOf(ups, "2")));
  w([ups, "4"], tap(un, xOf(ups, "4")));
  linkOut("ups-fault", [ups, "6"], xOf(ups, "6") + 6, 13);
  // Its common on 0 V, as the controller's DI common is on its sheet (v0.9 E249: it was drawn to nothing, so DI4 never came on).
  w([add("rail", xOf(ups, "5"), 14, { params: { dist: D.V0.id, length: 2, drawsAs: "feed" } }), "0"], [ups, "5"]);
  const fSock = add("isolator", 10, 52, { params: { function: "breaker", poles: 2, operator: "none", rating: "6 A type D" } });
  w(tap(ul, 10), [fSock, "1"]);
  w(tap(un, 13), [fSock, "3"]);
  // It allows for a laptop, not for all a socket can give, as its breaker's 6 A (v0.9 E959).
  const sock = add("socket", 10, 66, { label: "13A SOCKET\nFOR LAPTOP USE", params: { allow: 3 } });
  w([fSock, "2"], [sock, "L"]);
  w([fSock, "4"], [sock, "N"]);
  w([sock, "E"], [add("earth", 24, 59, { params: { type: "protective" } }), "E"]);
  // The network transformer, a breaker on each side, onto G and G0.
  const fTx2 = add("isolator", 36, 52, { params: { function: "breaker", poles: 2, operator: "none", rating: "6 A type D" } });
  w(tap(ul, 36), [fTx2, "1"]);
  w(tap(un, 39), [fTx2, "3"]);
  const tx2 = add("transformer", 36, 64, { label: "TX2", params: { rating: "230/24 V 300 VA" } });
  w([fTx2, "2"], [tx2, "P1"]);
  w([fTx2, "4"], [tx2, "P2"]);
  w([tx2, "E"], [add("earth", 44, 69, { params: { type: "protective" } }), "E"]);
  const fG = add("isolator", 50, 74, { params: { function: "breaker", poles: 1, operator: "none", rating: "10 A type D" } });
  w([tx2, "S1"], [fG, "1"]);
  // G and G0 on to the controller and the network switch (sheet 15).
  const rG = rail(D.G, 30, 82, 56);
  const rG0 = rail(D.G0, 30, 84, 56);
  w([fG, "2"], tap(rG, 50));
  w([tx2, "S2"], tap(rG0, 39));
  // The 24 V DC power supply, and the display on it.
  const fPsu = add("isolator", 110, 52, { params: { function: "breaker", poles: 2, operator: "none", rating: "2 A type D" } });
  w(tap(ul, 110), [fPsu, "1"]);
  w(tap(un, 113), [fPsu, "3"]);
  const psu = view(PSU, 110, 62);
  // Its output under it, straight down to its rails (v0.9 E913: on top with the mains, its wires went back along the rails).
  setGroupSide(p, page.id, psu.id, "24V out", "bottom");
  w([fPsu, "2"], [psu, "L"]);
  w([fPsu, "4"], [psu, "N"]);
  w([psu, "E"], [add("earth", 102, 57, { params: { type: "protective" } }), "E"]);
  const r24 = rail(D.V24, 100, 82, 42);
  const r0dc = rail(D.VDC0, 100, 84, 42);
  w([psu, "+"], tap(r24, xOf(psu, "+")));
  w([psu, "-"], tap(r0dc, xOf(psu, "-")));
  const dsp = view(DSP, 134, 62, ["+", "-", "~ETH"]);
  setGroupSide(p, page.id, dsp.id, "Power", "bottom");
  w(tap(r24, xOf(dsp, "+")), [dsp, "+"]);
  w(tap(r0dc, xOf(dsp, "-")), [dsp, "-"]);
  const smallSheet = page;

  // ===========================================================================
  // Sheet 15: the controller. Its power supply module on G and G0; the host's RS-485 ports
  // out through the boundary; Ethernet to the switch.
  strip = "X5";
  page = addPage(p, "Controller");
  setBoundary(p, page.id, B);
  addSection(p, page.id, "BMS CONTROLLER", [2, 2, 146, B - 4]);
  const cG = rail(D.G, 6, 40, 136);
  const cG0 = rail(D.G0, 6, 43, 136);
  const psuV = view(psuM, 10, 28);
  w([psuV, "1"], tap(cG, xOf(psuV, "1")));
  w([psuV, "2"], tap(cG0, xOf(psuV, "2")));
  w([psuV, "3"], [add("earth", xOf(psuV, "3") + 6, 33, { params: { type: "protective" } }), "E"]);
  const hostV = view(host, 40, 28);
  for (const pin of ["1", "2", "3"]) {
    const t = term(xOf(hostV, pin));
    w([hostV, pin], [t, "1"]);
  }
  text(xOf(hostV, "1") - 2, B + 8, "RS-485 1: BACnet MS/TP TO THE\nTERMINAL UNITS (BY OTHERS)");
  text(xOf(hostV, "4") + 6, B - 12, "RS-485 2 AND 3: SPARE");
  // Under the switch's name, which stands beside it (v0.9 E246).
  text(xOf(hostV, "9") + 16, 26, "PRIMARY ETHERNET TO THE\nNETWORK SWITCH (PORT 4)");
  // The network switch, on G and G0.
  const nsw = view(NSW, 110, 10);
  setGroupSide(p, page.id, nsw.id, "Power", "bottom");
  w(tap(cG, xOf(nsw, "G")), [nsw, "G"]);
  w(tap(cG0, xOf(nsw, "G0")), [nsw, "G0"]);
  // The one place the two 0 Vs are joined (v0.9 E913): the sensors off G give their signals to G0, and the inputs' commons are on the DC's.
  w(tap(cG0, 84), [add("rail", 82, 48, { params: { dist: D.VDC0.id, length: 4, bothEnds: true } }), "2"]);
  text(94, 46, "0VDC AND G0 ARE JOINED HERE ONLY, SO THE\nSENSORS ON 24 V AC SHARE THE INPUTS' COMMON");
  text(104, B + 4, "SWITCH PORTS: 1 SITE NETWORK (BY OTHERS),\n2 HEAT PUMPS, 3 LEAK DETECTION,\n4 CONTROLLER, 5 DISPLAY");
  const ctrlSheet = page;

  // ===========================================================================
  // Sheets 16 to 29: the modules, eight channels a sheet, field devices below the boundary.
  type ModSheet = { page: Page; mv: Element; v0: Element; vdc?: Element; v24?: Element; g?: Element; g0?: Element };
  let cur = 0;
  const slot = (width: number) => {
    const x = cur;
    cur += width;
    return x;
  };
  const chPins = (m: PlantItem, name: string) => m.points!.find((q) => q.name === name)!.pins;
  const past = (v: Element, pins: string[]) => {
    cur = Math.max(...pins.map((t) => xOf(v, t))) + 8;
  };
  let after = ctrlSheet;
  const moduleSheet = (m: PlantItem, title: string, channels: string[], powered: "" | "dc" | "ac" | "both" = "", field = true): ModSheet => {
    page = addPage(p, title, after.id);
    after = page;
    if (field) setBoundary(p, page.id, MB);
    addSection(p, page.id, title.toUpperCase(), [2, 2, 146, (field ? MB : 88) - 4]);
    const pins = channels.flatMap((c) => chPins(m, c));
    const mv = view(m, 12, 24, m.terminals.filter((t) => pins.includes(t)));
    const s: ModSheet = { page, mv, v0: rail(m.module!.type === "uio" ? D.VDC0 : D.V0, 10, 58, 132) };
    if (powered === "dc" || powered === "both") s.vdc = rail(D.V24, 10, 52, 132);
    if (powered === "ac" || powered === "both") {
      s.g = rail(D.G, 10, 46, 132);
      s.g0 = rail(D.G0, 10, 49, 132);
    }
    cur = 8;
    return s;
  };
  const retDone = new Set<string>();
  const ret0 = (s: ModSheet, m: PlantItem, ch: string) => {
    const ret = chPins(m, ch)[1];
    if (!ret || retDone.has(`${s.mv.id}:${ret}`)) return;
    retDone.add(`${s.mv.id}:${ret}`);
    w([s.mv, ret], tap(s.v0, xOf(s.mv, ret)));
  };
  /** A relay's contact between the channel and its common (the 0 V rail). */
  const panelInput = (s: ModSheet, m: PlantItem, ch: string, of: Element | null) => {
    // Two left of the module's common it's over, and well down from it: the channels' names are between (v0.9 E890).
    const x = slot(11) + 5;
    const c = contact(x, 50, of);
    w([s.mv, chPins(m, ch)[0]!], [c, ends(c)[0]]);
    w([c, ends(c)[1]], tap(s.v0, x));
    ret0(s, m, ch);
    return c;
  };
  const linkedInput = (s: ModSheet, m: PlantItem, ch: string, key: string) => {
    // Straight under its terminal, its words on end (v0.9 E861).
    slot(17);
    onEnd(linkIn(key, xOf(s.mv, chPins(m, ch)[0]!), 34, [s.mv, chPins(m, ch)[0]!]), 8);
    ret0(s, m, ch);
  };
  const fieldDevice = (s: ModSheet, m: PlantItem, it: PlantItem, on: [string, string][]) => {
    const v = view(it, cur + 3, MF);
    for (const [ch, point] of on) {
      const q = it.points!.find((pp) => pp.name === point)!;
      const a = term(xOf(v, q.pins[0]!), MB);
      const b = term(xOf(v, q.pins[1]!), MB);
      w([s.mv, chPins(m, ch)[0]!], [a, "1"]);
      w([a, "2"], [v, q.pins[0]!]);
      w([v, q.pins[1]!], [b, "2"]);
      w([b, "1"], tap(s.v0, xOf(v, q.pins[1]!)));
      ret0(s, m, ch);
      allocate(p, it.id, point, { module: m.id, point: ch });
    }
    past(v, it.terminals);
    return v;
  };
  const spare = (ch: string, y = MB + 4) => text(slot(12) + 6, y, `${ch}\nSPARE`, "note", "middle");
  /** A two-wire sensor on a universal input. */
  const sensor = (s: ModSheet, m: PlantItem, ch: string, it: PlantItem) => {
    const x = cur + 3;
    const v = view(it, x, MF);
    const a = term(xOf(v, "S"), MB);
    const b = term(xOf(v, "C"), MB);
    w([s.mv, chPins(m, ch)[0]!], [a, "1"]);
    w([a, "2"], [v, "S"]);
    w([v, "C"], [b, "2"]);
    w([b, "1"], tap(s.v0, xOf(v, "C")));
    ret0(s, m, ch);
    past(v, it.terminals);
    drained(xOf(v, "S"), xOf(v, "C") - xOf(v, "S"));
    allocate(p, it.id, "Value", { module: m.id, point: ch });
  };
  /** A powered transmitter: its supply through a fused terminal, its signal to the channel. */
  const transmitter = (s: ModSheet, m: PlantItem, ch: string, it: PlantItem, ac: boolean) => {
    const v = view(it, cur + 3, MF);
    const [pPos, pNeg] = ac ? ["G", "G0"] : ["+", "0V"];
    out(tap(ac ? s.g! : s.vdc!, xOf(v, pPos)), v, pPos, "fuse", MB);
    out(tap(ac ? s.g0! : s.v0, xOf(v, pNeg)), v, pNeg, "plain", MB);
    const t = term(xOf(v, "S"), MB);
    w([t, "2"], [v, "S"]);
    w([s.mv, chPins(m, ch)[0]!], [t, "1"]);
    ret0(s, m, ch);
    past(v, it.terminals);
    const cores = it.terminals.map((t) => xOf(v, t));
    drained(Math.min(...cores), Math.max(...cores) - Math.min(...cores));
    allocate(p, it.id, "Value", { module: m.id, point: ch });
  };
  const eight = (prefix: string, from: number) => Array.from({ length: 8 }, (_, i) => `${prefix}${from + i}`);

  // The universal modules: flow meters and temperatures; pressure sensors on 24 V AC; the fan's speed out.
  strip = "X6";
  let s = moduleSheet(UIO[0]!, "Universal inputs 1, part 1", eight("IO", 1), "dc");
  transmitter(s, UIO[0]!, "IO1", FLOW[0]!, false);
  transmitter(s, UIO[0]!, "IO2", FLOW[1]!, false);
  for (const [k, ch] of ["IO3", "IO4", "IO5", "IO6"].entries()) sensor(s, UIO[0]!, ch, HP_TT[0]![k]!);
  transmitter(s, UIO[0]!, "IO7", FLOW[2]!, false);
  transmitter(s, UIO[0]!, "IO8", FLOW[3]!, false);
  s = moduleSheet(UIO[0]!, "Universal inputs 1, part 2", eight("IO", 9), "ac");
  for (const [k, ch] of ["IO9", "IO10", "IO11", "IO12"].entries()) sensor(s, UIO[0]!, ch, HP_TT[1]![k]!);
  transmitter(s, UIO[0]!, "IO13", AHU_PT[0]![0]!, true);
  transmitter(s, UIO[0]!, "IO14", AHU_PT[0]![1]!, true);
  spare("IO15");
  spare("IO16");
  s = moduleSheet(UIO[1]!, "Universal inputs 2, part 1", eight("IO", 1), "ac");
  for (const [k, ch] of ["IO1", "IO2", "IO3", "IO4"].entries()) sensor(s, UIO[1]!, ch, AHU_TT[0]![k]!);
  transmitter(s, UIO[1]!, "IO5", AHU_PT[1]![0]!, true);
  transmitter(s, UIO[1]!, "IO6", AHU_PT[1]![1]!, true);
  sensor(s, UIO[1]!, "IO7", AHU_TT[1]![0]!);
  sensor(s, UIO[1]!, "IO8", AHU_TT[1]![1]!);
  s = moduleSheet(UIO[1]!, "Universal inputs 2, part 2", eight("IO", 9));
  sensor(s, UIO[1]!, "IO9", AHU_TT[1]![2]!);
  sensor(s, UIO[1]!, "IO10", AHU_TT[1]![3]!);
  linkOut("speed-EF1", [s.mv, chPins(UIO[1]!, "IO11")[0]!], slot(17) + 2, 40);
  ret0(s, UIO[1]!, "IO11");
  allocate(p, EF1.id, "Speed", { module: UIO[1]!.id, point: "IO11" });
  for (const ch of ["IO12", "IO13", "IO14", "IO15", "IO16"]) spare(ch);

  // The digital input modules: the relays' contacts, and a few field contacts.
  strip = "X7";
  const [lr] = [liftRelays];
  s = moduleSheet(DI[0]!, "Digital inputs 1, part 1", eight("DI", 1));
  panelInput(s, DI[0]!, "DI1", kFR);
  panelInput(s, DI[0]!, "DI2", kES);
  panelInput(s, DI[0]!, "DI3", kSEF);
  linkedInput(s, DI[0]!, "DI4", "ups-fault");
  allocate(p, UPS.id, "Fault", { module: DI[0]!.id, point: "DI4" });
  fieldDevice(s, DI[0]!, SB[0]!, [["DI5", "Closed"]]);
  fieldDevice(s, DI[0]!, SB[1]!, [["DI6", "Closed"]]);
  panelInput(s, DI[0]!, "DI7", kPU1);
  panelInput(s, DI[0]!, "DI8", kPU2);
  s = moduleSheet(DI[0]!, "Digital inputs 1, part 2", eight("DI", 9), "", false);
  [0, 1, 2, 3].forEach((n, i) => {
    panelInput(s, DI[0]!, `DI${9 + 2 * i}`, lr[n]![0]!);
    panelInput(s, DI[0]!, `DI${10 + 2 * i}`, lr[n]![1]!);
  });
  s = moduleSheet(DI[1]!, "Digital inputs 2, part 1", eight("DI", 1), "", false);
  [4, 5, 6].forEach((n, i) => {
    panelInput(s, DI[1]!, `DI${1 + 2 * i}`, lr[n]![0]!);
    panelInput(s, DI[1]!, `DI${2 + 2 * i}`, lr[n]![1]!);
  });
  panelInput(s, DI[1]!, "DI7", hpFault1);
  panelInput(s, DI[1]!, "DI8", kDP1);
  s = moduleSheet(DI[1]!, "Digital inputs 2, part 2", eight("DI", 9), "", false);
  panelInput(s, DI[1]!, "DI9", kDP2);
  panelInput(s, DI[1]!, "DI10", hpFault2);
  panelInput(s, DI[1]!, "DI11", kDP3);
  // The isolation valves' open relays (drawn with the valves, sheet 28): linked once drawn.
  const valveInputs = ["DI12", "DI13", "DI14", "DI15"].map((ch) => panelInput(s, DI[1]!, ch, null));
  spare("DI16", 44);
  s = moduleSheet(DI[2]!, "Digital inputs 3, part 1", eight("DI", 1), "", false);
  ahuRelays.forEach((a, i) => {
    panelInput(s, DI[2]!, `DI${1 + 4 * i}`, a.fault!);
    panelInput(s, DI[2]!, `DI${2 + 4 * i}`, a.f1!);
    panelInput(s, DI[2]!, `DI${3 + 4 * i}`, a.f2!);
    panelInput(s, DI[2]!, `DI${4 + 4 * i}`, a.f3!);
  });
  s = moduleSheet(DI[2]!, "Digital inputs 3, part 2", eight("DI", 9), "", false);
  fanRelays.forEach((f, i) => {
    panelInput(s, DI[2]!, `DI${9 + 2 * i}`, f.fault!);
    panelInput(s, DI[2]!, `DI${10 + 2 * i}`, f.flow!);
  });
  spare("DI15", 44);
  spare("DI16", 44);
  s = moduleSheet(DI[3]!, "Digital inputs 4, part 1", eight("DI", 1));
  panelInput(s, DI[3]!, "DI1", dcFault);
  thRelays.forEach((k, i) => panelInput(s, DI[3]!, `DI${2 + i}`, k));
  WM.forEach((m, i) => fieldDevice(s, DI[3]!, m, [[`DI${6 + i}`, "Pulse"]]));
  s = moduleSheet(DI[3]!, "Digital inputs 4, part 2", eight("DI", 9));
  fieldDevice(s, DI[3]!, ATS, [
    ["DI9", "On primary"],
    ["DI10", "On secondary"],
    ["DI11", "On bypass"],
    ["DI12", "Off"],
  ]);
  for (const ch of ["DI13", "DI14", "DI15", "DI16"]) spare(ch);

  // The digital output modules: each contact is Auto's path from its selector to its relay.
  let v = 0;
  const doSheet = (m: PlantItem, title: string, keys: (string | "valve" | null)[], first = 1) => {
    const valves = keys.includes("valve");
    const sh = moduleSheet(m, title, keys.map((_, i) => `DO${first + i}`), valves ? "ac" : "", valves);
    keys.forEach((key, j) => {
      const i = first - 1 + j;
      if (key === "valve") {
        // G through heat pump 2's heating (or cooling) relay and the output's contact to the valve's drive.
        const it = MV[v]!;
        const ch = `DO${i + 1}`;
        const [, com, no] = chPins(m, ch);
        const x = cur + 3;
        const cMode = contact(x, 37, v < 2 ? kHeat : kCool);
        w(tap(sh.g!, x), [cMode, ends(cMode)[0]]);
        w([cMode, ends(cMode)[1]], [sh.mv, com!]);
        const vv = view(it, x + 4, MF);
        const feed = out(tap(sh.g!, xOf(vv, "G")), vv, "G", "fuse", MB);
        out(tap(sh.g0!, xOf(vv, "G0")), vv, "G0", "plain", MB);
        out([sh.mv, no!], vv, "Y", "plain", MB);
        // The end switch, from the valve's G at its terminal, back to its open relay.
        w([feed, "2"], [vv, "S1"]);
        const tb = term(xOf(vv, "S2"), MB);
        w([vv, "S2"], [tb, "2"]);
        const k = add("coil", xOf(vv, "S2") + 3, 54);
        w([tb, "1"], [k, "A1"]);
        w([k, "A2"], tap(sh.g0!, xOf(vv, "S2") + 3));
        linkContact(p, valveInputs[v]!.id, k.id);
        allocate(p, it.id, "Drive open", { module: m.id, point: ch });
        // Room for its relay's contacts beside it, before the next one's feed (v0.9 E913).
        cur = x + 28;
        v++;
        return;
      }
      if (!key) {
        spare(`DO${i + 1}`, 44);
        return;
      }
      const [, com, no] = chPins(m, `DO${i + 1}`);
      slot(17);
      // Straight down from their terminals, their words on end, a row of them three apart (v0.9 E861).
      onEnd(linkIn(`${key}-out`, xOf(sh.mv, com!), 42, [sh.mv, com!]));
      onEnd(linkOut(`${key}-back`, [sh.mv, no!], xOf(sh.mv, no!), 42));
    });
    return sh;
  };
  doSheet(DO[0]!, "Digital outputs 1, part 1", ["do-hp1", "do-hp2h", "do-hp2c", null]);
  doSheet(DO[0]!, "Digital outputs 1, part 2", ["valve", "valve", "valve", "valve"], 5);
  doSheet(DO[1]!, "Digital outputs 2", ["do-ahu1", "do-ahu2", "do-ef1", "do-ef2", "do-ef3", "do-dc", null, null]);

  // --- Link ends between sheets ----------------------------------------------------------
  for (const [key, e] of links) {
    if (!e.from || !e.to) throw new Error(`Link ${key} has ${e.from ? "no destination" : "no source"}`);
    pairLinkEnds(p, e.from.id, e.to.id);
  }

  // --- Devices: what the loads take and draw, then a generic one for each kind of part ----
  // Typical draws (v0.9 E959), a figure a device: so each supply's total in Simulate is the panel's, and nothing's left amber.
  const plantDevice = (items: PlantItem[], name: string, extra: Partial<ProjectDevice>) =>
    setDevices(p, items.map((it) => `plant:${it.id}`), addProjectDevice(p, { name, maker: "", part: "", d: 0, ...newDeviceFor(p, `plant:${items[0]!.id}`), ...extra }).id);
  plantDevice([UPS], "UPS 230 V 1 kVA, volt-free fault contact", { takes: { v: 230, kind: "ac" }, gives: { v: 230, ac: true } });
  plantDevice([PSU], "Power supply 24 V DC 2.5 A", { takes: { v: 230, kind: "ac" }, gives: { v: 24, ac: false } });
  plantDevice([NSW], "Network switch, five ports, 24 V AC", { takes: { v: 24, kind: "ac" }, va: 5 });
  plantDevice([DSP], "Touchscreen 7 inch, 24 V DC", { takes: { v: 24, kind: "dc" }, va: 10, w: 260, h: 180, cutout: "190 x 130" }); // its size (v0.9 E92) and its cut-out on its device (v0.9 E34)
  plantDevice(FLOW, "Flow meter 4–20 mA, 24 V DC", { takes: { v: 24, kind: "dc" }, va: 1 });
  plantDevice(AHU_PT.flat(), "Pressure sensor 0–10 V, 24 V AC", { takes: { v: 24, kind: "ac" }, va: 1 });
  plantDevice(MV, "Isolation valve actuator 24 V AC, open-close, end switch", { takes: { v: 24, kind: "ac" }, va: 5 });
  giveDevices(p, (kind, el) =>
    kind === "relay"
      ? ["Relay 24 V AC, two changeover", { takes: { v: 24, kind: "ac" }, va: 1.2 }]
      : kind === "lamp"
        ? el?.label === "PANEL LIVE"
          ? ["Indicator lamp 22 mm, 230 V AC", { takes: { v: 230, kind: "ac" }, va: 3 }]
          : ["Indicator lamp 22 mm, 24 V AC", { takes: { v: 24, kind: "ac" }, va: 0.5 }]
        : // The isolator's handle goes through the door.
          el?.params.operator === "door"
          ? ["", { cutout: "22.5" }]
          : undefined,
  );

  // ===========================================================================
  // Sheet 31: the door, front: the display, the panel's name, the danger label, the panel data.
  const encl = { w: 1000, h: 1800 };
  // A surface of the panel (v0.9 E1), shown on its layout sheet.
  const door = addGaPage(p, "Door", { scale: fitScale(encl.w, encl.h), enclosure: encl, view: "door-front" });
  const doorSheet = addLayoutSheet(p, "General arrangement: door", after.id);
  placeView(p, doorSheet.id, door.id);
  addGaItem(p, door.id, { kind: "label", x: 250, y: 60, w: 500, h: 50, text: "{project:panelName}".replace("{project:panelName}", "CP-02 PLANT ROOM CONTROL PANEL"), textMm: 6 });
  addGaItem(p, door.id, { kind: "label", x: 650, y: 140, w: 300, h: 60, text: "DANGER 230V\nISOLATE ELSEWHERE\nBEFORE OPENING DOOR", textMm: 4 });
  addGaItem(p, door.id, { kind: "device", x: 340, y: 160, w: 260, h: 180, module: DSP.id });
  // Every lamp, selector and push button in rows, each its device's size with its legend above it, its schematic
  // label (v0.8 E184, E189): read on the detail sheet (32), at 1:5. (Legend plates under each, before E184, said the
  // same words: the legend is now the device's own.)
  const grid = { x0: 30, y0: 400, dx: 95, dy: 122, cols: 10 };
  let rows = 0;
  {
    const onDoor = gaCandidates(p, (el) => el.tag).filter((c) => c.door && c.part !== "handle");
    onDoor.forEach((c, i) => {
      const x = grid.x0 + (i % grid.cols) * grid.dx;
      const y = grid.y0 + Math.floor(i / grid.cols) * grid.dy;
      rows = Math.floor(i / grid.cols) + 1;
      addGaItem(p, door.id, { kind: "device", x: x + (85 - c.w) / 2, y: y + 60, w: c.w, h: c.h, refs: c.refs, cutout: "22.3" });
    });
  }
  const legends = addGaItem(p, door.id, { kind: "detail", x: grid.x0 - 10, y: grid.y0 - 10, w: grid.cols * grid.dx + 10, h: rows * grid.dy + 10, text: "Legend plates" });
  const handle = gaCandidates(p, (el) => el.tag).find((c) => c.part === "handle");
  if (handle) addGaItem(p, door.id, { kind: "device", x: 880, y: 1450, w: handle.w, h: handle.h, refs: handle.refs, part: "handle" });
  // The panel data, held once on the project (v0.9 E14; one value a row and its two ticks, v0.9 E537), shown by a Panel
  // data table on the door's layout sheet where the surface had it beside the door.
  p.panelData = JSON.stringify({
    maker: { value: "Example Controls Ltd" },
    type: { value: "CP-02" },
    builtTo: { value: "BS EN 61439-2" },
    un: { value: "230 V 1PH+N" },
    freq: { value: "50 Hz" },
    ue: { value: "230 V AC, 24 V AC, 24 V DC" },
    ina: { value: "40 A" },
    icw: { value: "6 kA 1 s" },
    scpd: { value: "By others, upstream" },
    ip: { value: "IP54" },
    form: { panel: true, value: "Form 1" },
    // Its size is the panel's since v0.9 E457, printed from it (1000 × 1800 × 400 mm), alone since v0.9 E568: what followed
    // it in the row, its material and colour, in their own rows, ticked for the Panel data table where they were printed
    // and not for Build notes, which it has none of.
    encMaterial: { panel: true, build: false, value: "Steel" },
    encFinish: { panel: true, build: false, value: "RAL 7035" },
  });
  addElement(p, doorSheet.id, "paneldata", [84, 6]);
  addElement(p, door.id, "text", [84, 56], { params: { width: 56 }, label: ["MOUNTING PLATE GALVANISED STEEL. 100 mm PLINTH.", "MAINS IN AND CABLES OUT AT THE TOP."].join("\n") });

  // Sheet 32: the legend plates, shown from the door at 1:5 (the original's label sheet).
  const det = addGaPage(p, "Door: legend plates", { scale: 1, enclosure: { w: 1, h: 1 }, view: "detail" }, doorSheet.id);
  {
    const sp = detailSpace();
    addGaItem(p, det.id, { kind: "frame", detail: legends.id, x: sp.x + 5, y: sp.y + 5, w: 1, h: 1 });
  }
  addElement(p, door.id, "text", [84, 66], { params: { width: 56 }, label: "LEGEND PLATES: BLACK ON WHITE, 3 mm TEXT. SEE DETAIL A." });

  // Sheet 33: the backplate. The controller across the top rail; the rest of the parts below.
  const back = addGaPage(p, "Backplate", { scale: fitScale(encl.w, encl.h), enclosure: encl, view: "backplate" });
  const backSheet = addLayoutSheet(p, "General arrangement: backplate", det.id);
  placeView(p, backSheet.id, back.id);
  {
    // The last for what the sensors' screens made the strips longer by (v0.9 E913).
    const railsY = [140, 380, 620, 860, 1100, 1400];
    for (const y of railsY) addGaItem(p, back.id, { kind: "rail", x: 60, y: y - 17.5, w: 830, h: 35 });
    // Its corner, so the modules snap onto the rail's middle, as CP-01's do (v0.9 E913: given the rail's line, they hung under it).
    placeModulesOnGa(p, back.id, modules.map((m) => m.id), [70, railsY[0]! - 50]);
    // The earth bar under the fifth rail (v0.8 E149), as one commonly found in a panel.
    addEarthBar(p, back.id, [285, 1200]);
    const all = gaCandidates(p, () => "").filter((c) => !c.door && c.part !== "handle");
    // The service socket is screwed to the plate beside it (v0.9 E219).
    for (const c of all.filter((c) => c.refs?.[0] === sock.id)) addGaItem(p, back.id, { kind: "device", x: 700, y: 1240, w: c.w, h: c.h, refs: c.refs });
    // Its room on the rail, as it was, is left spare. The strips (v0.9 E397) are laid on their rails as blocks, in the
    // order they were listed, at their length as built: screw blocks, as its generic terminal devices had it at 0.9.132
    // (v0.9 E397: the strip's setting now), set before they're measured, as a fused screw block is wider than a
    // push-in one since v0.9 E485.
    for (const c of withStrips(p, all)) if (isStripCand(c)) setStripSettings(p, c.strip, { connection: "screw" });
    const cands = withStrips(p, all).map((c) => (!isStripCand(c) && c.refs?.[0] === sock.id ? { ...c, w: 45, refs: undefined } : c));
    let r = 1;
    let x = 70;
    for (const c of cands) {
      if (x + c.w > 880) {
        r++;
        x = 70;
      }
      if (r >= railsY.length) break;
      if (isStripCand(c)) layStripAt(p, back.id, c.strip, x, railsY[r]!);
      else if (c.refs) addGaItem(p, back.id, { kind: "device", x, y: railsY[r]! - c.h / 2, w: c.w, h: c.h, refs: c.refs, ...(c.modules ? { module: c.modules[0]!.id } : {}) });
      x += c.w + 6;
    }
  }
  staysLivePlate(p, back.id, qInc, D.UL, 14);
  void ENCL;

  // Sheets 2 and 11's lamps take their test feed from the LT rail by name (v0.8 E142): no wires to it there; the
  // rest stay wired, so both are cases.
  for (const n of [2, 11]) {
    const pg = p.pages.find((x) => x.number === n)!;
    setLampTestFeed(p, pg.id, pg.elements.filter((e) => e.symbol === "lamp" && e.params.testPin === true).map((e) => e.id), LT.id);
  }
  // Each point that reaches the controller by a relay, on its channel (v0.9 E890), before the wires are routed round the names
  // the modules' sheets print for them; heat pump 2's two enables among them.
  refreshConductors(p);
  onDrawnChannels(p);
  for (const [name, ch, k] of [["Heating", "DO2", allRelays.kHeat!], ["Cooling", "DO3", allRelays.kCool!]] as const) putOnChannel(p, HP2.id, name, { module: DO[0]!.id, channel: ch }, { module: DO[0]!.id, channel: ch, relay: k.tag });
  // --- Finish: number everything, route every wire ------------------------------------------
  for (const pg of p.pages) routePage(avoid, pg);
  renumber(p);
  refreshConductors(p);
  // The air handling units' and a fan sheet's 0V code, under a wire into the terminals below: slid along the rail
  // between it and the next drop, clear of both (v0.8 E155).
  for (const n of [7, 9, 10]) {
    const pg = p.pages.find((x) => x.number === n)!;
    const v0 = pg.elements.filter((e) => e.symbol === "rail" && e.params.dist === D.V0.id).sort((a, b) => a.pos[0] - b.pos[0])[0]!;
    updateElement(p, pg.id, v0.id, { codeAt: { end: "left", at: 2.2 } });
  }
  // The return isolation valves' sheet, its G's code: the wire up round its first contact goes over where it was (v0.9 E902).
  {
    const pg = p.pages.find((x) => x.number === 29)!;
    const g = pg.elements.filter((e) => e.symbol === "rail").sort((a, b) => a.pos[1] - b.pos[1])[0]!;
    updateElement(p, pg.id, g.id, { codeAt: { end: "left", at: 2.2 } });
  }
  void powerSheet;
  void smallSheet;
  // Every panel wire has a colour (v0.8 E273): those left without take their supply's, else a signal's pink.
  colourTheRest(p);
  // The top rails' colours clear of their section's title, their column with them (v0.9 E854).
  slideCodesClear(p);
  // Its devices say what their parts are drawn with (v0.8 E291).
  fillDevicesFromParts(p);
  // The cut list on a sheet of its own (v0.8 E382): the backplate's six rails of one length, its trunking and earth bar.
  const cutSheet = addPage(p, "Cut list");
  addElement(p, cutSheet.id, "cutlist", [10, 14]);
  // The panel on one canvas (v0.9 E12): its surfaces laid out as a net, as E8's *Unfolded* laid them.
  // The panel (v0.9 E85): its other surfaces with its door and its backplate.
  ensurePanel(p, { d: 400 });
  // Every power point given its voltage (v0.9 E611, required): its device's, as each one here has a device that says.
  giveVoltages(p);
  // A network's blocks brought up to their wires, as Ferrule does as it opens one (v0.9 E771).
  syncSetBlocks(p);
  arrangeAsNet(p);
  return {
    project: p,
    plant: { UPS, PSU, NSW, DSP, FAI, ES, SEF, PU1: PU[0]!, PU2: PU[1]!, HP1, HP2, AHU1: AHU[0]!, AHU2: AHU[1]!, EF1, EF2: EF[1]!, EF3: EF[2]!, DC, ATS, ...Object.fromEntries(LIFT.map((l, i) => [`LIFT${i + 1}`, l])) },
    modules,
    parts: {
      qInc,
      tx1,
      tx2,
      pbLT,
      hLive,
      hHealthy,
      selHOA2,
      selMode,
      ...allRelays,
      ...Object.fromEntries(ahuRelays.flatMap((a, i) => Object.entries(a).map(([k, v]) => [`ahu${i + 1}${k}`, v]))),
      ...Object.fromEntries(fanRelays.flatMap((a, i) => Object.entries(a).map(([k, v]) => [`ef${i + 1}${k}`, v]))),
      dcRun: dcRun.k,
      dcSel: dcRun.sel,
    },
  };
}

/** Built once a test run, each test given a copy (E851). */
export const buildCp02 = once("cp02", build);
