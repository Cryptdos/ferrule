/**
 * The CP-01 example (docs/benchmark-cp01.md): the example for v0.7.0, a
 * 36-sheet air handling unit control panel with a BMS controller, redrawn
 * generically from a set the user supplied. Every name in it is invented:
 * the building, the client, the plant, the makers and the parts.
 *
 * Drawn entirely through the core operations, as the editor and the MCP
 * tools draw. Tags, terminal and wire numbers come from Renumber; labels
 * that name plant use {plant:…} fields, so a stamped sheet names its own.
 *
 * - Sheets 12 and 14 (the AHU's fans) are stamped from one template, 13 and
 *   15 (its dampers) from another, 17 to 20 (four extract fan units) from a
 *   third.
 * - The controller is a power supply, a host and eight IO modules with a
 *   spare slot; each IO module has its own sheet or two, its field devices
 *   below the panel boundary.
 * - Sheet 3 is the door at true scale, with its label plates (the
 *   original's label sheet); sheet 5 the backplate. Sheet 21 is the network
 *   diagram (a spare sheet in the original).
 */
import { fillDevicesFromParts } from "./devicefill";
import { layStripAt, withStrips } from "./strips";
import type { Avoid } from "libavoid-js";
import { colourTheRest } from "./colours";
import { refreshConductors } from "../core/conductors";
import { addController, addModule, addSpareSlot, placeModulesOnGa } from "../core/controllers";
import { addInterlock, addSystem, allocate, setPlantDesign } from "../core/design";
import { ENCL, fitScale, gaCandidates } from "../core/ga";
import type { Vec } from "../core/geometry";
import { type Element, type IoPoint, type Page, type ParamValue, type PinInfo, type PinRole, type PlantItem, type PlantMark, type Project, newProject } from "../core/model";
import type { ModulePattern } from "../core/modules";
import { addNetwork, placeNetworkSheet, putOnNetwork } from "../core/network";
import { addNetSet, placeSetBlock, setBlockListing, setGroups, setNetSetTags, syncSetBlocks } from "../core/runs";
import { arrangeAsNet, ensurePanel,
  addCloud,
  addEarthBar,
  addElement,
  addGaDim,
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
  conductorsOf,
  connect,
  linkContact,
  movePage,
  pairLinkEnds,
  placePlantView,
  setBoundary,
  setDevices,
  setExpectation,
  setFlip,
  setWireColour,
  updateElement,
  updateProjectInfo,
  updateRevision,
  wire,
  setWireKind,
  setStripSettings,
} from "../core/ops";
import { deviceRows, newDeviceFor } from "../core/devicerows";
import type { ProjectDevice } from "../core/devices";
import { pointRef } from "../core/points";
import { renumber } from "../core/renumber";
import { routePage } from "../core/routing";
import { terminalPoint } from "../core/symbols";
import { confirmWiring } from "../core/wiring";
import { saveSheetTemplate, stampTemplate } from "../core/templates";
import { giveVoltages } from "./voltages";
import { once } from "./once";
import { onDrawnChannels } from "./drawnchannels";

type End = [Element, string];

interface Cp01 {
  project: Project;
  /** Plant by a short name, for tests. */
  plant: Record<string, PlantItem>;
  /** The controller's modules, in rail order. */
  modules: PlantItem[];
  /** Ids of the three templates. */
  templates: { fan: string; damper: string; unit: string };
  /** Coils by a short name, for tests. */
  relays: Record<string, Element>;
}

// The panel boundary and where field devices hang below it, on control sheets and on module sheets.
const B = 60;
const F = 68;
/**
 * The fans' Modbus (v0.8 E205): out from the controller once, through three terminals to the supply fan; fan to fan
 * in the field, by link ends at each device's pins, nested (the leftmost pin's highest); and from the last device,
 * the wheel, back through three terminals of its own with nothing else on them, the end of the line.
 */
const BUS = ["D+", "D-", "0V"] as const;
const BUS_IN_Y = [44, 48, 52] as const;
/** The meters' block's OUT cores (v0.8 E336), from COM B's TX/RX+, TX/RX- and RET. */
const METERS_CORES = ["+", "-", "G"] as const;
/** Field link ends: in from the device before at x 68, out to the next at x 74, each row its heights. */
const FIELD_IN_X = 68;
const FIELD_OUT_X = 74;
const FIELD_Y = [63, 65, 67] as const;
const FIELD_OUT_Y = [69, 71, 73] as const;
/** A fan on its sheet, 6 below the other field devices: room above it for the bus in and on, two rows (v0.8 E205). */
const FAN_Y = 74;
const MB = 66;
const MF = 74;

function build(avoid: Avoid | null): Cp01 {
  const p = newProject("cp-01", "Example Business Centre");
  updateProjectInfo(p, {
    panelName: "CP-01 AHU-01 CONTROL PANEL",
    client: "Example Client",
    jobNo: "J0003",
    drawingNo: "CP01-E",
    drawnBy: "FERRULE",
    drawnDate: "29/11/26",
  });
  // A fixed serial (v0.8 E7), so the fixture prints the same every build; one added from the project list gets its own.
  p.project.serialNo = "100-2026-001";
  updateRevision(p, 0, { date: "29/11/26", drawnBy: "FERRULE", description: "First issue" });

  // --- Systems --------------------------------------------------------------------
  const AHU = addSystem(p, "AHU-01 Air handling unit");
  const FIRE = addSystem(p, "Fire alarm interface");
  const XF = addSystem(p, "Pantry and toilet extract");
  const SUP = addSystem(p, "Smoke vent supplies");
  const MET = addSystem(p, "Metering");
  const sys = (it: PlantItem, s: string) => {
    setPlantDesign(p, it.id, { system: s });
    return it;
  };
  /** A point, each pin's role set by hand in the order of its pins (v0.6 E27). */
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

  // --- Plant in the panel ------------------------------------------------------------
  const PSU = addPlant(p, "PSU-01", "24 V DC power supply, 240 W", ["L", "N", "E", "+", "-"], {
    points: [pt("Mains", "supply-in", ["L", "N", "E"], ["line", "neutral", "earth"]), pt("24V out", "supply-out", ["+", "-"], ["+v", "0v"])],
  });
  const UPS = addPlant(p, "UPS-01", "24 V DC uninterruptible power supply module", ["IN+", "IN-", "B+", "B-"], {
    points: [pt("DC in", "supply-in", ["IN+", "IN-"], ["+v", "0v"]), pt("Battery", "supply-out", ["B+", "B-"], ["+v", "0v"])],
  });
  const battery = (tag: string) =>
    marked(addPlant(p, tag, "12 V sealed lead acid battery", ["+", "-"]), "battery");
  const BAT1 = battery("BAT-01");
  const BAT2 = battery("BAT-02");
  const HMI = addPlant(p, "HMI-01", "Touchscreen, on the door", ["+", "-", "~USB"], {
    pins: { "~USB": { id: "USB", shownAs: "usb-c" } },
    points: [pt("Power", "supply-in", ["+", "-"], ["+v", "0v"])],
  });
  for (const it of [PSU, UPS, BAT1, BAT2, HMI]) setPlantDesign(p, it.id, { inPanel: true });
  marked(PSU, "power-supply");
  PSU.points![1]!.follows = [{ ref: pointRef(PSU.id, "Mains"), on: true }];

  // --- Fire alarm interfaces (by others) and their firemans override switches -----------
  // The fire alarm's healthy contact is closed while healthy; the override switch is fed from
  // the fire alarm's common, in the field.
  const fireAlarm = (tag: string, what: string) =>
    sys(addPlant(p, tag, `Fire alarm interface, ${what} (by others)`, ["C", "NC"], { points: [pt("Healthy", "contact", ["C", "NC"], ["common", "no"])] }), FIRE);
  const override = (tag: string, what: string) =>
    sys(addPlant(p, tag, `Firemans override switch, ${what}`, ["1", "2"], { points: [pt("Override", "contact", ["1", "2"], ["common", "no"])] }), FIRE);
  const FA = [fireAlarm("FA-01", "AHU-01"), fireAlarm("FA-02", "pantry extract"), fireAlarm("FA-03", "toilet extract")];
  const FOS = [override("FOS-01", "AHU-01"), override("FOS-02", "pantry extract"), override("FOS-03", "toilet extract")];

  // --- The AHU ----------------------------------------------------------------------------
  // EC fans: power and their local isolators by others; enable is the panel closing the fan's
  // own 24 V onto its input; speed 0–10 V; Modbus RTU on their comms port.
  const ecFan = (tag: string, desc: string) =>
    sys(
      addPlant(p, tag, desc, ["24V", "DI1", "GND", "A1", "D+", "D-", "0V"], {
        power: "others",
        pins: { "D+": { group: "Modbus", port: true }, "D-": { group: "Modbus", port: true }, "0V": { group: "Modbus", port: true } },
        points: [
          pt("Enable", "dry-in", ["24V", "DI1"], ["common", "input"]),
          pt("Speed", "analogue-in", ["A1", "GND"], ["signal", "return"], { signal: "Voltage" }),
          pt("Modbus", "comms", ["D+", "D-", "0V"]),
        ],
      }),
      AHU,
    );
  const SF = marked(ecFan("AHU-01-SF", "Supply air fan, EC"), "fan");
  const EF = marked(ecFan("AHU-01-EF", "Extract air fan, EC"), "fan");
  const TW = sys(
    addPlant(p, "AHU-01-TW", "Thermal wheel drive", ["1", "2", "3", "4", "5", "6", "+", "-", "G"], {
      power: "others",
      pins: { "+": { group: "RS-485", port: true }, "-": { group: "RS-485", port: true }, G: { group: "RS-485", port: true } },
      points: [
        pt("Enable", "dry-in", ["1", "2"], ["common", "input"]),
        pt("Speed", "analogue-in", ["3", "4"], ["signal", "return"], { signal: "Voltage" }),
        pt("Fault", "contact", ["5", "6"], ["common", "no"]),
        pt("Modbus", "comms", ["+", "-", "G"]),
      ],
    }),
    AHU,
  );
  for (const it of [SF, EF, TW]) setPlantDesign(p, it.id, { connects: "both", protocol: "Modbus RTU" });
  // Dampers: 24 V spring return, driven open on 3, their end switch made once open.
  const damper = (tag: string, desc: string) => {
    const it = marked(
      sys(
        addPlant(p, tag, desc, ["1", "2", "3", "S1", "S2", "S3"], {
          points: [
            pt("Power", "supply-in", ["2", "1"], ["+v", "0v"]),
            pt("Drive open", "powered-in", ["3", "1"], ["signal", "return"]),
            pt("Open", "contact", ["S1", "S2"], ["common", "no"]),
          ],
        }),
        AHU,
      ),
      "damper",
    );
    it.points![2]!.follows = [{ ref: pointRef(it.id, "Drive open"), on: true }];
    it.points![2]!.delay = 5;
    return it;
  };
  const DMP1 = damper("AHU-01-DMP-01", "Inlet air damper actuator");
  const DMP2 = damper("AHU-01-DMP-02", "Extract air damper actuator");
  const dps = (tag: string, desc: string, s: string = AHU) =>
    marked(sys(addPlant(p, tag, desc, ["1", "2", "3"], { points: [pt("Proven", "contact", ["1", "2"], ["common", "no"])] }), s), "delta-p");
  const DP = {
    panel: dps("AHU-01-DPS-01", "Supply panel filter differential pressure switch"),
    bag: dps("AHU-01-DPS-02", "Supply bag filter differential pressure switch"),
    sf: dps("AHU-01-DPS-03", "Supply fan differential pressure switch"),
    xbag: dps("AHU-01-DPS-04", "Extract bag filter differential pressure switch"),
    ef: dps("AHU-01-DPS-05", "Extract fan differential pressure switch"),
  };
  const temp = (tag: string, desc: string) =>
    marked(sys(addPlant(p, tag, desc, ["S", "C"], { points: [pt("Value", "analogue-out", ["S", "C"], ["signal", "return"], { signal: "Resistance" })] }), AHU), "other", "T");
  const TT = {
    intake: temp("AHU-01-TT-01", "Intake air temperature sensor"),
    offWheel: temp("AHU-01-TT-02", "Supply air off thermal wheel temperature sensor"),
    offCool: temp("AHU-01-TT-03", "Off cooling coil temperature sensor"),
    offHeat: temp("AHU-01-TT-04", "Off heating coil temperature sensor"),
    retWheel: temp("AHU-01-TT-05", "Return air off thermal wheel temperature sensor"),
    offFan: temp("AHU-01-TT-06", "Off supply fan air temperature sensor"),
  };
  // Humidity and temperature in one, 24 V powered, two 0–10 V outputs.
  const humidity = (tag: string, desc: string) =>
    marked(
      sys(
        addPlant(p, tag, desc, ["24V", "0V", "T", "H"], {
          points: [
            pt("Power", "supply-in", ["24V", "0V"], ["+v", "0v"]),
            pt("Temperature", "analogue-out", ["T", "0V"], ["signal", "return"], { signal: "Voltage" }),
            pt("Humidity", "analogue-out", ["H", "0V"], ["signal", "return"], { signal: "Voltage" }),
          ],
        }),
        AHU,
      ),
      "other",
      "RH",
    );
  const HT = { supply: humidity("AHU-01-HT-01", "Supply air humidity and temperature sensor"), ret: humidity("AHU-01-HT-02", "Return air humidity and temperature sensor") };
  const pressure = (tag: string, desc: string) =>
    marked(
      sys(
        addPlant(p, tag, desc, ["24V", "0V", "OUT"], {
          points: [pt("Power", "supply-in", ["24V", "0V"], ["+v", "0v"]), pt("Value", "analogue-out", ["OUT", "0V"], ["signal", "return"], { signal: "Voltage" })],
        }),
        AHU,
      ),
      "delta-p",
    );
  const PT = { supply: pressure("AHU-01-PT-01", "Supply air duct pressure transmitter"), extract: pressure("AHU-01-PT-02", "Extract air duct pressure transmitter") };
  // Valves: 24 V, 0–10 V position in, 0–10 V feedback out.
  const valve = (tag: string, desc: string, s: string = AHU) =>
    marked(
      sys(
        addPlant(p, tag, desc, ["SN", "SP", "Y", "X"], {
          points: [
            pt("Power", "supply-in", ["SP", "SN"], ["+v", "0v"]),
            pt("Position", "analogue-in", ["Y", "SN"], ["signal", "return"], { signal: "Voltage" }),
            pt("Feedback", "analogue-out", ["X", "SN"], ["signal", "return"], { signal: "Voltage" }),
          ],
        }),
        s,
      ),
      "valve",
    );
  const VLV = {
    chw: valve("AHU-01-VLV-01", "Cooling coil valve actuator"),
    lthw: valve("AHU-01-VLV-02", "Heating coil valve actuator"),
    riserH: valve("RSR-VLV-01", "Riser heating end of line valve actuator"),
    riserC: valve("RSR-VLV-02", "Riser cooling end of line valve actuator"),
  };
  // Two packaged ventilation units (by others): run and fault, volt-free.
  const unit = (tag: string, desc: string) =>
    sys(
      addPlant(p, tag, desc, ["R1", "R2", "F1", "F2"], {
        power: "others",
        points: [pt("Run", "contact", ["R1", "R2"], ["common", "no"]), pt("Fault", "contact", ["F1", "F2"], ["common", "no"])],
      }),
      AHU,
    );
  const VU = [unit("VU-01", "Ventilation unit 1 (by others)"), unit("VU-02", "Ventilation unit 2 (by others)")];

  // --- Pantry and toilet extract fan units: twin fans, power by others ---------------------
  const fanUnit = (tag: string, desc: string) => {
    const it = marked(
      sys(
        addPlant(p, tag, desc, ["E1", "E2", "0V", "AI", "C", "NO"], {
          power: "others",
          points: [
            pt("Enable", "dry-in", ["E1", "E2"], ["common", "input"]),
            pt("Speed", "analogue-in", ["AI", "0V"], ["signal", "return"], { signal: "Voltage" }),
            pt("Fan fail", "contact", ["C", "NO"], ["common", "no"]),
          ],
        }),
        XF,
      ),
      "fan",
    );
    return it;
  };
  const UNITS = [
    fanUnit("PEF-01", "Pantry extract fan unit 1, twin fan, 230 V"),
    fanUnit("PEF-02", "Pantry extract fan unit 2, twin fan, 230 V"),
    fanUnit("TEF-01", "Toilet extract fan unit 1, twin fan, 400 V"),
    fanUnit("TEF-02", "Toilet extract fan unit 2, twin fan, 400 V"),
  ];
  const UNIT_DP = UNITS.map((u) => dps(`${u.tag}-DPS`, `${u.tag} extract airflow differential pressure switch`, XF));

  // --- Smoke vent supplies' transfer switches, water meters --------------------------------
  const ats = (tag: string, desc: string) =>
    sys(
      addPlant(p, tag, desc, ["C1", "S1", "C2", "S2", "C3", "BP"], {
        power: "others",
        points: [
          pt("Source 1 available", "contact", ["C1", "S1"], ["common", "no"]),
          pt("Source 2 available", "contact", ["C2", "S2"], ["common", "no"]),
          pt("On bypass", "contact", ["C3", "BP"], ["common", "no"]),
        ],
      }),
      SUP,
    );
  const ATS = [ats("ATS-01", "Smoke vent supply 1 transfer switch (by others)"), ats("ATS-02", "Smoke vent supply 2 transfer switch (by others)")];
  const water = (tag: string, desc: string) =>
    marked(sys(addPlant(p, tag, desc, ["1", "2"], { points: [pt("Pulse", "contact", ["1", "2"], ["common", "no"], { signal: "Pulse" })] }), MET), "meter");
  const WM = [
    water("WM-01", "Ground floor cold water meter"),
    water("WM-02", "Ground floor hot water meter"),
    water("WM-03", "First floor cold water meter"),
    water("WM-04", "First floor hot water meter"),
    water("WM-05", "Pantry cold water meter (future)"),
  ];
  // The heat and electricity meters on the second bus are two sets on it (v0.8 E336), not plant: see Networks.

  // --- The controller ------------------------------------------------------------------
  const ctrl = addController(p, "AHU-01 controller");
  const psuM = addModule(p, ctrl.id, { type: "psu", pattern: { ids: "L/+ N/- ⊥", roles: { "L/+": "+v", "N/-": "0v", "⊥": "earth" } } });
  const host = addModule(p, ctrl.id, { type: "host" });
  const di = () =>
    addModule(p, ctrl.id, { type: "di", channels: 16, pattern: { ids: "I RET", group: "DI#", shared: "RET", shareBy: 2, roles: { I: "input", RET: "common" } } satisfies Partial<ModulePattern> });
  const DI = [di(), di(), di()];
  const UI = addModule(p, ctrl.id, { type: "uio", channels: 16, pattern: { ids: "I RET", group: "UI#", shared: "RET", shareBy: 2, roles: { I: "input", RET: "common" } } });
  const aoPattern: Partial<ModulePattern> = { ids: "VO RET CO", group: "AO#", roles: { VO: "signal", RET: "return" } };
  const AO = [addModule(p, ctrl.id, { type: "ao", channels: 8, pattern: aoPattern }), addModule(p, ctrl.id, { type: "ao", channels: 8, pattern: aoPattern })];
  const doPattern: Partial<ModulePattern> = { ids: "NC COM NO", group: "DO#", form: "contact", roles: { NC: "nc", COM: "common", NO: "no" } };
  const DO = [addModule(p, ctrl.id, { type: "do", channels: 8, pattern: doPattern }), addModule(p, ctrl.id, { type: "do", channels: 8, pattern: doPattern })];
  addSpareSlot(p, ctrl.id);
  const modules = [psuM, host, ...DI, UI, ...AO, ...DO];
  // The host: three serial ports, LON, two USB ports and two Ethernet ports.
  host.terminals = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "~USBHOST", "~ETHERNET1", "~ETHERNET2", "~USBDEVICE"];
  const hp: Record<string, PinInfo> = {
    "1": { id: "TX/RX+", group: "COM A", port: true },
    "2": { id: "TX/RX-", group: "COM A", port: true },
    "3": { id: "RET", group: "COM A", port: true },
    "4": { id: "BIAS+", group: "COM A", port: true },
    "5": { id: "TX/RX+", group: "COM B", port: true },
    "6": { id: "TX/RX-", group: "COM B", port: true },
    "7": { id: "RET", group: "COM B", port: true },
    "8": { id: "TX/RX+", group: "RS-485", port: true },
    "9": { id: "TX/RX-", group: "RS-485", port: true },
    "10": { id: "RET", group: "RS-485", port: true },
    "11": { id: "LON-1", group: "LON", port: true },
    "12": { id: "LON-2", group: "LON", port: true },
    "~USBHOST": { id: "HOST", group: "USB", shownAs: "usb-a" },
    "~ETHERNET1": { id: "ETHERNET 1", group: "Ethernet", shownAs: "ethernet" },
    "~ETHERNET2": { id: "ETHERNET 2", group: "Ethernet", shownAs: "ethernet" },
    "~USBDEVICE": { id: "DEVICE", group: "USB", shownAs: "usb-b" },
  };
  host.pins = hp;
  // Universal inputs taking sensors are analogue: their roles are a signal and its return.
  const analogue = (m: PlantItem, ...names: string[]) => {
    for (const q of m.points ?? []) {
      if (!names.includes(q.name)) continue;
      q.form = "analogue-in";
      q.roles = Object.fromEntries(q.pins.map((t) => [t, m.pins?.[t]?.id === "I" ? "signal" : "return"]));
    }
  };
  analogue(UI, ...Array.from({ length: 16 }, (_, i) => `UI${i + 1}`));
  // Each module is a device (v0.5 A38, A70): its maker and model are the device's.
  const device = (it: PlantItem, part: string, extra: Partial<ProjectDevice> = {}) =>
    setDevices(p, [`plant:${it.id}`], addProjectDevice(p, { name: `Generic ${part}`, maker: "Generic", part, d: 0, ...newDeviceFor(p, `plant:${it.id}`), ...extra }).id);
  device(psuM, "PS-24", { takes: { v: 24, kind: "dc" } });
  device(host, "HC-200");
  for (const m of DI) device(m, "DI-16X");
  device(UI, "UI-16X");
  for (const m of AO) device(m, "AO-8X");
  for (const m of DO) device(m, "DO-8X");
  // What the supplies give and the loads take (M11).
  const plantDevice = (items: PlantItem[], name: string, extra: Partial<ProjectDevice>) =>
    setDevices(p, items.map((it) => `plant:${it.id}`), addProjectDevice(p, { name, maker: "", part: "", d: 0, ...newDeviceFor(p, `plant:${items[0]!.id}`), ...extra }).id);
  plantDevice([PSU], "Power supply 24 V DC 10 A", { takes: { v: 230, kind: "ac" }, gives: { v: 24, ac: false } });
  plantDevice([UPS], "DC UPS module 24 V 40 A", { takes: { v: 24, kind: "dc" } });
  plantDevice([DMP1, DMP2], "Damper actuator 24 V spring return", { takes: { v: 24, kind: "both" } });
  plantDevice(Object.values(VLV), "Valve actuator 24 V", { takes: { v: 24, kind: "both" } });
  plantDevice([HT.supply, HT.ret, PT.supply, PT.extract], "Duct sensor 24 V", { takes: { v: 24, kind: "dc" } });
  plantDevice([HMI], "Touchscreen 24 V DC", { takes: { v: 24, kind: "dc" }, w: 240, h: 170, cutout: "228 x 158" }); // its size (v0.9 E92) and its cut-out on its device (v0.9 E34)

  // Points used in the panel's own circuits, not on a channel.
  const panelOnly = (it: PlantItem, ...names: string[]) => {
    for (const q of it.points ?? []) if (names.includes(q.name)) q.goesTo = "panel";
  };
  for (const it of [...FA]) panelOnly(it, "Healthy");
  for (const it of [...FOS]) panelOnly(it, "Override");
  for (const it of [DMP1, DMP2]) panelOnly(it, "Drive open", "Open");
  for (const it of [SF, EF, TW, ...UNITS]) panelOnly(it, "Enable");

  // --- Supplies -----------------------------------------------------------------------
  const mains = addSupply(p, { name: "Mains", voltage: 230, system: "1ph", conductors: [{ name: "L", colour: "Bn" }, { name: "N", colour: "Bu" }] });
  const controls = addSupply(p, { name: "Controls", voltage: 24, system: "dc", conductors: [{ name: "24DC", colour: "Og" }, { name: "0V", colour: "Wh" }] });
  const [mL, mN] = conductorsOf(p, mains.id);
  const [c24, c0] = conductorsOf(p, controls.id);
  const D = { L: mL!, N: mN!, V24: c24!, V0: c0! };

  // --- Networks -------------------------------------------------------------------------
  const fansBus = addNetwork(p, "bus", "Modbus RTU");
  fansBus.name = "AHU fans bus";
  putOnNetwork(p, [SF.id, EF.id, TW.id], fansBus.id);
  fansBus.port = { plant: host.id, group: "COM A" };
  // The meters' bus (v0.8 E336): two sets, four heat meters then four electricity meters, named with their tags and
  // listed on their block, which is wired from the controller's COM B on a sheet of its own (the last).
  const metersBus = addNetwork(p, "bus", "Modbus RTU");
  metersBus.name = "Meters bus";
  metersBus.port = { plant: host.id, group: "COM B" };
  for (const [device, tagFrom, firstAddress] of [["Heat meter", "HM-01", "1"], ["Electricity meter", "EM-01", "5"]] as const) {
    const set = addNetSet(p, metersBus.id, { device, count: 4, tagFrom, firstAddress });
    setNetSetTags(p, metersBus.id, set.id, true);
  }

  // --- Drawing helpers -----------------------------------------------------------------
  let page: Page = p.pages[0]!;
  const add = (symbol: string, x: number, y: number, opts: { rot?: 0 | 90 | 180 | 270; label?: string; params?: Record<string, ParamValue> } = {}) =>
    addElement(p, page.id, symbol, [x, y], opts);
  const w = (a: End, b: End) => connect(p, page.id, [a[0].id, a[1]], [b[0].id, b[1]]);
  const tap = (rail: Element, x: number): End => [rail, String(x - rail.pos[0])];
  const rail = (d: { id: string }, x: number, y: number, length: number) => add("rail", x, y, { params: { dist: d.id, length, bothEnds: true } });
  const bus = (d: { id: string }, x: number, y: number, length: number, label = "") => add("busbar", x, y, { label, params: { dist: d.id, length } });
  // Terminal strips by part of the panel: the fire alarm X1, the AHU X2, the fan units X3, the controller X4, then its modules.
  let strip = "X1";
  // A fused terminal's fuse is its rating (v0.8 E167), not its label.
  const term = (x: number, y: number, fn = "plain", label = "") =>
    add("terminal", x, y, fn === "fuse" ? { params: { function: fn, strip, rating: label } } : { label, params: { function: fn, strip } });
  const coil = (x: number, y: number, label: string) => add("coil", x, y, { label });
  const contact = (x: number, y: number, of: Element | null, kind: "no" | "nc" | "co" = "no") => {
    const c = add("contact", x, y, kind === "no" ? {} : { params: { contact: kind } });
    if (of) linkContact(p, c.id, of.id);
    return c;
  };
  // A module placed with nothing named shows every channel still free (v0.8 E94: a view placed by hand starts blank).
  const view = (it: PlantItem, x: number, y: number, show?: string[]) => placePlantView(p, page.id, it.id, [x, y], show);
  const xOf = (v: Element, pin: string) => terminalPoint(v, pin)![0];
  const tag = (it: PlantItem) => `{plant:${it.id}.tag}`;
  const text = (x: number, y: number, s: string, size = "note", align = "start", width = 0) => {
    const mark = size === "title" ? "# " : size === "heading" ? "## " : "";
    return add("text", x, y, { label: s.split("\n").map((l) => (l && mark ? mark + l : l)).join("\n"), params: { align, ...(width ? { width } : {}) } });
  };
  const colour = (segs: { id: string }[], c: string) => setWireColour(p, page.id, segs.map((s) => s.id), c);
  /** A pin of a field device, out through a boundary terminal straight above it to a panel end. */
  const out = (from: End, v: Element, pin: string, fn = "plain", label = "", y = B) => {
    const t = term(xOf(v, pin), y, fn, label);
    const a = w(from, [t, "1"]);
    w([t, "2"], [v, pin]);
    return { t, seg: a };
  };
  // Link ends (A27): out to bare paper, or in from it. Paired across sheets once both are drawn; nothing typed on them, so
  // each says what its wire lands on at the other end (v0.9 E860).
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
  /** Its words on end, past its tip: where wires come up either side of it (v0.9 E861). In lines so long, where it's short of room. */
  const onEnd = (el: Element, width = 0) => updateElement(p, page.id, el.id, { params: { ptext: "down", ...(width ? { labelWidth: width } : {}) } });
  /** Its words in lines so long, one under the other, level with its tip. */
  const inLines = (el: Element, width: number, down = 0) => updateElement(p, page.id, el.id, { params: { labelWidth: width }, ...(down ? { labelAt: [0, down] } : {}) });
  /** A module's wire set by hand: down to `y`, across, and on down to its terminal. With nothing between the two to turn by, the router takes it down, back up under the module and down again. */
  const across = <T extends { points: Vec[]; route: string }>(seg: T, a: Vec, b: Vec, y: number): T => {
    seg.points = [a, [a[0], y], [b[0], y], b];
    seg.route = "manual";
    return seg;
  };
  const at = (pg: Page, symbol: string, x: number, y: number) => {
    const el = pg.elements.find((e) => e.symbol === symbol && e.pos[0] === x && e.pos[1] === y);
    if (!el) throw new Error(`Nothing (${symbol}) at ${x},${y} on sheet ${pg.number}`);
    return el;
  };
  const sheet = (title: string, boundary: number | null = B) => {
    page = addPage(p, title);
    if (boundary !== null) setBoundary(p, page.id, boundary);
    return page;
  };
  const screen = (x: number, y: number, span: number, cable: string) => add("screen", x, y, { params: { span, cable, screened: true } });

  // ===========================================================================
  // Sheet 1: cover, with the general notes.
  page.title = "Cover sheet";
  add("box", 4, 4, { params: { w: 62, h: 82 } });
  add("box", 70, 4, { params: { w: 76, h: 82 } });
  addElement(p, page.id, "text", [6, 6], {
    params: { width: 58 },
    label: [
      "## Cable sizes",
      "| Wiring | Size |",
      "|---|---|",
      "| Control, under 50 V | 0.5 mm² minimum |",
      "| 0 V | 1.0 mm² |",
      "| **Control, over 50 V** | **1.5 mm² minimum** |",
      "| **Power** | **2.5 mm² minimum** |",
      "",
      "## Core colours",
      "Phase brown (Bn). Neutral blue (Bu). 24 V DC orange (Og). 0 V DC white (Wh).",
      "DC signals pink (Pk). Voltages from outside the panel violet (Vt), 0.75 mm² minimum.",
      "",
      "## Technical details",
      "Mains 230 V AC 50 Hz, TN-S. Auxiliary circuits 24 V DC.",
      "Ambient 40 °C maximum. Protection IP2X inside, IP54 outside. Form 2 separation.",
      "",
      "## Construction notes",
      "1. All cables low smoke zero halogen.",
      "2. Power cores in insulated ferrules or lugs; control cores in insulated crimps.",
      "3. Screened cable cores terminated in insulated bootlace ferrules.",
      "4. Every control core marked at both ends with its wire number.",
      "5. Components on top hat DIN rails; backplate earth bonded to the main earth bar.",
      "",
      "## Before working on the panel",
      "Isolate the main supply at source. The 24 V circuits stay live from the UPS with the isolator off.",
    ].join("\n"),
  });
  text(108, 10, "{project:title}", "title", "middle");
  text(108, 19, "ELECTRICAL SCHEMATIC DRAWINGS", "heading", "middle");
  text(108, 25, "{project:panelName}", "heading", "middle");
  text(108, 32, "CLIENT: {project:client}\nJOB No.: {project:jobNo}", "note", "middle");
  text(108, 38, "DRAWING No.: {project:drawingNo}\nSHEETS: {sheets}   REVISION: {rev}", "note", "middle");
  // Its contents, under the title (v0.9 E858): small, as there are two columns of them.
  addElement(p, page.id, "contents", [83, 46], { params: { size: "detail" } });
  const cover = page;

  // Sheet 2: revisions and the symbol legend (annotations only).
  page = addPage(p, "Revisions and symbols");
  addElement(p, page.id, "revtable", [4, 4], { params: { rows: 6, size: "detail" } });
  addElement(p, page.id, "legend", [4, 30], { params: { cols: 4, size: "detail" } });
  const legendSheet = page;
  void cover;

  // Sheets 4, 6 and 7 are spare in the original; the door GA (3) and the backplate GA (5) go in between at the end.
  const spare4 = addLayoutSheet(p, "Spare", legendSheet.id);
  const spare6 = addLayoutSheet(p, "Spare", spare4.id);
  addLayoutSheet(p, "Spare", spare6.id);

  // ===========================================================================
  // Sheet 8: power. The incoming supply, the laptop socket, the 24 V power supply and its UPS.
  sheet("Power", null);
  addSection(p, page.id, "POWER", [2, 2, 146, 84]);
  const bL = bus(D.L, 8, 6, 70);
  const bN = bus(D.N, 8, 9, 70);
  const qInc = add("isolator", 14, 58, { label: "25A INCOMER\nISOLATOR", params: { poles: 2, aux: 0, operator: "turn" } });
  // Where the power comes in, from below: the supply's arrows turned up by a flip.
  const inc = add("supply", 14, 80, { params: { supply: mains.id } });
  text(20, 82, "230V 1PH+N+E 50Hz\nSUPPLY (BY OTHERS)");
  setFlip(p, page.id, [inc.id], true);
  const legs = [w([inc, "L"], [qInc, "2"]), w([inc, "N"], [qInc, "4"])];
  // The incoming cable's legs are field wires, set by hand (v0.8 E82), as a drafter would.
  setWireKind(p, page.id, legs.map((x) => x.id), { field: true });
  w([qInc, "1"], tap(bL, 14));
  w([qInc, "3"], tap(bN, 17));
  // The laptop socket, on its RCBO.
  const fSock = add("isolator", 30, 16, { label: "6A TYPE B", params: { function: "rcd", poles: 2, operator: "none" } });
  w(tap(bL, 30), [fSock, "1"]);
  w(tap(bN, 33), [fSock, "3"]);
  const sock = add("socket", 30, 32, { label: "230V AC SOCKET\nFOR LAPTOP USE ONLY" });
  w([fSock, "2"], [sock, "L"]);
  w([fSock, "4"], [sock, "N"]);
  w([sock, "E"], [add("earth", 42, 25, { params: { type: "protective" } }), "E"]);
  // The power supply, with the panel live lamp on its breaker.
  const fPsu = add("isolator", 54, 16, { label: "6A TYPE D", params: { function: "breaker", poles: 2, operator: "none" } });
  w(tap(bL, 54), [fPsu, "1"]);
  w(tap(bN, 57), [fPsu, "3"]);
  const hLive = add("lamp", 68, 32, { label: "PANEL LIVE", params: { colour: "Wh" } });
  w([fPsu, "2"], [hLive, "+V"]);
  w([hLive, "-V"], [fPsu, "4"]);
  const psu = view(PSU, 54, 46);
  w([fPsu, "2"], [psu, "L"]);
  w([fPsu, "4"], [psu, "N"]);
  w([psu, "E"], [add("earth", 48, 39, { params: { type: "protective" } }), "E"]);
  // Out through the 24 V breaker, and the UPS across the 24 V with its two batteries in series.
  const f24 = add("isolator", 90, 36, { label: "16A TYPE B", params: { function: "breaker", poles: 1, operator: "none" } });
  w([psu, "+"], [f24, "1"]);
  const ups = view(UPS, 108, 46);
  w([psu, "+"], [ups, "IN+"]);
  w([psu, "-"], [ups, "IN-"]);
  const bat1 = view(BAT1, 108, 66);
  const bat2 = view(BAT2, 124, 66);
  w([ups, "B+"], [bat1, "+"]);
  w([bat1, "-"], [bat2, "+"]);
  w([bat2, "-"], [ups, "B-"]);
  const h24 = add("lamp", 96, 62, { label: "24V CONTROL\nCIRCUIT HEALTHY", params: { colour: "Gn" } });
  w([f24, "2"], [h24, "+V"]);
  w([h24, "-V"], [psu, "-"]);
  linkOut("24-8-9", [f24, "2"], 90, 82);
  linkOut("0-8-9", [psu, "-"], 84, 82);
  const powerSheet = page;

  // ===========================================================================
  // Sheet 9: power distribution, the 24 V and 0 V blocks with the ring round the panel.
  sheet("Power distribution", null);
  addSection(p, page.id, "POWER DISTRIBUTION", [2, 2, 146, 84]);
  const blk0 = rail(D.V0, 20, 46, 9);
  const blk24 = rail(D.V24, 80, 46, 9);
  text(18, 48, "0V BLOCK\nDISTRIBUTION", "note", "end");
  text(78, 48, "24VDC BLOCK\nDISTRIBUTION", "note", "end");
  linkIn("0-8-9", 6, 60, tap(blk0, 20));
  linkIn("24-8-9", 14, 64, tap(blk24, 80));
  text(10, 36, "OUT ROUND THE PANEL AND BACK\nIN A 0.5 mm² RING");
  text(70, 36, "OUT ROUND THE PANEL AND BACK\nIN A 0.5 mm² RING");

  // ===========================================================================
  // Sheet 10: fire alarm interface. Three fire alarm groups, each a healthy relay and an override relay.
  sheet("Fire alarm interface");
  addSection(p, page.id, "FIRE ALARM INTERFACE", [2, 2, 146, B - 4]);
  let r24 = rail(D.V24, 4, 6, 142);
  let r0 = rail(D.V0, 4, B - 6, 142);
  const healthy: Element[] = [];
  const overrides: Element[][] = [];
  [10, 58, 106].forEach((gx, i) => {
    const fa = view(FA[i]!, gx, F);
    const fos = view(FOS[i]!, gx + 12, F);
    // 24 V out through a fused terminal to the fire alarm's common, back from its contact to the healthy relay.
    out(tap(r24, gx), fa, "C", "fuse", "500mA");
    const kH = coil(xOf(fa, "NC") + 5, 18, `${tag(FA[i]!)}\nHEALTHY`);
    out([kH, "A1"], fa, "NC");
    w([kH, "A2"], tap(r0, xOf(fa, "NC") + 5));
    // The override switch is fed from the fire alarm's common in the field.
    w([fa, "C"], [fos, "1"]);
    const x2 = xOf(fos, "2");
    const kO = coil(x2 + 5, 18, `${tag(FOS[i]!)}\nOVERRIDE`);
    out([kO, "A1"], fos, "2");
    w([kO, "A2"], tap(r0, x2 + 5));
    const ko = [kO];
    // The AHU's override has a second relay, for its status and the dampers.
    if (i === 0) {
      const kO2 = coil(x2 + 17, 18, `${tag(FOS[i]!)}\nOVERRIDE 2`);
      w([kO, "A1"], [kO2, "A1"]);
      w([kO2, "A2"], tap(r0, x2 + 17));
      ko.push(kO2);
    }
    healthy.push(kH);
    overrides.push(ko);
  });
  const fireSheet = page;

  // ===========================================================================
  // Sheet 11: fan control. Each fan runs on (fire alarm healthy and BMS enable) or the firemans
  // override, and only once its damper is open.
  sheet("Fan control", null);
  addSection(p, page.id, "AHU-01 FAN CONTROL", [2, 2, 146, 84]);
  r24 = rail(D.V24, 4, 6, 142);
  r0 = rail(D.V0, 4, 78, 142);
  // Relays the BMS's digital outputs drive (sheet 35), drawn there; their contacts here.
  const doRelay: Record<string, Element> = {};
  const kSF = coil(30, 66, `${tag(SF)}\nRUN`);
  const kEF = coil(70, 66, `${tag(EF)}\nRUN`);
  w([kSF, "A2"], tap(r0, 30));
  w([kEF, "A2"], tap(r0, 70));
  const logicSheet = page;

  // ===========================================================================
  // Sheet 12: the supply fan (the AHU fan template).
  strip = "X2";
  sheet(`${tag(SF)} {plant:${SF.id}.description}`);
  addSection(p, page.id, `${tag(SF)} {plant:${SF.id}.description}`, [2, 2, 146, B - 4]);
  r0 = rail(D.V0, 4, 6, 142);
  // Drawn once, with all its terminals (v0.8 E88): its comms too.
  const fan = view(SF, 40, FAN_Y);
  const fx = (pin: string) => xOf(fan, pin);
  // Enable: the run relay closes the fan's own 24 V onto its input, through disconnect terminals.
  const cRun = contact(fx("24V"), 40, kSF);
  const en1 = out([cRun, "14"], fan, "24V", "disconnect");
  const en2 = out([cRun, "13"], fan, "DI1", "disconnect");
  colour([en1.seg, en2.seg], "Vt");
  // Speed: 0 V, and the BMS's 0–10 V through a changeover of the run relay.
  out(tap(r0, fx("GND")), fan, "GND");
  const cSpd = contact(fx("A1"), 30, kSF, "co");
  linkIn("speed-SF", fx("A1"), 16, [cSpd, "14"]);
  const spd = out([cSpd, "11"], fan, "A1");
  colour([spd.seg], "Pk");
  const fanE = term(fx("A1") + 3, B, "earth");
  w([screen(fx("24V"), B + 3, fx("A1") - fx("24V"), "4C 0.75 mm² SCREENED"), "E2"], [fanE, "2"]);
  const fanSheet = page;
  // The template is the fan without its bus (v0.8 E205): where the bus comes in and goes on is each fan's own.
  const fanTpl = saveSheetTemplate(p, page.id, "AHU fan");
  // The first device on the bus: in from the controller through three terminals beside the earth, and on to the
  // extract fan in the field.
  BUS.forEach((pin, i) => {
    const t = term(fx("A1") + 6 + 3 * i, B);
    w([t, "2"], [fan, pin]);
    linkIn(`bus-SF-${pin}`, t.pos[0], BUS_IN_Y[i]!, [t, "1"]);
    linkOut(`bus-SF>EF-${pin}`, [fan, pin], FIELD_OUT_X, FIELD_OUT_Y[i]!);
  });

  // ===========================================================================
  // Sheet 13: the inlet damper (the damper template).
  sheet(`${tag(DMP1)} {plant:${DMP1.id}.description}`);
  addSection(p, page.id, `${tag(DMP1)} {plant:${DMP1.id}.description}`, [2, 2, 146, B - 4]);
  r24 = rail(D.V24, 4, 6, 142);
  r0 = rail(D.V0, 4, B - 6, 142);
  const dmp = view(DMP1, 40, F, ["1", "2", "3", "S1", "S2", "S3"]);
  const dx = (pin: string) => xOf(dmp, pin);
  out(tap(r0, dx("1")), dmp, "1");
  const feed = out(tap(r24, dx("2")), dmp, "2", "fuse", "2A");
  // Driven open by the BMS's damper relay, or by the firemans override.
  const cDrive = contact(dx("3"), 20, null);
  const cOvr = contact(dx("3") - 8, 20, overrides[0]![1]!);
  w(tap(r24, dx("3")), [cDrive, "13"]);
  w(tap(r24, dx("3") - 8), [cOvr, "13"]);
  const drive = out([cDrive, "14"], dmp, "3", "fuse", "2A");
  w([cOvr, "14"], [drive.t, "1"]);
  // The end switch, fed from the actuator's 24 V at its terminal, to the damper open relay.
  w([feed.t, "2"], [dmp, "S1"]);
  const kOpen = coil(dx("S2") + 14, B - 14, `${tag(DMP1)}\nOPEN`);
  out([kOpen, "A1"], dmp, "S2");
  w([kOpen, "A2"], tap(r0, dx("S2") + 14));
  const damperSheet = page;
  const damperTpl = saveSheetTemplate(p, page.id, "Damper");

  // Sheets 14 and 15: stamped for the extract fan and its damper.
  const efSheet = stampTemplate(p, fanTpl.id, { afterPageId: damperSheet.id, plant: { [SF.id]: { plant: EF.id } } }).page;
  const dmp2Sheet = stampTemplate(p, damperTpl.id, { afterPageId: efSheet.id, plant: { [DMP1.id]: { plant: DMP2.id } } }).page;
  // The extract fan on the bus (v0.8 E205): in from the supply fan and on to the wheel, both in the field.
  {
    page = efSheet;
    const efV = efSheet.elements.find((e) => e.symbol === "plant-view" && e.params.plant === EF.id)!;
    BUS.forEach((pin, i) => {
      linkIn(`bus-SF>EF-${pin}`, FIELD_IN_X, FIELD_Y[i]!, [efV, pin]);
      linkOut(`bus-EF>TW-${pin}`, [efV, pin], FIELD_OUT_X, FIELD_OUT_Y[i]!);
    });
  }
  page = dmp2Sheet;

  // ===========================================================================
  // Sheet 16: the thermal wheel.
  sheet(`${tag(TW)} {plant:${TW.id}.description}`);
  addSection(p, page.id, `${tag(TW)} {plant:${TW.id}.description}`, [2, 2, 146, B - 4]);
  r0 = rail(D.V0, 4, 6, 142);
  const tw = view(TW, 40, F);
  const tx = (pin: string) => xOf(tw, pin);
  // The last device on the AHU fans' bus (v0.8 E205): in from the extract fan in the field, and back through three
  // terminals of its own, nothing else on them: the end of the line, where it's terminated and tested.
  ["+", "-", "G"].forEach((pin, i) => {
    // Clear of the revision cloud round the wheel's wiring.
    const t = term(tx("6") + 9 + 3 * i, B);
    w([t, "2"], [tw, pin]);
    linkIn(`bus-EF>TW-${BUS[i]!}`, tx("6") + 16, FIELD_Y[i]!, [tw, pin]);
  });
  text(tx("6") + 8, B - 10, "AHU FANS' BUS: END OF LINE,\n120Ω ACROSS D+ AND D-");
  const cTw = contact(tx("1"), 40, null);
  const tw1 = out([cTw, "14"], tw, "1", "disconnect");
  const tw2 = out([cTw, "13"], tw, "2", "disconnect");
  colour([tw1.seg, tw2.seg], "Vt");
  const twSpd = term(tx("3"), B);
  onEnd(linkIn("speed-TW", tx("3"), 30, [twSpd, "1"]));
  w([twSpd, "2"], [tw, "3"]);
  out(tap(r0, tx("4")), tw, "4");
  out(tap(r0, tx("5")), tw, "5");
  const twF = term(tx("6"), B);
  w([tw, "6"], [twF, "2"]);
  onEnd(linkOut("fault-TW", [twF, "1"], tx("6"), 30));
  const twE = term(tx("6") + 3, B, "earth");
  const twScr = screen(tx("1"), B + 3, tx("6") - tx("1"), "6C 0.75 mm² SCREENED");
  w([twScr, "E2"], [twE, "2"]);
  const wheelSheet = page;

  // ===========================================================================
  // Sheet 17: pantry extract fan unit 1 (the fan unit template). Enabled on (fire alarm healthy
  // and BMS enable) or the firemans override, as a volt-free loop.
  strip = "X3";
  sheet(`${tag(UNITS[0]!)} {plant:${UNITS[0]!.id}.description}`);
  addSection(p, page.id, `${tag(UNITS[0]!)} {plant:${UNITS[0]!.id}.description}`, [2, 2, 146, B - 4]);
  r0 = rail(D.V0, 4, 6, 142);
  const fu = view(UNITS[0]!, 60, F);
  const ux = (pin: string) => xOf(fu, pin);
  const cuH = contact(ux("E1"), 18, healthy[1]!);
  const cuEn = contact(ux("E1"), 32, null);
  const cuO = contact(ux("E1") - 10, 25, overrides[1]![0]!);
  const ue1 = term(ux("E1"), B, "disconnect");
  const ue2 = term(ux("E2"), B, "disconnect");
  w([cuH, "14"], [cuEn, "13"]);
  w([cuEn, "14"], [ue1, "1"]);
  w([cuO, "14"], [ue1, "1"]);
  w([ue2, "1"], [cuH, "13"]);
  w([cuO, "13"], [cuH, "13"]);
  w([ue1, "2"], [fu, "E1"]);
  w([ue2, "2"], [fu, "E2"]);
  out(tap(r0, ux("0V")), fu, "0V");
  const uAi = term(ux("AI"), B);
  onEnd(linkIn("speed-U", ux("AI"), 24, [uAi, "1"]));
  w([uAi, "2"], [fu, "AI"]);
  out(tap(r0, ux("C")), fu, "C");
  const uNo = term(ux("NO"), B);
  w([fu, "NO"], [uNo, "2"]);
  onEnd(linkOut("fault-U", [uNo, "1"], ux("NO"), 24));
  const uE = term(ux("NO") + 3, B, "earth");
  const uScr = screen(ux("E1"), B + 3, ux("NO") - ux("E1"), "6C 0.75 mm² SCREENED");
  w([uScr, "E2"], [uE, "2"]);
  const unitSheets = [page];
  const unitTpl = saveSheetTemplate(p, page.id, "Extract fan unit");
  // Sheets 18–20: stamped for the other three units.
  for (const u of UNITS.slice(1)) {
    unitSheets.push(stampTemplate(p, unitTpl.id, { afterPageId: unitSheets[unitSheets.length - 1]!.id, plant: { [UNITS[0]!.id]: { plant: u.id } } }).page);
  }
  // The toilet extract units take their fire alarm group's relays.
  for (const sh of unitSheets.slice(2)) {
    linkContact(p, at(sh, "contact", ux("E1"), 18).id, healthy[2]!.id);
    linkContact(p, at(sh, "contact", ux("E1") - 10, 25).id, overrides[2]![0]!.id);
  }

  // Sheet 21: the network diagram (spare in the original); sheet 22: spare.
  const netSheet = placeNetworkSheet(p);
  const spare22 = addLayoutSheet(p, "Spare", unitSheets[3]!.id);

  // ===========================================================================
  // Sheet 23: the controller. Its power supply module, the host's ports, the touchscreen, and
  // the AHU fans' bus out through the boundary.
  page = addPage(p, "Controller", spare22.id);
  const B2 = B + 2;
  setBoundary(p, page.id, B2);
  addSection(p, page.id, "BMS CONTROLLER", [2, 2, 146, B2 - 4]);
  r24 = rail(D.V24, 4, 40, 142);
  r0 = rail(D.V0, 4, 43, 142);
  const psuV = view(psuM, 10, 30);
  w([psuV, "1"], tap(r24, xOf(psuV, "1")));
  w([psuV, "2"], tap(r0, xOf(psuV, "2")));
  w([psuV, "3"], [add("earth", xOf(psuV, "3") + 6, 35, { params: { type: "protective" } }), "E"]);
  const hostV = view(host, 34, 30);
  const hmi = view(HMI, 122, 50);
  w(tap(r24, xOf(hmi, "+")), [hmi, "+"]);
  w(tap(r0, xOf(hmi, "-")), [hmi, "-"]);
  w([hostV, "~USBHOST"], [hmi, "~USB"]);
  // COM A: the AHU fans' bus. Each device is drawn once, on its own sheet (v0.8 E88): the bus goes out once, to the
  // supply fan's terminals by link ends, runs fan to fan in the field, and comes back from the wheel (v0.8 E205).
  strip = "X4";
  ["1", "2", "3"].forEach((pin, i) => inLines(linkOut(`bus-SF-${BUS[i]!}`, [hostV, pin], 12, 47 + 4 * i), 9));
  text(54, B2 + 6, "COM A: AHU FANS' BUS, OUT TO THE SUPPLY FAN,\nTHEN THE EXTRACT FAN AND THE WHEEL IN THE\nFIELD; BACK FROM THE WHEEL TO ITS OWN\nTERMINALS, THE END OF LINE (120Ω).");
  // COM B: the meters' bus (v0.8 E336), out by link ends to its terminals on the meters' sheet, the last.
  ["5", "6", "7"].forEach((pin, i) => linkOut(`meters-${METERS_CORES[i]!}`, [hostV, pin], 100, 48 + 3 * i));
  text(104, B2 + 6, "COM B: MODBUS RTU TO THE HEAT\nMETERS (×4), THEN THE ELECTRICITY\nMETERS (×4), ON THE METERS BUS\nSHEET. ETHERNET 1 TO THE SITE IP\nNETWORK (BY OTHERS).");
  const ctrlSheet = page;

  // Sheet 24: the expansion modules.
  page = addPage(p, "Controller: modules", ctrlSheet.id);
  addSection(p, page.id, "BMS EXPANSION MODULES", [2, 2, 146, 84]);
  add("ctrlmap", 8, 10, { params: { ctrl: ctrl.id, width: 130 } });
  const mapSheet = page;

  // ===========================================================================
  // Sheets 25–36: the IO modules, one or two sheets each, field devices below the boundary.
  // Eight channels a sheet. What each channel goes to is laid out left to right in channel order,
  // each taking the room it needs; the relays on a DO sheet in even slots.
  const SX = (k: number) => 10 + 17 * k;
  let cur = 0;
  const slot = (width: number) => {
    const x = cur;
    cur += width;
    return x;
  };
  type ModSheet = { page: Page; mv: Element; v24: Element | null; v0: Element };
  let after = mapSheet;
  const moduleSheet = (m: PlantItem, title: string, channels: string[], rails: "0" | "both" | "do" = "0", field = rails !== "do"): ModSheet => {
    page = addPage(p, title, after.id);
    after = page;
    if (field) setBoundary(p, page.id, MB);
    addSection(p, page.id, title.toUpperCase(), [2, 2, 146, (field ? MB : 88) - 4]);
    const pins = channels.flatMap((c) => m.points!.find((q) => q.name === c)!.pins);
    const show = m.terminals.filter((t) => pins.includes(t));
    const mv = view(m, 8, 24, show);
    const len = 142;
    // Under the module, room for its job labels along the wires; then the panel's contacts and link ends; then the rails.
    const v24 = rails === "0" ? null : rail(D.V24, 4, rails === "do" ? 44 : 50, len);
    const v0 = rail(D.V0, 4, rails === "do" ? 70 : 53, len);
    cur = 6;
    return { page, mv, v24, v0 };
  };
  const chPins = (m: PlantItem, name: string) => m.points!.find((q) => q.name === name)!.pins;
  /** Past a field device's view: its last terminal, the room its box and mark take, and a gap. */
  const past = (v: Element, pins: string[]) => {
    cur = Math.max(...pins.map((t) => xOf(v, t))) + 8;
  };
  const retDone = new Set<string>();
  const ret0 = (s: ModSheet, m: PlantItem, ch: string) => {
    const ret = chPins(m, ch)[1];
    if (!ret || retDone.has(`${s.mv.id}:${ret}`)) return;
    retDone.add(`${s.mv.id}:${ret}`);
    w([s.mv, ret], tap(s.v0, xOf(s.mv, ret)));
  };
  /** A volt-free input: a panel contact between the channel and 0 V. */
  const panelInput = (s: ModSheet, m: PlantItem, ch: string, of: Element) => {
    const x = slot(11) + 7;
    // Two units higher on sheet 27 (v0.8 E95): its wires to the controller's inputs stay as clear as at 6 units. Two lower
    // on sheet 28: theirs run under the words on the link ends (v0.9 E860).
    const c = contact(x, page.title === "Digital inputs 1, part 2" ? 42 : page.title === "Digital inputs 2, part 1" ? 46 : 44, of);
    colour([w([s.mv, chPins(m, ch)[0]!], [c, "13"])], "Pk");
    w([c, "14"], tap(s.v0, x));
    ret0(s, m, ch);
  };
  /**
   * A field device's contacts on channels, one view showing all its terminals: each contact out
   * through a terminal to its common, back through another to 0 V.
   */
  const fieldDevice = (s: ModSheet, m: PlantItem, it: PlantItem, on: [string, string][]) => {
    // Power by others is written on the view's left: room for it.
    const v = view(it, cur + (it.power === "others" ? 9 : 3), MF);
    for (const [ch, point] of on) {
      const q = it.points!.find((pp) => pp.name === point)!;
      const a = term(xOf(v, q.pins[0]!), MB);
      const b = term(xOf(v, q.pins[1]!), MB);
      colour([w([s.mv, chPins(m, ch)[0]!], [a, "1"])], "Pk");
      w([a, "2"], [v, q.pins[0]!]);
      w([v, q.pins[1]!], [b, "2"]);
      w([b, "1"], tap(s.v0, xOf(v, q.pins[1]!)));
      ret0(s, m, ch);
      allocate(p, it.id, point, { module: m.id, point: ch });
    }
    past(v, it.terminals);
    return v;
  };
  const fieldInput = (s: ModSheet, m: PlantItem, ch: string, it: PlantItem, point: string) => fieldDevice(s, m, it, [[ch, point]]);
  /** A channel wired to a link end from another sheet, straight below its terminal, its words on end above the rails. */
  const linkedInput = (s: ModSheet, m: PlantItem, ch: string, key: string, y = s.v24 ? 38 : 34) => {
    slot(17);
    const pin = chPins(m, ch)[0]!;
    // In two lines: under the longer names of the universal inputs' points, then above the rails; on a digital input's sheet
    // above the contacts' wires too.
    onEnd(linkIn(key, xOf(s.mv, pin), y, [s.mv, pin]), s.v24 ? 10 : 8);
    ret0(s, m, ch);
  };
  const spare = (ch: string, y = MB + 4) => text(slot(12) + 6, y, `${ch}\nSPARE`, "note", "middle");
  /** A screened cable's screen across its cores below the boundary, drained to an earth terminal after the last. */
  const drained = (x: number, span: number) => {
    w([screen(x, MB + 3, span, ""), "E2"], [term(x + span + 3, MB, "earth"), "2"]);
    cur = Math.max(cur, x + span + 8);
  };
  /** A two-wire temperature sensor on a universal input. */
  const sensor = (s: ModSheet, ch: string, it: PlantItem, turn = 0) => {
    const x = cur + 3;
    const v = view(it, x, MF);
    const a = term(x, MB);
    const b = term(xOf(v, "C"), MB);
    const pin = chPins(UI, ch)[0]!;
    const sig = w([s.mv, pin], [a, "1"]);
    if (turn) across(sig, terminalPoint(s.mv, pin)!, terminalPoint(a, "1")!, turn);
    colour([sig], "Pk");
    w([a, "2"], [v, "S"]);
    w([v, "C"], [b, "2"]);
    w([b, "1"], tap(s.v0, xOf(v, "C")));
    ret0(s, UI, ch);
    past(v, it.terminals);
    drained(x, xOf(v, "C") - x);
    allocate(p, it.id, "Value", { module: UI.id, point: ch });
  };
  /** A 24 V powered sensor: 24 V through a fused terminal, 0 V, and its outputs to channels (or out to another sheet). */
  const powered = (s: ModSheet, it: PlantItem, outs: [string, string, string][]) => {
    const v = view(it, cur + 3, MF);
    out(tap(s.v24!, xOf(v, "24V")), v, "24V", "fuse", "500mA", MB);
    out(tap(s.v0, xOf(v, "0V")), v, "0V", "plain", "", MB);
    for (const [pin, to, point] of outs) {
      const t = term(xOf(v, pin), MB);
      w([t, "2"], [v, pin]);
      if (to.startsWith("link:")) linkOut(to.slice(5), [t, "1"], xOf(v, pin), 44);
      else {
        colour([w([s.mv, chPins(UI, to)[0]!], [t, "1"])], "Pk");
        ret0(s, UI, to);
        allocate(p, it.id, point, { module: UI.id, point: to });
      }
    }
    past(v, it.terminals);
    drained(xOf(v, "24V"), xOf(v, outs[outs.length - 1]![0]) - xOf(v, "24V"));
  };
  const eight = (prefix: string, from: number) => Array.from({ length: 8 }, (_, i) => `${prefix}${from + i}`);

  strip = "X5";
  // Module 3, the first DI-16: the fire alarm and override relays, the dampers, filters and fans.
  let s = moduleSheet(DI[0]!, "Digital inputs 1, part 1", eight("DI", 1));
  panelInput(s, DI[0]!, "DI1", healthy[0]!);
  panelInput(s, DI[0]!, "DI2", overrides[0]![1]!);
  panelInput(s, DI[0]!, "DI3", kOpen);
  fieldInput(s, DI[0]!, "DI4", DP.panel, "Proven");
  fieldInput(s, DI[0]!, "DI5", DP.bag, "Proven");
  linkedInput(s, DI[0]!, "DI6", "fault-TW", 42);
  allocate(p, TW.id, "Fault", { module: DI[0]!.id, point: "DI6" });
  fieldInput(s, DI[0]!, "DI7", DP.sf, "Proven");
  fieldInput(s, DI[0]!, "DI8", DP.xbag, "Proven");
  s = moduleSheet(DI[0]!, "Digital inputs 1, part 2", eight("DI", 9));
  fieldInput(s, DI[0]!, "DI9", DP.ef, "Proven");
  panelInput(s, DI[0]!, "DI10", at(dmp2Sheet, "coil", dx("S2") + 14, B - 14));
  fieldDevice(s, DI[0]!, VU[0]!, [
    ["DI11", "Run"],
    ["DI12", "Fault"],
  ]);
  fieldDevice(s, DI[0]!, VU[1]!, [
    ["DI13", "Run"],
    ["DI14", "Fault"],
  ]);
  panelInput(s, DI[0]!, "DI15", healthy[1]!);
  panelInput(s, DI[0]!, "DI16", overrides[1]![0]!);
  // Module 4, the second DI-16: the extract fan units, their fire alarm group, the transfer switches.
  s = moduleSheet(DI[1]!, "Digital inputs 2, part 1", eight("DI", 1));
  linkedInput(s, DI[1]!, "DI1", "fault-U0");
  fieldInput(s, DI[1]!, "DI2", UNIT_DP[0]!, "Proven");
  linkedInput(s, DI[1]!, "DI3", "fault-U1");
  fieldInput(s, DI[1]!, "DI4", UNIT_DP[1]!, "Proven");
  panelInput(s, DI[1]!, "DI5", healthy[2]!);
  panelInput(s, DI[1]!, "DI6", overrides[2]![0]!);
  linkedInput(s, DI[1]!, "DI7", "fault-U2");
  fieldInput(s, DI[1]!, "DI8", UNIT_DP[2]!, "Proven");
  UNITS.forEach((u, i) => allocate(p, u.id, "Fan fail", { module: DI[1]!.id, point: `DI${[1, 3, 7, 9][i]}` }));
  s = moduleSheet(DI[1]!, "Digital inputs 2, part 2", eight("DI", 9));
  linkedInput(s, DI[1]!, "DI9", "fault-U3");
  fieldInput(s, DI[1]!, "DI10", UNIT_DP[3]!, "Proven");
  ATS.forEach((t, i) =>
    fieldDevice(s, DI[1]!, t, [
      [`DI${11 + 3 * i}`, "Source 1 available"],
      [`DI${12 + 3 * i}`, "Source 2 available"],
      [`DI${13 + 3 * i}`, "On bypass"],
    ]),
  );
  // Module 5, the third DI-16: the water meters' pulses; the rest spare.
  s = moduleSheet(DI[2]!, "Digital inputs 3, part 1", eight("DI", 1));
  WM.forEach((m, i) => fieldInput(s, DI[2]!, `DI${i + 1}`, m, "Pulse"));
  for (const ch of ["DI6", "DI7", "DI8"]) spare(ch);
  s = moduleSheet(DI[2]!, "Digital inputs 3, part 2", eight("DI", 9));
  for (const ch of eight("DI", 9)) spare(ch);

  strip = "X6";
  // Module 6, the UI-16: temperatures, humidity, pressures and valve feedback.
  s = moduleSheet(UI, "Universal inputs, part 1", eight("UI", 1), "both");
  sensor(s, "UI1", TT.intake);
  sensor(s, "UI2", TT.offWheel);
  sensor(s, "UI3", TT.offCool);
  sensor(s, "UI4", TT.offHeat);
  powered(s, HT.supply, [
    ["T", "UI5", "Temperature"],
    ["H", "UI6", "Humidity"],
  ]);
  powered(s, PT.supply, [["OUT", "UI7", "Value"]]);
  powered(s, HT.ret, [
    ["T", "UI8", "Temperature"],
    ["H", "link:humidity-ret", "Humidity"],
  ]);
  s = moduleSheet(UI, "Universal inputs, part 2", eight("UI", 9), "both");
  linkedInput(s, UI, "UI9", "humidity-ret");
  allocate(p, HT.ret.id, "Humidity", { module: UI.id, point: "UI9" });
  sensor(s, "UI10", TT.retWheel);
  powered(s, PT.extract, [["OUT", "UI11", "Value"]]);
  for (const [it, ch, key] of [
    [VLV.chw, "UI12", "fb-chw"],
    [VLV.lthw, "UI13", "fb-lthw"],
    [VLV.riserH, "UI14", "fb-riserH"],
    [VLV.riserC, "UI15", "fb-riserC"],
  ] as const) {
    linkedInput(s, UI, ch, key);
    allocate(p, it.id, "Feedback", { module: UI.id, point: ch });
  }
  sensor(s, "UI16", TT.offFan, 40);

  strip = "X7";
  // Modules 7 and 8, the AO-8s: valves, and the fans' speeds out to their sheets.
  const valveOut = (sh: ModSheet, m: PlantItem, ch: string, it: PlantItem, fb: string, turn: number) => {
    const [vo] = chPins(m, ch);
    const v = view(it, cur + 3, MF);
    out(tap(sh.v0, xOf(v, "SN")), v, "SN", "plain", "", MB);
    out(tap(sh.v24!, xOf(v, "SP")), v, "SP", "fuse", "1A", MB);
    const y = out([sh.mv, vo!], v, "Y", "plain", "", MB);
    colour([across(y.seg, terminalPoint(sh.mv, vo!)!, terminalPoint(y.t, "1")!, turn)], "Pk");
    const t = term(xOf(v, "X"), MB);
    w([t, "2"], [v, "X"]);
    // Under the rails, in the room before the next valve's terminals.
    inLines(linkOut(fb, [t, "1"], xOf(v, "X"), 58), 8);
    ret0(sh, m, ch);
    past(v, it.terminals);
    drained(xOf(v, "SN"), xOf(v, "X") - xOf(v, "SN"));
    allocate(p, it.id, "Position", { module: m.id, point: ch });
  };
  /** A fan's speed, out to its sheet by a link end straight below its terminal, its words on end. */
  const speedOut = (sh: ModSheet, m: PlantItem, ch: string, key: string, it: PlantItem) => {
    const pin = chPins(m, ch)[0]!;
    onEnd(linkOut(key, [sh.mv, pin], xOf(sh.mv, pin), sh.v24 ? 36 : 38));
    ret0(sh, m, ch);
    allocate(p, it.id, "Speed", { module: m.id, point: ch });
  };
  s = moduleSheet(AO[0]!, "Analogue outputs 1", eight("AO", 1), "both");
  // Each position across over the rails, but the second's, under them: the fans' speeds are in its way above.
  valveOut(s, AO[0]!, "AO1", VLV.chw, "fb-chw", 44);
  valveOut(s, AO[0]!, "AO2", VLV.lthw, "fb-lthw", 55);
  valveOut(s, AO[0]!, "AO6", VLV.riserH, "fb-riserH", 44);
  valveOut(s, AO[0]!, "AO7", VLV.riserC, "fb-riserC", 40);
  spare("AO8");
  speedOut(s, AO[0]!, "AO3", "speed-SF", SF);
  speedOut(s, AO[0]!, "AO4", "speed-TW", TW);
  speedOut(s, AO[0]!, "AO5", "speed-EF", EF);
  s = moduleSheet(AO[1]!, "Analogue outputs 2", eight("AO", 1), "0", false);
  UNITS.forEach((u, i) => speedOut(s, AO[1]!, `AO${i + 1}`, `speed-U${i}`, u));
  slot(64);
  for (const ch of ["AO5", "AO6", "AO7", "AO8"]) spare(ch, 44);

  // Modules 9 and 10, the DO-8s: each output switches 24 V to an interposing relay.
  const doSheet = (m: PlantItem, title: string, relays: [string, string][]) => {
    const sh = moduleSheet(m, title, eight("DO", 1), "do");
    relays.forEach(([key, label], i) => {
      const [, com, no] = chPins(m, `DO${i + 1}`);
      const x = SX(i) + 3;
      w([sh.mv, com!], tap(sh.v24!, xOf(sh.mv, com!)));
      const k = add("coil", x, 58, { label });
      colour([w([sh.mv, no!], [k, "A1"])], "Og");
      w([k, "A2"], tap(sh.v0, x));
      doRelay[key] = k;
    });
    return sh;
  };
  doSheet(DO[0]!, "Digital outputs 1", [
    ["dmp1", `${tag(DMP1)}\nOPEN`],
    ["sf", `${tag(SF)}\nENABLE`],
    ["dmp2", `${tag(DMP2)}\nOPEN`],
    ["ef", `${tag(EF)}\nENABLE`],
    ["tw", `${tag(TW)}\nENABLE`],
  ]);
  doSheet(
    DO[1]!,
    "Digital outputs 2",
    UNITS.map((u, i) => [`u${i}`, `${tag(u)}\nENABLE`]),
  );
  // --- Contacts of the relays drawn on later sheets -----------------------------------
  // Sheet 11: the fans' run logic.
  page = logicSheet;
  {
    const cH = contact(30, 16, healthy[0]!);
    const cSE = contact(30, 30, doRelay.sf!);
    const cID = contact(30, 46, kOpen);
    const cO1 = contact(18, 30, overrides[0]![0]!);
    w(tap(r24At(logicSheet), 30), [cH, "13"]);
    w([cH, "14"], [cSE, "13"]);
    w([cSE, "14"], [cID, "13"]);
    w([cID, "14"], [kSF, "A1"]);
    w(tap(r24At(logicSheet), 18), [cO1, "13"]);
    w([cO1, "14"], [cID, "13"]);
    const cEE = contact(70, 30, doRelay.ef!);
    const kOpen2 = at(dmp2Sheet, "coil", dx("S2") + 14, B - 14);
    const cXD = contact(70, 46, kOpen2);
    const cO2 = contact(58, 30, overrides[0]![0]!);
    w([cH, "14"], [cEE, "13"]);
    w([cEE, "14"], [cXD, "13"]);
    w([cXD, "14"], [kEF, "A1"]);
    w(tap(r24At(logicSheet), 58), [cO2, "13"]);
    w([cO2, "14"], [cXD, "13"]);
  }
  // --- The meters' bus (v0.8 E336): its Networked Devices block, on a sheet of its own at the end ---------------
  {
    // The boundary high on the sheet: the block below it, listed, is taller than a field device.
    const MB = 30;
    // Straight after the controller's modules (v0.8 E344), beside the controller sheet whose COM B goes out to it.
    page = addPage(p, "Meters bus", mapSheet.id);
    setBoundary(p, page.id, MB);
    const metersSheet = page;
    addSection(p, page.id, "METERS BUS", [2, 2, 146, MB - 4]);
    strip = "X4";
    const block = placeSetBlock(p, page.id, setGroups(p, metersBus)[0]!.id, [40, MB + 6]);
    // Both sets listed on it, Auto (v0.8 E337: the block's, in Draft).
    for (const set of metersBus.sets!) setBlockListing(p, page.id, block.id, set.id, 0);
    METERS_CORES.forEach((c, i) => {
      const t = term(terminalPoint(block, `O${c}`)![0], MB);
      w([t, "2"], [block, `O${c}`]);
      linkIn(`meters-${c}`, t.pos[0], MB - 16 + 3 * i, [t, "1"]);
    });
    text(104, MB + 8, "THE METERS' BUS, MODBUS RTU FROM\nCOM B: FOUR HEAT METERS, THEN FOUR\nELECTRICITY METERS, EACH LISTED\nWITH ITS ADDRESS AND A BOX TO TICK.");
    void metersSheet;
  }

  // Sheets 12 and 14: the run relays' contacts, each to its own fan.
  linkContact(p, at(fanSheet, "contact", fx("24V"), 40).id, kSF.id);
  linkContact(p, at(fanSheet, "contact", fx("A1"), 30).id, kSF.id);
  linkContact(p, at(efSheet, "contact", fx("24V"), 40).id, kEF.id);
  linkContact(p, at(efSheet, "contact", fx("A1"), 30).id, kEF.id);
  // Sheets 13 and 15: the dampers' open commands.
  linkContact(p, at(damperSheet, "contact", dx("3"), 20).id, doRelay.dmp1!.id);
  linkContact(p, at(dmp2Sheet, "contact", dx("3"), 20).id, doRelay.dmp2!.id);
  // Sheet 16: the wheel's enable.
  linkContact(p, cTw.id, doRelay.tw!.id);
  // Sheets 17–20: each unit's enable.
  unitSheets.forEach((sh, i) => linkContact(p, at(sh, "contact", ux("E1"), 32).id, doRelay[`u${i}`]!.id));

  // --- Link ends between sheets ------------------------------------------------------
  // Stamped sheets' link ends, found by where the template put them.
  ends.set("speed-EF", { ...ends.get("speed-EF"), to: at(efSheet, "link", fx("A1"), 16) });
  unitSheets.forEach((sh, i) => {
    ends.set(`speed-U${i}`, { ...ends.get(`speed-U${i}`), to: at(sh, "link", ux("AI"), 24) });
    ends.set(`fault-U${i}`, { ...ends.get(`fault-U${i}`), from: at(sh, "link", ux("NO"), 24) });
  });
  ends.delete("speed-U");
  ends.delete("fault-U");
  for (const [key, e] of ends) {
    if (!e.from || !e.to) throw new Error(`Link ${key} has ${e.from ? "no destination" : "no source"}`);
    pairLinkEnds(p, e.from.id, e.to.id);
  }

  // --- Sheet order: the network diagram is sheet 21 ------------------------------------
  movePage(p, netSheet.id, p.pages.indexOf(unitSheets[3]!) + 1);

  // --- Interlocks and expectations ----------------------------------------------------
  // Neither fan runs before its damper is open: the damper's end switch is in its run relay's coil.
  addInterlock(p, SF.id, "Enable", { ref: pointRef(DMP1.id, "Open"), on: false });
  addInterlock(p, EF.id, "Enable", { ref: pointRef(DMP2.id, "Open"), on: false });
  setExpectation(p, { kind: "should", point: pointRef(SF.id, "Enable"), when: [{ ref: kSF.id, on: true }] });
  setExpectation(p, { kind: "should", point: pointRef(EF.id, "Enable"), when: [{ ref: kEF.id, on: true }] });

  // ===========================================================================
  // The door, front, at true scale, a surface of the panel (v0.9 E1), shown on sheet 3; the backplate on sheet 5.
  const encl = { w: 1000, h: 1200 };
  const door = addGaPage(p, "Door", {
    scale: fitScale(encl.w, encl.h),
    enclosure: encl,
    view: "door-front",
    leaves: [
      { w: 500, hinge: "left" },
      { w: 500, hinge: "right" },
    ],
  });
  const doorSheet = addLayoutSheet(p, "General arrangement: door", legendSheet.id);
  // Its view, where the set had the layout (v0.9 E1).
  placeView(p, doorSheet.id, door.id);
  addGaItem(p, door.id, { kind: "label", x: 100, y: 80, w: 300, h: 40, text: "CP-01\nAHU-01 CONTROL PANEL", textMm: 8 });
  addGaItem(p, door.id, { kind: "label", x: 560, y: 70, w: 380, h: 50, text: "DANGER 230 VOLTS\nISOLATE AT SOURCE BEFORE OPENING", textMm: 5 });
  addGaItem(p, door.id, { kind: "label", x: 560, y: 135, w: 380, h: 40, text: "24V UPS CIRCUIT LIVE WHEN MAIN ISOLATOR OFF\nISOLATE AT THE 24V CIRCUIT BREAKER", textMm: 3.5 });
  const lamps = gaCandidates(p, (el) => el.tag).filter((c) => c.door && !c.part);
  const lampItems = lamps.map((c, i) => addGaItem(p, door.id, { kind: "device", x: 140 + i * 120, y: 180, w: c.w, h: c.h, refs: c.refs, cutout: "22.3" }));
  lamps.forEach((c, i) => addGaItem(p, door.id, { kind: "label", x: 115 + i * 120, y: 230, w: 80, h: 20, text: i === 0 ? "PANEL LIVE" : "24V HEALTHY", textMm: 3 }));
  addGaItem(p, door.id, { kind: "device", x: 120, y: 330, w: 240, h: 170, module: HMI.id });
  addGaDim(p, door.id, {
    axis: "h",
    style: "chain",
    points: [{ v: 0, item: ENCL, edge: "start" }, ...lampItems.map((it) => ({ v: it.x + it.w / 2, item: it.id, edge: "mid" as const }))],
    at: 150,
  });
  addElement(p, door.id, "text", [96, 14], {
    params: { width: 40 },
    label: ["PANEL 1200 H × 1000 W × 300 D mm", "GREY, IP54", "TOP ENTRY"].join("\n"),
  });

  const back = addGaPage(p, "Backplate", { scale: fitScale(encl.w, encl.h), enclosure: encl, view: "backplate" });
  const backSheet = addLayoutSheet(p, "General arrangement: backplate", spare4.id);
  placeView(p, backSheet.id, back.id);
  // Laid out on the plate, 25 mm in from the enclosure: 950 × 1150.
  addGaItem(p, back.id, { kind: "trunking", x: 0, y: 25, w: 40, h: 1100 });
  addGaItem(p, back.id, { kind: "trunking", x: 910, y: 25, w: 40, h: 1100 });
  // Five rails, each with trunking under it: the controller on the first, the panel's parts from the
  // second down, the terminal strips from the last up.
  const railsY = [120, 330, 540, 750, 960];
  // The third rail stops short of the service socket, which is screwed to the plate at its end (v0.9 E219).
  for (const y of railsY) {
    addGaItem(p, back.id, { kind: "rail", x: 55, y: y - 17.5, w: y === railsY[2] ? 640 : 840, h: 35 });
    addGaItem(p, back.id, { kind: "trunking", x: 55, y: y + 70, w: 840, h: 60 });
  }
  // Its corner, so the modules snap onto the rail's middle (v0.8.x11, E287: given the rail's line, they hung onto the
  // trunking under it).
  placeModulesOnGa(p, back.id, modules.map((m) => m.id), [65, railsY[0]! - 50]);
  // The earth bar under the last trunking (v0.8 E149), as one commonly found in a panel.
  addEarthBar(p, back.id, [280, 1115]);
  {
    const isSock = (c: { refs?: string[] }) => c.refs?.[0] === sock.id;
    const all = gaCandidates(p, () => "").filter((c) => !c.door);
    const cands = all.filter((c) => !isSock(c));
    const at = (c: (typeof cands)[number], x: number, y: number) =>
      addGaItem(p, back.id, { kind: "device", x, y: y - c.h / 2, w: c.w, h: c.h, refs: c.refs, ...(c.modules ? { module: c.modules[0]!.id } : {}) });
    for (const c of all.filter(isSock)) at(c, 725, railsY[2]!);
    let r = 1;
    let x = 65;
    for (const c of cands.filter((c) => !c.label.includes("terminals"))) {
      if (x + c.w > 885) {
        r++;
        x = 65;
      }
      if (r > 3) break;
      at(c, x, railsY[r]!);
      x += c.w + 5;
    }
    // The strips (v0.9 E397: laid on their rails as blocks), in the order they were listed, at their length as built.
    const top = r;
    r = 4;
    x = 65;
    for (const c of withStrips(p, [])) {
      if (x + c.w > 885) {
        r--;
        x = 65;
      }
      if (r <= top) break;
      // Screw blocks, as its generic terminal devices had it at 0.9.132 (v0.9 E397: the strip's setting now).
      setStripSettings(p, c.strip, { connection: "screw" });
      layStripAt(p, back.id, c.strip, x, railsY[r]!);
      x += c.w + 10;
    }
  }

  // --- Revision B: the thermal wheel's fault, clouded --------------------------------
  addRevision(p, { date: "30/11/26", drawnBy: "FERRULE", description: "Thermal wheel fault to the BMS" });
  addCloud(p, wheelSheet.id, [tx("5") - 2, 16, 11, B + 6 - 16]);

  // --- Devices: a generic one for each kind of part that has none ---------------------
  {
    const made = new Map<string, string>();
    for (const r of deviceRows(p)) {
      if (r.device) continue;
      const kind = r.suits[0] ?? "";
      const plant = r.key.startsWith("plant:") ? p.plant.find((x) => `plant:${x.id}` === r.key) : undefined;
      const [name, extra]: [string, Partial<ProjectDevice>] =
        kind === "relay"
          ? ["Relay 24 V DC, four changeover", { takes: { v: 24, kind: "dc" } }]
          : kind === "lamp"
            ? /PANEL LIVE/.test(r.what)
              ? ["Indicator lamp 22 mm, 230 V AC", { takes: { v: 230, kind: "ac" } }]
              : ["Indicator lamp 22 mm, 24 V DC", { takes: { v: 24, kind: "dc" } }]
            : plant
              ? [plant.description, {}]
              : [r.what.replace(/ · /g, ", "), {}];
      let id = made.get(`${kind}:${name}`);
      if (!id) {
        id = addProjectDevice(p, { name, maker: "Generic", part: "", d: 0, ...newDeviceFor(p, r.key), ...extra }).id;
        made.set(`${kind}:${name}`, id);
      }
      setDevices(p, [r.key], id);
    }
  }

  // Each point that reaches the controller by a relay, on its channel (v0.9 E890), before the wires are routed round the names
  // the modules' sheets print for them.
  refreshConductors(p);
  onDrawnChannels(p);
  // --- Finish: number everything, route every wire ---------------------------------
  for (const pg of p.pages) routePage(avoid, pg);
  renumber(p);
  refreshConductors(p);
  // The fans' speeds go through their run relays' changeovers: checked on the drawing, confirmed.
  confirmWiring(p, SF.id, "Speed");
  confirmWiring(p, EF.id, "Speed");
  void fireSheet;
  void powerSheet;
  // Every panel wire has a colour (v0.8 E273): those left without take their supply's, else a signal's pink.
  colourTheRest(p);
  // Its devices say what their parts are drawn with (v0.8 E291).
  fillDevicesFromParts(p);
  // The panel on one canvas (v0.9 E12): its surfaces laid out as a net, as E8's *Unfolded* laid them.
  // The panel (v0.9 E85): its other surfaces with its door and its backplate.
  ensurePanel(p, { d: 300 });
  // Every power point given its voltage (v0.9 E611, required): its device's where it says, else what it is (the UPS's
  // battery out, its device saying nothing of what it gives).
  giveVoltages(p, { "UPS-01 Battery": "24 V DC" });
  // A network's blocks brought up to their wires, as Ferrule does as it opens one (v0.9 E771).
  syncSetBlocks(p);
  arrangeAsNet(p);
  return {
    project: p,
    plant: { PSU, UPS, BAT1, BAT2, HMI, SF, EF, TW, DMP1, DMP2, VU1: VU[0]!, VU2: VU[1]!, ...Object.fromEntries(UNITS.map((u, i) => [`U${i + 1}`, u])) },
    modules,
    templates: { fan: fanTpl.id, damper: damperTpl.id, unit: unitTpl.id },
    relays: { kSF, kEF, kOpen, healthy: healthy[0]!, override: overrides[0]![0]!, ...doRelay },
  };

  /** The 24 V rail on a sheet. */
  function r24At(pg: Page): Element {
    return pg.elements.find((e) => e.symbol === "rail" && e.params.dist === D.V24.id)!;
  }
}

/** Built once a test run, each test given a copy (E851). */
export const buildCp01 = once("cp01", build);
