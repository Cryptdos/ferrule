/**
 * The KS-01 fixture (docs/benchmark-ks01.md, v0.8 E70): a kitchen-sink
 * project of scenarios and edge cases, one theme a sheet, to test every
 * build against. Each sheet carries a Text note, *What to check*, saying what
 * it should do; its tests (ks01.test.ts) hold every expected result, so a
 * build that changes one fails. Generic, like the other examples.
 *
 *  1. Current, as Simulate draws it (E28, E45, E52, E53, E54, E71, E77, E80, E81, E99).
 *  2. No source, nothing live (E55).
 *  3. Field wires and colour (E43, E65, E90; the incoming legs set by hand, E82); current through a field link and round a ring (E78, E79); a drop set brown by hand above an *Auto* leg (E175).
 *  4. Numbers (E66; through plant; a wire numbered from where it's fed, E34; a selector's pole a column off its tag, E93).
 *  5. Plant and module views (E51, E60, E61).
 *  6. Check (E48, E49, E57, CK-21, a lone link end, a junction on a wire it isn't joined to, E104).
 *  7. Text on the sheet (E38, E39, E40, E41, E42, E44, E46, E67).
 *  8. Contacts, numbered by their coil's type (E75, E83).
 *  9. In-line parts at 4 units, and an interlock chain of six on a plant page (E95).
 *
 * A later fix that's a case on a drawing adds its case here, in the PR that
 * builds it.
 */
import { routeOf } from "../core/wires";
import { PLATE_SYMBOLS } from "../core/plates";
import { SHOWN_PLATE, shownStart } from "../core/shownplate";
import { DRAWN_PARTS } from "../core/drawnparts";
import { addNetwork, placeNetworkSheet, putOnNetwork, updateNetwork } from "../core/network";
import { addNetSet, pasteNetSetNames, placeSetBlock, setBlockListing, setGroups, setNetSetTags, placeSite, syncSetBlocks } from "../core/runs";
import { addEquipment, addEquipmentPorts, setEquipmentPorts, updateEquipmentPort } from "../core/equipment";
import { setAddress, setNetworkAddressing, setNetworkSetting } from "../core/addresses";
import { fillDevicesFromParts } from "./devicefill";
import { layStripAt } from "./strips";
import { placedStrips, stripItem } from "../core/strips";
import type { Avoid } from "libavoid-js";
import { addController, addModule, generateModule } from "../core/controllers";
import { allocate, setPlantDesign, updateChannel, updateDesignPoint } from "../core/design";
import { PAN_START, panSize } from "../core/pan";
import { CAPTION_MM, detailAround, detailSpace, deviceSize, gaCandidates, plateTag } from "../core/ga";
import { refreshConductors } from "../core/conductors";
import { PANEL_DATA_ROWS, addPanelDataRow, panelData } from "../core/annotations";
import { PANEL_CHOICES, isPanelChoice } from "../core/panelsays";
import { EARTH_DIST, type IoPoint, type Element, type GaItem, type Page, type ParamValue, type PlantItem, type Project, type RailStrip, type Segment, type TermBlock, newId, newProject } from "../core/model";
import { UNIT_MM, type Vec } from "../core/geometry";
import { defaultPattern, type ModulePattern } from "../core/modules";
import { panelPlates, stripRuns } from "../core/ga";
import { addGaDim, addStripPiece, cutFor, cutIntoWire, getPage, newStripOnRail, setBlockLevel, setBlocks, setStripTurned, slideStrip, setWires, setViewSide } from "../core/ops";
import { setPanelData, addWall, arrangeAsNet, ensurePanel, setPanelSize, splitPlate, syncPanel, addElement, addEarthBar, addGaDevice, addGaItem, addGaPage, addLayoutSheet, addAssembly, setGenericShape, setPanIncomer, setPanWay, placeView, addPage, addProjectDevice, setDevices, addStripJumper, setStripSettings, addPlant, addSection, addSupply, addSwitchedLine, setLampTestFeed, conductorsOf, updateDistribution, connect, linkContact, tieLamp, pairLinkEnds, splitSegment, setConductorNumber, placePlantView, setBoundary, setGroupSide, setPlantViewShows, updateElement, updateGaItem, updateProjectDevice, updateProjectInfo, setWireColour, setWireColourAt, setWireKind, setWireLabelAt, setWireRow, updatePoint, setContactMade, placeGaDevice, addRevision } from "../core/ops";
import { pointRef } from "../core/points";
import { renumber } from "../core/renumber";
import { routePage } from "../core/routing";
import { localGeometry, terminalPoint, viewTerminalKey } from "../core/symbols";
import { confirmWiring } from "../core/wiring";
import { logicOf } from "../core/logic";
import { lineFor } from "../core/logicask";
import { askNever, markRight } from "../core/logicops";
import { giveVoltages } from "./voltages";
import { addNetworkConcept } from "./ksnet";
import { once } from "./once";

export interface Ks01 {
  project: Project;
  /** Sheets by theme. */
  sheets: Record<"cables" | "wires" | "logic" | "earthWires" | "sensors" | "family" | "stacked" | "title" | "current" | "nosource" | "field" | "numbers" | "views" | "check" | "text" | "contacts" | "chain" | "door" | "feeds" | "doorFront" | "doorPlate" | "backup" | "details" | "wtext" | "devices" | "network" | "netDiagram" | "run" | "plates" | "insideDoor" | "filters" | "plateDetails" | "legends" | "netEquipment" | "fields" | "fields2" | "blank" | "below" | "rightSide" | "pan" | "board" | "sockets", Page>;
  /** GA items by a short name (v0.8 E115). */
  ga: Record<string, GaItem>;
  /** Parts by a short name, for tests. */
  parts: Record<string, Element>;
  /** Wires by a short name, for tests. */
  wires: Record<string, Segment>;
  /** Plant by a short name. */
  plant: Record<string, PlantItem>;
}

const BOUNDARY = 62;

/**
 * `concept: false` builds it without its network concept (v0.9 E661 to E677), as it was drawn before: the cases of the
 * network diagram as drawn before the Draft (v0.9 E666), which was never made to draw a concept, are checked on it.
 */
function build(avoid: Avoid | null, opts: { concept?: boolean } = {}): Ks01 {
  const p = newProject("KS-01");
  updateProjectInfo(p, {
    title: "Kitchen sink",
    panelName: "KS-01 TEST PANEL",
    client: "Example Client",
    drawingNo: "KS01-E",
    jobNo: "J0001",
  });
  // A fixed serial (v0.8 E7), so the fixture prints the same every build; one added from the project list gets its own.
  p.project.serialNo = "100-2026-005";
  const parts: Record<string, Element> = {};
  const wires: Record<string, Segment> = {};
  const plant: Record<string, PlantItem> = {};

  // Supplies: mains in, 24 V AC controls from a transformer (AC control, +V and 0V, E102), and a spare 24 V
  // supply nothing feeds (sheet 2).
  const mains = addSupply(p, { name: "Mains", voltage: 230, system: "1ph", conductors: [{ name: "L", colour: "Bn" }, { name: "N", colour: "Bu" }] });
  const controls = addSupply(p, { name: "Controls", voltage: 24, system: "ac-control", conductors: [{ name: "24V", colour: "Rd" }, { name: "0V", colour: "Bk" }] });
  const spare = addSupply(p, { name: "Spare 24V", voltage: 24, system: "dc", conductors: [{ name: "S24", colour: "Rd" }, { name: "S0V", colour: "Bk" }] });
  const [L, N] = conductorsOf(p, mains.id);
  const [V24, V0] = conductorsOf(p, controls.id);
  const [S24, S0] = conductorsOf(p, spare.id);
  // Their sizes (v0.9 E921): every wire's that's fed from them, till one's set on a wire (sheet 50).
  for (const [d, size] of [[L!, "2.5"], [N!, "2.5"], [V24!, "1.0"], [V0!, "1.0"]] as const) updateDistribution(p, d.id, { size });

  let page = p.pages[0]!;
  const add = (symbol: string, x: number, y: number, opts: { label?: string; params?: Record<string, ParamValue>; rot?: 0 | 90 | 180 | 270 } = {}) =>
    addElement(p, page.id, symbol, [x, y], opts);
  const w = (a: [Element, string], b: [Element, string]) => connect(p, page.id, [a[0].id, a[1]], [b[0].id, b[1]]);
  const rail = (dist: string, x: number, y: number, length: number) => add("rail", x, y, { params: { dist, length } });
  const note = (x: number, y: number, lines: string[]) => add("text", x, y, { label: ["WHAT TO CHECK", ...lines].join("\n"), params: { width: 60 } });
  /**
   * A motor (v0.9 E216): plant with that mark, its power input's three Lines 3 apart, so it wires straight down from
   * the poles above. (x, y) is its V's column and 6 below its terminals, where the Motor part's circle was centred.
   */
  const motorPlant = (key: string, x: number, y: number, description: string, mark: "motor" | "pump" = "motor") => {
    const it = addPlant(p, "", description, ["U", "V", "W"], {
      prefix: "M",
      points: [{ name: "Power", form: "supply-in", pins: ["U", "V", "W"], roles: { U: "line", V: "line", W: "line" } }],
    });
    it.mark = mark;
    plant[key] = it;
    return (parts[key] = placePlantView(p, page.id, it.id, [x - 3, y - 6]));
  };
  const sheet = (title: string) => {
    page = addPage(p, title);
    addSection(p, page.id, title.toUpperCase(), [2, 2, 146, 86]);
    return page;
  };

  // ---------------------------------------------------------------- 1. Current
  page.title = "Current";
  addSection(p, page.id, "CURRENT, AS SIMULATE DRAWS IT", [2, 2, 146, 86]);
  const current = page;
  const rL = rail(L!.id, 6, 22, 40);
  const rN = rail(N!.id, 6, 25, 40);
  const r24 = rail(V24!.id, 4, 42, 140);
  const r0 = rail(V0!.id, 4, 58, 140);
  const inc = add("supply", 8, 6, { label: "230V 1PH 50Hz", params: { supply: mains.id } });
  const q1 = add("isolator", 8, 12, { label: "INCOMER", params: { poles: 2 } });
  parts.inc = inc;
  wires.incL = w([inc, "L"], [q1, "1"]);
  wires.incN = w([inc, "N"], [q1, "3"]);
  // The incoming cable's legs are field wires, set by hand (v0.8 E82).
  setWireKind(p, page.id, [wires.incL.id, wires.incN.id], { field: true });
  w([q1, "2"], [rL, "2"]);
  w([q1, "4"], [rN, "4"]);
  const tx = add("transformer", 30, 28, { params: { rating: "230/24V 100VA" } });
  parts.tx = tx;
  w([rL, String(tx.pos[0] - 6)], [tx, "P1"]);
  w([tx, "P2"], [rN, String(tx.pos[0] - 4)]);
  // The secondary through a breaker on each side (E52), S1 drawn from the transformer and S2 to it (E45).
  const fS = add("isolator", 30, 34, { label: "SECONDARY", params: { function: "breaker", poles: 2 } });
  parts.secondary = fS;
  parts.incomer = q1;
  w([tx, "S1"], [fS, "1"]);
  w([fS, "3"], [tx, "S2"]);
  wires.s1 = w([fS, "2"], [r24, "30"]);
  wires.s2 = w([r0, "32"], [fS, "4"]);
  // Three lamps fed from the rail, drawn each way (E53), returning on one shared terminal (E28).
  const ret = add("terminal", 74, 54, { params: { strip: "X0" } });
  const lamps = [44, 54, 64].map((x, i) => add("lamp", x, 48, { label: `LAMP ${i + 1}` }));
  lamps.forEach((l, i) => {
    wires[`feed${i + 1}`] = i === 1 ? w([r24, String(l.pos[0] - 4)], [l, "+V"]) : w([l, "+V"], [r24, String(l.pos[0] - 4)]);
    w([l, "-V"], [ret, "1"]);
  });
  parts.lamp1 = lamps[0]!;
  wires.shared = w([ret, "2"], [r0, "62"]);
  // A lamp lit through its lamp test terminal (E54).
  const lt = add("pushbutton", 84, 36, { label: "LAMP TEST" });
  const ltLamp = add("lamp", 90, 52, { label: "TESTED", params: { testPin: true } });
  parts.lampTest = lt;
  parts.ltLamp = ltLamp;
  w([r24, "66"], [lt, "13"]);
  // The lamp test line, LT, switched from 24V by the button (E142): a short rail under it, TESTED wired from its dot.
  const ltLine = addSwitchedLine(p, V24!.id, { name: "LT", tag: 11, colour: "Rd" });
  const ltRail = rail(ltLine.id, 84, 39, 10);
  parts.ltRail = ltRail;
  w([lt, "14"], [ltRail, "0"]);
  wires.lt = w([ltRail, "8"], [ltLamp, "LT"]);
  // Its +V through a contact of FAULT, so at rest it's dark until the lamp test is held.
  const kFault = add("contact", 90, 45);
  w([r24, "86"], [kFault, "13"]);
  w([kFault, "14"], [ltLamp, "+V"]);
  wires.ltReturn = w([ltLamp, "-V"], [r0, "82"]);
  // A plant's two contacts fed from one terminal, one made (E71).
  setBoundary(p, page.id, BOUNDARY);
  const lift = addPlant(p, "", "Lift alarms", ["1", "2", "3", "4"], {
    prefix: "U",
    points: [
      { name: "Fault", form: "contact", pins: ["1", "2"], roles: { "1": "common", "2": "no" } },
      { name: "Alarm", form: "contact", pins: ["3", "4"], roles: { "3": "common", "4": "no" } },
    ],
  });
  plant.lift = lift;
  const lv = placePlantView(p, page.id, lift.id, [100, 74]);
  const xa = add("terminal", 100, BOUNDARY);
  const xb = add("terminal", 103, BOUNDARY);
  const xc = add("terminal", 106, BOUNDARY);
  const xd = add("terminal", 109, BOUNDARY);
  const k1 = add("coil", 103, 50, { label: "FAULT" });
  const k2 = add("coil", 113, 50, { label: "ALARM" });
  parts.k1 = k1;
  parts.k2 = k2;
  linkContact(p, kFault.id, k1.id);
  w([r24, "93"], [xa, "1"]);
  wires.feedLink = w([xa, "1"], [xc, "1"]);
  wires.feedA = w([xa, "2"], [lv, "1"]);
  wires.feedB = w([xc, "2"], [lv, "3"]);
  wires.backA = w([lv, "2"], [xb, "2"]);
  wires.backB = w([lv, "4"], [xd, "2"]);
  w([xb, "1"], [k1, "A1"]);
  w([xd, "1"], [k2, "A1"]);
  w([k1, "A2"], [r0, "99"]);
  w([k2, "A2"], [r0, "109"]);
  // Two lamps lit through +V, their test terminals fed *From a rail*, LT, by name, with no wire (E77, E142): lamp test
  // held, TESTED shows none on its +V wire.
  const onLamps = [126, 136].map((x, i) => add("lamp", x, 50, { label: `ON ${i + 1}`, params: { testPin: true } }));
  onLamps.forEach((l, i) => {
    wires[`on${i + 1}Feed`] = w([r24, String(l.pos[0] - 4)], [l, "+V"]);
    w([l, "-V"], [r0, String(l.pos[0] - 4)]);
  });
  setLampTestFeed(p, page.id, onLamps.map((l) => l.id), ltLine.id);
  parts.on1 = onLamps[0]!;
  parts.on2 = onLamps[1]!;
  // A three-phase load straight off a three-phase supply (E81): current on L1, L2 and L3, N back.
  const three = addSupply(p, { name: "Three phase", voltage: 400, system: "3ph-n", conductors: [{ name: "L1", colour: "Bn" }, { name: "L2", colour: "Bk" }, { name: "L3", colour: "Gy" }, { name: "N", colour: "Bu" }] });
  const inc3 = add("supply", 104, 6, { label: "400V 3PH+N 50Hz", params: { supply: three.id } });
  parts.inc3 = inc3;
  const heater = addPlant(p, "", "Duct heater", ["L1", "L2", "L3", "N"], {
    prefix: "E",
    points: [{ name: "Power", form: "supply-in", pins: ["L1", "L2", "L3", "N"], roles: { L1: "line", L2: "line", L3: "line", N: "neutral" } }],
    // Power from the panel, its Power a section (E112), and no Controls at all (E159): its view shows Power and is
    // whole, no break and no *CONTROLS NOT DRAWN*.
    power: "panel",
    powerPoints: ["Power"],
  });
  plant.heater = heater;
  const hv = placePlantView(p, page.id, heater.id, [104, 26]);
  setPlantViewShows(p, page.id, hv.id, "power");
  parts.heater = hv;
  (["L1", "L2", "L3", "N"] as const).forEach((t) => (wires[`heater${t}`] = w([inc3, t], [hv, t])));
  setWireKind(p, page.id, (["L1", "L2", "L3", "N"] as const).map((t) => wires[`heater${t}`]!.id), { field: true });
  // A fused terminal on a lamp's feed (E80): clicked open in Simulate, the lamp drops.
  const u24 = rail(V24!.id, 118, 12, 26);
  const u0 = rail(V0!.id, 118, 36, 26);
  // Its fuse 2 A (E167): read against its lamp's load in Simulate. Clear of the transformer's rating text.
  const xf = add("terminal", 135, 20, { params: { strip: "X0", function: "fuse", rating: "2A" } });
  const fusedLamp = add("lamp", 135, 29, { label: "FUSED" });
  parts.fusedTerminal = xf;
  parts.fusedLamp = fusedLamp;
  wires.fusedFeed = w([u24, "17"], [xf, "1"]);
  wires.fusedOn = w([xf, "2"], [fusedLamp, "+V"]);
  w([fusedLamp, "-V"], [u0, "17"]);
  // A motor whose V and W are both on one conductor (E99): a tee off a 24V rail feeds V and RUN's A1, and W is wired
  // to that A1 too. Its terminals are apart, so no current is drawn through it as if it were wire.
  const m24 = rail(V24!.id, 46, 18, 18);
  const m0 = rail(V0!.id, 46, 40, 14);
  const motor = motorPlant("tiedMotor", 51, 29, "TIED");
  const tie = add("junction", 55, 20);
  // Its contact table below and right of it, clear of the pump's wiring.
  const runK = add("coil", 59, 27, { label: "RUN", params: { xrefDx: 1, xrefDy: 10 } });
  parts.runCoil = runK;
  wires.tiedFeed = w([m24, "9"], [tie, "j"]);
  wires.tiedV = w([tie, "j"], [motor, "V"]);
  wires.runFeed = w([tie, "j"], [runK, "A1"]);
  wires.tiedW = w([motor, "W"], [runK, "A1"]);
  w([runK, "A2"], [m0, "13"]);
  // Its tag and label to the right, clear of TIED's wires.
  updateElement(p, page.id, runK.id, { labelAt: [7.5, 0] });
  // On the three-phase supply (E101, E106): rails for L1, L2 and L3 off its Incoming supply, and N under the
  // lamps; a pump behind a contactor worked by RUN, so it runs at rest; three lamps one a phase to N.
  const [P1, P2, P3, PN] = conductorsOf(p, three.id);
  const r1 = rail(P1!.id, 66, 9, 34);
  const r2 = rail(P2!.id, 66, 11, 34);
  const r3 = rail(P3!.id, 66, 13, 34);
  const rn = rail(PN!.id, 81, 27, 19);
  w([inc3, "L1"], [r1, "34"]);
  w([inc3, "L2"], [r2, "34"]);
  w([inc3, "L3"], [r3, "34"]);
  w([inc3, "N"], [rn, "19"]);
  const km = add("isolator", 69, 17, { params: { function: "contactor", poles: 3 } });
  const pumpM = motorPlant("pumpMotor", 72, 27, "PUMP", "pump");
  // Its tag and description to its left, clear of LAMP TEST.
  updateElement(p, page.id, pumpM.id, { labelAt: [-7, 0] });
  parts.pumpContactor = km;
  linkContact(p, km.id, runK.id);
  w([r1, "3"], [km, "1"]);
  w([r2, "6"], [km, "3"]);
  w([r3, "9"], [km, "5"]);
  wires.pumpU = w([km, "2"], [pumpM, "U"]);
  wires.pumpV = w([km, "4"], [pumpM, "V"]);
  wires.pumpW = w([km, "6"], [pumpM, "W"]);
  const phaseLamps = [r1, r2, r3].map((r, i) => {
    const l = add("lamp", 82 + i * 8, 20, { label: `L${i + 1}` });
    w([r, String(16 + i * 8)], [l, "+V"]);
    w([l, "-V"], [rn, String(1 + i * 8)]);
    return l;
  });
  parts.phaseLamp1 = phaseLamps[0]!;
  parts.phaseLamp2 = phaseLamps[1]!;
  parts.phaseLamp3 = phaseLamps[2]!;
  // A transformer across two lines of the three-phase supply, no neutral (v0.8 E122): one loop, in on L1 and
  // back on L2; a lamp on its secondary so it carries a load. Routed by hand, off the Incoming supply's L1 and
  // L2 over the heater's wires, so nothing else on the sheet is routed again.
  const tx2 = add("transformer", 122, 22, { label: "L1-L2" });
  const tx2Lamp = add("lamp", 120, 32, { label: "ACROSS" });
  parts.tx2 = tx2;
  parts.tx2Lamp = tx2Lamp;
  const manual = (from: [Element, string], to: [Element, string], via: (a: Vec, b: Vec) => Vec[]) => {
    const seg = w(from, to);
    const a = terminalPoint(from[0], from[1])!;
    const b = terminalPoint(to[0], to[1])!;
    seg.points = [a, ...via(a, b), b];
    seg.route = "manual";
    return seg;
  };
  wires.tx2P1 = manual([inc3, "L1"], [tx2, "P1"], (a, b) => [[a[0], 9.5], [b[0], 9.5]]);
  wires.tx2P2 = manual([inc3, "L2"], [tx2, "P2"], (a, b) => [[a[0], 8], [b[0], 8]]);
  wires.tx2S1 = manual([tx2, "S1"], [tx2Lamp, "+V"], (a, b) => [[a[0], a[1] + 1.5], [b[0], a[1] + 1.5]]);
  wires.tx2S2 = manual([tx2Lamp, "-V"], [tx2, "S2"], (a, b) => [[a[0], a[1] + 1], [b[0], a[1] + 1]]);
  add("text", 127, 3, { label: ["WHAT TO CHECK", "L1-L2, across L1 and L2:", "in on P1's wire, back on P2's;", "ACROSS lit. Check quiet (400V).", "LAMP 2 Rd: its device's (E264)."].join("\n"), params: { width: 20 } });
  note(116, 64, [
    "Simulate, at rest: the transformer feeds 24V and 0V;",
    "lamps 1 to 3 run down from the rail, however drawn;",
    "their returns run into X0 and on to 0V.",
    "Secondary breaker opened: nothing runs on S1 or S2.",
    "Lamp test held: TESTED lights, its T wire runs.",
    "Lift Fault made: its feed and return run, not Alarm's.",
    "ON 1, 2 test fed from LT by name. Held: all lit (E142).",
    "Duct heater: L1-L3, N run; Power only, whole (E159).",
    "Fused terminal: of 2 A (E167). Opened: FUSED out.",
    "TIED's V and W on 24V, RUN on: none on TIED's wires.",
    "PUMP runs: in on U, V and W; L1 to L3 one a phase.",
  ]);

  // ---------------------------------------------------------------- 2. No source
  const nosource = sheet("No source");
  const s24 = rail(S24!.id, 4, 20, 100);
  const s0 = rail(S0!.id, 4, 60, 100);
  const dead = add("lamp", 40, 40, { label: "NEVER LIT" });
  parts.dead = dead;
  w([s24, "36"], [dead, "+V"]);
  w([dead, "-V"], [s0, "36"]);
  note(80, 30, ["Spare 24V has no source drawn: nothing on it is live,", "NEVER LIT stays dark in Simulate,", "and Check says nothing supplies S24."]);

  // ---------------------------------------------------------------- 3. Field wires and colour
  const field = sheet("Field wires and colour");
  setBoundary(p, page.id, BOUNDARY);
  const f24 = rail(V24!.id, 4, 10, 140);
  const f0 = rail(V0!.id, 4, 56, 140);
  // A link below the boundary between two boundary terminals' field sides (E65).
  const fa = add("terminal", 20, BOUNDARY);
  const fb = add("terminal", 24, BOUNDARY);
  wires.loopOut = w([f24, "16"], [fa, "1"]);
  wires.boundaryLink = w([fa, "2"], [fb, "2"]);
  const lamp3 = add("lamp", 30, 38, { label: "LOOPED" });
  wires.loopBack = w([fb, "1"], [lamp3, "+V"]);
  w([lamp3, "-V"], [f0, "26"]);
  // 24 V out to a field contact and back to a coil (E43).
  const fs = addPlant(p, "", "Flow switch", ["1", "2"], { prefix: "B", points: [{ name: "Flow", form: "contact", pins: ["1", "2"], roles: { "1": "common", "2": "no" } }] });
  plant.flow = fs;
  const fsv = placePlantView(p, page.id, fs.id, [44, 72]);
  const fc = add("terminal", 44, BOUNDARY);
  const fd = add("terminal", 47, BOUNDARY);
  const kf = add("coil", 53, 38, { label: "FLOW PROVEN" });
  wires.out = w([f24, "40"], [fc, "1"]);
  wires.fieldOut = w([fc, "2"], [fsv, "1"]);
  wires.fieldBack = w([fsv, "2"], [fd, "2"]);
  wires.back = w([fd, "1"], [kf, "A1"]);
  w([kf, "A2"], [f0, "49"]);
  // A plant's analogue output back: no colour (E43).
  const tt = addPlant(p, "", "Temperature sensor", ["1", "2"], { prefix: "B", points: [{ name: "Value", form: "analogue-out", pins: ["1", "2"] }] });
  plant.temp = tt;
  const ttv = placePlantView(p, page.id, tt.id, [70, 72]);
  // Both sensors' text *Down* (E144): each line up the page below its box, side by side.
  for (const v of [fsv, ttv]) updateElement(p, page.id, v.id, { params: { ptext: "down" } });
  parts.flowView = fsv;
  parts.tempView = ttv;
  const te = add("terminal", 70, BOUNDARY);
  const tf = add("terminal", 73, BOUNDARY);
  // E285 (v0.8.x11): wrapped by its Label width, its arrow on its left: its lines start together on the left.
  const tlink = add("link", 76, 40, { label: "TO CONTROLLER", params: { labelWidth: 6 } });
  wires.analogueField = w([ttv, "1"], [te, "2"]);
  wires.analogueBack = w([te, "1"], [tlink, "1"]);
  w([ttv, "2"], [tf, "2"]);
  w([tf, "1"], [f0, "69"]);
  // A ring (E79): a tee off the wire to a boundary terminal straight to RING's +V, and round through the
  // terminal, a link below the boundary and the next terminal into +V too.
  const ra = add("terminal", 140, BOUNDARY);
  const rb = add("terminal", 136, BOUNDARY);
  const ringLamp = add("lamp", 132, 40, { label: "RING" });
  const tee = add("junction", 140, 24);
  parts.ring = ringLamp;
  wires.ringFeed = w([f24, "136"], [tee, "j"]);
  wires.ringTee = w([tee, "j"], [ringLamp, "+V"]);
  wires.ringOut = w([tee, "j"], [ra, "1"]);
  wires.ringLink = w([ra, "2"], [rb, "2"]);
  wires.ringBack = w([rb, "1"], [ringLamp, "+V"]);
  w([ringLamp, "-V"], [f0, "128"]);
  parts.looped = lamp3;
  // A field cable between two devices, its cores coloured by hand (E90): RS485 Bu/Wh and Wh/Bu.
  const meter = (desc: string) => addPlant(p, "", desc, ["A", "B"], { prefix: "P", points: [{ name: "RS485", form: "comms", pins: ["A", "B"] }] });
  const hm1 = meter("Heat meter 1");
  const hm2 = meter("Heat meter 2");
  plant.heatMeter1 = hm1;
  plant.heatMeter2 = hm2;
  const hv1 = placePlantView(p, page.id, hm1.id, [92, 70]);
  const hv2 = placePlantView(p, page.id, hm2.id, [118, 70]);
  wires.rs485A = w([hv1, "A"], [hv2, "A"]);
  wires.rs485B = w([hv1, "B"], [hv2, "B"]);
  // An earth rail under the meters (E149): on the panel's Earth, dash-dot with its sign; the RS485 cable's screen at
  // the first meter and the temperature sensor's cable screen dropped onto it.
  const eRail = rail(EARTH_DIST, 80, 86, 46);
  const scr485 = add("screen", 92, 68, { params: { screened: true, span: 3 } });
  const scrTemp = add("screen", 70, 68, { params: { screened: true, span: 3 } });
  parts.earthRail = eRail;
  parts.rs485Screen = scr485;
  parts.sensorScreen = scrTemp;
  wires.rs485Screen = w([scr485, "E"], [eRail, "18"]);
  w([scrTemp, "E"], [eRail, "4"]);
  setWireColour(p, page.id, [wires.rs485A.id], "BuWh");
  setWireColour(p, page.id, [wires.rs485B.id], "WhBu");
  // The A core's label slid onto its drop at the second meter, clear of the B core running a unit above it and of the
  // screen across the first meter's drops (E149).
  setWireLabelAt(p, page.id, wires.rs485A.id, 0.94);
  // A drop off the red 24 V rail set brown by hand above a tee, the leg below it left *Auto* (E175): the lower leg
  // follows the brown, and the upper leg's *Auto* line says what picking it gives, red from the rail.
  const brownLamp = add("lamp", 86, 44, { label: "HAND BN" });
  const brownTee = add("junction", 86, 26);
  parts.handBrown = brownLamp;
  wires.handTop = w([f24, "82"], [brownTee, "j"]);
  wires.autoBelow = w([brownTee, "j"], [brownLamp, "+V"]);
  w([brownLamp, "-V"], [f0, "82"]);
  setWireColour(p, page.id, [wires.handTop.id], "Bn");
  note(92, 20, [
    "Dashed, unnumbered, uncoloured: the link between the",
    "two terminals' field sides (bottom), the flow switch's",
    "and the sensor's wires. LOOPED's wire is red; FLOW PROVEN's",
    "A1 wire is red, carried through the field loop.",
    "The sensor's wire back takes no colour.",
    "The heat meters' RS485 cable: dashed, its cores",
    "coloured by hand, printing Bu/Wh and Wh/Bu (E90).",
    "Sheet 1's incoming legs are dashed too: set by hand.",
    "Simulate: LOOPED's current runs from the rail, through",
    "the link and into S; RING's both ways round into S.",
    "HAND BN: its drop's top set Bn by hand, the leg below",
    "Auto and brown too; the top's list reads Auto · Rd (E175).",
    "The flow switch's and the sensor's text Down: each line up",
    "the page below its box, side by side (E144).",
    "Earth rail E: dash-dot, its sign by E, two screens on it;",
    "sheet 13's earth bars: Check counts their ways (E149).",
    "The sensor's device gives it terminals T1 and T2 (E267).",
  ]);

  // ---------------------------------------------------------------- 4. Numbers
  const numbers = sheet("Numbers");
  setBoundary(p, page.id, BOUNDARY);
  const n24 = rail(V24!.id, 4, 10, 140);
  const n0 = rail(V0!.id, 4, 56, 140);
  // Out on one boundary terminal, linked below the boundary, back in on the next and onto 0 V (E66).
  // On Spare 24V, which nothing feeds, so the short it makes doesn't stop Simulate on the other sheets.
  const ns24 = rail(S24!.id, 4, 14, 30);
  const ns0 = rail(S0!.id, 4, 52, 30);
  const na = add("terminal", 20, BOUNDARY);
  const nb = add("terminal", 23, BOUNDARY);
  wires.numOut = w([ns24, "16"], [na, "1"]);
  wires.numLink = w([na, "2"], [nb, "2"]);
  wires.numBack = w([nb, "1"], [ns0, "19"]);
  // Out through plant and back: its own number either side.
  const ps = addPlant(p, "", "Pressure switch", ["1", "2"], { prefix: "B", points: [{ name: "Pressure", form: "contact", pins: ["1", "2"], roles: { "1": "common", "2": "no" } }] });
  plant.pressure = ps;
  const psv = placePlantView(p, page.id, ps.id, [50, 72]);
  const nc = add("terminal", 50, BOUNDARY);
  const nd = add("terminal", 53, BOUNDARY);
  const kp = add("coil", 59, 38, { label: "PRESSURE OK" });
  wires.plantOut = w([n24, "46"], [nc, "1"]);
  w([nc, "2"], [psv, "1"]);
  w([psv, "2"], [nd, "2"]);
  wires.plantBack = w([nd, "1"], [kp, "A1"]);
  w([kp, "A2"], [n0, "55"]);
  // Fed from where it is (E34): F4's outgoing wire runs left, level, to a contact; it's numbered from the
  // fuse, where it's fed, not from the contact's end, further left at the same height (today's rule).
  const ff = add("fuse", 140, 36, { label: "FEED" });
  const fkc = add("contact", 124, 42);
  const fk = add("coil", 124, 50);
  linkContact(p, fkc.id, fk.id);
  w([n24, "140"], [ff, "1"]);
  wires.fedFrom = w([ff, "2"], [fkc, "13"]);
  w([fkc, "14"], [fk, "A1"]);
  w([fk, "A2"], [n0, "124"]);
  parts.feedFuse = ff;
  parts.fedContact = fkc;
  // A selector's wire numbered from the column of the terminal it's fed from (E93): AUTO, its second pole,
  // stands a column right of the selector's tag, and the wire on to the coil takes that pole's column, as
  // E34 has it, not the tag's. Not seen as an issue; here to be judged.
  const sel = add("selector", 38, 24, { label: "MODE", params: { positions: "3", poles: 2, made: "1;2", pos1: "HAND", pos0: "OFF", pos2: "AUTO" } });
  const ka = add("coil", 41, 44, { label: "AUTO" });
  parts.modeSelector = sel;
  parts.autoCoil = ka;
  w([n24, "37"], [sel, "23"]);
  wires.selectorPole = w([sel, "24"], [ka, "A1"]);
  w([ka, "A2"], [n0, "37"]);
  // Its first pole, in the tag's own column, lights HAND: numbered from that column, as the tag is.
  const handLamp = add("lamp", 30, 40, { label: "HAND", params: { colour: "Wh" } });
  w([n24, "34"], [sel, "13"]);
  wires.selectorFirstPole = w([sel, "14"], [handLamp, "+V"]);
  w([handLamp, "-V"], [n0, "26"]);
  // With FEED on the sheet the router takes 4-27 off the 24V rail, straight up to PRESSURE OK's A1:
  // its label goes to the right of the coil, clear of the wire's number.
  updateElement(p, page.id, kp.id, { labelAt: [13, 0] });
  note(80, 20, [
    "S24 out to the left-hand terminal and the wire back",
    "onto S0V keep their own rails' numbers: the link below",
    "the boundary doesn't carry S24's across. Check says, on",
    "this sheet, S24 is joined to S0V: deliberate. (On Spare 24V, which",
    "nothing feeds, so its short doesn't stop Simulate.)",
    "Through the pressure switch: its own number either side.",
    "FEED's outgoing wire: numbered from the fuse, where it's",
    "fed, not from the contact's end further left (E34).",
    "MODE's AUTO pole stands a column right of its tag: the",
    "wire on to AUTO is numbered from the pole's column (E34,",
    "E93). Does it read right against MODE's tag?",
  ]);

  // ---------------------------------------------------------------- 5. Plant and module views
  const views = sheet("Plant and module views");
  const ctrl = addController(p, "Test controller");
  const uioPattern: Partial<ModulePattern> = { ids: "IO C", group: "IO#", roles: { IO: "input", C: "common" } };
  const uio = addModule(p, ctrl.id, { type: "uio", channels: 8, pattern: uioPattern });
  const diPattern: Partial<ModulePattern> = { ids: "DI C", group: "DI#", roles: { DI: "input", C: "common" } };
  const di = addModule(p, ctrl.id, { type: "di", channels: 12, pattern: diPattern });
  plant.uio = uio;
  plant.di = di;
  // The UIO over two views as runs of channels (E94): IO1–IO3 here, IO4–IO8 beside them. IO3 and IO4 share
  // C (5): drawn once, on the view with IO3, the first channel using it (E85), and named on the other's line.
  parts.uioA = placePlantView(p, page.id, uio.id, [10, 26], 3);
  parts.uioB = placePlantView(p, page.id, uio.id, [60, 26], 5);
  // The DI: eight of its twelve here; the other four by the actuator, where it's then made an 8-way (v0.9 E232).
  parts.diFirst = placePlantView(p, page.id, di.id, [10, 54], 8);
  // DI1 carries on to sheet 6's door switch, through a link end.
  // E285 (v0.8.x11): it shows its source's label, wrapped, and dragged under its arrow: its lines centred on it.
  const fromDoor = add("link", 10, 62, { label: "FROM DOOR SWITCH", params: { labelWidth: 4 } });
  updateElement(p, page.id, fromDoor.id, { labelAt: [-2.6, 2.6] });
  w([parts.diFirst, "1"], [fromDoor, "1"]);
  // A plant drawn a section at a time (E112): its power from the panel, its three-phase Power input ticked. Its
  // Controls here; its Power on sheet 1, under the three-phase supply.
  const fan = addPlant(p, "", "Supply fan", ["U", "V", "W", "PE", "1", "2", "3", "4"], {
    prefix: "U",
    points: [
      { name: "Power", form: "supply-in", pins: ["U", "V", "W", "PE"], roles: { U: "line", V: "line", W: "line", PE: "earth" } },
      { name: "Run", form: "powered-in", pins: ["1", "2"] },
      { name: "Fault", form: "contact", pins: ["3", "4"], roles: { "3": "common", "4": "no" } },
    ],
    power: "panel",
    powerPoints: ["Power"],
  });
  plant.fan = fan;
  parts.fan = placePlantView(p, page.id, fan.id, [10, 74]);
  setPlantViewShows(p, page.id, parts.fan.id, "controls");
  {
    const here = page;
    page = current;
    // Through three X0 terminals at the boundary, fed from the L1 to L3 rails, and PE through an earth terminal.
    const xs = [15, 18, 21].map((x) => add("terminal", x, BOUNDARY, { params: { strip: "X0" } }));
    const fp = placePlantView(p, page.id, fan.id, [15, 74]);
    parts.fanPower = fp;
    // Routed by hand: up off each rail, left above the sheet's parts, and straight down to its terminal.
    ([r1, r2, r3] as const).forEach((r, i) => {
      const seg = w([r, String(i)], [xs[i]!, "1"]);
      const a = terminalPoint(r, String(i))!;
      const b = terminalPoint(xs[i]!, "1")!;
      const y = 7 - i;
      seg.points = [a, [a[0], y], [b[0], y], b];
      seg.route = "manual";
      wires[`fanFeed${"UVW"[i]}`] = seg;
      wires[`fan${"UVW"[i]}`] = w([xs[i]!, "2"], [fp, "UVW"[i]!]);
    });
    // PE through an earth terminal in X0, beside the others.
    w([fp, "PE"], [add("terminal", 24, BOUNDARY, { params: { strip: "X0", function: "earth" } }), "2"]);
    page = here;
  }
  // Corner layouts (E89): a meter with its comms on top and its CTs at the right, power by others, its break on
  // the free left edge; and one with a group on every side, no break, POWER BY OTHERS a block of its own.
  const meterPins = { A: { group: "COMMS" }, B: { group: "COMMS" }, S1: { group: "CT" }, S2: { group: "CT" }, P1: { group: "PULSE" }, P2: { group: "PULSE" }, L: { group: "SUPPLY" }, N: { group: "SUPPLY" } };
  const cornerMeter = (desc: string, x: number, y: number, sides: Record<string, "top" | "right" | "bottom" | "left">) => {
    const it = addPlant(p, "", desc, Object.keys(meterPins), { prefix: "P", pins: meterPins, power: "others" });
    const v = placePlantView(p, page.id, it.id, [x, y]);
    for (const [g, sd] of Object.entries(sides)) setGroupSide(p, page.id, v.id, g, sd);
    return { it, v };
  };
  const corner = cornerMeter("Energy meter, corner", 104, 14, { CT: "right" });
  plant.cornerMeter = corner.it;
  parts.cornerMeter = corner.v;
  const every = cornerMeter("Energy meter, every side", 108, 38, { CT: "right", PULSE: "left", SUPPLY: "bottom" });
  plant.everySideMeter = every.it;
  parts.everySideMeter = every.v;
  // A 24 V actuator (E126): 24 V in on 2 and 1, a 0–10 V control in on 3 from the UIO's IO7 (an analogue output),
  // and a 0–10 V feedback out on 5 to its IO8 (an analogue input), which follows the control after 10 seconds, its
  // travel; switched off, it drops at once. 1 is its plant common, the return of both signals. That IO8 follows IO7 was an
  // expectation till v0.9 E865: it's the actuator's doing, and no wiring's, so it isn't asked of the logic.
  const act = addPlant(p, "", "Damper actuator", ["1", "2", "3", "5"], {
    prefix: "M",
    pins: { "1": { group: "SUPPLY", common: true }, "2": { group: "SUPPLY" }, "3": { group: "SIGNALS" }, "5": { group: "SIGNALS" } },
    points: [
      { name: "Power", form: "supply-in", pins: ["2", "1"], roles: { "2": "+v", "1": "0v" } },
      { name: "Control", form: "analogue-in", pins: ["3"], roles: { "3": "signal" } },
      // An active 0–10 V sensor, powered by its plant's Power (v0.9 E62): Check says nothing of its power.
      { name: "Feedback", form: "analogue-out", pins: ["5"], roles: { "5": "signal" }, signal: "Voltage", sensor: "active-v" },
    ],
  });
  plant.actuator = act;
  updatePoint(p, act.id, "Feedback", { follows: [{ ref: pointRef(act.id, "Control"), on: true }], delay: 10, delayFor: "on" });
  updatePoint(p, uio.id, "IO7", { form: "analogue-out", roles: { "10": "signal", "11": "return" } });
  updatePoint(p, uio.id, "IO8", { form: "analogue-in", roles: { "12": "signal", "11": "return" } });
  allocate(p, act.id, "Control", { module: uio.id, point: "IO7" });
  allocate(p, act.id, "Feedback", { module: uio.id, point: "IO8" });
  // Its supply on the left, its signals on the right under IO7 and IO8, short 24V and 0V rails above it.
  const actV = placePlantView(p, page.id, act.id, [66, 45]);
  parts.actuator = actV;
  const a24 = rail(V24!.id, 58, 37, 12);
  const a0 = rail(V0!.id, 58, 39, 28);
  wires.act24 = w([a24, "11"], [actV, "2"]);
  wires.act0 = w([a0, "8"], [actV, "1"]);
  wires.actCommon = w([parts.uioB, "11"], [a0, "20"]);
  wires.actControl = w([parts.uioB, "10"], [actV, "3"]);
  wires.actFeedback = w([actV, "5"], [parts.uioB, "12"]);
  // Their numbers slid along to the actuator's end, clear of the point names under IO7 and IO8.
  setWireLabelAt(p, page.id, wires.actControl.id, 0.85);
  setWireLabelAt(p, page.id, wires.actFeedback.id, 0.15);
  // The DI made an 8-way from a 12: DI9 to DI12 stay where they're drawn, crossed, DI11's common still on 0 V (v0.9 E232).
  parts.diCut = placePlantView(p, page.id, di.id, [73, 78]);
  wires.diCut = w([parts.diCut, "17"], [a0, "28"]);
  {
    const a = terminalPoint(parts.diCut, "17")!;
    const b = terminalPoint(a0, "28")!;
    wires.diCut.points = [a, [a[0], a[1] + 3], [94, a[1] + 3], [94, 58], [b[0], 58], b];
    wires.diCut.route = "manual";
  }
  generateModule(p, di.id, { ...defaultPattern("di", 8), ...diPattern });
  add("text", 34, 64, {
    label: [
      "WHAT TO CHECK",
      "The actuator (E126): IO7 on, its Feedback reads off;",
      "ten seconds on, it's on and IO8 sees it. IO7 off: it",
      "drops at once. An analogue point is on or off: 0 V,",
      "then 10 V, nothing between.",
      "The views (E144): each number in its box, its name small",
      "beside it; SPARE under unused channels; a module's name",
      "inside its outline. Set the controller to Name at the",
      "side: every module view follows. The actuator and the",
      "fan print their maker and model; the rest Generic (E139).",
    ].join("\n"),
    params: { width: 40 },
  });
  note(96, 66, [
    "The UIO as runs: IO1–IO3 left, IO4–IO8 right. C (5),",
    "IO3's and IO4's, is drawn once, on the left with IO3;",
    "the right view's line names it (E94, E85).",
    "The DI was a 12-way: DI9 to DI12 are crossed, the",
    "wire on C (17) kept. Drag its end off; Take them off;",
    "or make the DI 12 channels, live again (v0.9 E232).",
    "The fan's Controls here, its Power on sheet 1: each",
    "section drawn once. Ctrl+D says so (E88, E112).",
    "The meters (E89): its break on the free left; every",
    "side, no break, POWER BY OTHERS dragged by itself.",
  ]);

  // ---------------------------------------------------------------- 6. Check
  const check = sheet("Check");
  setBoundary(p, page.id, BOUNDARY);
  const c24 = rail(V24!.id, 4, 10, 140);
  const c0 = rail(V0!.id, 4, 50, 140);
  // An earth block with one wire on terminal 8 and an earth drawn off one end (E48).
  const eb = add("connector-block", 20, 20, { params: { terminals: 10, strip: "double" } });
  const earth = add("earth", 30, 39);
  parts.earthBlock = eb;
  w([eb, "E2"], [earth, "E"]);
  const scr = add("terminal", 40, 20, { params: { function: "earth" } });
  w([scr, "1"], [eb, "8"]);
  // A point confirmed by hand (E57): its DI channel's reached through a switch, and has nothing on its common.
  const sw = addPlant(p, "", "Door switch", ["1", "2"], { prefix: "B", points: [{ name: "Open", form: "contact", pins: ["1", "2"], roles: { "1": "common", "2": "no" } }] });
  plant.door = sw;
  allocate(p, sw.id, "Open", { module: di.id, point: (di.points ?? [])[0]!.name });
  const swv = placePlantView(p, page.id, sw.id, [60, 72]);
  const ca = add("terminal", 60, BOUNDARY);
  const cb = add("terminal", 63, BOUNDARY);
  const hand = add("selector", 67, 36, { label: "INHIBIT" });
  parts.inhibit = hand;
  // E285 (v0.8.x11): wrapped, and dragged to the left of its arrow: its lines end together on the right, by the arrow.
  const dil = add("link", 67, 20, { label: "TO DI1", params: { labelWidth: 4 } });
  updateElement(p, page.id, dil.id, { labelAt: [-6, -2.5] });
  pairLinkEnds(p, dil.id, fromDoor.id);
  w([c24, "56"], [ca, "1"]);
  w([ca, "2"], [swv, "1"]);
  w([swv, "2"], [cb, "2"]);
  w([cb, "1"], [hand, "13"]);
  w([hand, "14"], [dil, "1"]);
  // An unwired plant input (CK-21), and a link end with no partner, both kept on purpose.
  const pump = addPlant(p, "", "Pump", ["1", "2"], { prefix: "U", points: [{ name: "Enable", form: "powered-in", pins: ["1", "2"] }] });
  plant.pump = pump;
  placePlantView(p, page.id, pump.id, [90, 72]);
  const lone = add("link", 110, 30, { label: "NOWHERE" });
  parts.lone = lone;
  w([c24, "106"], [lone, "1"]);
  // A junction on a wire it isn't joined to (E104): JOINED's feed tees at a junction that sits on the run of
  // CROSSED's feed from a push button, routed by hand through it. Check warns; the dot isn't a join.
  const jPb = add("pushbutton", 104, 18, { label: "CROSS" });
  const crossed = add("lamp", 80, 34, { label: "CROSSED" });
  const joined = add("lamp", 92, 34, { label: "JOINED" });
  const stray = add("junction", 92, 24);
  parts.strayJunction = stray;
  parts.crossedLamp = crossed;
  w([c24, "100"], [jPb, "13"]);
  const byHand = (seg: Segment, pts: [number, number][]) => {
    seg.points = pts;
    seg.route = "manual";
    return seg;
  };
  wires.crossedFeed = byHand(w([jPb, "14"], [crossed, "+V"]), [[104, 20], [104, 24], [80, 24], [80, 32]]);
  // Its number slid along, clear of the dot.
  setWireLabelAt(p, page.id, wires.crossedFeed.id, 0.3);
  wires.joinedFeed = byHand(w([c24, "88"], [stray, "j"]), [[92, 10], [92, 24]]);
  wires.joinedOn = byHand(w([stray, "j"], [joined, "+V"]), [[92, 24], [92, 32]]);
  w([crossed, "-V"], [c0, "76"]);
  w([joined, "-V"], [c0, "88"]);
  // A three-phase motor with V and W both on L2 (E124): Check warns, and in Simulate it doesn't run. Short L1 and L2
  // rails of the three-phase supply, each tap straight down, routed by hand so nothing else is routed again.
  const g1 = rail(P1!.id, 118, 14, 24);
  const g2 = rail(P2!.id, 118, 16, 24);
  const twoOn = motorPlant("twoOnL2", 130, 30, "TWO ON L2");
  wires.twoOnU = byHand(w([g1, "9"], [twoOn, "U"]), [[127, 14], [127, 24]]);
  wires.twoOnV = byHand(w([g2, "12"], [twoOn, "V"]), [[130, 16], [130, 24]]);
  wires.twoOnW = byHand(w([g2, "15"], [twoOn, "W"]), [[133, 16], [133, 24]]);
  // v0.9 E288: a tag typed before the Tag box was Renumber's, and fixed: kept, and Check warns it isn't its letter and a
  // sheet-column (CK-136). Untick Tag fixed and Renumber makes it P6-26.
  const typed = add("lamp", 50, 30, { label: "PILOT", params: { colour: "Wh" } });
  updateElement(p, page.id, typed.id, { tag: "PL1", params: { locked: true } });
  parts.typedTag = typed;
  w([c24, "46"], [typed, "+V"]);
  w([typed, "-V"], [c0, "46"]);
  note(96, 40, [
    "Check: no finding for the earth block's spare ways;",
    "one line, Spare: n controller channels;",
    "the door switch confirmed by hand, an info line: Take it off,",
    "and DI1's common has nothing on it; the pump's Enable unwired;",
    "NOWHERE has no partner (a warning). Both deliberate.",
    "JOINED's junction sits on CROSSED's wire: a warning (E104).",
    "TWO ON L2: V and W both on L2, a warning; it doesn't run (E124).",
    "PL1, typed before v0.9 E288 and fixed: kept; a warning (CK-136).",
  ]);

  // ---------------------------------------------------------------- 7. Text on the sheet
  const text = sheet("Text on the sheet");
  const t24 = rail(V24!.id, 4, 10, 100);
  const t0 = rail(V0!.id, 4, 76, 100);
  const tl = rail(L!.id, 4, 14, 40);
  const tn = rail(N!.id, 4, 18, 40);
  // Rated parts, each rating dragged from its label (E40).
  const fu = add("fuse", 12, 28, { label: "SUPPLY", params: { rating: "2A" } });
  const ttx = add("transformer", 24, 28, { label: "CONTROLS", params: { rating: "230/24V 63VA" } });
  motorPlant("extract", 36, 43, "EXTRACT FAN");
  updateElement(p, page.id, fu.id, { ratingAt: [0, 3] });
  updateElement(p, page.id, ttx.id, { ratingAt: [0, 4] });
  w([tl, "8"], [fu, "1"]);
  w([fu, "2"], [ttx, "P1"]);
  w([ttx, "P2"], [tn, "22"]);
  parts.fuse = fu;
  // Labels at 1.8 mm under the tag, one wrapped (E41); a row of lamps with LT, their texts clear (E44).
  // 10 apart, so each stub and dot (E142) clears the next lamp's tag.
  const lampsLt = [58, 68, 78].map((x) => add("lamp", x, 50, { label: x === 63 ? "A LONG LABEL THAT WRAPS" : "RUN", params: { testPin: true } }));
  updateElement(p, page.id, lampsLt[1]!.id, { params: { labelWidth: 6 } });
  for (const l of lampsLt) {
    w([t24, String(l.pos[0] - 4)], [l, "+V"]);
    w([l, "-V"], [t0, String(l.pos[0] - 4)]);
  }
  // The third's test terminal fed *From a rail*, 24V (E218): the name starts clear of its circle and runs out to the right.
  setLampTestFeed(p, page.id, [lampsLt[2]!.id], V24!.id);
  parts.railFedLamp = lampsLt[2]!;
  // 0V's colour code slid along its rail towards the lamps, a label of its own; its name left in the column (E155).
  updateElement(p, page.id, t0.id, { codeAt: { end: "left", at: 22 } });
  parts.slidCode = t0;
  // v0.9 E854: a rail starting under the section's title, its colour printed through the words: Check says so.
  parts.titledCode = rail(V24!.id, 14, 5, 14);
  add("text", 31, 3, { label: "This 24V's colour is under the title: Check says so, to slide it clear (v0.9 E854)." });
  // A coil and its contact, the contact table dragged (E42, E46).
  const kc = add("coil", 90, 60, { label: "RUN RELAY" });
  const kk = add("contact", 90, 30);
  linkContact(p, kk.id, kc.id);
  w([t24, "86"], [kk, "13"]);
  w([kk, "14"], [kc, "A1"]);
  w([kc, "A2"], [t0, "86"]);
  updateElement(p, page.id, kc.id, { params: { xrefDx: 4, xrefDy: -6 } });
  parts.tableCoil = kc;
  // A cable screen, dashed (E67), its cable text a block of its own, dragged apart from its label (E87).
  // Up 4 units with the table under it, for the uninterrupted supply's two rows (E232).
  const scr2 = add("screen", 110, 36, { label: "SENSOR CABLE", params: { screened: true, span: 6, cable: "2C 0.75 mm² SCREENED" } });
  updateElement(p, page.id, scr2.id, { ratingAt: [0, 2] });
  parts.screen = scr2;
  // A Wire sizes table with rows of its own (E38).
  // Up 4 units for the backup sheet's supply (E174), so its two rows fit; 4 more for the uninterrupted supply's (E232).
  // *Signals*, *External ELV* and *External LV* are *Supplies*' own (v0.9 E921, E952), before the one typed here.
  const sizes = addElement(p, page.id, "wiresizes", [118, 5], { sizeRows: [{ name: "Earth", colour: "GnYe", size: "2.5" }] });
  parts.sizes = sizes;
  note(6, 52, [
    "Ratings stand apart from their labels, dragged (fuse,",
    "transformer). Labels at 1.8 mm under the tag;",
    "the middle lamp's wraps. A row of lamps with T, clear.",
    "Rail names line up in a column at the left ends; 0V's",
    "colour code slid along its rail by itself (E155).",
    "RUN RELAY's contact table dragged clear.",
    "The screen dashed, its cable dragged below its label.",
    "The third RUN's T fed from 24V by name: 24V clear of the lamp;",
    "every lamp's colour below right, T or not (E218).",
    "Wire sizes: Supplies' rows, its two built in, one typed.",
  ]);
  // A note with a heading of each level and small text (v0.9 E391): ### a heading at the body's size, bold, as
  // Markdown has it; -# small, at the labels' size. Each line says what it is.
  parts.noteLevels = add("text", 106, 12, {
    label: ["# Title", "## Heading", "### Subheading", "Body, at Note.", "-# Small, as labels.", "-# E391, each level."].join("\n"),
  });
  // A code block at Wrap at 1 (v0.9 E392): its box as wide as its lines, as code doesn't wrap.
  parts.noteCode = add("text", 106, 46, { label: ["```", "box fits", "its lines", "(E392)", "```"].join("\n"), params: { width: 1 } });

  // ---------------------------------------------------------------- 8. Contacts
  // A relay, a contactor and a timer, each with a normally open, a normally closed and a changeover
  // contact (E75): numbered as the devices in the field are. Open and closed in a chain to one lamp;
  // the changeover's two sides each from the rail, its common to another.
  const contacts = sheet("Contacts");
  const k24 = rail(V24!.id, 4, 10, 140);
  const k0 = rail(V0!.id, 4, 70, 140);
  for (const [i, type] of (["relay", "contactor", "timer"] as const).entries()) {
    const x = 14 + 46 * i;
    const coil = add("coil", x, 40, { label: type === "relay" ? "RELAY" : type === "contactor" ? "CONTACTOR" : "TIMER", params: type === "relay" ? {} : type === "timer" ? { type, time: "5s" } : { type } });
    parts[type] = coil;
    w([k24, String(x - 4)], [coil, "A1"]);
    w([coil, "A2"], [k0, String(x - 4)]);
    const no = add("contact", x + 16, 22, { params: { contact: "no" } });
    const nc = add("contact", x + 16, 46, { params: { contact: "nc" } });
    const co = add("contact", x + 28, 30, { params: { contact: "co" } });
    const made = add("lamp", x + 16, 56, { label: "CHAIN" });
    const other = add("lamp", x + 28, 56, { label: "EITHER" });
    for (const c of [no, nc, co]) linkContact(p, c.id, coil.id);
    parts[`${type}No`] = no;
    parts[`${type}Nc`] = nc;
    parts[`${type}Co`] = co;
    w([k24, String(x + 12)], [no, "13"]);
    w([no, "14"], [nc, "21"]);
    w([nc, "22"], [made, "+V"]);
    w([k24, String(x + 22)], [co, "12"]);
    w([k24, String(x + 24)], [co, "14"]);
    w([co, "11"], [other, "+V"]);
    w([made, "-V"], [k0, String(x + 12)]);
    w([other, "-V"], [k0, String(x + 24)]);
  }
  note(6, 76, [
    "Each contact tagged with its pole, /1 to /3, and no terminal numbers; each table by pole, the relay's /4 SPARE.",
    "The wire list and terminal plans keep each end's terminal: R8-8/2:22, a lamp's C or S.",
    "C8-31's main contacts: three poles print its coil's label; four, their own.",
    "R8-8/1 is on two contacts, their commons not on one wire: Check has it as an error (v0.9 E880).",
  ]);
  // v0.9 E880: a second contact set by hand to a pole that's taken, its common on nothing the other's is.
  const twice = add("contact", 84, 80, { params: { contact: "nc" } });
  linkContact(p, twice.id, parts.relay!.id);
  // Both by hand, so Renumber leaves them where they are.
  for (const c of [parts.relayNo!, twice]) updateElement(p, page.id, c.id, { params: { pole: 1, poleByHand: true } });
  parts.relayTwice = twice;
  // E362, E369 (v0.8.x16, step 11): the contactor's main contacts, unwired, below its rail. Three poles with no label
  // of their own print the coil's, CONTACTOR; four poles, the last two normally closed (R1-R2, R3-R4), print their own.
  const fromCoil = add("isolator", 100, 82, { params: { function: "contactor", poles: 3 } });
  const ownLabel = add("isolator", 124, 82, { label: "OWN LABEL", params: { function: "contactor", poles: 4, mainNc: 2 } });
  for (const m of [fromCoil, ownLabel]) linkContact(p, m.id, parts.contactor!.id);
  parts.mainFromCoil = fromCoil;
  parts.mainOwnLabel = ownLabel;

  // ---------------------------------------------------------------- 9. In-line parts at 4 units (E95)
  // A plant page: the plant and its boundary terminals at the bottom, and between the rails an interlock chain
  // of six parts, five switches worked by what they sense and the enable relay, each 4 units from terminal to
  // terminal, the gaps as short as a wire's number and colour still fit beside them: 2 units since E153 (3 before),
  // a number upright beside its wire taking a line's height. The relay's contact
  // enables the plant; a second rung carries the parts drawn anew: an emergency stop, a key switch, a breaker.
  const chain = sheet("In-line parts at 4 units");
  setBoundary(p, page.id, BOUNDARY);
  const h24 = rail(V24!.id, 4, 8, 140);
  const h0 = rail(V0!.id, 4, 52, 140);
  const PITCH = 6;
  const sensed = [
    { by: "pressure", contact: "no", label: "PRESSURE\nHEALTHY" },
    { by: "temperature", contact: "nc", label: "FROST\nSTAT" },
    { by: "flow", contact: "no", label: "AIRFLOW" },
    { by: "level", contact: "nc", label: "CONDENSATE\nHIGH" },
    { by: "position", contact: "no", label: "DOOR\nCLOSED" },
  ] as const;
  const sensors = sensed.map((x, i) => add("contact", 16, 12 + i * PITCH, { label: x.label, params: { contact: x.contact, operatedBy: x.by } }));
  const enable = add("coil", 16, 12 + sensed.length * PITCH, { label: "PLANT\nENABLE" });
  parts.chain = sensors[0]!;
  parts.enable = enable;
  w([h24, "12"], [sensors[0]!, sensors[0]!.params.contact === "nc" ? "21" : "13"]);
  const top = (c: Element) => (c.params.contact === "nc" ? "21" : "13");
  const bottom = (c: Element) => (c.params.contact === "nc" ? "22" : "14");
  for (let i = 1; i < sensors.length; i++) wires[`chain${i}`] = w([sensors[i - 1]!, bottom(sensors[i - 1]!)], [sensors[i]!, top(sensors[i]!)]);
  w([sensors.at(-1)!, bottom(sensors.at(-1)!)], [enable, "A1"]);
  w([enable, "A2"], [h0, "12"]);
  // The relay's contact out through two boundary terminals to the plant's enable.
  const ahu = addPlant(p, "", "Air handling unit", ["EN1", "EN2"], { prefix: "U" });
  plant.ahu = ahu;
  const av = placePlantView(p, page.id, ahu.id, [36, 74]);
  const en = add("contact", terminalPoint(av, "EN1")![0], 30);
  linkContact(p, en.id, enable.id);
  const x1 = add("terminal", terminalPoint(av, "EN1")![0], BOUNDARY);
  const x2 = add("terminal", terminalPoint(av, "EN2")![0], BOUNDARY);
  w([h24, String(en.pos[0] - 4)], [en, "13"]);
  w([en, "14"], [x1, "1"]);
  w([x1, "2"], [av, "EN1"]);
  w([av, "EN2"], [x2, "2"]);
  w([x2, "1"], [h0, String(x2.pos[0] - 4)]);
  // A part cut into a wire (v0.9 E393): each line drawn first. On the left, from a contact fed off the rail down to a
  // lamp, a second contact dropped on it is cut into it, a number either side; on the right, from the rail down to a
  // relay's coil, a lamp placed with Alt is placed as before, the line jogging round it, joined to nothing.
  const cutLamp = add("lamp", 46, 44, { label: "CUT IN" });
  const altCoil = add("coil", 58, 44);
  const feedContact = add("contact", 46, 14);
  linkContact(p, feedContact.id, altCoil.id);
  w([h24, String(46 - 4)], [feedContact, "13"]);
  wires.cutLine = w([feedContact, "14"], [cutLamp, "+V"]);
  w([cutLamp, "-V"], [h0, String(46 - 4)]);
  w([h24, String(58 - 4)], [altCoil, "A1"]);
  w([altCoil, "A2"], [h0, String(58 - 4)]);
  const cutContact = add("contact", 46, 28);
  linkContact(p, cutContact.id, altCoil.id);
  cutIntoWire(p, page.id, cutContact.id, cutFor(page, cutContact)!);
  parts.cutContact = cutContact;
  parts.cutLamp = cutLamp;
  parts.altLamp = add("lamp", 58, 24, { label: "ALT" });
  note(46, 66, [
    "A part cut into a wire (E393): each line drawn first.",
    "The lower contact on the left was dropped on its line:",
    "cut into it, a number either side, the piece between gone.",
    "The lamp was placed on the right line with Alt: the",
    "line jogs round it, and it joins nothing.",
  ]);
  // The parts drawn anew (E95): an emergency stop and a key switch in a chain to a relay, its lamp through a
  // breaker, and a residual current breaker on a pair of rails of its own.
  // A step of 7 here (8 before E153): a number upright beside its wire takes a line's height however long it is
  // (9-41A), but the key switch's label runs three lines down beside the wire, where its colour goes.
  const stop = add("pushbutton", 80, 13, { label: "EMERGENCY\nSTOP", params: { head: "estop", pole1: "nc" } });
  const key = add("pushbutton", 80, 20, { label: "KEY\nSWITCH", params: { head: "key" } });
  const run = add("coil", 80, 27, { label: "RUN" });
  parts.estop = stop;
  parts.key = key;
  w([h24, "76"], [stop, "11"]);
  w([stop, "12"], [key, "13"]);
  w([key, "14"], [run, "A1"]);
  w([run, "A2"], [h0, "76"]);
  const runLamp = add("lamp", 96, 34, { label: "RUNNING", params: { colour: "Gn" } });
  parts.runLamp = runLamp;
  const runC = add("contact", 96, 20);
  linkContact(p, runC.id, run.id);
  const mcb = add("isolator", 96, 13, { label: "2A TYPE B", params: { function: "breaker", poles: 1, operator: "none" } });
  parts.mcb = mcb;
  w([h24, "92"], [mcb, "1"]);
  w([mcb, "2"], [runC, "13"]);
  w([runC, "14"], [runLamp, "+V"]);
  w([runLamp, "-V"], [h0, "92"]);
  const rcd = add("isolator", 120, 28, { label: "30mA RCD", params: { function: "rcd", poles: 2, operator: "none" } });
  parts.rcd = rcd;
  const rcdL = rail(L!.id, 112, 20, 30);
  const rcdN = rail(N!.id, 112, 22, 30);
  w([rcdL, "8"], [rcd, "1"]);
  w([rcdN, "11"], [rcd, "3"]);
  // A plug and socket between, 4 units from terminal to terminal as every in-line part (E204), in line with the RCD
  // above and the socket outlet below, at the chain's 3 unit gap.
  const plug = add("plug-socket", 120, 35, { label: "FLYING LEAD" });
  parts.plug = plug;
  // Two gang with its RCD built in, as a new one starts (v0.9 E219), and 1 A allowed for, so the RCD over it isn't over.
  const socket = add("socket", 120, 44, { label: "SERVICE SOCKET", params: { allow: 1 } });
  parts.serviceSocket = socket;
  w([rcd, "2"], [plug, "S1"]);
  w([rcd, "4"], [plug, "S2"]);
  w([plug, "P1"], [socket, "L"]);
  w([plug, "P2"], [socket, "N"]);
  w([socket, "E"], [add("earth", 132, 36, { params: { type: "protective" } }), "E"]);
  note(96, 66, [
    "Contacts, buttons, coils, lamps and breakers are 4 units",
    "from terminal to terminal, their heads, boxes and marks",
    "their size (E95), no terminal numbers on any (E151).",
    "Nothing touches: the RCD's ring under the blades; the",
    "emergency stop's and the key's tags clear of their heads.",
    "The chain of six fits between the rails, 6 units apart:",
    "each gap holds its wire's number upright, and colour (E153).",
    "FLYING LEAD, a plug and socket, is 4 units too (E204),",
    "in line with the RCD and the socket outlet.",
  ]);

  // ---------------------------------------------------------------- 10. Through the door (E115)
  // An isolator worked through the door: its body on the backplate behind the door, its handle on the door.
  const door = sheet("Through the door");
  // On the spare 24 V supply, which nothing feeds (sheet 2), so it adds no load anywhere.
  const dL = rail(S24!.id, 6, 14, 60);
  const dN = rail(S0!.id, 6, 17, 60);
  const qDoor = add("isolator", 30, 24, { label: "DOOR ISOLATOR", params: { poles: 2, aux: 0, operator: "door" } });
  const doorLamp = add("lamp", 30, 40, { label: "ISOLATED" });
  parts.doorIsolator = qDoor;
  w([dL, "24"], [qDoor, "1"]);
  w([dN, "27"], [qDoor, "3"]);
  w([qDoor, "2"], [doorLamp, "+V"]);
  w([qDoor, "4"], [doorLamp, "-V"]);
  // A motor past sheet 9, in columns past 9 (E220, the defining case for wire number sizes): its three sheet-column
  // numbers, five characters each, between poles 3 units apart. At 2.0 mm each is written along its wire.
  const e1 = rail(P1!.id, 90, 10, 40);
  const e2 = rail(P2!.id, 90, 12, 40);
  const e3 = rail(P3!.id, 90, 14, 40);
  const qWide = add("isolator", 100, 22, { label: "MOTOR ISOLATOR", params: { poles: 3, operator: "door" } });
  const wide = motorPlant("wideMotor", 103, 40, "WIDE NUMBERS");
  parts.wideIsolator = qWide;
  w([e1, "10"], [qWide, "1"]);
  w([e2, "13"], [qWide, "3"]);
  w([e3, "16"], [qWide, "5"]);
  wires.wideU = w([qWide, "2"], [wide, "U"]);
  wires.wideV = w([qWide, "4"], [wide, "V"]);
  wires.wideW = w([qWide, "6"], [wide, "W"]);
  // A motor is field plant (v0.9 E216), so its wires would be field cores, which print no number: set as panel wires, as
  // the numbers are the case.
  setWireKind(p, page.id, [wires.wideU.id, wires.wideV.id, wires.wideW.id], { field: false });
  // An uninterrupted supply (E232), UL and UN in yellow, each ticked *Mark with name*: the rails read UL and UN at
  // their ends, and the wire on through a plain terminal to ON UPS reads UL, its number not printed anywhere.
  const unint = addSupply(p, { name: "Uninterrupted", voltage: 230, system: "1ph", conductors: [{ name: "UL", colour: "Ye" }, { name: "UN", colour: "Ye" }] });
  const [UL, UN] = conductorsOf(p, unint.id);
  // Tags clear of the backed-up supply's made later (sheet 14), so its numbers stay as they were; not printed anyway.
  [UL!, UN!].forEach((d, i) => updateDistribution(p, d.id, { markWithName: true, tag: 20 + i }));
  const rUL = rail(UL!.id, 6, 62, 40);
  const rUN = rail(UN!.id, 6, 82, 40);
  const xUps = add("terminal", 20, 68, { params: { strip: "X0" } });
  const upsLamp = add("lamp", 20, 75, { label: "ON UPS" });
  parts.upsTerminal = xUps;
  parts.upsLamp = upsLamp;
  wires.upsDrop = w([rUL, "14"], [xUps, "1"]);
  wires.upsOn = w([xUps, "2"], [upsLamp, "+V"]);
  wires.upsBack = w([upsLamp, "-V"], [rUN, "14"]);
  // Fed by an Incoming supply of its own, so Check doesn't say nothing supplies it.
  const incU = add("supply", 34, 55, { label: "230V UPS", params: { supply: unint.id } });
  w([incU, "L"], [rUL, "28"]);
  w([incU, "N"], [rUN, "31"]);
  note(76, 50, [
    "On the GA (sheets 12 and 13): DOOR ISOLATOR's body on",
    "the backplate behind the door, its handle on the door",
    "straight in front of it. Drag either: the other follows.",
    "Free its handle, then Line up again (E115).",
    "WIDE NUMBERS (E220): 2.0 mm, 10-51 left of its wire and",
    "10-54 right, where there's room; 10-52 between them has none",
    "either side, so it's written along its wire. None touching.",
    "ON UPS (E232): UL and UN ticked Mark with name. The rails",
    "read UL and UN, no number; the wire past X0 reads UL, in the",
    "wire list and the markers too. Untick UL: its number is back.",
    "MOTOR ISOLATOR (E188): worked through the door, and its",
    "device is modular: Check says it has no shaft.",
  ]);

  // ---------------------------------------------------------------- Devices (v0.8.x5 step 3)
  // What things take and draw, for Simulate's loads and Check's voltages (E106, E111): generic names and parts.
  const dev = (d: Omit<Parameters<typeof addProjectDevice>[1], "maker" | "d"> & { maker?: string }) =>
    addProjectDevice(p, { maker: "Maker A", d: 60, ...d });
  const lamp24 = dev({ name: "Lamp 24 V AC", part: "LMP-24", kind: "lamp", w: 22, h: 22, takes: { v: 24, kind: "ac" }, va: 5 });
  const lamp230 = dev({ name: "Lamp 230 V AC", part: "LMP-230", kind: "lamp", w: 22, h: 22, takes: { v: 230, kind: "ac" }, va: 5 });
  // Worked through the door, and its device modular: it has no shaft (v0.9 E188).
  qWide.device = dev({ name: "Switch disconnector 3P, modular", part: "SD-3", kind: "isolator", w: 54, h: 85, poles: 3, style: "modular" }).id;
  const relay = dev({ name: "Relay 2CO 24 V AC", part: "RLY-24", kind: "relay", w: 16, h: 80, takes: { v: 24, kind: "ac" }, va: 2, poles: 2 });
  const contactor = dev({ name: "Contactor 24 V AC", part: "KM-24", kind: "contactor", w: 45, h: 85, takes: { v: 24, kind: "ac" }, va: 8, poles: 4, ratedA: 9, prints: "AC-3" });
  const transformer = dev({ name: "Transformer 230/24 V 100 VA", part: "TR-100", kind: "transformer", w: 80, h: 70, takes: { v: 230, kind: "ac" }, gives: { v: 24, ac: true }, ratingVa: 100 });
  const pumpMotor = dev({ name: "Pump motor 400 V", part: "MTR-1K5", kind: "plant", w: 1, h: 1, takes: { v: 400, kind: "ac" }, va: 1500 });
  for (const l of [...lamps, ltLamp, ...onLamps, fusedLamp]) l.device = lamp24.id;
  for (const l of phaseLamps) l.device = lamp230.id;
  for (const k of [k1, k2]) k.device = relay.id;
  // The supply fan and the damper actuator are particular products (E139): Generic unticked, each with a device, so its
  // view prints its maker and model under its description.
  // A drive taking 230 V on U, V and W with no neutral (E165): across 400 V, a warning. The duct heater takes 400 V,
  // its N wired: nothing said.
  fan.device = dev({ name: "Supply fan drive 230 V", part: "FAN-200", kind: "plant", w: 1, h: 1, takes: { v: 230, kind: "ac" } }).id;
  heater.device = dev({ name: "Duct heater 400 V", part: "DH-400", kind: "plant", w: 1, h: 1, takes: { v: 400, kind: "ac" } }).id;
  act.device = dev({ name: "Damper actuator 24 V", part: "ACT-24", kind: "plant", w: 1, h: 1 }).id;
  // Sheet 8's relay has a pole more than it has contacts drawn: its table's last row SPARE (E154).
  // (It says its poles alone, so Simulate's loads on sheet 1 are as they were.)
  parts.relay!.device = dev({ name: "Relay 4CO", part: "RLY-4C", kind: "relay", w: 27, h: 80, poles: 4 }).id;
  runK.device = contactor.id;
  tx.device = transformer.id;
  plant.pumpMotor!.device = pumpMotor.id;
  tx2.device = dev({ name: "Transformer 400/24 V 50 VA", part: "TR-50", kind: "transformer", w: 70, h: 60, takes: { v: 400, kind: "ac" }, gives: { v: 24, ac: true }, ratingVa: 50 }).id;
  tx2Lamp.device = lamp24.id;
  // Rated currents (E107): the incomer, the secondary breaker (over at rest, on purpose) and sheet 9's RCD.
  q1.device = dev({ name: "Isolator 2P 20 A", part: "ISO-20", kind: "isolator", w: 36, h: 85, ratedA: 20 }).id;
  fS.device = dev({ name: "MCB 2P 1.5 A type C", part: "MCB-1.5C", kind: "mcb", w: 36, h: 85, ratedA: 1.5, prints: "type C" }).id;
  rcd.device = dev({ name: "RCBO 2P 6 A type B 30 mA", part: "RCBO-6B", kind: "mcb", w: 36, h: 85, ratedA: 6, prints: "type B 30 mA" }).id;
  parts.secondary = fS;
  qDoor.device = q1.device;
  doorLamp.device = lamp24.id;
  // A lamp's device sets its colour (E264): LAMP 2 reads Rd on sheet 1 and the door, its own Wh kept under it.
  lamps[1]!.device = dev({ name: "Lamp 24 V AC, red", part: "LMP-24R", kind: "lamp", w: 22, h: 22, takes: { v: 24, kind: "ac" }, va: 5, colour: "Rd" }).id;
  // A sensor given a device with terminals (E267): it takes them in order, 1 T1 and 2 T2, its wires and point kept.
  const sensorDev = dev({ name: "Temperature sensor, two-wire", part: "TS-2W", kind: "plant", w: 1, h: 1, terminals: [{ n: "1", id: "T1" }, { n: "2", id: "T2" }] });
  setDevices(p, [`plant:${plant.temp!.id}`], sensorDev.id);

  // ---------------------------------------------------------------- 11. Feeds (E143)
  // A panel router's 24 V supply from the Controls supply, its two wires to two feeds side by side: no rail line, each
  // the conductor's name where its wire ends, under one bracket reading the supply's name. The rails themselves are
  // drawn on sheet 1 and elsewhere: a feed says no sheet.
  const feeds = sheet("Feeds");
  const router = addPlant(p, "", "Panel router", ["1", "2"], {
    prefix: "U",
    points: [{ name: "Power", form: "supply-in", pins: ["1", "2"], roles: { "1": "+v", "2": "0v" } }],
  });
  setPlantDesign(p, router.id, { inPanel: true });
  plant.router = router;
  const rv = placePlantView(p, feeds.id, router.id, [40, 40]);
  const fd24 = add("rail", 40, 26, { params: { dist: V24!.id, length: 2, drawsAs: "feed" } });
  const fd0 = add("rail", 43, 26, { params: { dist: V0!.id, length: 2, drawsAs: "feed" } });
  parts.feed24 = fd24;
  parts.feed0 = fd0;
  wires.feed24 = w([fd24, "0"], [rv, "1"]);
  wires.feed0 = w([fd0, "0"], [rv, "2"]);
  // A feed's name on the side away from its wire (E233): a second router, its supply on its bottom edge, fed by a pair
  // below it with their wires going up (names and bracket below); a third, its supply on its left edge, fed by a pair
  // one above the other with their wires to the right (names at the left, the bracket down their left, CONTROLS up
  // the page beside it).
  const routerUp = addPlant(p, "", "Panel router, fed from below", ["1", "2"], {
    prefix: "U",
    points: [{ name: "Power", form: "supply-in", pins: ["1", "2"], roles: { "1": "+v", "2": "0v" } }],
  });
  setPlantDesign(p, routerUp.id, { inPanel: true });
  const rvUp = placePlantView(p, feeds.id, routerUp.id, [40, 55]);
  setGroupSide(p, feeds.id, rvUp.id, "Power", "bottom");
  // Its tag and description at its right, clear of the wires out of its bottom edge.
  updateElement(p, feeds.id, rvUp.id, { labelAt: [10, -4] });
  const upAt = (t: string) => terminalPoint(rvUp, t)!;
  const fu24 = add("rail", upAt("1")[0], upAt("1")[1] + 8, { params: { dist: V24!.id, length: 2, drawsAs: "feed" } });
  const fu0 = add("rail", upAt("2")[0], upAt("2")[1] + 8, { params: { dist: V0!.id, length: 2, drawsAs: "feed" } });
  parts.feedUp24 = fu24;
  parts.feedUp0 = fu0;
  wires.feedUp24 = w([fu24, "0"], [rvUp, "1"]);
  wires.feedUp0 = w([fu0, "0"], [rvUp, "2"]);
  const routerSide = addPlant(p, "", "Panel router, fed from the side", ["1", "2"], {
    prefix: "U",
    points: [{ name: "Power", form: "supply-in", pins: ["1", "2"], roles: { "1": "+v", "2": "0v" } }],
  });
  setPlantDesign(p, routerSide.id, { inPanel: true });
  const rvSide = placePlantView(p, feeds.id, routerSide.id, [80, 74]);
  setGroupSide(p, feeds.id, rvSide.id, "Power", "left");
  const sideAt = (t: string) => terminalPoint(rvSide, t)!;
  const fs24 = add("rail", sideAt("1")[0] - 10, sideAt("1")[1], { params: { dist: V24!.id, length: 2, drawsAs: "feed" } });
  const fs0 = add("rail", sideAt("2")[0] - 10, sideAt("2")[1], { params: { dist: V0!.id, length: 2, drawsAs: "feed" } });
  parts.feedSide24 = fs24;
  parts.feedSide0 = fs0;
  wires.feedSide24 = w([fs24, "0"], [rvSide, "1"]);
  wires.feedSide0 = w([fs0, "0"], [rvSide, "2"]);
  note(76, 20, [
    "The router's supply from two feeds, 24V and 0V, side by",
    "side under one bracket reading CONTROLS: no rail line,",
    "each its conductor's name and number where its wire ends.",
    "Simulate: the router's Power on (sheet 1's transformer",
    "feeds 24V). The wire check lists its two wires as drops",
    "onto 24V and 0V. Set one to Rail in its Properties and",
    "back; Go to lists where its rails are drawn (E143).",
    "Below: a pair with wires going up, names and bracket under",
    "them; a pair one above the other, wires to the right, names",
    "at the left and the bracket down their left (E233).",
  ]);

  // The door and the backplate behind it (E115): the isolator's body placed on the plate, its handle placed with it.
  // Surfaces of the panel (v0.9 E1), each shown on a layout sheet where the set had it: sheets 12 and 13.
  const doorFront = addGaPage(p, "Door", { scale: 5, enclosure: { w: 400, h: 500 }, view: "door-front" });
  const doorSheet = addLayoutSheet(p, "Door");
  // The panel round it (v0.9 E85): its backplate, its door's inside, its sides, its top and its bottom, always there.
  ensurePanel(p, { d: 250 });
  const surface = (view: string) => p.pages.find((x) => x.surface && x.ga?.view === view)!;
  const doorPlate: Page | undefined = surface("backplate");
  const plateSheet = addLayoutSheet(p, doorPlate.title);
  // Each surface's view on its layout sheet, where the set had the layout (v0.9 E1).
  placeView(p, doorSheet.id, doorFront.id);
  placeView(p, plateSheet.id, doorPlate!.id);
  const qSize = deviceSize(p, qDoor);
  const qBody = addGaItem(p, doorPlate!.id, { kind: "device", x: 140, y: 60, w: qSize.w, h: qSize.h, refs: [qDoor.id] });
  // Door devices (v0.8 E141, E180, E183, E184, E189), each its device's size with its legend outside it, saying its
  // part's label: RUNNING's green lens, its legend above; LAMP 1's at the left and LAMP 2's at the right; LAMP TEST, a
  // push button whose device is green; the emergency stop, ES; the MODE selector. L1, L2 and L3 under a label plate
  // placed after them: drawn and picked over it.
  const onDoor = (el: Element, x: number, y: number) => addGaItem(p, doorFront.id, { kind: "device", x, y, w: 22, h: 22, refs: [el.id] });
  const ga1 = onDoor(parts.runLamp!, 50, 175);
  const ga2 = onDoor(parts.lamp1!, 190, 175);
  updateGaItem(p, doorFront.id, ga2.id, { legend: "left" });
  const ga3 = onDoor(lamps[1]!, 230, 175);
  updateGaItem(p, doorFront.id, ga3.id, { legend: "right" });
  const pbDev = dev({ name: "Push button 22 mm green", part: "PB-22G", kind: "pushbutton", w: 22, h: 22 });
  updateProjectDevice(p, pbDev.id, { colour: "Gn" });
  lt.device = pbDev.id;
  const ga4 = onDoor(lt, 50, 275);
  const ga5 = onDoor(parts.estop!, 150, 275);
  const ga6 = onDoor(parts.modeSelector!, 260, 275);
  const phaseGa = phaseLamps.map((l, i) => onDoor(l, 90 + i * 80, 405));
  const phasePlate = addGaItem(p, doorFront.id, { kind: "label", x: 60, y: 375, w: 280, h: 70, text: "PHASES", textMm: 6 });
  updateGaItem(p, doorFront.id, phasePlate.id, { textAt: "bottom" });
  // INHIBIT, a selector on the PHASES plate (E192): no plate of its own, its ticks and label engraved on that one; its
  // positions have no names, so ticks and no words.
  const ga7 = onDoor(parts.inhibit!, 300, 390);

  // ---------------------------------------------------------------- 14. Backup power (E174)
  // A UPS across its 24 V bus, a *Power in/out*: a load on the power supply while mains is on; with mains off it
  // holds the bus up from the first of its two battery inputs that's live; with both batteries off the bus drops.
  // After the GA sheets, so nothing before it moves.
  const backup = sheet("Backup power");
  const ups24 = addSupply(p, { name: "Backed up 24V", voltage: 24, system: "dc", conductors: [{ name: "B24", colour: "Rd" }, { name: "B0V", colour: "Bk" }] });
  const [B24, B0] = conductorsOf(p, ups24.id);
  const bL = rail(L!.id, 7, 8, 9);
  const bN = rail(N!.id, 7, 11, 9);
  const qm = add("isolator", 10, 15, { label: "MAINS", params: { poles: 2 } });
  const railPin = (r: Element, x: number) => String(Math.round(x - r.pos[0]));
  w([bL, railPin(bL, terminalPoint(qm, "1")![0])], [qm, "1"]);
  w([bN, railPin(bN, terminalPoint(qm, "3")![0])], [qm, "3"]);
  const psu = addPlant(p, "", "Power supply", ["L", "N", "+", "-"], {
    prefix: "T",
    points: [
      { name: "In", form: "supply-in", pins: ["L", "N"], roles: { L: "line", N: "neutral" } },
      { name: "Out", form: "supply-out", pins: ["+", "-"], roles: { "+": "+v", "-": "0v" } },
    ],
  });
  updatePoint(p, psu.id, "Out", { follows: [{ ref: pointRef(psu.id, "In"), on: true }] });
  setPlantDesign(p, psu.id, { inPanel: true });
  const ups = addPlant(p, "", "UPS", ["+", "-", "B1+", "B1-", "B2+", "B2-"], {
    prefix: "T",
    points: [
      { name: "Bus", form: "supply-io", pins: ["+", "-"], roles: { "+": "+v", "-": "0v" } },
      { name: "Battery 1", form: "supply-in", pins: ["B1+", "B1-"], roles: { "B1+": "+v", "B1-": "0v" } },
      { name: "Battery 2", form: "supply-in", pins: ["B2+", "B2-"], roles: { "B2+": "+v", "B2-": "0v" } },
    ],
  });
  setPlantDesign(p, ups.id, { inPanel: true });
  const bats = [1, 2].map((i) => {
    const b = addPlant(p, "", `Battery ${i}`, ["+", "-"], { prefix: "G", points: [{ name: "Out", form: "supply-out", pins: ["+", "-"], roles: { "+": "+v", "-": "0v" } }] });
    setPlantDesign(p, b.id, { inPanel: true });
    return b;
  });
  plant.psu = psu;
  plant.ups = ups;
  plant.battery1 = bats[0]!;
  plant.battery2 = bats[1]!;
  const pv = placePlantView(p, backup.id, psu.id, [10, 40]);
  const uv = placePlantView(p, backup.id, ups.id, [36, 40]);
  const bv = bats.map((b, i) => placePlantView(p, backup.id, b.id, [70 + i * 16, 40]));
  w([qm, "2"], [pv, "L"]);
  w([qm, "4"], [pv, "N"]);
  // The bus: two rails over the UPS and the lamp, the power supply's output and the UPS's Bus dropping onto them.
  const rb24 = rail(B24!.id, 26, 24, 94);
  const rb0 = rail(B0!.id, 26, 28, 94);
  const drop = (r: Element, v: Element, t: string) => w([r, railPin(r, terminalPoint(v, v.symbol === "plant-view" ? viewTerminalKey(v, t) : t)![0])], [v, t]);
  // The power supply's output joins the rails a little along, clear of their names.
  w([pv, "+"], [rb24, "4"]);
  w([pv, "-"], [rb0, "6"]);
  wires.upsBus = drop(rb24, uv, "+");
  drop(rb0, uv, "-");
  bv.forEach((v, i) => {
    w([v, "+"], [uv, `B${i + 1}+`]);
    w([v, "-"], [uv, `B${i + 1}-`]);
  });
  const backedLamp = add("lamp", 112, 36, { label: "BACKED UP" });
  // Its devices: the power supply's draw is what it feeds, the UPS draws 4 VA of its own as a load, and gives at 90%.
  psu.device = dev({ name: "Power supply 24 V DC 60 W", part: "PSU-24", kind: "plant", w: 40, h: 90, takes: { v: 230, kind: "ac" }, gives: { v: 24, ac: false }, ratingVa: 60, efficiency: 0.9 }).id;
  ups.device = dev({ name: "UPS module 24 V DC", part: "UPS-24", kind: "plant", w: 45, h: 90, takes: { v: 24, kind: "dc" }, va: 4, gives: { v: 24, ac: false }, ratingVa: 60, efficiency: 0.9 }).id;
  const batDev = dev({ name: "Battery 24 V DC", part: "BAT-24", kind: "plant", w: 100, h: 80, gives: { v: 24, ac: false } });
  for (const b of bats) b.device = batDev.id;
  backedLamp.device = dev({ name: "Lamp 24 V DC", part: "LMP-24D", kind: "lamp", w: 22, h: 22, takes: { v: 24, kind: "dc" }, va: 6 }).id;
  drop(rb24, backedLamp, "+V");
  w([backedLamp, "-V"], [rb0, railPin(rb0, 116)]);
  parts.mainsBackup = qm;
  parts.backedLamp = backedLamp;
  // A backup fed from another backup (E214): a second UPS whose battery input is on the first's bus, its own bus
  // straight to a lamp. With the mains off both buses are live (the pass repeats until nothing more comes on); with
  // the first's batteries off too, both are dead.
  const ups2 = addPlant(p, "", "UPS, second", ["+", "-", "B+", "B-"], {
    prefix: "T",
    points: [
      { name: "Bus", form: "supply-io", pins: ["+", "-"], roles: { "+": "+v", "-": "0v" } },
      { name: "Battery", form: "supply-in", pins: ["B+", "B-"], roles: { "B+": "+v", "B-": "0v" } },
    ],
  });
  setPlantDesign(p, ups2.id, { inPanel: true });
  ups2.device = ups.device;
  plant.ups2 = ups2;
  const uv2 = placePlantView(p, backup.id, ups2.id, [44, 64]);
  drop(rb24, uv2, "B+");
  drop(rb0, uv2, "B-");
  const backedLamp2 = add("lamp", 62, 74, { label: "BACKED UP 2" });
  // No device on it, so sheet 14's figures for the first UPS (E174) are as they were: the case is whether it lights.
  w([uv2, "+"], [backedLamp2, "+V"]);
  w([uv2, "-"], [backedLamp2, "-V"]);
  parts.backedLamp2 = backedLamp2;
  note(76, 56, [
    "Simulate: click BATTERY 1 and 2 on. Mains on: the lamp",
    "lit, the UPS a load, its draw in the power supply's",
    "figures; its row reads Taking. MAINS off: the lamp",
    "still lit, the UPS Giving, its load on battery 1.",
    "Battery 1 off: on battery 2. Both off: the lamp out.",
    "Mains back: the UPS a load again (E174).",
    "UPS 2's battery on UPS 1's bus: MAINS off, both lamps lit;",
    "both batteries off too, both out (E214).",
  ]);

  for (const pg of p.pages) routePage(avoid, pg);
  renumber(p);
  refreshConductors(p);
  // Once numbered, so its strip is named: strip X0 on a DIN rail under it, and two earth bars of different lengths beside the strip (E149): together they
  // have the points the drawing's earth connections need, and either alone is short.
  addGaItem(p, doorPlate!.id, { kind: "rail", x: 10, y: 250, w: 330, h: 35 });
  // E286 (v0.8.x11): a level rail only 28 mm long, shorter than its 35 mm across: it runs the way it was drawn, never
  // turned, with its one whole slot. E313 (v0.8.x13): beside it rails of 20, 15 and 8 mm (7.5 before v0.9 E2: a rail is a whole length), too short for a whole slot
  // with its lip each end (26 mm): drawn solid, no slot shortened.
  addGaItem(p, doorPlate!.id, { kind: "rail", x: 10, y: 395, w: 28, h: 35, upright: undefined });
  for (const [x, w] of [[45, 20], [72, 15], [94, 8]] as const) addGaItem(p, doorPlate!.id, { kind: "rail", x, y: 395, w, h: 35, upright: undefined });
  // v0.9 E397: X0's blocks laid on the rail from 18 mm, a terminal a block in Draft's order, its brackets and plates put
  // in by themselves (20 till v0.9 E918: a screw strip, as any with nothing set, its fused block the wider).
  const x0Rail = layStripAt(p, doorPlate!.id, "X0", 18, 267.5);
  // v0.9 E408: a warning cover on X0's mains blocks, the designer's: since v0.9 E476 the one cover, a flash cover, on
  // L1's, in its own place; L2's and L3's group cover gone with the form.
  {
    const bs = x0Rail.strips!.find((x) => x.strip === "X0")!.pieces.filter((x): x is TermBlock => x.kind === "block");
    bs[0]!.flash = true;
  }
  // A row of four breakers and isolators on the same rail, touching, from the first whole millimetre past X0 with 2 mm
  // clear (E195; from 170 mm before v0.9 E397, X0 being longer as it's now built; 5 mm clear to a 5 mm mark before v0.9
  // E406's partition plates made it longer again). 2A TYPE B, left to place, dropped between two of them is refused now,
  // the row leaving no room for it before the rail's end; with Q14-6 taken off first, it goes in and pushes the rest along.
  {
    const x0 = placedStrips(p, getPage(p, doorPlate!.id)).find((q) => q.rail.id === x0Rail.id && q.rs.strip === "X0")!;
    let rx = Math.ceil(x0.x + x0.w + 2);
    const byRef = (el: Element) => gaCandidates(p, () => "").find((c) => c.refs.length === 1 && c.refs[0] === el.id && !c.part)!;
    for (const el of [q1, fS, rcd, qm]) {
      const c = byRef(el);
      parts[`row${[q1, fS, rcd, qm].indexOf(el) + 1}`] = el;
      parts.mcb = mcb;
      addGaItem(p, doorPlate!.id, { kind: "device", x: rx, y: 267.5 - c.h / 2, w: c.w, h: c.h, refs: c.refs });
      rx += c.w;
    }
  }
  // Trunking (E190): a run across at 40 mm, a standard width, and one up the right at 30 mm, not one, kept as it is.
  const trunk1 = addGaItem(p, doorPlate!.id, { kind: "trunking", x: 10, y: 160, w: 280, h: 40 });
  const trunk2 = addGaItem(p, doorPlate!.id, { kind: "trunking", x: 305, y: 20, w: 30, h: 180 });
  // Their sizes from their thread and ways (E254): 3 ways M6, (3 + 2) × 25 = 125, so 130 × 20 mm; 2 ways M5,
  // (2 + 2) × 22 = 88, so 90 × 15 mm.
  const bar1 = addEarthBar(p, doorPlate!.id, [80, 345]);
  updateGaItem(p, doorPlate!.id, bar1.id, { points: 3, hole: "M6", x: 20 });
  const bar2 = addEarthBar(p, doorPlate!.id, [200, 345]);
  updateGaItem(p, doorPlate!.id, bar2.id, { points: 2, x: 160 });
  // v0.9 E343: an M4 bar beside them, steel in 3D where they're brass: 2 ways, (2 + 2) × 19 = 76, so 80 × 15 mm.
  const bar3 = addEarthBar(p, doorPlate!.id, [300, 345]);
  updateGaItem(p, doorPlate!.id, bar3.id, { points: 2, hole: "M4", x: 260 });
  // E287 (v0.8.x11): a device on trunking, as a file made before it could have one. Nothing can put one there now, so it's
  // set there by hand here, as a file is read: Check says so once (CK-89), and nothing moves it.
  {
    const c = gaCandidates(p, (el) => el.tag).find((x) => x.label === "R7-46" && !x.part)!;
    const onRun = addGaItem(p, doorPlate!.id, { kind: "device", x: 100, y: 300, w: c.w, h: c.h, refs: c.refs });
    onRun.y = 180 - c.h / 2;
  }
  const ga: Record<string, GaItem> = { trunk1, trunk2, doorIsolatorBody: qBody, earthBar1: bar1, earthBar2: bar2, earthBar3: bar3, running: ga1, lamp1: ga2, lamp2: ga3, lampTest: ga4, estop: ga5, mode: ga6, inhibit: ga7, phasePlate, phase1: phaseGa[0]!, phase2: phaseGa[1]!, phase3: phaseGa[2]! };
  // Beside the plate's view on its layout sheet (E150; v0.9 E14: held once on the project, in the Panel window, and no
  // longer on the surface): a Panel data table showing the rows ticked for it as they start, and one showing the build
  // notes, the build rows ticked for it as they start, and one row of its own, ticked for the build notes alone (v0.9
  // E537: one value a row, two ticks, set in one grid).
  parts.panelData = addElement(p, plateSheet.id, "paneldata", [76, 6]);
  const build = PANEL_DATA_ROWS.findIndex((r) => r.key === "encMaterial");
  // The backplate's stand-off left unticked (v0.9 E488): its row is set, from the panel, and isn't printed (v0.9 E489).
  // The two with a way or another (v0.9 E947, E950), both printed on the build notes: a block's levels the lower first, as
  // they start, and a label on each device as well as the one above it, drawn so on the layouts and in 3D.
  const rows = panelData(p).map((r, i) => (isPanelChoice(r.key) ? { ...r, value: PANEL_CHOICES[r.key]![r.key === "deviceLabels" ? 1 : 0], build: true } : i >= build ? { ...r, value: r.key === "spareFuses" ? "20%" : r.example || "Yes" } : r));
  setPanelData(p, addPanelDataRow(rows, "Cable glands").map((r) => (r.own ? { ...r, value: "Nylon, IP68", panel: false } : r)));
  parts.buildNotes = addElement(p, plateSheet.id, "paneldata", [76, 37], { params: { which: "build" } });
  // ---------------------------------------------------------------- 15. Details (E185, E187, E193)
  // On the door: A, made as the Detail tool's click on the PHASES plate makes it (E185), round the plate and its lamps;
  // B, a tall one dragged round RUNNING and LAMP TEST; C and D, clicks on MODE and the emergency stop. On the plate
  // behind: E, round the first earth bar, not shown yet. The sheet after the last, so nothing before it moves but the
  // count in the title blocks: B turned, as it fits at 1:1 only on its side (E187), C beside it; A and D under them.
  const detail = (pg: Page, r: { x: number; y: number; w: number; h: number }, text: string) => addGaItem(p, pg.id, { kind: "detail", ...r, text });
  const detA = detail(doorFront, detailAround(p, doorFront, phasePlate)!, "PHASES PLATE");
  // Its title holds the panel's name as a short code (v0.9 E36): its caption reads the name, not the code.
  const detB = detail(doorFront, { x: 35, y: 150, w: 55, h: 160 }, "LAMPS, {project:panelName}");
  const detC = detail(doorFront, detailAround(p, doorFront, ga6)!, "MODE SELECTOR");
  const detD = detail(doorFront, detailAround(p, doorFront, ga5)!, "EMERGENCY STOP");
  const detE = detail(doorPlate!, detailAround(p, doorPlate!, bar1)!, "EARTH BAR");
  const details = addGaPage(p, "Details", { scale: 1, enclosure: { w: 1, h: 1 }, view: "detail" }, backup.id);
  const sp = detailSpace();
  const frameB = addGaItem(p, details.id, { kind: "frame", detail: detB.id, x: sp.x + 5, y: sp.y + 5, w: 1, h: 1, zoom: 1, turned: true });
  // C at 1:1.5 (E227), between 1:1 and 1:2.
  const frameC = addGaItem(p, details.id, { kind: "frame", detail: detC.id, x: sp.x + 5 + frameB.w + 10, y: sp.y + 5, w: 1, h: 1, zoom: 1 / 1.5 });
  const row2 = sp.y + 5 + Math.max(frameB.h, frameC.h) + CAPTION_MM + 5;
  const frameA = addGaItem(p, details.id, { kind: "frame", detail: detA.id, x: sp.x + 5, y: row2, w: 1, h: 1, zoom: 0.5 });
  const frameD = addGaItem(p, details.id, { kind: "frame", detail: detD.id, x: sp.x + 5 + frameA.w + 12, y: row2, w: 1, h: 1, zoom: 0.5 });
  // Clear of D's caption, which is wider than its frame (v0.9 E834).
  addElement(p, details.id, "text", [Math.ceil((frameD.x + frameD.w - sp.x) / UNIT_MM) + 7, Math.round((row2 - sp.y) / UNIT_MM)], {
    params: { width: 36 },
    label: [
      "WHAT TO CHECK",
      "B turned a quarter turn: reads",
      "from the right, its caption upright.",
      "At 1:1 it fits only on its side",
      "(E187).",
      "Detail on the door, a click on the",
      "PHASES plate: A, round it (E185).",
      "Place detail…: A to E in a table,",
      "E Not shown yet. Rename or rescale",
      "one in its row: its caption follows",
      "(E193). C at 1:1.5 (E227).",
      "B's title holds the panel's name as",
      "a short code: its caption reads",
      "KS-01 TEST PANEL (v0.9 E36).",
    ].join("\n"),
  });
  Object.assign(ga, { detA, detB, detC, detD, detE, frameA, frameB, frameC, frameD });

  // ---------------------------------------------------------------- 16. Wire text
  // E238, E272 (v0.8.x10): a wire's number on its wire's left or along it, never its right; its colour across on the
  // other side. Three poles 3 units apart through two three-pole breakers, so the wires out of the lower one share their
  // column with the upper ones' and take a letter: six characters, beside a neighbour 3 units off.
  const wtext = sheet("Wire text");
  setBoundary(p, page.id, BOUNDARY);
  const wt24 = rail(V24!.id, 4, 10, 100);
  const wt0 = rail(V0!.id, 4, 56, 100);
  // Two three-pole breakers, one over the other, their poles 3 units apart.
  const brkUp = add("isolator", 40, 18, { label: "UPPER", params: { function: "breaker", poles: 3 } });
  const brkDown = add("isolator", 40, 30, { label: "LOWER", params: { function: "breaker", poles: 3 } });
  const poles = [0, 1, 2].map((k) => {
    const x = 40 + 3 * k;
    const term = add("terminal", x, BOUNDARY);
    w([wt24, String(x)], [brkUp, String(2 * k + 1)]);
    const mid = w([brkUp, String(2 * k + 2)], [brkDown, String(2 * k + 1)]);
    const out = w([brkDown, String(2 * k + 2)], [term, "1"]);
    return { mid, out };
  });
  poles.forEach((q, i) => Object.assign(wires, { [`pole${i + 1}Mid`]: q.mid, [`pole${i + 1}Out`]: q.out }));
  // Between the breakers, orange by hand: a colour that starts there, so it prints (E268), across on the wire's right
  // (E272). Out of the lower breaker it's orange still, and its terminal says its number (E270): neither prints.
  setWireColour(p, page.id, poles.map((q) => q.mid.id), "Og");
  // A short wire between a contact and a terminal: its number on its left, its colour on its right (E272).
  const shortCoil = add("coil", 80, 40, { label: "SHORT" });
  w([wt24, "80"], [shortCoil, "A1"]);
  w([shortCoil, "A2"], [wt0, "80"]);
  const shortContact = add("contact", 66, 54);
  linkContact(p, shortContact.id, shortCoil.id);
  w([wt24, "66"], [shortContact, "13"]);
  const shortTerm = add("terminal", 66, BOUNDARY);
  wires.shortToTerminal = w([shortContact, "14"], [shortTerm, "1"]);
  parts.shortContact = shortContact;
  // E276 (v0.8.x11): a wire's colour slid on its own, down past its number. The wire from SLIDE to SLID is orange by
  // hand, so its colour prints (E268); its number stays where it's placed, the colour where it was put.
  const slidPb = add("pushbutton", 92, 20, { label: "SLIDE" });
  const slidLamp = add("lamp", 92, 44, { label: "SLID" });
  w([wt24, "92"], [slidPb, "13"]);
  wires.slidColour = w([slidPb, "14"], [slidLamp, "+V"]);
  w([slidLamp, "-V"], [wt0, "92"]);
  setWireColour(p, page.id, [wires.slidColour.id], "Og");
  // E261: an incoming supply wired straight onto a rail, no isolator. The incoming cable is a field core, dashed, with
  // no number or colour of its own; the rails carry the supply's number and colour.
  const direct = addSupply(p, { name: "Direct", voltage: 230, system: "1ph", conductors: [{ name: "DL", colour: "Bn" }, { name: "DN", colour: "Bu" }] });
  const [DL, DN] = conductorsOf(p, direct.id);
  const dInc = add("supply", 10, 22, { label: "230V 1PH 50Hz", params: { supply: direct.id } });
  const dirL = rail(DL!.id, 6, 32, 24);
  const dirN = rail(DN!.id, 6, 35, 24);
  wires.directL = w([dInc, "L"], [dirL, "10"]);
  wires.directN = w([dInc, "N"], [dirN, "12"]);
  parts.directIncomer = dInc;
  note(96, 20, [
    "Three poles 3 units apart, through two breakers:",
    "the wires out of the lower one take a letter,",
    "six characters. No number is right of its wire:",
    "on its left where there's room, else along it (E238).",
    "Each wire's colour reads across on the other side",
    "of its wire from the number: right of an upright",
    "wire, under a level one (E272). The short wire from",
    "SHORT's contact to its terminal: both on it.",
    "Left: an incoming supply straight onto rails:",
    "its cable dashed, a field core with no choice (E261).",
    "A wire's Number set Across or Along stays so,",
    "and Check says if it then sits on something.",
    "SLIDE to SLID: its colour slid down on its own,",
    "past its number, which stays put (E276).",
  ]);
  routePage(avoid, wtext);
  setWireColourAt(p, page.id, wires.slidColour.id, 0.85);

  // ---------------------------------------------------------------- 17. Devices drive parts
  // E291 (v0.8.x11): a device sets what its part is. What changes no terminal is drawn from it (a timer's timing and
  // its maker's code); what changes terminals (a breaker's poles) is greyed at the device's, said by Check where it
  // differs, and taken by hand. Where the device leaves one empty, the part's own stands. The timers' devices say
  // nothing of what they take or draw, and the lamps have none, so nothing here loads the supplies the other sheets read.
  const devices = sheet("Devices");
  const d24 = rail(V24!.id, 4, 10, 136);
  const d0 = rail(V0!.id, 4, 70, 136);
  const timedDev = dev({ name: "Timer relay 24 V AC, off delay", part: "TMR-OFF", kind: "timer", w: 18, h: 80, poles: 1, timing: "off", code: "B" });
  // A device that takes a range (v0.8 E370): TIMED B's timer takes 12 to 240 V, AC or DC, so it passes on this sheet's
  // 24 V as it would on 230 V; it draws nothing, so the supplies' loads are as they were.
  const intervalDev = dev({ name: "Timer relay 12-240 V, interval", part: "TMR-INT", kind: "timer", w: 18, h: 80, poles: 1, timing: "interval", takes: { v: 12, to: 240, kind: "both" } });
  const timedA = add("coil", 20, 40, { label: "TIMED A", params: { type: "timer", mode: "on", time: "5s" } });
  const timedB = add("coil", 66, 40, { label: "TIMED B", params: { type: "timer", mode: "on", time: "2s", code: "A" } });
  timedA.device = timedDev.id;
  timedB.device = intervalDev.id;
  for (const [coil, x] of [[timedA, 20], [timedB, 66]] as const) {
    w([d24, String(x - 4)], [coil, "A1"]);
    w([coil, "A2"], [d0, String(x - 4)]);
    const c = add("contact", x + 16, 30, { params: { contact: "no" } });
    linkContact(p, c.id, coil.id);
    const lampT = add("lamp", x + 16, 52, { label: "TIMED" });
    w([d24, String(x + 12)], [c, "13"]);
    w([c, "14"], [lampT, "+V"]);
    w([lampT, "-V"], [d0, String(x + 12)]);
    parts[coil === timedA ? "timedA" : "timedB"] = coil;
    parts[coil === timedA ? "timedAContact" : "timedBContact"] = c;
  }
  const threeDrawn = add("isolator", 110, 20, { label: "3P DRAWN", params: { function: "breaker", poles: 3, operator: "none" } });
  threeDrawn.device = dev({ name: "MCB 2P 6 A type B", part: "MCB-6B2", kind: "mcb", w: 36, h: 85, ratedA: 6, prints: "type B", poles: 2 }).id;
  const brkLamp = add("lamp", 110, 50, { label: "AFTER" });
  w([d24, "110"], [threeDrawn, "1"]);
  w([threeDrawn, "2"], [brkLamp, "+V"]);
  w([brkLamp, "-V"], [d0, "110"]);
  parts.threeDrawn = threeDrawn;
  note(6, 74, [
    "TIMED A: its device sets Off delay and code B,",
    "drawn so, its own On kept under; its contact follows.",
    "TIMED B: its device sets Interval, no code: its own (A).",
    "3P DRAWN: 3 poles drawn, its device has 2: Check says",
    "so; Properties greys Poles at 2, Take the device's (E291).",
  ]);
  // v0.9 E209: a door switch and the enclosure light it works. The switch is drawn as it stands with the door open,
  // closed, so the light's on; worked, the door's shut on it.
  const doorSwitch = add("contact", 130, 26, { label: "DOOR\nSWITCH", params: { contact: "nc", operatedBy: "position" } });
  const doorLight = addPlant(p, "", "Enclosure light", ["L", "N"], { prefix: "E", points: [{ name: "Power", form: "supply-in", pins: ["L", "N"], roles: { L: "line", N: "neutral" } }] });
  setPlantDesign(p, doorLight.id, { inPanel: true });
  const lightView = placePlantView(p, page.id, doorLight.id, [130, 46]);
  w([d24, "126"], [doorSwitch, "21"]);
  w([doorSwitch, "22"], [lightView, "L"]);
  w([lightView, "N"], [d0, "131"]);
  parts.doorSwitch = doorSwitch;
  plant.doorLight = doorLight;
  note(96, 74, [
    "DOOR SWITCH (v0.9 E209): drawn with the door open,",
    "so the light's on at rest; work it in Simulate, the",
    "door's shut, and it goes out. Both on the panel's left",
    "side (sheet 22), no cut-out; 3D: the switch's plunger",
    "to the door, the light lit.",
  ]);
  routePage(avoid, devices);

  // ---------------------------------------------------------------- 18. Network, and 19 its diagram
  // E293 (v0.8.x11): a LAN drawn as it's wired. A gateway's two Ethernet ports stand for the controller's own (KS-01's
  // controller has no Ethernet; a host would rename it on every sheet). ETH A runs to a network switch, marked so by its
  // device (R46), and on from the switch to a display: the switch is a box of its own, the display hangs from it, the
  // LAN has one device, and nothing asks the switch for an address. ETH B runs straight to a meter: no switch drawn.
  const netSheet = sheet("Network");
  const eth = (id: string, group: string) => ({ id, group, shownAs: "ethernet" as const });
  const gw = addPlant(p, "", "Gateway, two Ethernet ports", ["1", "2", "~A", "~B"], {
    prefix: "U",
    pins: { "~A": eth("ETH A", "ETH A"), "~B": eth("ETH B", "ETH B") },
    points: [{ name: "Power", form: "supply-in", pins: ["1", "2"], roles: { "1": "+v", "2": "0v" } }],
  });
  const nsw = addPlant(p, "", "Network switch, ten ports", ["~P1", "~P2", "~P3"], { prefix: "U", pins: { "~P1": eth("PORT 1", "Ethernet"), "~P2": eth("PORT 2", "Ethernet"), "~P3": eth("PORT 3", "Ethernet") } });
  const dsp = addPlant(p, "", "Display, on the door", ["~ETH"], { prefix: "P", pins: { "~ETH": eth("ETH", "Ethernet") } });
  const mtr = addPlant(p, "", "Energy meter", ["~ETH"], { prefix: "P", pins: { "~ETH": eth("ETH", "Ethernet") } });
  for (const it of [gw, nsw, dsp, mtr]) setPlantDesign(p, it.id, { inPanel: true });
  // E324 (v0.8.x13): the switch is network equipment, its three ports as they were drawn.
  nsw.equipment = "switch";
  nsw.ports = [1, 2, 3].map((i) => ({ key: `~P${i}`, kind: "ethernet" as const, name: `PORT ${i}` }));
  // E324b (v0.8.x13): eight Ethernet ports and two fibre, and 24 V: its + and − on the rails above.
  nsw.terminals = ["1", "2", ...nsw.terminals];
  nsw.pins = { ...nsw.pins, "1": { id: "+" }, "2": { id: "−" } };
  setEquipmentPorts(p, nsw.id, [
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({ key: `~P${i}`, kind: "ethernet" as const, name: `PORT ${i}` })),
    // E330 (v0.8.x14): its two fibre ports by their connector: one SFP, one SC duplex (named FX1).
    { key: "~F1", kind: "fibre" as const, name: "SFP1" },
    { key: "~F2", kind: "fibre" as const, name: "FX1", connector: "sc" as const },
  ]);
  // A gateway on the LAN through the switch, its M-Bus port carrying a bus of heat meters; a patch point ETH B passes
  // through on its way to the meter (never a box on the diagram).
  const mgw = addEquipment(p, "gateway");
  mgw.description = "Gateway, Ethernet to M-Bus";
  setEquipmentPorts(p, mgw.id, [
    { key: "~P1", kind: "ethernet", name: "ETH1" },
    { key: "~P2", kind: "mbus", name: "MBUS1" },
  ]);
  const ppt = addEquipment(p, "patch");
  ppt.description = "Patch point, two RJ45";
  setEquipmentPorts(p, ppt.id, [
    { key: "~P1", kind: "ethernet", name: "IN" },
    { key: "~P2", kind: "ethernet", name: "OUT" },
  ]);
  for (const it of [dsp, mtr]) setPlantDesign(p, it.id, { connects: "comms", protocol: "BACnet/IP" });
  setDevices(p, [`plant:${nsw.id}`], dev({ name: "Network switch, unmanaged", part: "NSW-10", kind: "netEquipment", w: 40, h: 90 }).id);
  Object.assign(plant, { gateway: gw, netSwitch: nsw, display: dsp, meter: mtr, mbusGateway: mgw, patchPoint: ppt });
  const gwv = placePlantView(p, netSheet.id, gw.id, [20, 30]);
  const nswv = placePlantView(p, netSheet.id, nsw.id, [64, 30]);
  const dspv = placePlantView(p, netSheet.id, dsp.id, [112, 30]);
  const mtrv = placePlantView(p, netSheet.id, mtr.id, [64, 62]);
  const mgwv = placePlantView(p, netSheet.id, mgw.id, [118, 50]);
  const pptv = placePlantView(p, netSheet.id, ppt.id, [40, 62]);
  wires.ethA = w([gwv, "~A"], [nswv, "~P1"]);
  wires.ethSwitched = w([nswv, "~P2"], [dspv, "~ETH"]);
  wires.ethB = w([gwv, "~B"], [pptv, "~P1"]);
  w([pptv, "~P2"], [mtrv, "~ETH"]);
  w([nswv, "~P4"], [mgwv, "~P1"]);
  // The switch's and the gateway's 24 V from the rails at the sheet's top.
  const nr24 = rail(V24!.id, 4, 12, 136);
  const nr0 = rail(V0!.id, 4, 16, 136);
  for (const v of [nswv, mgwv]) {
    w([nr24, String(Math.round(terminalPoint(v, "1")![0]) - 4)], [v, "1"]);
    w([v, "2"], [nr0, String(Math.round(terminalPoint(v, "2")![0]) - 4)]);
  }
  const lanA = addNetwork(p, "lan", "BACnet/IP");
  lanA.name = "LAN through a switch";
  lanA.port = { plant: gw.id, group: "ETH A" };
  const lanB = addNetwork(p, "lan", "BACnet/IP");
  lanB.name = "LAN straight";
  lanB.port = { plant: gw.id, group: "ETH B" };
  putOnNetwork(p, [dsp.id], lanA.id);
  putOnNetwork(p, [mtr.id], lanB.id);
  setNetworkSetting(p, lanA.id, "subnet", "192.168.30.0/24");
  setNetworkSetting(p, lanB.id, "subnet", "192.168.31.0/24");
  setAddress(p, gw.id, lanA.id, "ip", "192.168.30.1");
  setAddress(p, gw.id, lanB.id, "ip", "192.168.31.1");
  setAddress(p, dsp.id, lanA.id, "ip", "192.168.30.11");
  setAddress(p, mtr.id, lanB.id, "ip", "192.168.31.11");
  putOnNetwork(p, [mgw.id], lanA.id);
  setAddress(p, mgw.id, lanA.id, "ip", "192.168.30.12");
  const mbus = addNetwork(p, "bus", "M-Bus");
  mbus.name = "M-Bus from the gateway";
  mbus.port = { plant: mgw.id, group: "MBUS1" };
  const meters = addNetSet(p, mbus.id, { device: "Heat meter", count: 4, tagFrom: "HM-001", firstAddress: "1" });
  // E329 (v0.8.x14): the heat meters named one by one, five pasted in, listed on their block (sheet 20).
  setNetSetTags(p, mbus.id, meters.id, true);
  pasteNetSetNames(p, mbus.id, meters.id, "HM-CHW-01\nHM-CHW-02\nHM-LTHW-01\nHM-LTHW-02\nHM-DHW-01\n");
  setAddress(p, mgw.id, mbus.id, "address", "0");
  setDevices(p, [`plant:${mgw.id}`], dev({ name: "Gateway, Ethernet to M-Bus", part: "GW-MB", kind: "netEquipment", w: 36, h: 90 }).id);
  setDevices(p, [`plant:${ppt.id}`], dev({ name: "Patch box, two RJ45", part: "PB-2", kind: "netEquipment", w: 18, h: 60 }).id);
  note(70, 74, [
    "Network equipment (E324), made in the Network view: the",
    "switch, 8 Ethernet and 2 fibre, 24 V on the rails; a",
    "gateway on the switch, its M-Bus bus of four heat",
    "meters drawn from its box on the diagram; ETH B through",
    "a patch point, a box there as it's wired (v0.9 E773),",
    "its two ports top and bottom (E764), to the meter.",
  ]);
  note(6, 74, [
    "ETH A to the switch (network equipment), on to the",
    "display; ETH B to the meter (E293). The diagram,",
    "next sheet: the switch a box of its own with the",
    "display and the gateway under it; the meter behind its",
    "patch point; no Switch box Ferrule made.",
  ]);
  routePage(avoid, netSheet);
  const netDiagram = placeNetworkSheet(p);

  // ---------------------------------------------------------------- 20. Run
  // E295 (v0.8.x12): a run, many field devices on a bus with no plant made for each. A bus master's COM A runs to a
  // meter in the panel, then out through X20 to the run's block (OUT); its return leg comes back in on X20 with nothing
  // past it (RETURN, the run ticked so). Two sets: six VAV controllers counted on from VAV-S-001 at unit 10, then four
  // room sensors on from them. Nothing of it is in Equipment or on the bill of materials.
  const runSheet = sheet("Networked Devices");
  setBoundary(p, runSheet.id, 50);
  const serial = (id: string) => ({ id, group: "COM A", port: true as const });
  const master = addPlant(p, "", "Bus master, RS-485", ["1", "2", "~+", "~-", "~G"], {
    prefix: "U",
    pins: { "~+": serial("+"), "~-": serial("-"), "~G": serial("GND") },
    points: [{ name: "Power", form: "supply-in", pins: ["1", "2"], roles: { "1": "+v", "2": "0v" } }],
  });
  const busMeter = addPlant(p, "", "Energy meter, RS-485", ["~+", "~-", "~G"], { prefix: "P", pins: { "~+": serial("+"), "~-": serial("-"), "~G": serial("GND") } });
  for (const it of [master, busMeter]) setPlantDesign(p, it.id, { inPanel: true });
  setPlantDesign(p, busMeter.id, { connects: "comms", protocol: "Modbus RTU" });
  Object.assign(plant, { busMaster: master, busMeter });
  const masterV = placePlantView(p, runSheet.id, master.id, [16, 18]);
  const meterV = placePlantView(p, runSheet.id, busMeter.id, [70, 18]);
  const bus = addNetwork(p, "bus", "Modbus RTU");
  bus.name = "Bus with sets";
  bus.port = { plant: master.id, group: "COM A" };
  putOnNetwork(p, [busMeter.id], bus.id);
  setAddress(p, busMeter.id, bus.id, "unit", "1");
  // E299, E302 (v0.8.x13): two sets on the bus after the meter, what each is typed; its return leg ends in the panel.
  addNetSet(p, bus.id, { device: "VAV controller", count: 6, tagFrom: "VAV-S-001", firstAddress: "10", description: "South zone" });
  addNetSet(p, bus.id, { device: "Room sensor", count: 4, description: "North zone" });
  updateNetwork(p, bus.id, { returnInPanel: true });
  const runBlock = placeSetBlock(p, runSheet.id, setGroups(p, bus)[0]!.id, [54, 62]);
  // E329 (v0.8.x14): the gateway's named heat meters, a row each with a box to tick, below the boundary at the sheet's right.
  parts.meterBlock = placeSetBlock(p, runSheet.id, setGroups(p, mbus)[0]!.id, [104, 58]);
  // E337 (v0.8.x15): what a block lists is the block's. The heat meters listed, Auto; on the VAV block, the six VAV
  // controllers listed at three rows (two columns), the four room sensors left as their line.
  setBlockListing(p, runSheet.id, parts.meterBlock.id, meters.id, 0);
  // Three rows (v0.8 E345, in place of two columns): its five VAV controllers in two columns.
  setBlockListing(p, runSheet.id, runBlock.id, bus.sets![0]!.id, 3);
  note(104, 24, ["Heat meters off the gateway (E329):", "named one by one, five pasted in,", "listed on their block, a box to", "tick each; on the diagram one box,", "HM-CHW-01 … HM-DHW-01."]);
  page = runSheet;
  const xo = ["+", "-", "G"].map((_, i) => add("terminal", 56 + 3 * i, 50, { params: { strip: "X20" } }));
  const xr = ["+", "-", "G"].map((_, i) => add("terminal", 71 + 3 * i, 50, { params: { strip: "X20" } }));
  ["+", "-", "G"].forEach((c, i) => {
    const colour = ["Wh", "Bu", "Bk"][i]!;
    setWireColour(p, runSheet.id, [w([masterV, `~${c}`], [meterV, `~${c}`]).id, w([meterV, `~${c}`], [xo[i]!, "1"]).id], colour);
    w([xo[i]!, "2"], [runBlock, `O${c}`]);
    w([runBlock, `R${c}`], [xr[i]!, "2"]);
  });
  // v0.9 E771: the cable's screen, brought to an earth in X20: the block's *SCN* drawn, as its GND is, once a wire's on it.
  w([runBlock, "OS"], [add("terminal", 65, 50, { params: { strip: "X20", function: "earth" } }), "2"]);
  parts.runBlock = runBlock;
  note(6, 70, [
    "Networked Devices (E295, E299): COM A to the meter, out on",
    "X20 to the block (OUT), back in on X20 (RETURN). Network",
    "view: the meter, then two sets, VAV-S-001 to -006, then",
    "-007 to -010; no plant, nothing on the bill. LAN with a",
    "set: twelve room controllers (E300); its block, above:",
    "OUT a port, ETH and OUT under it (E566). No address or",
    "setting on a block or the diagram (v0.9 E678).",
    "Its GND and SCN are there once wired (v0.9 E771).",
  ]);
  // v0.9 E781: components drawn alone, from the characters window's *Symbols*. One standing on two terminals, across the
  // return leg's end, its value a Text; then one of each, two of them turned. Nothing that reads the drawing sees one.
  add("drawn-resistor", 71, 48, { params: { legs: 2 } });
  add("text", 71, 43, { label: "120 Ω" });
  DRAWN_PARTS.forEach((d, i) => {
    const [x, y] = [104 + 10 * (i % 4), i < 4 ? 8 : 15];
    const turned = d.id === "drawn-diode" || d.id === "drawn-varistor";
    add(d.id, turned ? x + 1 : x, turned ? y - 1 : y, { rot: turned ? 90 : 0 });
    add("text", x, y + 2, { label: `-# ${d.name}`, params: { width: 9 } });
  });
  note(8, 33, ["Symbols (v0.9 E781): drawing only, from Characters and", "fields. A terminating resistor stands on X20's + and -", "where the return leg ends, 120 Ω a Text; one of each at", "the top right. Check, Simulate, Schedules, the bill and the", "wires say what they'd say without them."]);
  // E300 (v0.8.x13): a LAN with a set of twelve room controllers from 10.10.5.250 on 10.10.4.0/22: they carry into
  // 10.10.6.x, all in its subnet, so Check is quiet. E305: LAN straight's addresses are by others, its meter's kept.
  const lanSet = addNetwork(p, "lan", "BACnet/IP");
  lanSet.name = "LAN with a set";
  setNetworkSetting(p, lanSet.id, "subnet", "10.10.4.0/22");
  addNetSet(p, lanSet.id, { device: "Room controller", count: 12, tagFrom: "RC-001", firstAddress: "10.10.5.250" });
  // v0.9 E532: its block below the boundary at the sheet's left, its OUT drawn as an Ethernet port; ETH under it, centred,
  // and OUT under ETH, the block taller for them (v0.9 E566).
  parts.lanBlock = placeSetBlock(p, runSheet.id, setGroups(p, lanSet)[0]!.id, [8, 56]);
  setNetworkAddressing(p, lanB.id, { byOthers: true });
  // E323 (v0.8.x13): the site LAN the controller sits on, by others, drawn above it on the diagram with what's beyond it.
  const siteLan = addNetwork(p, "lan", "BACnet/IP");
  siteLan.name = "Site LAN";
  setNetworkSetting(p, siteLan.id, "subnet", "10.10.5.0/24");
  setNetworkAddressing(p, siteLan.id, { byOthers: true });
  updateNetwork(p, siteLan.id, { sitsOn: true, beyond: "to the site WAN" });
  // v0.9.x15 PR 10: the network board's kitchen sink as KS-01's network (v0.9 E661 to E677), Design's, on the concept
  // and the network sheet's diagram: a case for each thing to check, every name generic (`ksnet.ts`).
  if (opts.concept !== false) Object.assign(plant, addNetworkConcept(p, siteLan, dev));
  routePage(avoid, runSheet);

  // ---------------------------------------------------------------- 21. Label plates (E23)
  // A door of label plates (v0.8.x12): a yellow danger plate with the Electricity symbol and its two holes, a text
  // height a line; a blue plate, white text; the serial number by its field; one too small for its words at this scale
  // (its tag in their place, keeping its colour); and the sixteen symbols, a plate each, to judge on the print.
  // A door of its own, a surface (v0.9 E1), shown on sheet 21.
  // Set out by themselves here, then moved onto the panel's door at the end, below its other cases (v0.9 E85: no surface
  // stands apart from the panel; it was a door of its own).
  const platesSheet = addGaPage(p, "Plates", { scale: 3.5, enclosure: { w: 900, h: 540 }, view: "door-front" });
  const platesLayout = addLayoutSheet(p, "Label plates");
  const plateAt = (x: number, y: number, w: number, h: number, text: string, textMm: number) => addGaItem(p, platesSheet.id, { kind: "label", x, y, w, h, text, textMm });
  const danger = plateAt(20, 20, 240, 60, "DANGER 400 V\nISOLATE BEFORE OPENING", 10);
  updateGaItem(p, platesSheet.id, danger.id, { colour: "yellow", symbol: "electricity", text2Mm: 7 });
  const blue = plateAt(280, 20, 120, 40, "MAIN ISOLATOR", 6);
  updateGaItem(p, platesSheet.id, blue.id, { colour: "blue" });
  const serialPlate = plateAt(420, 20, 210, 40, "S/N {project:serialNo}", 5);
  updateGaItem(p, platesSheet.id, serialPlate.id, { fixing: "adhesive" });
  const tooSmall = plateAt(20, 100, 40, 12, "MAIN CONTROL PANEL", 5);
  updateGaItem(p, platesSheet.id, tooSmall.id, { colour: "green" });
  PLATE_SYMBOLS.forEach((sy, i) => {
    const pl = plateAt(20 + (i % 4) * 155, 140 + Math.floor(i / 4) * 68, 145, 55, sy.label.toUpperCase(), 6);
    updateGaItem(p, platesSheet.id, pl.id, { symbol: sy.value, ...(sy.value === "arrow" ? { arrow: "right" as const } : {}), ...(sy.group === "Warning" ? { colour: "yellow" as const } : sy.group === "Do this" ? { colour: "blue" as const } : {}) });
  });

  // ---------------------------------------------------------------- 22. Inside the door (E23)
  // Plates inside the main door (sheet 12): its rating plate, the serial number by its field (E7's plate), adhesive as
  // every plate there is; and one set over RUNNING's cut-out, which Check says (it would back onto the lamp).
  const insideDoor = surface("door-back");
  const insideSheet = addLayoutSheet(p, "Inside the door");
  placeView(p, insideSheet.id, insideDoor.id);
  const rating = addGaItem(p, insideDoor.id, { kind: "label", x: 20, y: 20, w: 170, h: 50, text: "S/N {project:serialNo}\nRATED 230 V AC 10 A", textMm: 6 });
  updateGaItem(p, insideDoor.id, rating.id, { text2Mm: 5 });
  addGaItem(p, insideDoor.id, { kind: "label", x: 312, y: 170, w: 60, h: 30, text: "OVER A LAMP", textMm: 5 });
  // E382 (v0.8.x16, step 16): two DIN rails of one length inside the door, counted together in the cut list.
  for (const y of [300, 380]) addGaItem(p, insideDoor.id, { kind: "rail", x: 20, y, w: 150, h: 35 });
  // v0.9 E285: a drawing pocket inside the door, A4 portrait, a generic part drawn as one in 3D.
  const pocket = addGaDevice(p, insideDoor.id, { name: "Generic part", x: 420, y: 450, w: 100, h: 80 });
  setGenericShape(p, insideDoor.id, pocket.id, "pocket");

  // ---------------------------------------------------------------- 23. Filter lamps, and 24 a plate's detail (E4)
  // Three lamps and a selector, drawn here to sit on a label plate on sheet 21's door: FILTERS, behind a triangle of the
  // three lamps (captions above the top two, below the bottom one, E5) with the selector on it (its words engraved
  // round it, E192). The plate's to make holds their cut-outs and captions; its detail, made as the Detail tool's click
  // on a plate makes it, is titled with its tag.
  const filterSheet = sheet("Filter lamps");
  page = filterSheet;
  const fl24 = rail(V24!.id, 4, 10, 136);
  const fl0 = rail(V0!.id, 4, 70, 136);
  const filterLamps = ["PRE FILTER", "BAG FILTER", "HEPA FILTER"].map((n, i) => add("lamp", 24 + 30 * i, 40, { label: n }));
  for (const l of filterLamps) {
    const x = Math.round(terminalPoint(l, "+V")![0]);
    w([fl24, String(x - 4)], [l, "+V"]);
    w([l, "-V"], [fl0, String(x - 4)]);
  }
  const fanSel = add("selector", 116, 24, { label: "FANS", params: { positions: "2", poles: 1, made: "1", pos0: "OFF", pos1: "ON" } });
  const fanCoil = add("coil", 116, 46, { label: "FANS ON" });
  w([fl24, String(Math.round(terminalPoint(fanSel, "13")?.[0] ?? 116) - 4)], [fanSel, "13"]);
  w([fanSel, "14"], [fanCoil, "A1"]);
  w([fanCoil, "A2"], [fl0, String(Math.round(terminalPoint(fanCoil, "A2")![0]) - 4)]);
  // v0.9 E156: START, an illuminated push button, beside FANS: pressed, it runs FANS ON; its lamp, on a rung of its own,
  // is lit by FANS ON's contact, pressed or not. One device, one tag (S23-…), one part on the door.
  const start = add("pushbutton", 98, 24, { label: "START" });
  const startLamp = add("lamp", 134, 40, { label: "FANS RUNNING", params: { colour: "Gn" } });
  const fansRun = add("contact", 134, 24, { params: { contact: "no" } });
  linkContact(p, fansRun.id, fanCoil.id);
  w([fl24, "94"], [start, "13"]);
  w([start, "14"], [fanSel, "14"]);
  w([fl24, "130"], [fansRun, "13"]);
  w([fansRun, "14"], [startLamp, "+V"]);
  w([startLamp, "-V"], [fl0, "130"]);
  setDevices(p, [`el:${start.id}`], addProjectDevice(p, { name: "Push button 22 mm, illuminated green", maker: "Maker A", part: "PB-22GL", kind: "pushbutton", w: 22, h: 22, d: 60, illuminated: true, colour: "Gn", takes: { v: 24, kind: "ac" } }).id);
  tieLamp(p, startLamp.id, start.id);
  parts.start = start;
  parts.startLamp = startLamp;
  note(6, 74, [
    "Three lamps and a selector for sheet 21's FILTERS",
    "plate (E4): their cut-outs and captions are the",
    "plate's to make; the selector's words engraved round",
    "it. Sheet 24 is the plate's detail, titled with its tag.",
  ]);
  add("text", 82, 74, { params: { width: 60 }, label: ["START (E156) is an illuminated push button, its lamp on", "the rung at the right with START's tag, lit while FANS", "ON is in. On the door (sheet 12) it's one button, its", "head hatched as a lens, PB over Gn; lit in Simulate."].join("\n") });
  routePage(avoid, filterSheet);
  const onPlates = (el: Element, x: number, y: number, legend?: "below") => {
    const g = addGaItem(p, platesSheet.id, { kind: "device", x, y, w: 22, h: 22, refs: [el.id] });
    if (legend) updateGaItem(p, platesSheet.id, g.id, { legend });
    return g;
  };
  // The plate first, so the lamps go on it.
  const filtersPlate = addGaItem(p, platesSheet.id, { kind: "label", x: 660, y: 140, w: 210, h: 150, text: "FILTERS", textMm: 6 });
  updateGaItem(p, platesSheet.id, filtersPlate.id, { textAt: "top" });
  onPlates(filterLamps[0]!, 684, 188);
  onPlates(filterLamps[1]!, 732, 188);
  onPlates(filterLamps[2]!, 708, 232, "below");
  onPlates(fanSel, 806, 205);
  // E297 (v0.8.x13): PRE FILTER's device gives a 30 mm cut-out (and its 30 mm size, E189); BAG FILTER beside it has
  // none, so it's 22.3 round. Read only in Layout, *From its device*; Check, the door and the export read 30.
  setDevices(p, [`el:${filterLamps[0]!.id}`], addProjectDevice(p, { name: "Lamp 24 V AC, 30 mm", maker: "Maker A", part: "LMP-24-30", kind: "lamp", w: 30, h: 30, d: 60, takes: { v: 24, kind: "ac" }, cutout: "30" }).id);
  const plateDetails = addGaPage(p, "Plate details", { scale: 1, enclosure: { w: 1, h: 1 }, view: "detail" });
  // Made as the Detail tool's click on it makes it: the plate's, following it (v0.8 E376).
  const filtersDetail = addGaItem(p, platesSheet.id, { kind: "detail", ...detailAround(p, platesSheet, filtersPlate)!, text: plateTag(filtersPlate), around: filtersPlate.id });
  const pdsp = detailSpace();
  addGaItem(p, plateDetails.id, { kind: "frame", detail: filtersDetail.id, x: pdsp.x + 5, y: pdsp.y + 5, w: 1, h: 1, zoom: 1 / 1.5 });
  // v0.8.x16, step 13, under the symbols: E373, a plate whose line wraps at its space (BUS ENERGISED on two lines) and
  // one whose word won't fit (drawn, amber on screen; Properties and Check say so); E374, three plates at 3, 5 and 8 mm,
  // their second lines half that; E376, a plate made wider after its detail, the detail and its frame wider with it.
  // Its holes kept at Ø4 (v0.9 E25 made Ø3.2 the start), so its words still wrap as E373's case.
  const busPlate = plateAt(20, 430, 50, 30, "BUS ENERGISED", 5);
  updateGaItem(p, platesSheet.id, busPlate.id, { holeMm: 4 });
  plateAt(90, 430, 40, 15, "UNINTERRUPTIBLE", 5);
  for (const [i, mm] of [3, 5, 8].entries()) {
    const pl = plateAt(150 + i * 90, 430, 80, 40, "FIRST LINE\nSECOND", mm);
    updateGaItem(p, platesSheet.id, pl.id, { text2Mm: mm / 2 });
  }
  const widened = plateAt(430, 430, 120, 40, "WIDENED", 6);
  const widenedDetail = addGaItem(p, platesSheet.id, { kind: "detail", ...detailAround(p, platesSheet, widened)!, text: plateTag(widened), around: widened.id });
  updateGaItem(p, platesSheet.id, widened.id, { w: 180 });
  addGaItem(p, plateDetails.id, { kind: "frame", detail: widenedDetail.id, x: pdsp.x + 165, y: pdsp.y + 5, w: 1, h: 1, zoom: 1 / 2 });
  // v0.9 E287: a plate's text split, above its cut-out and below it, here with none, so at its top and its foot; the blank
  // line in its text marks where.
  const split = plateAt(30, 480, 120, 30, "CAUTION\n\nTWO SUPPLIES", 4);
  updateGaItem(p, platesSheet.id, split.id, { textAt: "split" });

  // ---------------------------------------------------------------- 25. Legend plates (E296)
  // Five lamps for sheet 21's door: four with their legend through their plate, one on each side, the lamp's hole where
  // it was; one without, its legend a plate of its own beside it. Each is a legend plate to make (E4).
  const legendSheet = sheet("Legend plates");
  page = legendSheet;
  const lg24 = rail(V24!.id, 4, 10, 136);
  const lg0 = rail(V0!.id, 4, 70, 136);
  const sides = [["ABOVE", undefined], ["BELOW", "below"], ["LEFT", "left"], ["RIGHT", "right"], ["NOT THROUGH", undefined]] as const;
  const legendLamps = sides.map(([n], i) => add("lamp", 20 + 24 * i, 40, { label: n }));
  for (const l of legendLamps) {
    const x = Math.round(terminalPoint(l, "+V")![0]);
    w([lg24, String(x - 4)], [l, "+V"]);
    w([l, "-V"], [lg0, String(x - 4)]);
  }
  note(6, 74, [
    "Five lamps for sheet 21's door (E296): ABOVE, BELOW,",
    "LEFT and RIGHT with their legend through their plate,",
    "one plate round the lamp and its words on that side;",
    "NOT THROUGH, its legend a plate of its own beside it.",
  ]);
  // E316 (v0.8.x13): strip X5, built from terminal devices: five feed-throughs, two double-level blocks (four
  // terminals) and two earths, drawn here below the rail; its devices, ends and markers given below, placed on sheet 13.
  const x5 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => add("terminal", 72 + 5.5 * i, 74, { params: { strip: "X5", ...(i >= 9 ? { function: "earth" } : {}) } }));
  // Linked along their top in threes of what they are, so none is left unconnected.
  for (const [from, to] of [[0, 4], [5, 8], [9, 10]] as const)
    for (let i = from; i < to; i++) {
      const seg = w([x5[i]!, "1"], [x5[i + 1]!, "1"]);
      if (from < 9) setWireColour(p, legendSheet.id, [seg.id], "Bu");
      // The two earths' link is an earth wire, green-yellow by itself (v0.9 E609): too short for its Gn/Ye, which sat on
      // the terminal, so its Show colour is unticked, as a designer would.
      else setWireKind(p, legendSheet.id, [seg.id], { showColour: false });
    }
  note(72, 78, [
    "Strip X5 (v0.9 E397): 5 feed-throughs, 2 double-level blocks, 2 earths,",
    "laid on its rail on sheet 13; brackets and plates put in by themselves,",
    "none between the grey and blue feed-throughs (one body). A jumper over",
    "the first three, made on the strip (E398). The colours are its blocks'.",
  ]);
  routePage(avoid, legendSheet);
  const at = [[690, 345], [760, 320], [850, 330], [690, 450], [800, 455]] as const;
  legendLamps.forEach((l, i) => {
    const g = addGaItem(p, platesSheet.id, { kind: "device", x: at[i]![0], y: at[i]![1], w: 22, h: 22, refs: [l.id] });
    const side = sides[i]![1];
    updateGaItem(p, platesSheet.id, g.id, { ...(side ? { legend: side } : {}), ...(i < 4 ? { through: true as const } : {}) });
    // E307 (v0.8.x13): NOT THROUGH's own legend plate set yellow, with 2 holes: it grows to keep its words clear of them.
    // v0.9 E27: and a label plate's features, a warning symbol at its left and its words at 6 mm.
    if (i === 4) updateGaItem(p, platesSheet.id, g.id, { legendPlate: { colour: "yellow", fixing: "2", symbol: "warning", textMm: 6 } });
  });
  // ---------------------------------------------------------------- 26. More network equipment (E330)
  // v0.8.x14: a pulse converter (two pulse inputs, wired as any terminal, an RS-485 port, 24 V from the rails) and a media
  // converter powered over its Ethernet port (PoE: no + and −), with a duplex LC fibre port. Kinds, not devices.
  const eqSheet = sheet("Network equipment");
  page = eqSheet;
  const pcv = addEquipment(p, "pulse");
  addEquipmentPorts(p, pcv.id, "pulse", 2);
  addEquipmentPorts(p, pcv.id, "rs485", 1);
  const mcv = addEquipment(p, "media");
  addEquipmentPorts(p, mcv.id, "ethernet", 1);
  addEquipmentPorts(p, mcv.id, "fibre", 1, "lc");
  updateEquipmentPort(p, mcv.id, mcv.ports![0]!.key, { powers: true });
  Object.assign(plant, { pulseConverter: pcv, mediaConverter: mcv });
  const eq24 = rail(V24!.id, 4, 12, 136);
  const eq0 = rail(V0!.id, 4, 16, 136);
  const pcvv = placePlantView(p, eqSheet.id, pcv.id, [20, 34]);
  const mcvv = placePlantView(p, eqSheet.id, mcv.id, [84, 34]);
  w([eq24, String(Math.round(terminalPoint(pcvv, "1")![0]) - 4)], [pcvv, "1"]);
  w([pcvv, "2"], [eq0, String(Math.round(terminalPoint(pcvv, "2")![0]) - 4)]);
  note(6, 70, [
    "More network equipment (E330), made in the Network view:",
    "a pulse converter, DI1 and DI2 two terminals each, wired",
    "as any terminal, COM A, 24 V from the rails; a media",
    "converter powered over ETH1 (Powers it: no + and −), its",
    "fibre port LC duplex (FX1). Sheet 18's switch: SFP1, FX1",
    "SC duplex.",
  ]);
  routePage(avoid, eqSheet);
  parts.mediaConverterView = mcvv;

  // ---------------------------------------------------------------- 27, 28. Fields (E335)
  // v0.8.x15: a note with each new short code, on two sheets, so This sheet differs; the gateway's places follow a
  // renumber; a code whose thing is gone stays as typed. The new characters, in the drawing font and out of it.
  const gwId = plant.mbusGateway!.id;
  // Its revision dated and signed, so the codes have something to give.
  Object.assign(p.revisions[0]!, { date: "12/12/2026", drawnBy: "AB" });
  const fieldsSheet = sheet("Fields");
  page = fieldsSheet;
  add("text", 6, 12, {
    label: [
      "THIS SHEET: {sheet} OF {sheets}",
      "LATEST REVISION: {rev}, {rev:date}, BY {rev:by}: {rev:description}",
      `GATEWAY {plant:${gwId}.places}`,
      `ITS DEVICE: {plant:${gwId}.device}`,
      `ON: {plant:${gwId}.network}`,
      `A BUS: {network:${bus.id}}`,
      `A SUPPLY: {supply:${V24!.id}}`,
      // v0.9 E953: what of it, and in the case its code's in.
      `ITS WIRES: {supply:${V24!.id}.Colour}, {supply:${V24!.id}.size}; AN EXTERNAL VOLTAGE'S {supply:external-elv.COLOUR}`,
      "CHARACTERS: Δ ≤ ≥ ≈ → × ½",
      "GONE: {plant:gone.tag} {network:gone} {supply:gone}",
    ].join("\n"),
    params: { width: 120 },
  });
  // v0.9 E954: a part's, any sheet's, the panel's data's, a device's, and a network's name and what it speaks apart; and one
  // that says itself, which stays as typed.
  {
    const own = add("text", 6, 34, { params: { width: 120 } });
    // Its id's printed, so it's the same each time the example's built: a sheet that differs from the last print has been changed.
    own.id = "e_itself";
    const fused = p.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "fuse" && e.label && e.params.rating)!;
    const dev = p.devices!.find((d) => d.maker && d.part)!;
    updateElement(p, page.id, own.id, {
      label: [
        `A PART: {part:${fused.id}.tag}, {part:${fused.id}.label}, {part:${fused.id}.rating}, AT {part:${fused.id}.place}`,
        `SEE SHEET {sheet:${doorSheet.id}.number}, {sheet:${doorSheet.id}.TITLE}`,
        "THE ENCLOSURE: {panel:enclosure}, {panel:mainsEntry} ENTRY",
        `A DEVICE: {device:${dev.id}.maker} {device:${dev.id}.part}; A BUS: {network:${bus.id}.name}, {network:${bus.id}.PROTOCOL}`,
        `ITSELF: {part:${own.id}.label}`,
      ].join("\n"),
    });
  }
  note(6, 60, [
    "Short codes (E335): this sheet and the sheet count; the",
    "latest revision's number, date, by and description; the",
    "gateway's tag and places (renumber: they follow), its",
    "device, its network (no address, v0.9 E678); a bus's",
    "line; a supply's conductor, its colour and size, and an",
    "external voltage's colour in capitals (v0.9 E953). GONE",
    "stays as typed. The characters: Δ and × in the drawing",
    "font, the rest not.",
    "Under them (v0.9 E954): a part's, the door's sheet's (move",
    "it: the number follows), the panel's data, a device's. ITSELF",
    "stays as typed. Type { in any label's box and they're",
    "offered there.",
  ]);
  const fieldsSheet2 = sheet("Fields, a second sheet");
  page = fieldsSheet2;
  add("text", 6, 12, { label: `THIS SHEET: {sheet} OF {sheets}\nGATEWAY {plant:${gwId}.places}`, params: { width: 120 } });
  note(6, 60, ["The same codes as sheet 27: This sheet says 28 here."]);
  // v0.9 E152: a jumper the only link. X6's first terminal takes 24 V in; nothing is drawn between the four, so the other
  // three have it through the jumper: one conductor, one number, and each lamp lit in Simulate.
  {
    const j24 = rail(V24!.id, 52, 10, 88);
    const j0 = rail(V0!.id, 52, 58, 88);
    const x6 = [60, 78, 96, 114].map((x) => add("terminal", x, 24, { params: { strip: "X6" } }));
    w([j24, "8"], [x6[0]!, "1"]);
    // v0.9 E398: the drawing says what exists, so the four are linked on it, along their top; the jumper that makes the
    // link is the strip's, made on its rail.
    for (let i = 0; i < 3; i++) w([x6[i]!, "1"], [x6[i + 1]!, "1"]);
    ["SECOND", "THIRD", "FOURTH"].forEach((name, i) => {
      const l = add("lamp", 78 + 18 * i, 42, { label: name });
      w([x6[i + 1]!, "2"], [l, "+V"]);
      w([l, "-V"], [j0, String(26 + 18 * i)]);
    });
    parts.x6 = x6[0]!;
    note(60, 64, [
      "X6 (v0.9 E398): its first terminal takes 24 V in, and",
      "the four are linked on the drawing, which says what",
      "exists. The link is built as a jumper across their",
      "blocks, made on the strip: nothing of it is drawn here.",
      "Simulate lights the three lamps.",
    ]);
    // v0.9 E103: X6's last two on one block, its upper level a fuse and its lower a feed-through, by its device.
    const fused = add("terminal", 130, 24, { params: { strip: "X6", function: "fuse", rating: "2A" } });
    const lampF = add("lamp", 130, 36, { label: "FUSED" });
    const back = add("terminal", 130, 48, { params: { strip: "X6" } });
    w([j24, "78"], [fused, "1"]);
    w([fused, "2"], [lampF, "+V"]);
    w([lampF, "-V"], [back, "1"]);
    w([back, "2"], [j0, "78"]);
    note(108, 64, [
      "X6's last two (v0.9 E397): one block on its rail, its",
      "upper level a fuse and its lower a feed-through, laid",
      "so. Its fuse's rating is its terminal's, 2 A. Pull it",
      "in Simulate: FUSED goes out, alone.",
    ]);
    // v0.9 E397, E398: X7, two double-level blocks, a jumper across their upper levels, made on the strip; the drawing
    // links the two upper levels' terminals, as it says what exists.
    const k24 = rail(V24!.id, 10, 22, 38);
    const k0 = rail(V0!.id, 10, 56, 38);
    const x7 = ([[14, 30], [24, 30], [34, 38], [44, 38]] as const).map(([x, y]) => add("terminal", x, y, { params: { strip: "X7" } }));
    x7.forEach((t, i) => {
      const l = add("lamp", t.pos[0], t.pos[1] + 11, { label: ["UPPER 1", "LOWER 1", "UPPER 2", "LOWER 2"][i]! });
      if (i !== 2) w([k24, String(t.pos[0] - 10)], [t, "1"]);
      w([t, "2"], [l, "+V"]);
      w([l, "-V"], [k0, String(t.pos[0] - 10)]);
    });
    w([x7[0]!, "1"], [x7[2]!, "1"]);
    parts.x7 = x7[0]!;
    note(6, 67, [
      "X7 (v0.9 E397, E398): two double-level blocks on a",
      "rail, a jumper across their upper levels made on the",
      "strip. UPPER 2 has its 24 V by the link drawn from",
      "UPPER 1, the jumper as built; nothing of the strip",
      "is drawn here. Its name on its end brackets (E405).",
    ]);
    routePage(avoid, fieldsSheet2);
  }
  // ---------------------------------------------------------------- 29. Locked blank; a link's colour (v0.8.x16)
  // E354: an incoming supply's two legs into an isolator, locked with no number, so they take no place: the first
  // panel wire under the isolator is the column's first, with no letter. E358: from the isolator's L out to a link
  // end, on from its partner to a lamp; joined after both were drawn, the far leg takes the brown across the link.
  const blank = sheet("Locked blank, a link's colour");
  page = blank;
  const bInc = add("supply", 10, 14, { label: "230V 1PH 50Hz", params: { supply: mains.id } });
  const bQ = add("isolator", 10, 22, { label: "LOCAL", params: { poles: 2 } });
  wires.blankL = w([bInc, "L"], [bQ, "1"]);
  wires.blankN = w([bInc, "N"], [bQ, "3"]);
  for (const leg of [wires.blankL, wires.blankN]) setConductorNumber(p, leg.conductor, "", true);
  const bLamp = add("lamp", 10, 40, { label: "FIRST" });
  wires.blankFirst = w([bQ, "2"], [bLamp, "+V"]);
  w([bLamp, "-V"], [bQ, "4"]);
  const bOut = add("link", 30, 30, { label: "ACROSS", params: { labelWidth: 4 } });
  const bIn = add("link", 50, 30, { label: "ACROSS", params: { labelWidth: 4 }, rot: 180 });
  const bLamp2 = add("lamp", 60, 40, { label: "BROWN" });
  w([bQ, "2"], [bOut, "1"]);
  wires.acrossFar = w([bIn, "1"], [bLamp2, "+V"]);
  w([bLamp2, "-V"], [bQ, "4"]);
  pairLinkEnds(p, bOut.id, bIn.id);
  parts.acrossOut = bOut;
  parts.acrossIn = bIn;
  // E360: a brown rail, three drops and a tee. The drops are the rail's brown: no colour prints. The third is grey by
  // hand, and split by a tee on to a fourth lamp: grey prints once, on the leg its number's on.
  const cRail = rail(L!.id, 84, 50, 56);
  const cN = rail(N!.id, 84, 84, 56);
  const cLamps = [90, 104, 118].map((x) => add("lamp", x, 66, { label: "DROP" }));
  const cDrops = cLamps.map((l) => w([cRail, String(l.pos[0] - 84)], [l, "+V"]));
  for (const l of cLamps) w([l, "-V"], [cN, String(l.pos[0] - 84)]);
  setWireColour(p, page.id, [cDrops[2]!.id], "Gy");
  const cr = routeOf(page, cDrops[2]!);
  const cTee = splitSegment(p, page.id, cDrops[2]!.id, [cr[0]![0], cr[0]![1] + 6]);
  const cFour = add("lamp", 132, 66, { label: "TEE" });
  w([cTee, "j"], [cFour, "+V"]);
  w([cFour, "-V"], [cN, "48"]);
  wires.dropsGrey = cDrops[2]!;
  // E356: two poles' wires side by side, 3 units apart, each its number on the left and its colour, set by hand, on
  // the right. The second's number has no room beside the first's colour: it's stepped down a clear line under it.
  const sQ = add("isolator", 30, 62, { label: "SIDE", params: { poles: 2 } });
  const sL = add("lamp", 30, 82, { label: "LEFT" });
  const sR = add("lamp", 33, 76, { label: "RIGHT" });
  wires.sideA = w([sQ, "2"], [sL, "+V"]);
  wires.sideB = w([sQ, "4"], [sR, "+V"]);
  setWireColour(p, page.id, [wires.sideA.id], "Bn");
  setWireColour(p, page.id, [wires.sideB.id], "Bu");
  sR.labelAt = [10, 0];
  wires.sideRet = w([sR, "-V"], [sL, "-V"]);
  setWireColour(p, page.id, [wires.sideRet.id], "Bu");
  parts.sideQ = sQ;
  // E353: two fans, each to a lamp and back, on a sheet with no boundary. OUT isn't In the panel: its wires are field
  // wires by themselves, dashed, numbered but not printing it. IN is ticked In the panel: solid.
  const fanOut = addPlant(p, "", "Fan, out in the field", ["1", "2"], { prefix: "M" });
  const fanIn = addPlant(p, "", "Fan, in the panel", ["1", "2"], { prefix: "M" });
  setPlantDesign(p, fanIn.id, { inPanel: true });
  for (const [it, x] of [[fanOut, 46], [fanIn, 64]] as const) {
    const v = placePlantView(p, page.id, it.id, [x, 66]);
    const l = add("lamp", x + 2, 56, { label: it === fanOut ? "OUT" : "IN" });
    wires[it === fanOut ? "fanOut" : "fanIn"] = w([v, "1"], [l, "+V"]);
    w([l, "-V"], [v, "2"]);
  }
  plant.fanOut = fanOut;
  plant.fanIn = fanIn;
  // E352: a meter's view with its numbers shown, and its twin with them hidden. A long id (COM1) and short ones (L, N):
  // hidden, none has a box, each id at the edge as it's written when shown. With numbers hidden every terminal has an
  // id (E384: 3 was given N, so a box is never beside a bare id).
  for (const [hidden, x] of [[false, 44], [true, 62]] as const) {
    const m = addPlant(p, "", hidden ? "Meter, numbers hidden" : "Meter, numbers shown", ["1", "2", "3"], { prefix: "P", pins: { "1": { id: "COM1" }, "2": { id: "L" }, "3": { id: "N" } } });
    if (hidden) m.hideNumbers = true;
    placePlantView(p, page.id, m.id, [x, 10]);
    plant[hidden ? "idsHidden" : "idsShown"] = m;
  }
  note(80, 10, [
    "LOCKED BLANK (E354): LOCAL's two legs from the incoming",
    "supply are locked with no number: through Renumber they",
    "stay blank, and FIRST's wire under LOCAL is the column's",
    "first, with no letter. Their rows in the wire list have",
    "no number, and they have no markers.",
    "ACROSS (E358): the far leg to BROWN takes the brown of",
    "LOCAL's L across the link, as Properties says (Auto Bn).",
    "Unlink the ends: it loses it. Link them: it's back.",
    "ONCE (E360): the brown rail's drops print no colour;",
    "the grey one, split by a tee to TEE, prints Gy once.",
    "SIDE (E356): out of its two poles, the right wire's",
    "number is a clear line under the left wire's colour.",
    "OUT, IN (E353): OUT's fan isn't In the panel, so its",
    "wires are dashed, field wires; IN's is, so its are solid.",
    "METERS (E352, E384): numbers hidden, COM1, L and N are at",
    "the edge as when shown, no box: every terminal has an id.",
  ]);
  // ---------------------------------------------------------------- 30. From below; a timer's line (v0.8.x16, step 9)
  // E364: a transformer fed from below, *Primary at: Bottom*: the mains rails under it, its secondary's rails above,
  // no finding. E368: a timer whose label wraps to two lines, its time and code under them; another's dragged apart.
  const below = sheet("From below, a timer's line");
  page = below;
  // The mains rails, on L and N (fed from sheet 1's incomer: a second incomer on them would be two sources on one).
  const lL = rail(L!.id, 6, 62, 50);
  const lN = rail(N!.id, 6, 65, 50);
  // Its secondary's two local rails, named and coloured by hand (no supply of their own: KS-01's supplies are as they were).
  const l24 = add("rail", 6, 14, { params: { name: "L24", colour: "Rd", length: 130 } });
  const l0 = add("rail", 6, 32, { params: { name: "L0", colour: "Bk", length: 130 } });
  const fbT = add("transformer", 40, 44, { label: "FROM BELOW", params: { primary: "bottom" } });
  parts.fromBelow = fbT;
  fbT.device = transformer.id;
  w([fbT, "P1"], [lL, "34"]);
  w([fbT, "P2"], [lN, "37"]);
  w([fbT, "S1"], [l24, "34"]);
  w([fbT, "S2"], [l0, "37"]);
  const lLamp = add("lamp", 70, 23, { label: "LOCAL ON" });
  w([l24, "64"], [lLamp, "+V"]);
  w([lLamp, "-V"], [l0, "64"]);
  const wrapT = add("coil", 96, 23, { label: "POS1 ESTABLISHED", params: { type: "timer", mode: "on", time: "5s", code: "A", labelWidth: 6 } });
  const dragT = add("coil", 122, 23, { label: "ENABLE", params: { type: "timer", mode: "off", time: "2s" } });
  dragT.ratingAt = [10, 2];
  for (const k of [wrapT, dragT]) {
    w([l24, String(k.pos[0] - 6)], [k, "A1"]);
    w([k, "A2"], [l0, String(k.pos[0] - 6)]);
  }
  parts.wrapTimer = wrapT;
  parts.dragTimer = dragT;
  note(80, 44, [
    "FROM BELOW (E364): fed at its lower terminals, Primary",
    "at Bottom: P1, P2 below, S1, S2 above to its local rails,",
    "L24 and L0. No finding (set it to Top: one warning,",
    "looks fed backwards).",
    "TIMERS (E368): POS1 ESTABLISHED wraps to two lines, its",
    "time and code under them. ENABLE's time and code are",
    "dragged to the coil's right; they stay as the label changes.",
  ]);
  // ---------------------------------------------------------------- 31. Contacts of a switch (v0.8.x16, step 12)
  // E363: a three position selector drawn once, its head on its first pole, two poles on it (I and II), its positions
  // table by it; two contacts apart driven by it on sheet 30, each reading its positions; a contactor with its
  // auxiliaries apart, driven by its coil. Each table gives where its contacts are; each contact, its switch.
  const ofSwitch = sheet("Contacts of a switch");
  page = ofSwitch;
  const sw24 = rail(V24!.id, 4, 10, 140);
  const sw0 = rail(V0!.id, 4, 70, 140);
  const sw3 = add("selector", 20, 26, { label: "SOURCE", params: { positions: "3", poles: 2, made: "1;2", pos1: "MAINS", pos0: "OFF", pos2: "GEN" } });
  parts.switch3 = sw3;
  const lMains = add("lamp", 20, 56, { label: "ON MAINS" });
  const lGen = add("lamp", 34, 56, { label: "ON GEN" });
  w([sw24, "16"], [sw3, "13"]);
  w([sw24, "19"], [sw3, "23"]);
  w([sw3, "14"], [lMains, "+V"]);
  w([sw3, "24"], [lGen, "+V"]);
  w([lMains, "-V"], [sw0, "16"]);
  w([lGen, "-V"], [sw0, "34"]);
  const kTr = add("coil", 80, 40, { label: "TRANSFER", params: { type: "contactor" } });
  parts.transfer = kTr;
  w([sw24, "76"], [kTr, "A1"]);
  w([kTr, "A2"], [sw0, "76"]);
  const kmNo = add("contact", 100, 30, { params: { contact: "no" } });
  const kmNc = add("contact", 112, 30, { params: { contact: "nc" } });
  for (const c of [kmNo, kmNc]) linkContact(p, c.id, kTr.id);
  const lOn = add("lamp", 100, 56, { label: "TRANSFERRED" });
  const lOff = add("lamp", 112, 56, { label: "NOT TRANSFERRED" });
  w([sw24, "96"], [kmNo, "13"]);
  w([sw24, "108"], [kmNc, "21"]);
  w([kmNo, "14"], [lOn, "+V"]);
  w([kmNc, "22"], [lOff, "+V"]);
  w([lOn, "-V"], [sw0, "96"]);
  w([lOff, "-V"], [sw0, "108"]);
  // E375: a lamp whose legend reads otherwise than its label: the sheet POS2 SUPPLY AVAILABLE, the door AVAILABLE.
  const lAvail = add("lamp", 56, 56, { label: "POS2 SUPPLY AVAILABLE", params: { legend: "AVAILABLE" } });
  parts.availLamp = lAvail;
  w([sw24, "52"], [lAvail, "+V"]);
  w([lAvail, "-V"], [sw0, "52"]);
  note(6, 74, [
    "SOURCE (E363): drawn once, its head on pole 1; each pole reads",
    "the position that makes it (I, II), the legend under its head",
    "what the codes are. Its table gives its two contacts apart on",
    "sheet 30, /3 and /4, each reading its own. TRANSFER: its",
    "auxiliaries apart, each with its pole and where its coil is.",
  ]);
  // Its two contacts apart, on sheet 30 under its note, unwired (Check says so): /3 made in OFF and GEN (drawn
  // closed), /4 in MAINS.
  addGaItem(p, platesSheet.id, { kind: "device", x: 700, y: 60, w: 22, h: 22, refs: [lAvail.id] });
  page = below;
  const apartOff = add("contact", 112, 66, { params: { contact: "nc" } });
  const apartMains = add("contact", 124, 66, { params: { contact: "no" } });
  linkContact(p, apartOff.id, sw3.id);
  linkContact(p, apartMains.id, sw3.id);
  setContactMade(p, apartOff.id, [0, 2]);
  setContactMade(p, apartMains.id, [1]);
  // E377 (v0.8.x16, step 14): SOURCE on sheet 21's door, a cam switch (its *Style*, v0.9 E151) with a 64 mm square face and its own legend
  // plate, its cut-out 30 mm: a 30 mm knob on its face, MAINS, OFF and GEN on it, and no legend plate made for it.
  setDevices(p, [`el:${sw3.id}`], addProjectDevice(p, { name: "Cam switch 64 mm, own plate", maker: "Maker A", part: "CAM-64", kind: "selector", w: 64, h: 64, d: 80, handleW: 64, handleH: 64, cutout: "30", ownPlate: true, style: "cam" }).id);
  addGaItem(p, platesSheet.id, { kind: "device", x: 770, y: 30, w: 64, h: 64, refs: [sw3.id] });
  // E378: on the backplate, an upright rail at the top, the relay and the timer from Contacts on it, turned, each with
  // its arrow.
  addGaItem(p, doorPlate!.id, { kind: "rail", x: 205, y: 20, w: 35, h: 130, upright: true });
  for (const [k, y] of [[parts.relay!, 30], [parts.timer!, 80]] as const) {
    const c = gaCandidates(p, () => "").find((x) => x.refs[0] === k.id)!;
    placeGaDevice(p, doorPlate!.id, { kind: "device", x: 222.5 - c.w / 2, y, w: c.w, h: c.h, refs: c.refs });
  }
  // The transformer's device says it's screwed to the backplate (no room on this plate clear of its older cases).
  updateProjectDevice(p, transformer.id, { mounting: ["backplate"] });
  // v0.9 E3: the 2P 20 A isolator's device ticks both a DIN rail and the backplate. Q1-5 on X0's rail is on the rail,
  // DOOR ISOLATOR's body (Q10-16) off any rail is screwed down; Check says nothing of either, and the pack lists Q10-16
  // under *Screwed to the plate*, Q1-5 under its rail.
  updateProjectDevice(p, q1.device!, { mounting: ["din", "backplate"] });
  // v0.9 E4: the panel 250 mm deep, and its right side, a view of it on sheet 12 beside the door's. On
  // it, IN's fan (sheet 29), its device ticked *Side*, 80 mm deep; behind it, at the plate's right edge, MAINS (Q14-6),
  // given a deep body, 120 mm: they meet inside the enclosure, and Check says so, naming both. Moved up clear, nothing.
  setDevices(p, [`el:${qm.id}`], addProjectDevice(p, { maker: "Maker A", name: "Isolator 2P 63 A, deep body", part: "ISO-63D", kind: "isolator", w: 36, h: 90, d: 120, style: "modular" }).id); // modular (v0.9 E158): one toggle across its poles
  const fanDev = addProjectDevice(p, { maker: "Maker A", name: "Filter fan 120 mm", part: "FAN-120", kind: "plant", w: 120, h: 120, d: 80, mounting: ["side"], model3d: "fan" }); // drawn as one in 3D (v0.9 E195)
  setDevices(p, [`plant:${plant.fanIn!.id}`], fanDev.id);
  const rightSide = surface("side-right");
  addGaItem(p, rightSide.id, { kind: "device", x: 60, y: 230, w: 120, h: 120, refs: [], module: plant.fanIn!.id });
  placeView(p, doorSheet.id, rightSide.id, [165, 0]);
  // v0.9 E5, E6, E157: on the door, the energy meter (P18-33, sheet 18, marked one), its front 96 × 96 drawn with its
  // display and its buttons, its cut-out 92 × 92 in the pack and from inside, the lip resting on the door; the fan's cut-out 112 × 112 in its 120 face; DOOR ISOLATOR's handle with its
  // device's cut-out, 22.5 round. Take the handle's off (its device's *Cut-out* emptied): Check warns, naming it, and
  // the pack marks *cut-out not set* at its centre.
  const meterDev = addProjectDevice(p, { maker: "Maker A", name: "Energy meter, panel mounted 96 × 96", part: "EM-96", kind: "plant", w: 96, h: 96, d: 60, cutout: "92 x 92", mounting: ["door"] });
  setDevices(p, [`plant:${mtr.id}`], meterDev.id);
  setPlantDesign(p, mtr.id, { mark: "meter" });
  addGaItem(p, doorFront.id, { kind: "device", x: 272, y: 77, w: 96, h: 96, refs: [], module: mtr.id });
  updateProjectDevice(p, fanDev.id, { cutout: "112x112" });
  updateProjectDevice(p, q1.device!, { cutout: "22.5" });
  // v0.9 E7: DOOR ISOLATOR's handle a lever, 80 mm from its shaft: 0 OFF at the top, I ON at its left, the lever down when
  // it's off and to the right when it's on (v0.9 E189). Two lamps are in its swing: Check's warning, naming them.
  updateProjectDevice(p, q1.device!, { handle: "lever", leverLength: 80 });
  // v0.9 E9: three rules of thumb on the backplate, each an info line. Q14-6 on rail 3 is 22.5 mm from the trunking above
  // it (less than 25); rails 2 and 3 have less than 20% spare; the network switch's device keeps 100 mm clear below it,
  // and the trunking across runs through that room.
  updateProjectDevice(p, p.devices!.find((d) => d.name === "Network switch, unmanaged")!.id, { clearBelow: 100 });
  // ---------------------------------------------------------------- 32. Cut list (v0.8.x16, step 16)
  // E382: the cut list placed on a sheet of its own, kept up as the layouts change.
  const cutSheet = sheet("Cut list");
  page = cutSheet;
  parts.cutList = add("cutlist", 10, 14);
  // Beside it, as it's as tall as what's to cut.
  note(66, 14, ["CUT LIST (E382): every rail, trunking and earth bar on the layouts by section and length, numbered as the layouts number them on screen. The two 150 mm rails inside the door (sheet 22) are one row, 2 of them. Trunking by its width and its depth (E934): the runs under PAN1 60 deep, the rest with none set."]);
  // ---------------------------------------------------------------- 33. Analogue checks (v0.8.x16, step 18)
  // E340, E341: a second universal module, its device taking only driven signals on its inputs (no 4–20 mA on IO4),
  // 0–10 V out, and not powering a loop. Each case on one channel; the points allocated first, then the device's
  // capabilities set, so those it doesn't take stay on and Check says so.
  const ana = sheet("Analogue checks");
  page = ana;
  const uio2 = addModule(p, ctrl.id, { type: "uio", channels: 8, pattern: uioPattern });
  plant.uio2 = uio2;
  const chIn = (ch: string) => (uio2.points ?? []).find((q) => q.name === ch)!.pins;
  for (const ch of ["IO1", "IO2", "IO3", "IO4", "IO5"]) updatePoint(p, uio2.id, ch, { form: "analogue-in", roles: { [chIn(ch)[0]!]: "signal", [chIn(ch)[1]!]: "return" } });
  updatePoint(p, uio2.id, "IO6", { form: "analogue-out", roles: { [chIn("IO6")[0]!]: "signal", [chIn("IO6")[1]!]: "return" } });
  const uio2V = placePlantView(p, ana.id, uio2.id, [12, 22], 8);
  parts.uio2 = uio2V;
  const a24r = rail(V24!.id, 4, 38, 96);
  const a0r = rail(V0!.id, 4, 40, 96);
  const onRail = (r: Element, at: Element, pin: string) => w([r, String(Math.round(terminalPoint(at, pin)![0] - r.pos[0]))], [at, pin]);
  const sensorAt = (desc: string, pins: string[], pt: IoPoint[], x: number) => {
    const it = addPlant(p, "", desc, pins, { prefix: "B", points: pt });
    return { it, v: placePlantView(p, ana.id, it.id, [x, 52]) };
  };
  // A 3-wire sensor is a plant with its power point (v0.9 E61: an analogue point has no Supply of its own), G0 its 0 V
  // and its signal's return alike.
  const wire3 = (signal: string): IoPoint[] => [
    { name: "Power", form: "supply-in", pins: ["G", "G0"], roles: { G: "+v", G0: "0v" } },
    { name: "Value", form: "analogue-out", pins: ["S", "G0"], roles: { S: "signal", G0: "return" }, signal },
  ];
  // IO1: a 3-wire active 0–10 V sensor, its power (G) wired to nothing: warned.
  const aOff = sensorAt("Active sensor, unpowered", ["G", "G0", "S"], wire3("Voltage"), 8);
  // IO2: the same, its power on the 24V rail: quiet.
  const aOn = sensorAt("Active sensor, powered", ["G", "G0", "S"], wire3("Voltage"), 24);
  // IO3: a 2-wire 4–20 mA loop-powered transmitter, + to nothing, on an input that doesn't power the loop: warned. Its +
  // has no role (v0.9 E61: the Supply role went; R10, nothing guessed in its place).
  const loopT = sensorAt("Loop transmitter", ["+", "-"], [{ name: "Value", form: "analogue-out", pins: ["-", "+"], roles: { "-": "signal" }, signal: "Current" }], 40);
  // IO4: a 4–20 mA transmitter on IO4, set apart to take 0–10 V only: Check says IO4 doesn't take it (E340).
  const mA = sensorAt("Pressure transmitter", ["G", "G0", "S"], wire3("Current"), 54);
  // IO5: a PT1000 on an input that reads only driven signals: warned (E341, kind against channel).
  const pt1000 = sensorAt("PT1000 sensor", ["1", "2"], [{ name: "Value", form: "analogue-out", pins: ["1", "2"], roles: { "1": "signal", "2": "return" }, signal: "Resistance" }], 70);
  // IO6: an analogue output to a valve, the valve's Return (G0) wired to nothing: warned (its reference).
  const valve = addPlant(p, "", "Valve actuator", ["G", "G0", "Y"], {
    prefix: "M",
    points: [
      { name: "Power", form: "supply-in", pins: ["G", "G0"], roles: { G: "line", G0: "neutral" } },
      { name: "Control", form: "analogue-in", pins: ["Y", "G0"], roles: { Y: "signal", G0: "return" }, signal: "Voltage" },
    ],
  });
  const valveV = placePlantView(p, ana.id, valve.id, [84, 52]);
  for (const [it, ch] of [[aOff.it, "IO1"], [aOn.it, "IO2"], [loopT.it, "IO3"], [mA.it, "IO4"], [pt1000.it, "IO5"]] as const) allocate(p, it.id, "Value", { module: uio2.id, point: ch });
  allocate(p, valve.id, "Control", { module: uio2.id, point: "IO6" });
  for (const [it, sens] of [[aOff.it, "active-v"], [aOn.it, "active-v"], [loopT.it, "loop"], [pt1000.it, "passive"]] as const) updateDesignPoint(p, it.id, "Value", { sensor: sens });
  // The wiring: each signal to its channel; the active sensors' returns on 0V, the powered one's G on 24V; the
  // PT1000 across its channel; the pressure transmitter powered; the valve powered, its G0 left off.
  w([aOff.v, "S"], [uio2V, chIn("IO1")[0]!]);
  onRail(a0r, aOff.v, "G0");
  w([aOn.v, "S"], [uio2V, chIn("IO2")[0]!]);
  onRail(a0r, aOn.v, "G0");
  onRail(a24r, aOn.v, "G");
  w([loopT.v, "-"], [uio2V, chIn("IO3")[0]!]);
  w([mA.v, "S"], [uio2V, chIn("IO4")[0]!]);
  onRail(a0r, mA.v, "G0");
  onRail(a24r, mA.v, "G");
  w([pt1000.v, "1"], [uio2V, chIn("IO5")[0]!]);
  w([pt1000.v, "2"], [uio2V, chIn("IO5")[1]!]);
  w([valveV, "Y"], [uio2V, chIn("IO6")[0]!]);
  onRail(a24r, valveV, "G");
  // The module's commons for IO1 to IO4 on 0V; IO5's is the PT1000's, IO6's left off for the valve's case.
  for (const c of new Set(["IO1", "IO2", "IO3", "IO4"].map((ch) => chIn(ch)[1]!))) onRail(a0r, uio2V, c);
  // Its device: voltages and currents in, no loop power, voltages out, no digital output; IO4 voltages only (E797).
  const limited = addProjectDevice(p, { name: "Universal IO 8, driven inputs only", maker: "Maker A", part: "UIO-8D", kind: "module", w: 70, h: 90, d: 60 });
  setDevices(p, [`plant:${uio2.id}`], limited.id);
  const caps = { di: true, do: false, ai: ["Voltage", "Current"], ao: ["Voltage"], loop: false };
  updateProjectDevice(p, limited.id, { channelCaps: { all: caps, by: { IO4: { ...caps, ai: ["Voltage"] } } } });
  note(10, 70, [
    "ANALOGUE CHECKS (E340, E341, v0.9 E61): this module's device takes voltages and currents in (IO4 voltages only), doesn't power a loop, gives voltages out. A sensor's power is its plant's power point. Check warns: IO1's active sensor's power isn't wired; IO3's loop transmitter has nothing powering its loop; IO4 doesn't read a current; IO5's PT1000 isn't excited; IO6's valve's G0 doesn't reach the module's common. IO2 is right and quiet. Nudge the module up and back: its wires keep off its channels' names, and are as they were (v0.9 E250).",
  ]);
  // ---------------------------------------------------------------- 34. Controller outputs (v0.8.x16, step 19)
  // E338: a DO-4 generated as relay outputs of 2 A each; E339: a power supply module's 24 V out of 0.2 A. Each with
  // what it switches or feeds: one quiet, the rest over a limit or the wrong kind.
  const outs = sheet("Controller outputs");
  page = outs;
  const doMod = addModule(p, ctrl.id, { type: "do", channels: 4, pattern: { ids: "C NO", group: "DO#", form: "contact", roles: { C: "common", NO: "no" }, outType: "relay", maxA: 2 } });
  plant.doMod = doMod;
  const psuOut = addModule(p, ctrl.id, { type: "psu", pattern: { channels: 0, ids: "24V 0V", group: "24V out", form: "supply-out", roles: { "24V": "+v", "0V": "0v" }, maxA: 0.2 } });
  plant.psuOut = psuOut;
  const doV = placePlantView(p, outs.id, doMod.id, [10, 18], 4);
  const psuV = placePlantView(p, outs.id, psuOut.id, [86, 18]);
  parts.doMod = doV;
  parts.psuOut = psuV;
  const doPins = (ch: string) => (doMod.points ?? []).find((q) => q.name === ch)!.pins;
  const oL = rail(L!.id, 4, 34, 74);
  const oN = rail(N!.id, 4, 36, 74);
  const o24 = rail(V24!.id, 4, 38, 74);
  const o0 = rail(V0!.id, 4, 40, 74);
  const tap = (r: Element, at: Element, pin: string) => w([r, String(Math.round(terminalPoint(at, pin)![0] - r.pos[0]))], [at, pin]);
  // DO1: an interposing relay's coil on 24 V AC, 0.05 A: quiet.
  const ik = add("coil", 13, 60, { label: "INTERPOSING" });
  tap(o24, doV, doPins("DO1")[0]!);
  w([doV, doPins("DO1")[1]!], [ik, "A1"]);
  tap(o0, ik, "A2");
  // Its contact switches a heater like DO2's, on 230 V: the right way round.
  const ikc = add("contact", 20, 46, { params: { contact: "no" } });
  linkContact(p, ikc.id, ik.id);
  tap(oL, ikc, "13");
  const heater1 = addPlant(p, "", "Panel heater, through a relay", ["L", "N"], { prefix: "E", points: [{ name: "Power", form: "supply-in", pins: ["L", "N"], roles: { L: "line", N: "neutral" } }], power: "panel", powerPoints: ["Power"] });
  const heater1V = placePlantView(p, outs.id, heater1.id, [24, 54]);
  w([ikc, "14"], [heater1V, "L"]);
  tap(oN, heater1V, "N");
  setDevices(p, [`el:${ik.id}`], addProjectDevice(p, { name: "Relay 24 V AC, interposing", maker: "Maker A", part: "IR-24", kind: "relay", w: 6.2, h: 90, d: 70, va: 1.2 }).id);
  // DO2: a 690 W heater straight on the output, 3 A on 230 V: over its 2 A (CK-107).
  const heater2 = addPlant(p, "", "Panel heater", ["L", "N"], { prefix: "E", points: [{ name: "Power", form: "supply-in", pins: ["L", "N"], roles: { L: "line", N: "neutral" } }], power: "panel", powerPoints: ["Power"] });
  const heaterV = placePlantView(p, outs.id, heater2.id, [40, 54]);
  setDevices(p, [`plant:${heater1.id}`, `plant:${heater2.id}`], addProjectDevice(p, { name: "Panel heater 690 W", maker: "Maker A", part: "PH-690", kind: "plant", w: 60, h: 120, d: 60, va: 690 }).id);
  tap(oL, doV, doPins("DO2")[0]!);
  w([doV, doPins("DO2")[1]!], [heaterV, "L"]);
  tap(oN, heaterV, "N");
  // DO3: set apart as a transistor output, lighting a 24 V AC lamp: AC on a transistor (CK-108).
  updateChannel(p, doMod.id, "DO3", { outType: "transistor" });
  const acLamp = add("lamp", 62, 52, { label: "AC LAMP" });
  tap(o24, doV, doPins("DO3")[0]!);
  w([doV, doPins("DO3")[1]!], [acLamp, "+V"]);
  tap(o0, acLamp, "-V");
  // The power supply module's 24 V out (E339): four transmitters of 0.06 A each on it, 0.24 A, over its 0.2 A (CK-109).
  setDevices(p, [`plant:${psuOut.id}`], addProjectDevice(p, { name: "Power supply module 24 V DC", maker: "Maker A", part: "PSM-24", kind: "module", w: 35, h: 90, d: 60, gives: { v: 24, ac: false } }).id);
  const txDev = addProjectDevice(p, { name: "Transmitter 24 V DC", maker: "Maker A", part: "TX-24", kind: "plant", w: 40, h: 60, d: 40, va: 1.44, takes: { v: 24, kind: "dc" } });
  for (let i = 0; i < 4; i++) {
    const tx = addPlant(p, "", `Transmitter ${i + 1}`, ["+", "-"], { prefix: "B", points: [{ name: "Power", form: "supply-in", pins: ["+", "-"], roles: { "+": "+v", "-": "0v" } }] });
    setDevices(p, [`plant:${tx.id}`], txDev.id);
    const v = placePlantView(p, outs.id, tx.id, [84 + i * 14, 50]);
    w([psuV, "1"], [v, "+"]);
    w([psuV, "2"], [v, "-"]);
  }
  note(10, 70, [
    "CONTROLLER OUTPUTS (E338, E339): the DO-4 is Relay, 2 A a channel (from Generate). DO1's interposing relay is quiet, its contact switching a heater; DO2 switches a 690 W heater straight, 3 A: warned, switch it through a relay. DO3 is set apart as Transistor and lights a 24 V AC lamp: warned, DC only. The power supply module's 24 V out is 0.2 A; its four transmitters take 0.24 A: warned. Simulate shows each over its limit when on.",
  ]);
  // ---------------------------------------------------------------- 35. Screens (v0.8.x16, step 20)
  // E342: three NTC sensors on a UIO-4, each core out through X12 at the boundary. The first unscreened (warned); the
  // second screened, its drain on an earth terminal in X12 (quiet); the third screened, its drain straight onto an
  // earth rail in the field (warned), as sheet 3's temperature sensor's is. The fourth's cable is drawn and not ticked
  // *Screened*, so it's only said (v0.9 E929), and a volt-free switch is in its way, which mixes nothing.
  const scrSheet = sheet("Screens");
  page = scrSheet;
  setBoundary(p, page.id, 44);
  const uio3 = addModule(p, ctrl.id, { type: "uio", channels: 4, pattern: uioPattern });
  plant.uio3 = uio3;
  const u3 = (ch: string) => (uio3.points ?? []).find((q) => q.name === ch)!.pins;
  for (const ch of ["IO1", "IO2", "IO3", "IO4"]) updatePoint(p, uio3.id, ch, { form: "analogue-in", roles: { [u3(ch)[0]!]: "signal", [u3(ch)[1]!]: "return" } });
  const u3V = placePlantView(p, scrSheet.id, uio3.id, [10, 16], 4);
  parts.uio3 = u3V;
  const scrRail = rail(EARTH_DIST, 60, 76, 60);
  const cases: [string, string, number][] = [
    ["Temperature sensor, unscreened", "IO1", 20],
    ["Temperature sensor, screened to the strip", "IO2", 50],
    ["Temperature sensor, screened to earth", "IO3", 80],
    ["Temperature sensor, in a cable with no screen", "IO4", 120],
  ];
  // Opened to test the input without its sensor.
  const testSwitch = addPlant(p, "", "Test switch", ["1", "2"], { prefix: "S", points: [{ name: "State", form: "contact", pins: ["1", "2"], roles: { "1": "common", "2": "no" } }] });
  setPlantDesign(p, testSwitch.id, { inPanel: true });
  testSwitch.points![0]!.goesTo = "panel";
  const testView = placePlantView(p, scrSheet.id, testSwitch.id, [104, 15]);
  testView.params.side = "bottom";
  const scrs: Element[] = [];
  for (const [desc, ch, x] of cases) {
    const it = addPlant(p, "", desc, ["1", "2"], { prefix: "B", points: [{ name: "Value", form: "analogue-out", pins: ["1", "2"], roles: { "1": "signal", "2": "return" }, signal: "Resistance" }] });
    const v = placePlantView(p, scrSheet.id, it.id, [x, 58]);
    allocate(p, it.id, "Value", { module: uio3.id, point: ch });
    const xs = ["1", "2"].map((pin) => terminalPoint(v, pin)![0]);
    const ts = xs.map((tx) => add("terminal", tx, 44, { params: { strip: "X12" } }));
    // The panel's side, *Signals*' pink (v0.9 E921).
    if (ch === "IO4") (w([u3V, u3(ch)[0]!], [testView, "1"]), w([testView, "2"], [ts[0]!, "1"]));
    else w([u3V, u3(ch)[0]!], [ts[0]!, "1"]);
    w([u3V, u3(ch)[1]!], [ts[1]!, "1"]);
    w([ts[0]!, "2"], [v, "1"]);
    w([ts[1]!, "2"], [v, "2"]);
    if (ch === "IO4") add("screen", xs[0]!, 50, { params: { span: xs[1]! - xs[0]!, cable: "0.75 mm²" } });
    else if (ch !== "IO1") scrs.push(add("screen", xs[0]!, 50, { params: { screened: true, span: xs[1]! - xs[0]!, cable: "2C 0.75 mm² SCREENED" } }));
  }
  // The second's drain on a terminal in X12 beside its cores (plain: it carries the screen to the panel's side); the third's on the earth rail below.
  const scrTerm = add("terminal", terminalPoint(scrs[0]!, "E")![0] + 2, 44, { params: { strip: "X12" } });
  w([scrs[0]!, "E"], [scrTerm, "2"]);
  w([scrs[1]!, "E"], [scrRail, String(Math.round(terminalPoint(scrs[1]!, "E")![0] + 2 - scrRail.pos[0]))]);
  parts.screenToStrip = scrs[0]!;
  parts.screenToEarth = scrs[1]!;
  note(10, 80, [
    "SCREENS (E342): four NTC sensors through X12. The first, no screen: warned. The second's drains to a terminal in X12: quiet. The third's, to the earth rail: warned, as sheet 3's is. The fourth's cable has none: info, and its test switch mixes nothing (E929).",
  ]);
  // ---------------------------------------------------------------- 36, 37. Pan assembly (v0.9 E153)
  // A board's chassis: its incomer switches the three phase supply's L1 to N onto PAN_L1 to PAN_N, its neutral too (v0.9
  // E161), numbered by terminal (E162: each neutral has its own hole in the bar), and each breaker on its ways (sheet 38) is wired from those; each circuit's neutral and earth come straight off their rails to its
  // boundary terminals, with no bar drawn: its way says which hole they go in.
  const panSheet = sheet("Pan assembly");
  const PAN = [P1!, P2!, P3!, PN!].map((d) => addSwitchedLine(p, d.id, { name: `PAN_${d.name}` }));
  updateDistribution(p, PAN[3]!.id, { numberByTerminal: true });
  const panIn = [P1!, P2!, P3!, PN!].map((d, i) => rail(d.id, 12, 10 + 2 * i, 22));
  const panMain = add("isolator", 19, 25, { label: "BOARD SWITCH", params: { poles: 4 } });
  const panOut = PAN.map((d, i) => rail(d.id, 12, 34 + 2 * i, 22));
  panIn.forEach((r, i) => w([r, String(7 + 3 * i)], [panMain, String(2 * i + 1)]));
  panOut.forEach((r, i) => w([panMain, String(2 * i + 2)], [r, String(7 + 3 * i)]));
  parts.panMain = panMain;
  /** The pan's four conductors across a sheet, and a wire down from one of them, to a part's terminal. */
  const panRails = (x: number, length: number) => PAN.map((d, i) => rail(d.id, x, 10 + 2 * i, length));
  const down = (r: Element, el: Element, t: string) => w([r, String(Math.round(terminalPoint(el, t)![0] - r.pos[0]))], [el, t]);
  const way = (rails: Element[], x: number, label: string, line: number, poles: number) => {
    const el = add("isolator", x, 25, { label, params: { poles, function: "breaker" } });
    for (let i = 0; i < poles; i++) down(rails[line + i]!, el, String(2 * i + 1));
    return el;
  };
  /** A circuit out to the field: its terminals on strip X13 at the boundary, its lines from its breaker, its neutral and earth off their rails. */
  const FIELD = 50;
  const boundaryTerminal = (x: number) => add("terminal", x, FIELD, { params: { strip: "X13" } });
  const offRails = (rails: Element[], xN: number, xE: number) => {
    const n = boundaryTerminal(xN);
    down(rails[3]!, n, "1");
    const e = boundaryTerminal(xE);
    down(rail(EARTH_DIST, xE - 2, 20, 6), e, "1");
    return { n, e };
  };
  /** A field plant fed whole: its lines, and its neutral where it has one, as its Power, its earth apart. */
  const fieldPlant = (desc: string, lines: string[], neutral: boolean, x: number) => {
    const fed = [...lines, ...(neutral ? ["N"] : [])];
    const it = addPlant(p, "", desc, [...fed, "PE"], { prefix: "M", points: [{ name: "Power", form: "supply-in", pins: fed, roles: Object.fromEntries(fed.map((k) => [k, k === "N" ? ("neutral" as const) : ("line" as const)])) }], power: "panel", powerPoints: ["Power"] });
    return placePlantView(p, page.id, it.id, [x, 62]);
  };
  const singlePhase = (rails: Element[], from: Element, x: number, desc: string) => {
    const v = fieldPlant(desc, ["L"], true, x + 2);
    const l = boundaryTerminal(x);
    w([from, "2"], [l, "1"]);
    const { n, e } = offRails(rails, x + 8, x + 16);
    for (const [from, pin] of [[l, "L"], [n, "N"], [e, "PE"]] as const) w([from, "2"], [v, pin]);
    return { n, e };
  };
  const threePhase = (rails: Element[], from: Element, x: number, desc: string, neutral: boolean) => {
    const v = fieldPlant(desc, ["L1", "L2", "L3"], neutral, x);
    ["L1", "L2", "L3"].forEach((pin, i) => {
      const at = boundaryTerminal(x + 3 * i);
      w([from, String(2 * i + 2)], [at, "1"]);
      w([at, "2"], [v, pin]);
    });
    if (neutral) {
      const n = boundaryTerminal(x + 14);
      down(rails[3]!, n, "1");
      w([n, "2"], [v, "N"]);
    }
    const e = boundaryTerminal(x + 22);
    down(rail(EARTH_DIST, x + 20, 20, 6), e, "1");
    w([e, "2"], [v, "PE"]);
  };
  setBoundary(p, page.id, FIELD);
  const r36 = panRails(48, 84);
  const way1 = way(r36, 52, "LIGHTS", 0, 1);
  const way1b = way(r36, 74, "SOCKET", 1, 1);
  const way2 = way(r36, 106, "FAN", 0, 3);
  const panLamp = add("lamp", 52, 36, { label: "PANEL LIGHT" });
  w([way1, "2"], [panLamp, "+V"]);
  w([panLamp, "-V"], [rail(PAN[3]!.id, 48, 44, 10), "4"]);
  const sock1 = singlePhase(r36, way1b, 74, "Field sockets");
  threePhase(r36, way2, 106, "Board fan", true);
  add("text", 8, 72, { params: { width: 70 }, label: [
    "WHAT TO CHECK",
    "PAN ASSEMBLY (E153): the board switch switches L1 to N onto PAN_L1 to PAN_N (Supplies has each switched from its own, the neutral too, E161), and every breaker on its ways is wired from that, here and on sheet 37: nothing is joined that isn't drawn. In Simulate, open the switch: both sheets go dead. PAN_N is ticked Number by terminal (E162): its wire to 36-42 is 36-42, not 19. Show pan ways (Project details, on to start, E186) puts 1L1, 1L2 and 2TP beside the breakers, and PAN1 at the ends of the pan's rails, read from the board switch's Pan incomer (E396). Supplies says PAN_L1 is PAN1's busbar, switched on by the board switch; in Simulate the switch's row says what it feeds.",
  ].join("\n") });
  const panSheet2 = sheet("Pan assembly, continued");
  setBoundary(p, page.id, FIELD);
  const r37 = panRails(14, 84);
  const way1c = way(r37, 18, "SOCKET 2", 2, 1);
  const way5 = way(r37, 70, "PUMP", 0, 3);
  const sock2 = singlePhase(r37, way1c, 18, "Field sockets, outside");
  threePhase(r37, way5, 70, "Board pump", false);
  // v0.9 E220: a breaker drawn on PAN_L1 and put on the pan's 3L2, as a build before it let one be.
  const wrongLine = way(r37, 48, "WRONG LINE", 0, 1);
  const wrongLamp = add("lamp", 48, 36, { label: "BOARD LIGHT" });
  w([wrongLine, "2"], [wrongLamp, "+V"]);
  w([wrongLamp, "-V"], [rail(PAN[3]!.id, 44, 44, 10), "4"]);
  // v0.9 E277: a breaker drawn off the supply's own L1, not the pan's, and given a way all the same (its supply changed since).
  const offPan = add("isolator", 112, 25, { label: "OFF SUPPLY", params: { poles: 1, function: "breaker" } });
  down(rail(P1!.id, 108, 10, 10), offPan, "1");
  // Wider than it was, so its lines stay inside the frame round the sheet's drawing (v0.9 E277's lines added).
  add("text", 8, 78, { params: { width: 100 }, label: [
    "WHAT TO CHECK",
    "The same pan on a second sheet (E153): SOCKET 2 is 1L3, PUMP is 5TP. Pick a breaker: Properties says its way, its Pan way (E277), set here in Draft, and the bar and hole its neutral and earth go in (1L3: left bar, hole 3). Give it another way and Panel follows, its holes too; it offers only free ways on the lines it's wired from. WRONG LINE (E220) is drawn on L1 and is given 3L2: Check says so. OFF SUPPLY (E277) is drawn off L1 itself, not PAN_L1, and is given 4L1: Check says it isn't wired straight to the pan's lines.",
  ].join("\n") });
  Object.assign(parts, { panLights: way1, panHeater: way1b, panFanWay: way2, panPumpWay: way5, panLamp, panSocket2: way1c, wrongLine, offPan, panN1: sock1.n, panE1: sock1.e, panN2: sock2.n, panE2: sock2.e });
  const boardSheet = addLayoutSheet(p, "Board");
  parts.apartOff = apartOff;
  parts.apartMains = apartMains;
  renumber(p);
  refreshConductors(p);
  // The door switch reaches DI1 through a selector, and DI1's common has nothing on it: confirmed by hand (E57).
  confirmWiring(p, sw.id, "Open");
  // v0.9 E397: X5 on sheet 13, on a rail of its own: its blocks laid from Draft's numbers, a feed-through each but its
  // two double-level blocks; its first three grey and its next two and its double levels blue, the blocks' own colours;
  // brackets and plates put in by themselves. v0.9 E398: a jumper over its first three, made on the strip.
  {
    addGaItem(p, doorPlate!.id, { kind: "rail", x: 120, y: 390, w: 100, h: 35 });
    // Push-in, set on it: a strip with nothing set is screw (v0.9 E918).
    setStripSettings(p, "X5", { connection: "push" });
    const rail = layStripAt(p, doorPlate!.id, "X5", 130, 407.5, [1, 1, 1, 1, 1, 2, 2, 1, 1]);
    const rs = rail.strips!.find((q) => q.strip === "X5")!;
    const blocks = rs.pieces.filter((q) => q.kind === "block");
    blocks.forEach((b, i) => {
      if (i < 3) b.colour = "Gy";
      else if (i < 7) b.colour = "Bu";
      // Its earths screw blocks in a push-in strip, as their device had them at 0.9.128 (v0.9 E74's case).
      else b.connection = "screw";
    });
    // v0.9 E449: an earth block has no marker unless given one: X5's last earth given one, its first left without.
    blocks.at(-1)!.marker = true;
    addStripJumper(p, doorPlate!.id, rail.id, "X5", blocks.slice(0, 3).map((b) => b.id), 0);
  }
  // Network equipment (v0.8 E324) on the backplate, by its devices, on a rail of its own at the top left, beside the
  // isolator's body (clear of the cases on the plate's lower half): the switch, the gateway and the patch point, so
  // they're on the bill of materials.
  {
    addGaItem(p, doorPlate!.id, { kind: "rail", x: 12, y: 47.5, w: 96, h: 35 });
    let ex = 13;
    for (const it of [plant.netSwitch!, plant.mbusGateway!, plant.patchPoint!]) {
      const c = gaCandidates(p, () => "").find((x) => x.label.startsWith(`${it.tag} `) || x.label === it.tag)!;
      addGaItem(p, doorPlate!.id, { kind: "device", x: ex, y: 65 - c.h / 2, w: c.w, h: c.h, refs: [], module: it.id });
      ex += c.w;
    }
  }
  // Its devices say what their parts are drawn with (v0.8 E291).
  fillDevicesFromParts(p);
  // TIMED B's device leaves its maker's code empty (E291): the part's own stands. Filled from its part, it's cleared.
  delete p.devices!.find((d) => d.part === "TMR-INT")!.code;
  // The panel at its size (v0.9 E85): 900 × 1040, the cases so far at its top right as they were set out on 400 × 500,
  // so what's by the right side and the hinge of the door's inside stays by them; the label plates below, on the door.
  setPanelSize(p, { w: 900, h: 1040 });
  for (const it of [...doorFront.gaItems!, ...doorPlate!.gaItems!]) it.x += 500;
  for (const it of platesSheet.gaItems!) it.y += 500;
  doorFront.gaItems!.push(...platesSheet.gaItems!);
  p.pages = p.pages.filter((x) => x !== platesSheet);
  // Its surfaces at 1:7.5 but the top and the bottom, each view of one that was at its scale going with it: a surface's
  // labels follow its first view's scale (v0.9 E534), so its views say what it's drawn at.
  for (const s of p.pages) {
    if (!s.surface || s.ga!.view === "bottom" || s.ga!.view === "top") continue;
    for (const v of p.pages.flatMap((x) => x.gaItems ?? [])) if (v.surface === s.id && v.zoom && Math.abs(v.zoom - 1 / s.ga!.scale) < 1e-9) v.zoom = 1 / 7.5;
    s.ga!.scale = 7.5;
  }
  const platesDetail = addGaItem(p, doorFront.id, { kind: "detail", x: 5, y: 505, w: 890, h: 530, text: "LABEL PLATES" });
  addGaItem(p, platesLayout.id, { kind: "frame", detail: platesDetail.id, x: 0, y: 0, w: 1, h: 1, zoom: 0.2 });
  // v0.9 E150: the bottom, a gland plate: three glands through it, each a device with a cut-out, and a supply standing on
  // it, inside, with none. Seen from below, its front edge at its head; a view of it on sheet 22.
  const glands = surface("bottom");
  for (const [x, d] of [[150, 20.5], [230, 20.5], [320, 25.5]] as const)
    addGaItem(p, glands.id, { kind: "device", x: x - 20, y: 105, w: 40, h: 40, refs: [], text: d > 21 ? "M25 gland" : "M20 gland", cutout: String(d) });
  addGaItem(p, glands.id, { kind: "device", x: 520, y: 60, w: 220, h: 130, refs: [], text: "Standing UPS" });
  updateGaItem(p, insideSheet.id, placeView(p, insideSheet.id, glands.id, [160, 0]).id, { zoom: 0.1 });
  syncPanel(p);
  // v0.9 E90, E150: the backplate split down at 500 mm, its cases all on the right half (C2), where they are in the
  // enclosure; an internal wall between the two, its left face with a rail, trunking and a grommet through it, a view of
  // it on sheet 24.
  splitPlate(p, doorPlate!.id, "down", 500);
  addWall(p, panelPlates(p).map((x) => x.id) as [string, string]);
  const wallFace = p.pages.find((x) => x.ga?.wall?.face === "left")!;
  addGaItem(p, wallFace.id, { kind: "rail", x: 25, y: 120, w: 200, h: 35 });
  addGaItem(p, wallFace.id, { kind: "trunking", x: 25, y: 240, w: 200, h: 40 });
  addGaItem(p, wallFace.id, { kind: "device", x: 100, y: 340, w: 50, h: 50, refs: [], text: "Grommet", cutout: "40" });
  // v0.9 E279: an oval cut-out through it, edged with a grommet strip, for wires from C1 to C2: in 3D, in the build pack
  // by its end centres, and its strip on the build inventory by the length round it.
  addGaItem(p, wallFace.id, { kind: "device", x: 50, y: 450, w: 140, h: 60, refs: [], text: "Cable pass", cutout: "120 x 40 oval" });
  // v0.9 E194: the service socket (sheet 9) on it, a double one with its RCD by its device.
  addGaItem(p, wallFace.id, { kind: "device", x: 52, y: 620, w: 146, h: 86, refs: [parts.serviceSocket!.id] });
  syncPanel(p);
  // Each surface's view at a scale its sheet holds, now the panel's its full size.
  for (const sh of [doorSheet, plateSheet, insideSheet])
    for (const v of sh.gaItems!) if (v.surface && v.surface !== glands.id) updateGaItem(p, sh.id, v.id, { zoom: 1 / 7.5, ...(v.surface === rightSide.id ? { x: 140 } : {}) });
  updateGaItem(p, plateDetails.id, placeView(p, plateDetails.id, wallFace.id, [185, 41]).id, { zoom: 0.1 });
  addElement(p, plateDetails.id, "text", [124, 29], {
    params: { width: 40 },
    label: [
      "WHAT TO CHECK",
      "An internal wall between the",
      "backplates C1 and C2 (v0.9 E90,",
      "E150), its left face: a rail, trunking",
      "and a grommet through it; a double",
      "socket on it, to look at in 3D (E194).",
      "Panel…: Backplate, the wall hatched;",
      "merge C1 and C2, refused while it's",
      "there.",
    ].join("\n"),
  });
  // v0.9 E88: rail and trunking on the left side, a part clipped to the rail, a view of it under the gland plate's.
  const leftSide = surface("side-left");
  addGaItem(p, leftSide.id, { kind: "trunking", x: 25, y: 60, w: 200, h: 40 });
  addGaItem(p, leftSide.id, { kind: "rail", x: 25, y: 160, w: 200, h: 35 });
  addGaItem(p, leftSide.id, { kind: "device", x: 60, y: 132.5, w: 70, h: 90, refs: [], text: "Heater" });
  updateGaItem(p, insideSheet.id, placeView(p, insideSheet.id, leftSide.id, [165, 74]).id, { zoom: 1 / 15 });
  addElement(p, insideSheet.id, "text", [88, 25], {
    params: { width: 48 },
    label: [
      // Wider lines than the rest, so E285's clear the left side's caption under them.
      "WHAT TO CHECK",
      "The panel's bottom, a gland plate, seen from below, its front edge",
      "at its head (v0.9 E150): three glands through it, each with its",
      "cut-out; the UPS stands inside on it, no hole. Panel shows its top",
      "and bottom by its backplate (E85). Its left side has a rail,",
      "trunking and a heater on the rail (E88). Inside the door, a drawing",
      "pocket (E285): in 3D a grey tray with drawings standing in it.",
    ].join("\n"),
  });
  // v0.9 E209: sheet 17's door switch and the light it works, on the panel's left side with no cut-out: the switch at its
  // front edge, its plunger to the door.
  const lightDev = addProjectDevice(p, { maker: "Maker A", name: "Enclosure light 24 V AC", part: "EL-24", kind: "plant", w: 40, h: 300, d: 35, takes: { v: 24, kind: "ac" }, model3d: "light" }); // no draw set, so the supplies' loads are as they were
  setDevices(p, [`plant:${plant.doorLight!.id}`], lightDev.id);
  const doorSw = addProjectDevice(p, { maker: "Maker A", name: "Door switch, plunger", part: "DS-1", kind: "panelSwitch", w: 55, h: 30, d: 30 });
  setDevices(p, [`el:${parts.doorSwitch!.id}`], doorSw.id);
  addGaItem(p, leftSide.id, { kind: "device", x: 195, y: 300, w: 55, h: 30, refs: [parts.doorSwitch!.id] });
  addGaItem(p, leftSide.id, { kind: "device", x: 120, y: 380, w: 40, h: 300, refs: [], module: plant.doorLight!.id });
  // v0.9 E156: START on the door, its legend above it; its lamp isn't a part of its own.
  addGaItem(p, surface("door-front").id, { kind: "device", x: 489, y: 114, w: 22, h: 22, refs: [parts.start!.id] });
  // v0.9 E203: the power supply (T14-6), 130 mm deep, screwed to the plate behind the cam switch on the door (S31-11, 80 mm
  // deep). From the enclosure's back they'd clear by 40 mm; the plate stands 51 mm off it, so they meet, and Check says
  // so. *Backplate stands off* at 0: it goes.
  updateProjectDevice(p, psu.device!, { d: 130, mounting: ["backplate"] });
  addGaItem(p, panelPlates(p)[1]!.id, { kind: "device", x: 257, y: 500, w: 40, h: 90, refs: [], module: psu.id });
  // v0.9 E931: a shelf below it, a generic part 180 wide, 120 high and 120 deep (a tray 20 high drawn as a UPS sled before,
  // v0.9 E226 and E285), and the second UPS (T14-23) standing on its floor, inside its outline: on the bill by its name and
  // its size, its back marked out and screwed down; what stands on it isn't, and goes with it.
  const shelf = addGaDevice(p, panelPlates(p)[1]!.id, { name: "Shelf", tag: "SH1", x: 30, y: 670, w: 180, h: 120, depth: 120 });
  setGenericShape(p, panelPlates(p)[1]!.id, shelf.id, "shelf");
  const standing = addGaItem(p, panelPlates(p)[1]!.id, { kind: "device", x: 90, y: 600, w: 45, h: 90, refs: [], module: plant.ups2!.id });
  updateGaItem(p, panelPlates(p)[1]!.id, standing.id, { stands: shelf.id });
  // v0.9 E260: a clamp put in the plate's very corner, which is cut off: Check says there's no steel under it.
  addGaDevice(p, panelPlates(p)[1]!.id, { name: "Cable clamp", tag: "CL1", x: 306, y: 956, w: 40, h: 30, depth: 30 });
  // v0.9 E341: trunking run over the opposite corner, along the plate's foot from its left edge: Check doesn't ask.
  ga.cornerRun = addGaItem(p, panelPlates(p)[1]!.id, { kind: "trunking", x: 0, y: 945, w: 140, h: 40 });
  // Higher than it was, so E457's and E950's lines stay inside the drawing area.
  addElement(p, plateSheet.id, "text", [40, 50], { params: { width: 32 }, label: [
    "WHAT TO CHECK",
    "A backplate's corners are cut off (v0.9 E260), here, in the build pack and in 3D. CL1 is put in one: Check says it's over a corner that's cut off. Move it up 10 mm and left 10 and it goes. The trunking at its bottom left is over one too, and Check doesn't ask (v0.9 E341).",
    "Its third earth bar is M4 (v0.9 E343), 80 × 15 mm from its thread and 2 ways: steel in 3D, the others brass.",
    "Strips as in Terminals (v0.9 E413): each tag points to its field side (E581); X19's gap is dimensioned.",
    "Panel data drives the panel (v0.9 E457): its Enclosure row prints the panel's size, and the build notes' Mounting frame, Gland plate and Weather protection what the panel has, each set in its row in Panel….",
    "Each device has a label on it as well as the one above it: Device labels in the build notes (v0.9 E950). Its tag is in what's left of its face.",
  ].join("\n") });
  // v0.9 E226: a bracket on the left side, a generic part with no cut-out: screwed down, and not asked for one.
  addGaDevice(p, leftSide.id, { name: "Cable bracket", tag: "BR1", x: 180, y: 360, w: 60, h: 30, depth: 40 });
  // v0.9 E153: sheets 36 and 37's board on backplate C1, a detail of it on sheet 38: each part dropped by its way goes onto it.
  {
    const c1 = panelPlates(p)[0]!;
    const made = (name: string, part: string, kind: string, w: number, h: number, more: Partial<Parameters<typeof addProjectDevice>[1]> = {}) => addProjectDevice(p, { name, maker: "Maker A", part, kind, w, h, d: 70, ...more }).id;
    // A real one's size (v0.9 E271), as its pan's place for it is.
    panMain.device = made("Switch disconnector 4P 125 A, block", "SD-125/4", "isolator", 140, 136, { d: 96, poles: 4, ratedA: 125, style: "block", mounting: ["backplate"] });
    const one = made("MCB 1P 6 A type B", "MCB-6B1", "mcb", 18, 90, { poles: 1, ratedA: 6, prints: "type B" });
    const tp = made("MCB 3P 10 A type C", "MCB-10C3", "mcb", 54, 90, { poles: 3, ratedA: 10, prints: "type C" });
    way1.device = way1b.device = way1c.device = wrongLine.device = offPan.device = one;
    way2.device = way5.device = tp;
    // Its incomer a block (v0.9 E187), so its place, and the pan with it, are wider than a modular switch's.
    const pan = { ...PAN_START, incomer: "block" as const };
    made("Pan assembly, 8 way TP", "PAN-8TP", "assembly", panSize(pan).w, panSize(pan).h, { d: panSize(pan).d, pan });
    const asm = addAssembly(p, c1.id, [225, 300]);
    ga.pan = asm;
    // Its incomer and its ways set in Draft (v0.9 E277): Panel puts each where Draft says, by itself.
    setPanIncomer(p, panMain.id, asm.id);
    for (const [el, way, line] of [[way1, 1, 0], [way1b, 1, 1], [way1c, 1, 2], [way2, 2, 0], [way5, 5, 0]] as const) setPanWay(p, el.id, `${asm.id}:${way}:${line}`);
    // WRONG LINE kept on 3L2 and OFF SUPPLY on 4L1, as a file from before had them: Check says each (E220, E277).
    setPanWay(p, wrongLine.id, `${asm.id}:3:1`, { force: true });
    setPanWay(p, offPan.id, `${asm.id}:4:0`, { force: true });
    const board = addGaItem(p, c1.id, { kind: "detail", x: asm.x - 10, y: asm.y - 10, w: asm.w + 20, h: asm.h + 20, text: "BOARD" });
    addGaItem(p, boardSheet.id, { kind: "frame", detail: board.id, x: 20, y: 0, w: 1, h: 1, zoom: 1 / 3 });
    // v0.9 E242: trunking under it that butts up: a run across, two lengths end to end at the foot, an upright down each
    // side between them and a run between those, with a rail. Cut, marked and fitted in that order, whatever's higher.
    // v0.9 E934: each 60 deep; no other run on the panel has a depth set.
    const run = (x: number, y: number, w: number, h: number) => addGaItem(p, c1.id, { kind: "trunking", x, y, w, h, ...(h > w ? { upright: true } : {}), depth: 60 });
    const y0 = 620;
    for (const [x, y, w, h] of [[65, y0 + 120, 320, 40], [25, y0 + 40, 40, 260], [385, y0 + 40, 40, 260], [25, y0, 400, 40], [25, y0 + 300, 160, 40], [185, y0 + 300, 240, 40]] as const) run(x, y, w, h);
    addGaItem(p, c1.id, { kind: "rail", x: 75, y: y0 + 212, w: 300, h: 35 });
    // The whole of C1 beside it, as every surface with something on it has a view on a sheet.
    updateGaItem(p, boardSheet.id, placeView(p, boardSheet.id, c1.id, [165, 66]).id, { zoom: 1 / 15 });
    // Higher than it was, so its last lines clear the view's caption under it (v0.9 E284's lines added).
    addElement(p, boardSheet.id, "text", [84, 9], { params: { width: 52 }, label: [
      "WHAT TO CHECK",
      "PAN1 (E153), one piece on backplate C1: eight ways of three poles at 18 mm, 1 at the top left, 2 at the top right, odds down the left, evens down the right (E185), each way's number and its lines, L1 to L3, on the cover between them (E208); its rails' length from its ways; the board switch, a block screwed down (E187), in its incomer's place, 0 OFF at its top and I ON at its left in 3D, its lever down when it's off and right when it's on; two neutral and two earth bars, their length from their holes.",
      "Panel follows Draft (E277): each breaker's way is its Pan way and the board switch is its Pan incomer, set in their Properties in Draft; each is put there by itself and isn't dragged off. Drag PAN1 and everything on it goes too. The build pack has it as one line and one step, then its ways.",
      "Way covers (E284): one on each of the 13 poles with nothing on it, outlined with its danger triangle (yellow in 3D); 13 on the build inventory.",
    ].join("\n") });
    addElement(p, boardSheet.id, "text", [6, 72], { params: { width: 52 }, label: [
      "WHAT TO CHECK",
      "The trunking under PAN1 (E242): Export build pack, Mark out backplate C1, has a centre line for each length, ticked at both ends; Rail and trunking on backplate C1 fits them all in one step, from the top down (v0.9 E936): the run between the uprights goes on before the second of them, so nothing's squeezed in between two that are fixed.",
      "Each is Trunking 40 wide × 60 deep on every list (E934); the other runs have no depth set, and say so.",
    ].join("\n") });
    renumber(p);
    refreshConductors(p);
    for (const s of [panSheet, panSheet2]) routePage(avoid, s);
  }
  // ---------------------------------------------------------------- 39. Sockets and RCBOs (v0.9's seventh build)
  // A commando socket (v0.9 E217): five pins, 32 A, its isolator built in, below the boundary, off a four-pole RCBO
  // through five terminals on strip X14.
  const socketSheet = sheet("Sockets and RCBOs");
  {
    setBoundary(p, page.id, FIELD);
    // A supply of its own, so the loads on sheet 1's are as they were.
    const own = addSupply(p, { name: "Workshop", voltage: 400, system: "3ph-n", conductors: [{ name: "WL1", colour: "Bn" }, { name: "WL2", colour: "Bk" }, { name: "WL3", colour: "Gy" }, { name: "WN", colour: "Bu" }] });
    const rails = conductorsOf(p, own.id).map((d, i) => rail(d.id, 8, 12 + 2 * i, 120));
    const incW = add("supply", 132, 6, { label: "400V 3PH+N 50Hz", params: { supply: own.id } });
    (["L1", "L2", "L3", "N"] as const).forEach((t, i) => w([incW, t], [rails[i]!, "120"]));
    const onto = (r: Element, el: Element, t: string) => w([r, String(Math.round(terminalPoint(el, t)![0] - r.pos[0]))], [el, t]);
    const x14 = (x: number) => add("terminal", x, FIELD, { params: { strip: "X14" } });
    const rcbo = add("isolator", 16, 27, { label: "FIELD SOCKET", params: { function: "rcd", poles: 4, rating: "C32A 30mA" } });
    rails.forEach((r, i) => onto(r, rcbo, String(2 * i + 1)));
    const commando = add("socket", 16, 68, { label: "WORKSHOP", params: { type: "commando", phases: "3n", amps: "32", built: "isolator", allow: 32 } });
    ["L1", "L2", "L3", "N"].forEach((t, i) => {
      const at = x14(16 + 3 * i);
      w([rcbo, String(2 * i + 2)], [at, "1"]);
      w([at, "2"], [commando, t]);
    });
    const e = x14(28);
    onto(rail(EARTH_DIST, 27, 40, 5), e, "1");
    w([e, "2"], [commando, "E"]);
    Object.assign(parts, { commando, commandoRcbo: rcbo });
    // v0.9 E243: a one-pole RCBO and the socket it feeds, its neutral straight off the rail and so round it.
    const roundRcbo = add("isolator", 54, 27, { label: "NEUTRAL ROUND", params: { function: "rcd", poles: 1, rating: "C16A 30mA" } });
    onto(rails[0]!, roundRcbo, "1");
    const roundSocket = add("socket", 54, 36, { label: "BENCH" });
    w([roundRcbo, "2"], [roundSocket, "L"]);
    onto(rails[3]!, roundSocket, "N");
    w([roundSocket, "E"], [rail(EARTH_DIST, 54, 46, 10), String(Math.round(terminalPoint(roundSocket, "E")![0] - 54))]);
    Object.assign(parts, { roundRcbo, roundSocket });
    note(6, 78, [
      "WORKSHOP (v0.9 E217): a commando socket, drawn in the field",
      "and never offered in Place parts. Simulate: open its RCBO, or",
      "click the socket, its isolator: it's dead. It allows for 32 A a line.",
    ]);
    // v0.9 E222: a door switch and the light it works on the panel's top, each with a device ticked *Side* alone and no
    // cut-out: screwed down there, so marked out and fitted, and nothing said of how they're mounted.
    const topSwitch = add("contact", 104, 27, { label: "TOP\nSWITCH", params: { contact: "nc", operatedBy: "position" } });
    const topLight = addPlant(p, "", "Enclosure light", ["L", "N"], { prefix: "E", points: [{ name: "Power", form: "supply-in", pins: ["L", "N"], roles: { L: "line", N: "neutral" } }] });
    setPlantDesign(p, topLight.id, { inPanel: true });
    const topView = placePlantView(p, page.id, topLight.id, [104, 34]);
    onto(rails[0]!, topSwitch, "21");
    w([topSwitch, "22"], [topView, "L"]);
    onto(rails[3]!, topView, "N");
    topLight.device = addProjectDevice(p, { maker: "Maker A", name: "Enclosure light 230 V", part: "EL-230", kind: "plant", w: 300, h: 40, d: 35, takes: { v: 230, kind: "ac" }, model3d: "light", mounting: ["side"] }).id;
    topSwitch.device = addProjectDevice(p, { maker: "Maker A", name: "Door switch, side mounted", part: "DS-2", kind: "panelSwitch", w: 30, h: 55, d: 30, mounting: ["side"] }).id;
    const topFace = p.pages.find((x) => x.surface && x.ga?.view === "top")!;
    addGaItem(p, topFace.id, { kind: "device", x: 300, y: 60, w: 300, h: 40, refs: [], module: topLight.id });
    addGaItem(p, topFace.id, { kind: "device", x: 660, y: 20, w: 30, h: 55, refs: [topSwitch.id] });
    Object.assign(parts, { topSwitch });
    updateGaItem(p, plateDetails.id, placeView(p, plateDetails.id, topFace.id, [20, 117]).id, { zoom: 0.1 });
    plant.topLight = topLight;
    note(44, 56, [
      "NEUTRAL ROUND (v0.9 E243): BENCH's line comes through",
      "this RCBO and its neutral doesn't, so it would trip as",
      "soon as anything's plugged in: Check says so, an error.",
    ]);
    note(84, 56, [
      "TOP SWITCH and its light (v0.9 E222): on the panel's top,",
      "with no cut-out. The build pack marks them out by their",
      "corners and screws them down there, and Check says nothing.",
      "The top is on sheet 24.",
    ]);
    renumber(p);
    refreshConductors(p);
    routePage(avoid, socketSheet);
  }
  // ---------------------------------------------------------------- 40. Plant, controllers and their wires (v0.9's seventh build)
  const bothSheet = sheet("Plant, controllers and their wires");
  {
    // v0.9 E249: a digital point's two wires. Its module's commons on 0 V, the inputs' returns on the same rail.
    const di4 = addModule(p, ctrl.id, { type: "di", channels: 4, pattern: { ids: "DI C", group: "DI#", roles: { DI: "input", C: "common" } } });
    const do4 = addModule(p, ctrl.id, { type: "do", channels: 4, pattern: { ids: "C NO", group: "DO#", form: "contact", roles: { C: "common", NO: "no" }, outType: "relay", maxA: 2 } });
    const diV = placePlantView(p, page.id, di4.id, [10, 22]);
    const doV4 = placePlantView(p, page.id, do4.id, [44, 22]);
    const b24 = rail(V24!.id, 6, 38, 80);
    const b0 = rail(V0!.id, 6, 40, 80);
    const pins = (m: PlantItem, ch: string) => m.points!.find((q) => q.name === ch)!.pins;
    const onto = (r: Element, el: Element, t: string) => w([r, String(Math.round(terminalPoint(el, t)![0] - r.pos[0]))], [el, t]);
    for (const c of new Set(di4.points!.map((q) => q.pins[1]!))) onto(b0, diV, c);
    const contactOn = (x: number, what: string, ch: string, whole: boolean) => {
      const it = addPlant(p, "", what, ["1", "2"], { prefix: "B", points: [{ name: "Fault", form: "contact", pins: ["1", "2"], roles: { "1": "common", "2": "no" } }] });
      const v = placePlantView(p, page.id, it.id, [x, 52]);
      w([diV, pins(di4, ch)[0]!], [v, "2"]);
      if (whole) onto(b0, v, "1");
      allocate(p, it.id, "Fault", { module: di4.id, point: ch });
      return it;
    };
    contactOn(8, "Fault, both wires", "DI1", true);
    plant.returnOff = contactOn(24, "Fault, its return off", "DI2", false);
    const driven = (x: number, what: string, ch: string, form: "dry-in" | "powered-in", whole: boolean) => {
      const dry = form === "dry-in";
      const it = addPlant(p, "", what, ["1", "2"], { prefix: "U", points: [{ name: "Enable", form, pins: ["1", "2"], roles: dry ? { "1": "input", "2": "common" } : { "1": "signal", "2": "return" } }] });
      const v = placePlantView(p, page.id, it.id, [x, 52]);
      const [c, no] = pins(do4, ch);
      w([doV4, no!], [v, "1"]);
      if (dry && whole) w([doV4, c!], [v, "2"]);
      if (!dry) onto(b0, v, "2");
      if (!dry && whole) onto(b24, doV4, c!);
      allocate(p, it.id, "Enable", { module: do4.id, point: ch });
      return it;
    };
    driven(40, "Enable, both sides", "DO1", "dry-in", true);
    plant.commonOff = driven(53, "Enable, its common off", "DO2", "dry-in", false);
    driven(66, "Valve, both sides", "DO3", "powered-in", true);
    plant.supplyOff = driven(79, "Valve, its supply off", "DO4", "powered-in", false);
    // v0.9 E246: a drive with its motor out of the right, its break along the foot; and one with it out of the bottom, its
    // break on the right and its name beside it. v0.9 E221: the first's Controls are on no sheet.
    const drive = (x: number, what: string, side: "right" | "bottom") => {
      const it = addPlant(p, "", what, ["L1", "L2", "L3", "E", "U", "V", "W", "PE", "1", "2"], {
        prefix: "T",
        pins: Object.fromEntries([...["L1", "L2", "L3", "E"].map((t) => [t, { group: "Mains" }]), ...["U", "V", "W", "PE"].map((t) => [t, { group: "Motor" }])]),
        points: [
          { name: "Mains", form: "supply-in", pins: ["L1", "L2", "L3", "E"], roles: { L1: "line", L2: "line", L3: "line", E: "earth" } },
          { name: "Motor", form: "supply-out", pins: ["U", "V", "W", "PE"], roles: { U: "line", V: "line", W: "line", PE: "earth" } },
          { name: "Fault", form: "contact", pins: ["1", "2"], roles: { "1": "common", "2": "no" }, goesTo: "panel" },
        ],
        power: "panel",
        powerPoints: ["Mains", "Motor"],
      });
      it.mark = "other";
      it.markText = "VSD";
      const v = placePlantView(p, page.id, it.id, [x, 12]);
      setPlantViewShows(p, page.id, v.id, "power");
      setGroupSide(p, page.id, v.id, "Motor", side);
      return { it, v };
    };
    const sideways = drive(98, "Drive, its motor out of the right", "right");
    const down = drive(116, "Drive, its motor out of the bottom", "bottom");
    down.v.pos = [122, 46];
    const downControls = placePlantView(p, page.id, down.it.id, [98, 50]);
    plant.sideways = sideways.it;
    Object.assign(parts, { driveSideways: sideways.v, driveDown: down.v, driveDownControls: downControls });
    note(6, 68, [
      "BOTH WIRES (v0.9 E249): Check warns of three, each reaching its",
      "channel on one wire of its two: a fault whose return isn't on",
      "0 V, an enable whose common isn't on DO2, and a valve whose",
      "output has no supply. The other three are right and quiet.",
      "SECOND BOARD (v0.9 E244): five terminals side by side, each",
      "number up the page, just right of its wire.",
    ]);
    // v0.9 E244: a supply on five terminals the usual 3 apart, off the panel's block.
    const secondIn = add("supply", 58, 68, { label: "400V TP+N", params: { supply: three.id } });
    const secondIso = add("isolator", 58, 81, { label: "SECOND BOARD", params: { poles: 4 } });
    const loose = ["L1", "L2", "L3", "N"].map((t, i) => {
      const at = add("terminal", 58 + 3 * i, 75, { params: { strip: "X16" } });
      w([secondIn, t], [at, "1"]);
      w([at, "2"], [secondIso, String(2 * i + 1)]);
      return at;
    });
    const looseEarth = add("terminal", 70, 75, { params: { strip: "X16", function: "earth" } });
    onto(rail(EARTH_DIST, 69, 85, 4), looseEarth, "2");
    Object.assign(parts, { looseFirst: loose[0]!, looseEarth });
    note(84, 72, [
      "THE DRIVES (v0.9 E246): controls always on the right, or along",
      "the foot; power on the left. The first's Controls aren't drawn",
      "(E221): To draw lists them, and Check says so.",
    ]);
    renumber(p);
    refreshConductors(p);
    routePage(avoid, bothSheet);
  }

  // ---------------------------------------------------------------- Stacked terminals (v0.9 E361)
  // X19: a block of three levels, its middle a disconnect, and a disconnect alone; with X6 (a fused upper level over a
  // feed-through, E103) and X0 (numbered by sheet and column) on the backplate, every number on one line.
  const stackSheet = sheet("Stacked terminals");
  page = stackSheet;
  {
    const s24 = rail(V24!.id, 10, 22, 60);
    const s0 = rail(V0!.id, 10, 60, 60);
    const fns = ["plain", "disconnect", "plain", "disconnect"] as const;
    const x19 = fns.map((fn, i) => add("terminal", 16 + 10 * i, 32, { params: { strip: "X19", ...(fn === "plain" ? {} : { function: fn }) } }));
    x19.forEach((t, i) => {
      const l = add("lamp", t.pos[0], t.pos[1] + 12, { label: ["UPPER", "MIDDLE", "LOWER", "ALONE"][i]! });
      w([s24, String(t.pos[0] - 10)], [t, "1"]);
      w([t, "2"], [l, "+V"]);
      w([l, "-V"], [s0, String(t.pos[0] - 10)]);
    });
    // The 24 V ring (v0.9 E584, ruled 1 Jan 2027), both ways it's wired: a terminal is one block with one marker, however
    // many wires it takes (v0.9 E904). X21: a terminal a leg, four of them on standard blocks. X25: a terminal a ring, its
    // 24 V in and its two legs out, on a block of three connections each. Each with its own note for the builder.
    const ring = (strip: string, x0: number, out: { at: number; legs: number[]; note: string }[]) => {
      const line = rail(V24!.id, x0, 66, 26);
      for (const { at, legs, note: builderNote } of out) {
        const t = add("terminal", x0 + at, 74, { params: { strip, builderNote } });
        w([line, String(at)], [t, "1"]);
        for (const dx of legs) w([t, "2"], [add("rail", x0 + dx, 80, { params: { dist: V24!.id, length: 2, drawsAs: "feed" } }), "0"]);
      }
      add("text", x0 + 2.9, 84.4, { label: "DOOR RING\nLEG 1  LEG 2" });
      add("text", x0 + 16.9, 84.4, { label: "PANEL RING\nLEG 1  LEG 2" });
    };
    ring("X21", 84, [
      { at: 4, legs: [4], note: "Door ring, leg 1" },
      { at: 8, legs: [8], note: "Door ring, leg 2" },
      { at: 18, legs: [18], note: "Panel ring, leg 1" },
      { at: 22, legs: [22], note: "Panel ring, leg 2" },
    ]);
    ring("X25", 116, [
      { at: 6, legs: [4, 8], note: "Door ring, both legs" },
      { at: 20, legs: [18, 22], note: "Panel ring, both legs" },
    ]);
    // v0.9 E402: X22, for jumpers made as lanes: an N block either side of the board's switched L1, and two fused blocks,
    // each its fuse at 24 V over a 0 V level; on its rail a partition plate between the two kinds.
    // Clear of the frame's edge for the switched line's longer name, its terminals off X19's columns.
    const sPan = rail(PAN[0]!.id, 14, 64, 20);
    const sN = rail(PN!.id, 14, 67, 20);
    const x22 = [18, 24, 30].map((x, i) => {
      const t = add("terminal", x, 74, { params: { strip: "X22" } });
      w([i === 1 ? sPan : sN, String(x - 14)], [t, "1"]);
      return t;
    });
    const f24 = rail(V24!.id, 44, 64, 16);
    const f0 = rail(V0!.id, 44, 86, 16);
    const x22f = [48, 54].map((x) => {
      const fuse = add("terminal", x, 72, { params: { strip: "X22", function: "fuse", rating: "2A" } });
      const back = add("terminal", x, 80, { params: { strip: "X22" } });
      w([f24, String(x - 44)], [fuse, "1"]);
      w([back, "2"], [f0, String(x - 44)]);
      return fuse;
    });
    Object.assign(parts, { x22: x22[0]!, x22Fused: x22f[0]! });
    // v0.9 E411: X23, a fused terminal and a plain one at 24 V, for Check: on the backplate its fused number is on a
    // feed-through block, and the strip runs off rail 9's end.
    const s24c = rail(V24!.id, 64, 64, 14);
    const x23 = [68, 74].map((x, i) => {
      const t = add("terminal", x, 72, { params: { strip: "X23", ...(i === 0 ? { function: "fuse", rating: "2A" } : {}) } });
      w([s24c, String(x - 64)], [t, "1"]);
      return t;
    });
    Object.assign(parts, { x23Fused: x23[0]! });
    // Two lines up since v0.9 E481's two more, and two more since v0.9 E484's, so its foot stays clear of the rail under it.
    note(80, 4, [
      "STACKED TERMINALS (v0.9 E361): on the backplate, X19, X6",
      "and X0 have every number on one line along the strip's",
      "middle: a block's levels together, the lower first (it",
      "takes the lower number), a line between, nothing at its",
      "ends. X19's middle level's knife is a blade along the",
      "block and X6's upper level's fuse a carrier, each just",
      "below the numbers. X0's sheet-and-column numbers turn to",
      "read along their blocks, all of them. In 3D each level",
      "has its own screws, fuse or knife on its own step.",
      "X21 and X25 (v0.9 E584, E904): a 24 V ring, both ways it's",
      "wired. X21: a terminal a leg, on standard blocks. X25: a",
      "terminal a ring, one wire in and two out, on a block of",
      "three. One number and one marker a terminal; each with its",
      "note for the builder (E484, E554), in the pack in blue on",
      "from its number, which is on a line to its marker (E909).",
      "X19's blocks have a 5 mm gap, a bracket each side; X0 a",
      "partition plate after its earth and before 10-11, where",
      "mains and extra-low voltage meet (v0.9 E406). Flash",
      "covers (v0.9 E476): the one cover, on X0's L1 in its own",
      "place, and over X6's screw block's two screws.",
      "X22 (v0.9 E402): jumpers made in Terminals, as lanes: J1",
      "across its two N blocks, its tooth out over the switched",
      "line between; J2 before its two fuses, J3 across their",
      "0 V levels; none across its partition plate. Its fused",
      "blocks beige, their strip's (v0.9 E561): of levels, each",
      "one's fuse an add-on on its top. On Panel (v0.9",
      "E410) X22 slid along rail 10 as far as it goes.",
      "X23 (v0.9 E411): its fused number on a feed-through",
      "block, and the strip off rail 9's end: two Check lines.",
    ]);
    renumber(p);
    refreshConductors(p);
    routePage(avoid, stackSheet);
    // v0.9 E397: X19, X6 and X7 laid on a rail of their own, each from Draft's numbers: X19 a block of three levels and
    // a disconnect alone, grey; X6 four feed-throughs and a block of two, its upper level fused; X7 two blocks of two.
    // v0.9 E398: X6's jumper across its four, X7's across its blocks' upper levels, each made on its strip.
    // 200 mm since v0.9 E401 and E406, for X21 after X7 and X19's gap (150 before); 210 since v0.9 E584, X21 four blocks.
    addGaItem(p, doorPlate!.id, { kind: "rail", x: 20, y: 590, w: 210, h: 35 });
    let rx = 30;
    const laid = (strip: string, levels: number[], set: (blocks: TermBlock[], rs: RailStrip) => void) => {
      const rail = layStripAt(p, doorPlate!.id, strip, rx, 607.5, levels);
      const rs = rail.strips!.find((x) => x.strip === strip)!;
      const blocks = rs.pieces.filter((x): x is TermBlock => x.kind === "block");
      set(blocks, rs);
      const q = placedStrips(p, getPage(p, doorPlate!.id)).find((x) => x.rail.id === rail.id && x.rs.strip === strip)!;
      rx = q.x + q.w + 10;
      return { rail, blocks };
    };
    // v0.9 E406: a 5 mm gap between X19's two blocks, closing one run and starting the next, a bracket each side of it.
    laid("X19", [3, 1], (bs, rs) => {
      bs.forEach((b) => (b.colour = "Gy"));
      rs.pieces.splice(1, 0, { id: newId("tg"), kind: "gap", len: 5 });
    });
    // X6's fused block and X7's two at 4 mm², as their devices were before v0.9 E397, X6's a screw block.
    // v0.9 E408: a cover over X6's screw block, the designer's, mains or not: since v0.9 E476 its flash cover, over its two screws.
    const s6 = laid("X6", [1, 1, 1, 1, 2], (bs) => Object.assign(bs[4]!, { size: 4, connection: "screw", flash: true }));
    addStripJumper(p, doorPlate!.id, s6.rail.id, "X6", s6.blocks.slice(0, 4).map((b) => b.id), 0);
    const s7 = laid("X7", [2, 2], (bs) => bs.forEach((b) => (b.size = 4)));
    addStripJumper(p, doorPlate!.id, s7.rail.id, "X7", s7.blocks.map((b) => b.id), 0);
    setStripSettings(p, "X7", { group: true });
    // v0.9 E584: X21, a terminal a leg of the 24 V rings: four standard blocks, a jumper across them. It and X25 push-in, as
    // X22 is, whose fused blocks of two levels at 2.5 mm² are made in nothing else; the strips with nothing set are screw,
    // as any strip starts (v0.9 E918).
    for (const s of ["X21", "X22", "X25"]) setStripSettings(p, s, { connection: "push" });
    const s21 = laid("X21", [1, 1, 1, 1], () => {});
    addStripJumper(p, doorPlate!.id, s21.rail.id, "X21", s21.blocks.map((b) => b.id), 0);
    // v0.9 E411: X23 after X21, 2 mm clear of it, running off rail 9's end; its fused number put on a feed-through block
    // in Terminals. Check says both.
    // Its start from X21's end since v0.9 E577, as X21 comes to be built (at 214 before).
    const e21 = placedStrips(p, getPage(p, doorPlate!.id)).find((x) => x.rs.strip === "X21")!;
    const r9 = layStripAt(p, doorPlate!.id, "X23", e21.x + e21.w + 2, 607.5);
    const b23 = r9.strips!.find((x) => x.strip === "X23")!.pieces.filter((x) => x.kind === "block");
    setBlockLevel(p, doorPlate!.id, r9.id, "X23", [b23[0]!.id], 0, { fn: "feed" });
    // v0.9 E402: X22 on a rail of its own under rail 9's right, clear of the parts round it, for jumpers made as lanes
    // in Terminals: J1 across its two N blocks, its tooth out over the switched line between; J2 before its two fuses
    // and J3 across their 0 V levels, the two fused blocks each carrying two.
    const r22 = addGaItem(p, doorPlate!.id, { kind: "rail", x: 225, y: 690, w: 70, h: 35 });
    layStripAt(p, doorPlate!.id, "X22", 232, 707.5, [1, 1, 1, 2, 2]);
    const b22 = r22.strips!.find((x) => x.strip === "X22")!.pieces.filter((x) => x.kind === "block").map((b) => b.id);
    addStripJumper(p, doorPlate!.id, r22.id, "X22", [b22[0]!, b22[2]!], 0);
    addStripJumper(p, doorPlate!.id, r22.id, "X22", [b22[3]!, b22[4]!], 0);
    addStripJumper(p, doorPlate!.id, r22.id, "X22", [b22[3]!, b22[4]!], 1);
    // v0.9 E481: its second fused block set to beige, the strip's colour. Both beige since v0.9 E561 (a block of levels with
    // a fuse is its strip's colour, its fuse an add-on on its top), so the setting's the strip's again.
    setBlocks(p, doorPlate!.id, r22.id, "X22", [b22[4]!], { colour: "Be" });
    // v0.9 E410: slid along rail 10 on Panel, as far as it goes: kept on the rail, at its far end.
    slideStrip(p, doorPlate!.id, r22.id, "X22", 70);
    // v0.9 E584, E904: X25 on a rail of its own under those, a terminal a ring: two blocks of three connections, two on the
    // field side for its legs, the 24 V in on the panel side; each its one number and its one marker, a jumper across them.
    const r25 = addGaItem(p, doorPlate!.id, { kind: "rail", x: 60, y: 860, w: 120, h: 35 });
    layStripAt(p, doorPlate!.id, "X25", 75, 877.5, [1, 1]);
    const b25 = r25.strips!.find((x) => x.strip === "X25")!.pieces.filter((x) => x.kind === "block").map((b) => b.id);
    setBlockLevel(p, doorPlate!.id, r25.id, "X25", b25, 0, { conns: 3 });
    addStripJumper(p, doorPlate!.id, r25.id, "X25", b25, 0);
    // v0.9 E413: X19's 5 mm gap dimensioned where it's placed, a chain from its first run's end to its second's start.
    const runs19 = stripRuns(p, getPage(p, doorPlate!.id)).filter((r) => r.id.endsWith(":X19:1") || r.id.endsWith(":X19:2"));
    addGaDim(p, doorPlate!.id, { axis: "h", style: "chain", at: Math.round(runs19[0]!.y - 8), points: [{ v: runs19[0]!.x + runs19[0]!.w, item: runs19[0]!.id, edge: "end" }, { v: runs19[1]!.x, item: runs19[1]!.id, edge: "start" }] });
  }

  // v0.9 E358: a louvre on the right side, a generic part with no device: its louvred frame in 3D, its cut-out in the
  // pack, one line on the inventory and the bill by its size. Under the fan, its cut-out the fan's size and in line with
  // it, so the side is marked out in one pass.
  addGaItem(p, rightSide.id, { kind: "device", x: 45, y: 760, w: 150, h: 150, text: "Louvre", shape: "louvre", depth: 20, cutout: "112 x 112" });

  // ---------------------------------------------------------------- A strip's field side either way (v0.9 E479)
  // Ruled 18:30: two upright strips back to back on the internal wall's right face, F P | P F: X14 (sheet 39's sockets)
  // with its field side turned to its left, X20 (sheet 20's networked devices) at its right, as every strip's starts. A
  // detail of the two on sheet 15, under A and D; the face's view on sheet 22.
  {
    const face = p.pages.find((x) => x.ga?.wall?.face === "right")!;
    const left = addGaItem(p, face.id, { kind: "rail", x: 60, y: 300, w: 35, h: 100, upright: true });
    addGaItem(p, face.id, { kind: "rail", x: 150, y: 300, w: 35, h: 100, upright: true });
    layStripAt(p, face.id, "X14", 77.5, 325);
    layStripAt(p, face.id, "X20", 167.5, 325);
    setStripTurned(p, face.id, left.id, "X14", true);
    // The face's view, now it has something on it (v0.9 E85: on a sheet once), on sheet 22 beside the left side's.
    updateGaItem(p, insideSheet.id, placeView(p, insideSheet.id, face.id, [193, 82]).id, { zoom: 1 / 20 });
    const detJ = detail(face, { x: 38, y: 320, w: 164, h: 58 }, "F P | P F");
    const row3 = ga.frameA!.y + ga.frameA!.h + CAPTION_MM + 5;
    const frameJ = addGaItem(p, details.id, { kind: "frame", detail: detJ.id, x: sp.x + 5, y: row3, w: 1, h: 1, zoom: 0.5 });
    addElement(p, details.id, "text", [Math.ceil((frameJ.x + frameJ.w - sp.x) / UNIT_MM) + 3, Math.round((row3 - sp.y) / UNIT_MM)], {
      params: { width: 48 },
      label: [
        "WHAT TO CHECK",
        "J (v0.9 E479): on the internal wall's right face, X14",
        "and X20 upright, back to back, F P | P F. X14's Field",
        "side is Left in its Properties on Panel: its tag points",
        "left and each block is turned end for end where it is,",
        "its first still at the rail's top. X20's is Right, as",
        "every strip's starts. In 3D the same; in the build",
        "pack X14's picture is turned, its tag pointing down.",
      ].join("\n"),
    });
    Object.assign(ga, { detJ, frameJ });
  }

  // ---------------------------------------------------------------- Every block family on strips (v0.9 E453 to E455)
  // As the mock-ups' scratch strips, so each family can be seen in Terminals, on the layout, in 3D and in the pack: on
  // backplate C1's spare rail under PAN1, four strips made as the designer makes them (laid, blocks added and set up in
  // their pages), their blocks with no numbers, each strip's name on its brackets. X30: push-in, one level (2.5, 4 and
  // 6 mm² feed-throughs, the first two jumpered, an earth, a disconnect, a fused block, a flash cover); X31: push-in, three
  // and four wires, two and three levels; X32: screw, one level, as X30; X33: screw, two and three levels (the compact
  // 2.5 mm² blocks and the long 4 mm² ones), and one level of four wires. Drawn at 1:2 on a sheet of their own, the last
  // (below), so no other sheet's number moves.
  {
    const c1 = p.pages.find((x) => x.title === "Backplate C1")!;
    const rail = (c1.gaItems ?? []).find((it) => it.kind === "rail")!;
    type Fam = { fns: ("feed" | "fuse" | "disconnect" | "earth")[]; size?: number; conns?: 3 | 4; twoOn?: "field" | "panel"; flash?: true };
    let at = 2;
    const lay = (strip: string, connection: "push" | "screw", blocks: Fam[]): string[] => {
      newStripOnRail(p, c1.id, rail.id, strip, at);
      setStripSettings(p, strip, { connection, size: 2.5, group: true });
      const ids: string[] = [];
      for (const f of blocks) {
        const b = addStripPiece(p, c1.id, rail.id, strip, "default", ids.at(-1) ?? null);
        ids.push(b.id);
        if (f.fns.length > 1) setBlocks(p, c1.id, rail.id, strip, [b.id], { levels: f.fns.length });
        f.fns.forEach((fn, i) => fn !== "feed" && setBlockLevel(p, c1.id, rail.id, strip, [b.id], i, { fn }));
        if (f.size) setBlocks(p, c1.id, rail.id, strip, [b.id], { size: f.size });
        if (f.conns) setBlockLevel(p, c1.id, rail.id, strip, [b.id], 0, { conns: f.conns, ...(f.twoOn ? { twoOn: f.twoOn } : {}) });
        if (f.flash) setBlocks(p, c1.id, rail.id, strip, [b.id], { flash: true });
      }
      const ps = placedStrips(p, c1).find((q) => q.rail.id === rail.id && q.rs.strip === strip)!;
      const item = stripItem(ps);
      at = Math.ceil(item.x + item.w - rail.x) + 3;
      return ids;
    };
    const single: Fam[] = [{ fns: ["feed"] }, { fns: ["feed"] }, { fns: ["feed"], size: 4 }, { fns: ["earth"] }, { fns: ["disconnect"] }, { fns: ["fuse"] }, { fns: ["feed"], flash: true }];
    const x30 = lay("X30", "push", [...single.slice(0, 3), { fns: ["feed"], size: 6 }, ...single.slice(3)]);
    addStripJumper(p, c1.id, rail.id, "X30", [x30[0]!, x30[1]!], 0);
    lay("X31", "push", [{ fns: ["feed"], conns: 3, twoOn: "field" }, { fns: ["feed"], conns: 4 }, { fns: ["disconnect"], conns: 3, twoOn: "panel" }, { fns: ["feed", "feed"] }, { fns: ["feed", "feed"], size: 4 }, { fns: ["disconnect", "feed"] }, { fns: ["fuse", "feed"] }, { fns: ["feed", "feed", "feed"] }, { fns: ["disconnect", "feed", "earth"], size: 4 }]);
    const x32 = lay("X32", "screw", single);
    addStripJumper(p, c1.id, rail.id, "X32", [x32[0]!, x32[1]!], 0);
    lay("X33", "screw", [{ fns: ["feed", "feed"] }, { fns: ["disconnect", "feed"] }, { fns: ["feed", "feed"], size: 4 }, { fns: ["fuse", "feed"], size: 4, flash: true }, { fns: ["disconnect", "feed", "earth"], size: 4 }, { fns: ["feed"], conns: 4 }]);
    // X30 marked on both sides (v0.9 E556): each level's marker at both its ends, its flash cover on its crown; X31 on
    // the panel side (v0.9 E559): its brackets' group markers in their middle, as a field side strip's are. Set last, as a
    // new strip takes the settings of the one before it.
    setStripSettings(p, "X30", { markers: "both" });
    setStripSettings(p, "X31", { markers: "panel" });
  }

  // ---------------------------------------------------------------- Title block (v0.9 E377)
  // Revisions at each status but As fitted, one coming back to Issued for construction after As built, and the
  // latest's description too long for its column: every sheet's title block shows the dots and runs.
  const titleSheet = sheet("Title block");
  page = titleSheet;
  addRevision(p, { date: "14/12/2026", drawnBy: "AB", description: "For the client's comments", status: "For approval" });
  for (const [d, t] of [["16/12/2026", "Issued"], ["17/12/2026", "Door layout"], ["18/12/2026", "Schedules"]] as const)
    addRevision(p, { date: d, drawnBy: "AB", description: t, status: "Issued for construction" });
  addRevision(p, { date: "19/12/2026", drawnBy: "AB", description: "As built", status: "As built" });
  addRevision(p, { date: "20/12/2026", drawnBy: "AB", description: "Door changed on site", status: "Issued for construction" });
  addRevision(p, { date: "22/12/2026", drawnBy: "AB", description: "As fitted after the second board was moved to suit the door", status: "As fitted" });
  note(6, 12, [
    "TITLE BLOCK (v0.9 E377): at the foot, the Status column's five",
    "dots, As fitted filled; beside each its issues: A; B; C-E, G;",
    "F; H. Five rows of revisions, D to H; H's description cut at a",
    "word with an ellipsis, and Check warns. Every sheet's title block",
    "has it.",
  ]);
  // v0.9 E858: the set's contents, filled in by itself; past 25 sheets, two columns of them.
  parts.contents = add("contents", 74, 12);
  note(6, 30, [
    "CONTENTS (v0.9 E858): every sheet's number and title as they",
    "are, the layouts' too, not the panel's surfaces; past 25, a",
    "second column (Columns, Auto). Double-click a row to go to its",
    "sheet, in Draft and in Annotate. Add a sheet, move one, rename",
    "one: it follows.",
  ]);

  // ---------------------------------------------------------------- Every block family (v0.9 E453 to E455)
  // The last sheet, so no other sheet's number moves: backplate C1's rail with X30 to X33 on it (above) in a detail at
  // 1:2, where each block's face can be read, and what to check.
  const familySheet = addLayoutSheet(p, "Every block family");
  {
    const c1 = p.pages.find((x) => x.title === "Backplate C1")!;
    const rail = (c1.gaItems ?? []).find((it) => it.kind === "rail")!;
    const det = addGaItem(p, c1.id, { kind: "detail", x: rail.x - 5, y: rail.y - 52, w: rail.w + 10, h: rail.h + 105, text: "EVERY BLOCK FAMILY" });
    addGaItem(p, familySheet.id, { kind: "frame", detail: det.id, x: 20, y: 8, w: 1, h: 1, zoom: 1 / 2 });
    addElement(p, familySheet.id, "text", [12, 58], {
      params: { width: 120 },
      label: [
        "WHAT TO CHECK",
        "EVERY BLOCK FAMILY (v0.9 E453 to E455), on backplate C1's rail under PAN1, its blocks with no numbers: X30 push-in, one level (2.5, 4 and 6 mm² feed-throughs, the first two jumpered, an earth, a disconnect, a fused block, a flash cover); X31 push-in, three and four wires, two and three levels; X32 screw, one level, as X30's blocks; X33 screw, two and three levels, the compact 2.5 mm² blocks and the long 4 mm² ones, then one level of four wires.",
        "Open each in Terminals: its faces drawn as its 3D is built, its screws down their wells, its jumper slots recessed, its jumpers down in them, the flash at its own shape (E454); its brackets with its name along their top. Here, on sheet 38's view of C1, in 3D and in the pack's steps, the same blocks, each knife and fuse where its face has it, none on a screw (E558). X33's fused block beige, 6.1 mm, its fuse a black add-on on its top standing through its flash cover (E561).",
        "X30 MARKED ON BOTH SIDES (v0.9 E556): each level's marker at both its ends, here, in Terminals, in 3D and in the pack (its list says on both sides, once over it, E910), its flash cover on its crown; the bill and the Terminal markers export count each twice. X31 MARKED ON THE PANEL SIDE (v0.9 E559): its brackets' group markers in their middle, as every push-in strip's are.",
      ].join("\n"),
    });
  }
  // ---------------------------------------------------------------- The sensor row (v0.9 E478)
  // The last sheet, so no other sheet's number moves: three sensors, each 24 V out through a fused terminal, 0 V and its
  // signal back through a disconnect, all on X24, laid on the internal wall's left face's rail. Its 24 V and 0 V
  // conductors loop in and out of each terminal, so it takes no jumper. Its pack step names every block as a builder
  // picks it (v0.9 E478, ruled 25 Dec 2026, 17:52).
  const sensorSheet = sheet("Sensor row");
  page = sensorSheet;
  {
    // 0 V under the lamps, so each lamp's -V drops straight onto it and its signal climbs over into its +V: no wire
    // runs along a rail.
    const s24 = rail(V24!.id, 10, 22, 120);
    const s0 = rail(V0!.id, 10, 50, 120);
    for (const [i, x] of [20, 56, 92].entries()) {
      // Its pins alone: no point, as its signal goes to a link, not a channel here.
      const sensor = addPlant(p, "", `Proximity sensor ${i + 1}`, ["+", "0V", "Sig"], { prefix: "B" });
      const v = placePlantView(p, page.id, sensor.id, [x - 3, 72]);
      // Its third fuse with no rating set (v0.9 E480): the pack says NO RATING, for the builder to ask.
      const fused = add("terminal", x, BOUNDARY, { params: { strip: "X24", function: "fuse", ...(i < 2 ? { rating: "1A" } : {}) } });
      const zero = add("terminal", x + 4, BOUNDARY, { params: { strip: "X24" } });
      const sig = add("terminal", x + 8, BOUNDARY, { params: { strip: "X24", function: "disconnect" } });
      w([s24, String(x - 10)], [fused, "1"]);
      w([fused, "2"], [v, "+"]);
      w([s0, String(x + 4 - 10)], [zero, "1"]);
      w([zero, "2"], [v, "0V"]);
      // Its signal back to a lamp across 0 V, white: a whole circuit, nothing left open.
      const lamp = add("lamp", x + 16, 40, { label: `SENSED ${i + 1}` });
      const back = [w([v, "Sig"], [sig, "2"]), w([sig, "1"], [lamp, "+V"])];
      w([lamp, "-V"], [s0, String(x + 16 - 10)]);
      setWireColour(p, page.id, back.map((q) => q.id), "Wh");
    }
    note(114, 54, [
      "THE SENSOR ROW (v0.9 E478): three",
      "sensors, each 24 V through a fused",
      "terminal, 0 V, and its signal back",
      "through a disconnect, on X24 on the",
      "internal wall's left face, its",
      "conductors looping in and out: no",
      "jumper. In the build pack, X24's step",
      "names every block as it's picked:",
      "its levels, connection, size and",
      "colour, in fitting order, its markers",
      "in; its picture the same blocks as",
      "the 3D. Its fuses named on their lines",
      "and counted in its pick list by rating",
      "(E480): 1 A, and the third NO RATING;",
      "no fuse holder: the block's own (E574).",
    ]);
    renumber(p);
    refreshConductors(p);
    routePage(avoid, sensorSheet);
    layStripAt(p, wallFace.id, "X24", 35, 137.5);
    // v0.9 E552: after X24 on the wall's rail, X34, two push-in feed-throughs with an earth between, its blocks with no
    // numbers, jumpered across the two: the earth's tooth out, as any block between takes one; the earth picked is refused.
    {
      const r = (wallFace.gaItems ?? []).find((it) => it.kind === "rail")!;
      newStripOnRail(p, wallFace.id, r.id, "X34", 100);
      setStripSettings(p, "X34", { connection: "push", size: 2.5 });
      const ids: string[] = [];
      for (let i = 0; i < 3; i++) ids.push(addStripPiece(p, wallFace.id, r.id, "X34", "default", ids.at(-1) ?? null).id);
      setBlockLevel(p, wallFace.id, r.id, "X34", [ids[1]!], 0, { fn: "earth" });
      addStripJumper(p, wallFace.id, r.id, "X34", [ids[0]!, ids[2]!], 0);
    }
    note(114, 4, [
      "A JUMPER OVER AN EARTH (v0.9 E552): X34,",
      "after X24 on the wall's rail, two",
      "feed-throughs and an earth between,",
      "jumpered across the two: the earth's",
      "tooth out. Pick the earth too and J",
      "says no: the rail joins earths.",
    ]);
  }
  // v0.9 E609 (E605 folded into it): a control transformer's secondary bonded to the earth, on a sheet of its own. An
  // earth wire is judged by the wire's own ends, not its conductor: 2 (S2 into an earth rail) and 3 (off it to an earth
  // symbol, E to E) are earth wires; 1 (S2 to the lamp's 0 V) has no end on an earth, so it's a 0 V wire.
  const earthSheet = sheet("Earth wires");
  page = earthSheet;
  {
    const eL = rail(L!.id, 6, 16, 84);
    const eN = rail(N!.id, 6, 19, 84);
    const etx = add("transformer", 30, 30, { label: "BONDED", params: { rating: "230/24V 63VA" } });
    parts.bondedTx = etx;
    w([eL, String(etx.pos[0] - 6)], [etx, "P1"]);
    w([etx, "P2"], [eN, String(etx.pos[0] - 4)]);
    // Its secondary straight to a lamp, on no supply of its own (a supply would grow sheet 7's Wire sizes table): its
    // two legs given their colours by hand, as a designer would, 1 white.
    const on = add("lamp", 30, 46, { label: "BONDED 24V ON" });
    const s1 = w([etx, "S1"], [on, "+V"]);
    wires.bond1 = w([etx, "S2"], [on, "-V"]);
    setWireColour(p, page.id, [s1.id], "Rd");
    setWireColour(p, page.id, [wires.bond1.id], "Wh");
    // 2 into a short earth rail's end, and 3 off the rail to an earth symbol: E to E. (Bonded to an earth terminal, the
    // 0 V would take the terminal's number through the bond and print none, the terminal saying it: v0.8 E270.)
    const eBar = rail(EARTH_DIST, 40, 44, 12);
    // The bond tees off 1 on its way down from S2, so the two aren't fanned out of S2.
    const tee = splitSegment(p, page.id, wires.bond1.id, [33, 40]);
    wires.bond2 = w([tee, "j"], [eBar, "0"]);
    wires.bond1 = page.segments.find((g) => g.to[0] === on.id || g.from[0] === on.id)!;
    wires.bond3 = w([eBar, "10"], [add("earth", 50, 50), "E"]);
    // v0.9 E680: a wire of its own where it meets 1, so its cable and its size are its own.
    setWires(p, page.id, [wires.bond2.id], { cable: "Tri-rated", size: "2.5" });
    // v0.9 E611: a point's Earth is an earth end, so PE looped device to device is E to E. Two panel fans, each with its
    // own Power point's Earth (E): the first's E looped to the second's, an earth wire by its two ends, green and yellow
    // by itself with no number, where before it was a wire like any other; the second's E on to an earth symbol.
    const fans = [1, 2].map((i) => {
      const f = addPlant(p, "", i === 1 ? "Panel fan" : "Panel exhaust fan", ["L", "N", "E"], {
        prefix: "EF",
        points: [{ name: "Power", form: "supply-in", pins: ["L", "N", "E"], roles: { L: "line", N: "neutral", E: "earth" } }],
      });
      setPlantDesign(p, f.id, { inPanel: true });
      return f;
    });
    plant.panelFan = fans[0]!;
    plant.exhaustFan = fans[1]!;
    const fv = fans.map((f, i) => placePlantView(p, page.id, f.id, [62 + i * 18, 26]));
    for (const v of fv) {
      w([eL, String(terminalPoint(v, viewTerminalKey(v, "L"))![0] - 6)], [v, "L"]);
      w([eN, String(terminalPoint(v, viewTerminalKey(v, "N"))![0] - 6)], [v, "N"]);
    }
    // Routed by hand just over the fans, clear of the rails: the loop across the second fan's L and N, as it's drawn.
    wires.fanLoop = manual([fv[0]!, "E"], [fv[1]!, "E"], (a, b) => [[a[0], a[1] - 2], [b[0], a[1] - 2]]);
    wires.fanEarth = manual([fv[1]!, "E"], [add("earth", 92, 40), "E"], (a, b) => [[a[0], a[1] - 2], [b[0], a[1] - 2]]);
    note(96, 20, [
      "EARTH WIRES, BY THE WIRE (v0.9 E609,",
      "E605 folded in): BONDED's secondary,",
      "S2, bonded to a short earth rail. 2 (a",
      "tee off S2's 0 V into the rail) and 3",
      "(off it to the earth symbol, E to E)",
      "are earth wires:",
      "Gn/Ye by themselves, no number printed",
      "and no marker, Wire number greyed in",
      "Properties. 1 (S2 to the lamp's 0 V,",
      "either side of the tee) has no end on",
      "an earth: white, its number printed",
      "and marked at S2 and the lamp. The",
      "wire check lists 2 and 3 as Earth, no",
      "marker. 2 is Tri-rated, 2.5mm², its",
      "own: 1 says neither (v0.9 E680). All",
      "earths in the one even dash (E681).",
      "",
      "A POINT'S EARTH (v0.9 E611): the two",
      "panel fans' PE looped, E to E, and on",
      "to the earth symbol. Both are earth",
      "wires by their ends: Gn/Ye by",
      "themselves, no number, no marker. A",
      "point's FE (a screen) is the same.",
    ]);
    renumber(p);
    refreshConductors(p);
    routePage(avoid, earthSheet);
  }
  // v0.9 E687, E743, E750 and E772: field cables marked across their cores, a plant drawn in pieces, a wire put beside
  // where it would land on a rail, and the site's LAN's box.
  const cableSheet = sheet("Cables and pieces");
  page = cableSheet;
  {
    setBoundary(p, page.id, 50);
    const strip = (x: number, fn = "plain") => add("terminal", x, 50, { params: { strip: "X35", function: fn } });
    const at = (v: Element, t: string) => terminalPoint(v, viewTerminalKey(v, t))![0];
    // A heater's three cores, one cable: its earth a size smaller than its mark's, which it prints itself.
    const [cL, cN, cE] = [rail(L!.id, 6, 12, 26), rail(N!.id, 6, 15, 26), rail(EARTH_DIST, 6, 18, 26)];
    const heater = addPlant(p, "", "Frost heater", ["L", "N", "E"], { prefix: "E", points: [{ name: "Power", form: "supply-in", pins: ["L", "N", "E"], roles: { L: "line", N: "neutral", E: "earth" } }] });
    plant.cabled = heater;
    const hv = placePlantView(p, page.id, heater.id, [12, 66]);
    for (const [from, t] of [[cL, "L"], [cN, "N"], [cE, "E"]] as const) {
      const term = strip(at(hv, t), t === "E" ? "earth" : "plain");
      w([from, String(at(hv, t) - 6)], [term, "1"]);
      const core = w([term, "2"], [hv, t]);
      if (t === "E") wires.cableEarth = core;
    }
    parts.cable = add("screen", at(hv, "L"), 58, { params: { span: at(hv, "E") - at(hv, "L"), cable: "SWA", size: "4" } });
    setWires(p, page.id, [wires.cableEarth!.id], { size: "2.5" });
    // One multicore for two plants: their four cores under one mark, its label set across.
    const [c24, c0] = [rail(V24!.id, 40, 12, 70), rail(V0!.id, 40, 42, 70)];
    const dampers = ["Fire damper 1", "Fire damper 2"].map((what) => addPlant(p, "", what, ["1", "2"], { prefix: "B", points: [{ name: "Shut", form: "contact", pins: ["1", "2"], roles: { "1": "common", "2": "no" } }] }));
    const dv = dampers.map((c, i) => placePlantView(p, page.id, c.id, [44 + i * 14, 66]));
    /** A contact read by a relay: 24 V out to it by one terminal, back by the next. */
    const toRelay = (v: Element, out: string, back: string) => {
      const [a, b] = [strip(at(v, out)), strip(at(v, back))];
      const shut = add("coil", at(v, back) + 7, 30);
      w([c24, String(at(v, out) - 40)], [a, "1"]);
      w([a, "2"], [v, out]);
      w([v, back], [b, "2"]);
      w([b, "1"], [shut, "A1"]);
      w([shut, "A2"], [c0, String(shut.pos[0] - 40)]);
    };
    dv.forEach((v) => toRelay(v, "1", "2"));
    parts.multicore = add("screen", at(dv[0]!, "1"), 58, { params: { span: at(dv[1]!, "2") - at(dv[0]!, "1"), cable: "LSZH", size: "0.75", across: true } });
    // Two lamps' returns on 0 V: the second put a unit along from straight, by hand.
    for (const [i, label] of ["STRAIGHT", "BESIDE"].entries()) {
      const lamp = add("lamp", 78 + i * 8, 30, { label });
      w([c24, String(lamp.pos[0] - 40)], [lamp, "+V"]);
      const back = w([lamp, "-V"], [c0, String(lamp.pos[0] - 40)]);
      if (i) (wires.beside = back).tapBy = 1;
    }
    // A fan drawn in pieces: its Run on its own, its Fault and its Enable together, each saying where the other is.
    const fan = addPlant(p, "", "Garage extract fan", ["1", "2", "3", "4", "5", "6"], {
      prefix: "EF",
      points: [
        { name: "Run", form: "contact", pins: ["1", "2"], roles: { "1": "common", "2": "no" } },
        { name: "Fault", form: "contact", pins: ["3", "4"], roles: { "3": "common", "4": "no" } },
        { name: "Enable", form: "dry-in", pins: ["5", "6"], roles: { "5": "input", "6": "common" } },
      ],
    });
    plant.pieces = fan;
    parts.pieceRun = placePlantView(p, page.id, fan.id, [80, 66], undefined, ["Run"]);
    parts.pieceRest = placePlantView(p, page.id, fan.id, [98, 66], undefined, ["Fault", "Enable"]);
    // Its fault's two cores have no mark: only assumed to share a cable, and a mark is offered (v0.9 E687).
    toRelay(parts.pieceRest, "3", "4");
    parts.siteBox = placeSite(p, page.id, siteLan.id, [122, 62]);
    note(113, 10, [
      "CABLES (v0.9 E687): the frost heater's",
      "three cores marked SWA 3C 4mm², its",
      "earth 2.5mm² of its own; one LSZH 4C",
      "0.75mm² for two dampers, its label",
      "across. A slash on each core, a line",
      "joining them, nothing electrical.",
      "Schedules has each as it's marked. The",
      "fan's Fault has no mark, so its cable's",
      "only assumed: pick it, and Properties",
      "offers one, Mark them as a cable.",
      "BESIDE (v0.9 E750): its return lands a",
      "unit along; Reset route puts it back.",
      "PIECES (v0.9 E743): the fan's Run on its",
      "own, its Fault and Enable together, each",
      "saying where the other is: double-click",
      "that to go there.",
      "SITE LAN (v0.9 E772): a socket an uplink.",
    ]);
    renumber(p);
    refreshConductors(p);
    routePage(avoid, cableSheet);
  }
  // v0.9 E860 and E861: what a link arrow says with nothing typed on it, and its words on end. Both ends of each pair are
  // here.
  const arrowSheet = sheet("Link arrows");
  page = arrowSheet;
  {
    setBoundary(p, page.id, 62);
    const [r24a, r0a] = [rail(V24!.id, 6, 8, 134), rail(V0!.id, 6, 54, 134)];
    const top = (x: number): [Element, string] => [r24a, String(x - 6)];
    /** A lamp over 0 V. */
    const lampAt = (x: number, label: string) => {
      const h = add("lamp", x, 42, { label });
      w([h, "-V"], [r0a, String(x - 6)]);
      return h;
    };
    /** A pair of arrows: one leaving its wire, one arriving on the other's. */
    const pair = (from: [Element, string], a: Vec, b: Vec, to: [Element, string], label = "", into: Partial<Element> = {}): [Element, Element] => {
      const [src, dst] = [add("link", a[0], a[1], { label }), add("link", b[0], b[1], { ...into, params: { source: false, ...into.params } })];
      w(from, [src, "1"]);
      w([dst, "1"], to);
      pairLinkEnds(p, src.id, dst.id);
      return [src, dst];
    };
    const onEnd: Partial<Element> = { params: { ptext: "down" } };
    // Words on end (v0.9 E861): three over a fan's terminals, 3 apart. Its run's two wires and its earth's.
    const fan = addPlant(p, "", "Store extract fan", ["1", "2", "E"], { prefix: "EF", points: [{ name: "Run", form: "contact", pins: ["1", "2"], roles: { "1": "common", "2": "no" }, goesTo: "panel" }] });
    plant.arrowed = fan;
    const fv = placePlantView(p, page.id, fan.id, [70, 74]);
    const over = (["1", "2", "E"] as const).map((pin) => {
      const t = add("terminal", terminalPoint(fv, pin)![0], 62, { params: { strip: "X36", function: pin === "E" ? "earth" : "plain" } });
      w([t, "2"], [fv, pin]);
      return t;
    });
    const end = (i: number): Vec => [over[i]!.pos[0], 46];
    const running = lampAt(88, "RUNNING");
    parts.arrowRun = pair(top(66), [66, 14], end(0), [over[0]!, "1"], "", onEnd)[0];
    parts.arrowLamp = pair([over[1]!, "1"], end(1), [88, 30], [running, "+V"])[1];
    const earth = add("earth", 82, 24, { params: { type: "protective" } });
    parts.arrowEarth = pair([over[2]!, "1"], end(2), [82, 16], [earth, "E"])[1];
    for (const e of page.elements.filter((x) => x.symbol === "link" && x.pos[1] === 46)) e.params.ptext = "down";
    // One on a level wire, and one dragged clear, then turned.
    parts.arrowLevel = pair(top(114), [114, 14], [110, 36], [lampAt(122, "LEVEL"), "+V"], "", onEnd)[1];
    parts.arrowDragged = pair(top(128), [128, 14], [134, 30], [lampAt(134, "DRAGGED"), "+V"], "", onEnd)[1];
    updateElement(p, page.id, parts.arrowDragged.id, { labelAt: [2.5, 2] });
    // Nothing typed (v0.9 E860): a part, a button's output to a relay's coil; a rail; a wire teed to two lamps; one typed;
    // one not linked.
    const pb = add("pushbutton", 10, 14, { label: "RUN" });
    w(top(10), [pb, "13"]);
    const k = add("coil", 18, 42);
    w([k, "A2"], [r0a, "12"]);
    [parts.arrowPart, parts.arrowCoil] = pair([pb, "14"], [10, 26], [18, 34], [k, "A1"]);
    parts.arrowRail = pair(top(34), [34, 14], [34, 30], [lampAt(34, "FED"), "+V"])[1];
    const [one, two] = [lampAt(50, "ONE"), lampAt(60, "TWO")];
    const pulled = add("contact", 50, 13);
    linkContact(p, pulled.id, k.id);
    w(top(50), [pulled, "13"]);
    parts.arrowTeed = pair([pulled, "14"], [50, 20], [50, 28], [one, "+V"])[0];
    const fork = splitSegment(p, page.id, page.segments.at(-1)!.id, [50, 34]);
    w([fork, "j"], [two, "+V"]);
    [parts.arrowTyped, parts.arrowSame] = pair(top(98), [98, 14], [102, 30], [lampAt(102, "TYPED"), "+V"], "TO TYPED");
    const lone = add("link", 24, 14);
    w(top(24), [lone, "1"]);
    parts.arrowLone = lone;
    note(4, 66, [
      "NOTHING TYPED (v0.9 E860): each says what its wire lands on at its other end, then",
      "where: the button's output, the relay's coil; the rail; the nearer of the two lamps its",
      "wire's teed to, and one more; the fan's Run, read through its terminal; Earth. TO TYPED",
      "has a label typed, so both its ends say that: clear it and they go back. The one not",
      "linked says its own place, struck through.",
      "ON END (v0.9 E861): the three over the fan's terminals read up the page past their tips:",
      "Properties, Look, Text, for one or as many as are picked. LEVEL's hangs from its wire;",
      "DRAGGED's keeps the place it was dragged to.",
    ]);
    renumber(p);
    refreshConductors(p);
    routePage(avoid, arrowSheet);
  }
  // v0.9 E859: CP-02's heat pump 2 as it was before its two relays were interlocked. Both of the controller's outputs are fed
  // from the one wire and each comes back to its own relay, so either relay in by hand feeds the other through them.
  const backfeedSheet = sheet("Heat pump, heating and cooling together");
  page = backfeedSheet;
  {
    setBoundary(p, page.id, 62);
    const [r24b, r0b] = [rail(V24!.id, 6, 8, 96), rail(V0!.id, 6, 54, 96)];
    const hoa = add("selector", 20, 15, { label: "HEAT PUMP", params: { positions: "3", poles: 2, made: "1;2", pos1: "HAND", pos0: "OFF", pos2: "AUTO", table: false } });
    // Its label on two lines (v0.9 E900): its positions under both.
    const mode = add("selector", 20, 28, { label: "HEAT PUMP MODE", params: { positions: "2", poles: 2, made: "0;1", pos1: "COOLING", pos0: "HEATING", table: false, labelWidth: 7 } });
    for (const [pole, x] of [["13", 20], ["23", 23]] as const) w([r24b, String(x - 6)], [hoa, pole]);
    w([hoa, "14"], [mode, "11"]);
    w([hoa, "14"], [mode, "23"]);
    // The controller's two outputs, out of Auto and back to each relay.
    const outs2 = addModule(p, ctrl.id, { type: "do", channels: 2, pattern: { ids: "C NO", group: "DO#", form: "contact", roles: { C: "common", NO: "no" }, outType: "relay", maxA: 2 } });
    const ov = placePlantView(p, page.id, outs2.id, [52, 28]);
    const out = (ch: string) => outs2.points!.find((q) => q.name === ch)!.pins;
    plant.backfeed = outs2;
    const pump = addPlant(p, "", "Heat pump, heating and cooling", ["1", "2", "3", "4"], {
      prefix: "HP",
      points: [
        { name: "Heating enable", form: "dry-in", pins: ["1", "2"], roles: { "1": "input", "2": "common" }, goesTo: "panel" },
        { name: "Cooling enable", form: "dry-in", pins: ["3", "4"], roles: { "3": "input", "4": "common" }, goesTo: "panel", signal: "230 V AC" },
      ],
    });
    plant.heatPump = pump;
    const pv = placePlantView(p, page.id, pump.id, [84, 74]);
    for (const [i, x] of [14, 32].entries()) {
      const k = add("coil", x, 46, { label: ["HEATING", "COOLING"][i]! });
      w([k, "A2"], [r0b, String(x - 6)]);
      w([mode, ["12", "24"][i]!], [k, "A1"]);
      const [c, no] = out(`DO${i + 1}`);
      w([hoa, "24"], [ov, c!]);
      w([ov, no!], [k, "A1"]);
      // Its contact makes the heat pump's own input, out through two terminals.
      const pins = [["1", "2"], ["3", "4"]][i]!;
      const made = add("contact", terminalPoint(pv, pins[1]!)![0], 44);
      linkContact(p, made.id, k.id);
      for (const [j, end] of ["14", "13"].entries()) {
        const t = add("terminal", terminalPoint(pv, pins[1 - j]!)![0], 62, { params: { strip: "X37" } });
        // The heat pump's own voltage, switched here: *External ELV*'s violet, and *External LV*'s yellow where its point's
        // *Signal* says it's a low one (v0.9 E921, E952).
        w([made, end], [t, "1"]);
        w([t, "2"], [pv, pins[1 - j]!]);
      }
      parts[i ? "relayCool" : "relayHeat"] = k;
    }
    Object.assign(parts, { pumpHand: hoa, pumpMode: mode });
    note(106, 8, [
      "HEATING AND COOLING (v0.9 E859): CP-02's",
      "heat pump 2 as it was. Both outputs are",
      "fed from the one wire, and each comes",
      "back to its own relay.",
      "Simulate: Hand, and only Heating's in.",
      "Switch on both outputs: Cooling's comes",
      "in too, fed back through Heating's output",
      "and on through its own. Auto with both",
      "on is the same.",
      "On CP-02 each relay's closed contact is",
      "in the wire back from the other's output,",
      "and nothing brings the two in together.",
      "POWER (v0.9 E893): under each output only",
      "the relays it can feed, not all that's on",
      "the rail, and Check says nothing of its",
      "2 A.",
      "TWO LINES (v0.9 E900): HEAT PUMP MODE's",
      "positions are under its label's second.",
      "EXTERNAL (v0.9 E952): the heat pump's own",
      "voltage through each contact, extra-low",
      "on Heating's, violet, and mains on",
      "Cooling's, yellow: its Signal is Relay,",
      "230 V AC.",
    ]);
    renumber(p);
    refreshConductors(p);
    routePage(avoid, backfeedSheet);
  }
  // v0.9 E862 to E865, E875: the logic read off the wiring, a case at a time.
  const logicSheet = sheet("Logic");
  page = logicSheet;
  {
    const conductor = (name: string) => p.distributions.find((d) => d.name === name && !d.from)!.id;
    /** A rail from `x`, and a place on it. */
    const bar = (dist: string, x: number, y: number, length: number) => { const r = rail(dist, x, y, length); return (k: number): [Element, string] => [r, String(k - x)]; };
    /** Down from one place to another, each part wired top to foot. */
    const through = (from: [Element, string], els: Element[], to: [Element, string]) => {
      let at = from;
      for (const e of els) {
        const [a, b] = [...localGeometry(e, "").terminals].sort((s, t) => s.at[1] - t.at[1]);
        w(at, [e, a!.name]);
        at = [e, b!.name];
      }
      w(at, to);
    };
    const lit = (x: number, label: string, from: [Element, string], foot: [Element, string]) => through(from, [add("lamp", x, 42, { label })], foot);
    /** A junction on the wire last drawn. */
    const fork = (at: Vec): [Element, string] => [splitSegment(p, page.id, page.segments.at(-1)!.id, at), "j"];
    const [live, zero] = [bar(V24!.id, 6, 8, 50), bar(V0!.id, 6, 50, 50)];
    // A relay that holds itself in.
    const stop = add("pushbutton", 14, 15, { label: "STOP", params: { contact: "nc" } });
    const start = add("pushbutton", 14, 29, { label: "START" });
    const held = (parts.logicHeld = add("coil", 14, 42, { label: "FAN" }));
    w(live(14), [stop, "11"]);
    w([stop, "12"], [start, "13"]);
    const split = fork([14, 22]);
    w([start, "14"], [held, "A1"]);
    const own = add("contact", 24, 29);
    linkContact(p, own.id, held.id);
    through(split, [own], fork([14, 35]));
    lit(32, "FAN ON", fork([24, 35]), zero(32));
    w([held, "A2"], zero(14));
    markRight(p, [lineFor(logicOf(p), held.id)!]);
    // A rail joined to the one it's made from by wire alone.
    const joined = bar(addSwitchedLine(p, V24!.id, { name: "JOINED" }).id, 44, 21, 12);
    w(live(48), joined(48));
    lit(52, "JOINED", joined(52), zero(52));
    // One through a fuse, as it's meant, that another supply comes to as well.
    const [l, n, other] = [bar(conductor("L"), 70, 8, 12), bar(conductor("N"), 70, 50, 22), bar(conductor("DL"), 90, 8, 8)];
    const two = bar(addSwitchedLine(p, conductor("L"), { name: "TWO" }).id, 70, 21, 28);
    through(l(74), [add("fuse", 74, 14, { params: { rating: "2A" } })], two(74));
    lit(80, "TWO", two(80), n(80));
    const test = (parts.logicTest = add("pushbutton", 94, 14, { label: "TEST" }));
    through(other(94), [test], two(94));
    // Two pumps: one kept out by the other, and the other by nothing.
    const [on2, off2] = [bar(V24!.id, 108, 8, 32), bar(V0!.id, 108, 50, 32)];
    const [a, b] = [(parts.logicA = add("coil", 114, 42, { label: "PUMP A" })), (parts.logicB = add("coil", 130, 42, { label: "PUMP B" }))];
    const keep = add("contact", 114, 29, { params: { contact: "nc" } });
    linkContact(p, keep.id, b.id);
    const runB = (parts.logicRunB = add("pushbutton", 130, 16, { label: "RUN B" }));
    through(on2(114), [add("pushbutton", 114, 16, { label: "RUN A" }), keep], [a, "A1"]);
    through(on2(130), [runB], [b, "A1"]);
    for (const [k, x] of [[a, 114], [b, 130]] as const) w([k, "A2"], off2(x));
    askNever(p, a.id, [{ ref: b.id, on: true }]);
    askNever(p, b.id, [{ ref: test.id, on: true }]);
    // Marked right while it had Pump A's contact in it, which has gone since.
    markRight(p, [{ id: b.id, when: { op: "and", of: [{ op: "is", kind: "input", ref: runB.id, on: true, by: [] }, { op: "is", kind: "relay", ref: a.id, on: false, by: [] }] } }]);
    note(4, 58, [
      "LOGIC (v0.9 E862 to E865): Logic…, beside this sheet, reads the wiring back.",
      "FAN: STOP not pressed, and START or FAN's own contact: it keeps itself in.",
      "FAN ON goes with it. FAN's marked right, as it's wired.",
      "JOINED is wired straight to 24V: an error, as nothing switches it (v0.9 E875).",
      "TWO is through a fuse, as it's meant, and another supply comes to it through TEST:",
      "an error, drawn beside what's right.",
      "PUMP A is never on while PUMP B is in: held by the wiring, B's closed contact.",
      "PUMP B is never on while TEST's pressed: nothing in its wiring looks at TEST, so",
      "the contact that's missing is drawn in, dashed. It's changed since it was marked",
      "right, too: it had PUMP A's contact in it then.",
      "Functions, in Test sheets (E867): FAN has a row for coming in, and one for staying in.",
      "In Simulate (E866) a block follows its contact, and a press on it works it. RUN B",
      "pressed with TEST held is a fault: PUMP B, never on while TEST is, has come on.",
    ]);
    // Two points on each other's channels (v0.9 E927), as CP-02's second heat pump's would be: each output's relay is behind the
    // other's closed contact, so what each is on only holds it off.
    const outs = addModule(p, ctrl.id, { type: "do", channels: 2, pattern: { ids: "C NO", group: "DO#", form: "contact", roles: { C: "common", NO: "no" }, outType: "relay", maxA: 2 } });
    const ov = placePlantView(p, page.id, outs.id, [69, 71]);
    const swapped = (plant.swapped = addPlant(p, "", "Heat pump, its two swapped", ["1", "2", "3", "4"], {
      prefix: "HP",
      points: [
        { name: "Heating enable", form: "dry-in", pins: ["1", "2"], roles: { "1": "input", "2": "common" }, goesTo: "relay" },
        { name: "Cooling enable", form: "dry-in", pins: ["3", "4"], roles: { "3": "input", "4": "common" }, goesTo: "relay" },
      ],
    }));
    const sv = placePlantView(p, page.id, swapped.id, [128, 76]);
    const [feed, foot] = [bar(V24!.id, 66, 85, 12), bar(V0!.id, 91, 79, 24)];
    const at = [111, 95];
    const pair = at.map((x, i) => add("coil", x, 74, { label: ["HEATING", "COOLING"][i]! }));
    for (const [i, x] of at.entries()) {
      const [c, no] = outs.points!.find((q) => q.name === `DO${i + 1}`)!.pins;
      const shut = add("contact", x, 67, { params: { contact: "nc" } });
      linkContact(p, shut.id, pair[1 - i]!.id);
      const from = terminalPoint(ov, no!)!;
      w(feed(terminalPoint(ov, c!)![0]), [ov, c!]);
      // Round what's between, by hand: under the names of what's on each channel, and over into the relay's contact.
      const [low, side] = [[82, 121], [75, 88]][i]!;
      const out = w([ov, no!], [shut, "21"]);
      Object.assign(out, { route: "manual", points: [from, [from[0], low], [side, low], [side, 63], [x, 63], terminalPoint(shut, "21")!] });
      if (i) setWireLabelAt(p, page.id, out.id, 0.25);
      through([shut, "22"], [pair[i]!], foot(x));
      const pins = [["1", "2"], ["3", "4"]][i]!;
      const made = add("contact", terminalPoint(sv, pins[1]!)![0], 70);
      linkContact(p, made.id, pair[i]!.id);
      w([made, "14"], [sv, pins[1]!]);
      // Round its own number.
      const [top, pin, by] = [terminalPoint(made, "13")!, terminalPoint(sv, pins[0]!)!, [123, 132.5][i]!];
      Object.assign(w([made, "13"], [sv, pins[0]!]), { route: "manual", points: [top, [top[0], 65], [by, 65], [by, 74], [pin[0], 74], pin] });
      allocate(p, swapped.id, ["Heating enable", "Cooling enable"][i]!, { module: outs.id, point: `DO${2 - i}` });
    }
    note(88, 53, [
      "A POINT'S CHANNEL (v0.9 E927): the heat pump's heating and",
      "cooling are on each other's outputs. Check says so of both,",
      "and one press of Swap with puts them right.",
    ]);
    renumber(p);
    refreshConductors(p);
    routePage(avoid, logicSheet);
  }
  // ---------------------------------------------------------------------------
  // Sheet 50: a wire, its way round a part (v0.9 E902)
  const wireSheet = sheet("Wires");
  page = wireSheet;
  {
    const bar = (dist: string, x: number, y: number, length: number) => { const r = rail(dist, x, y, length); return (k: number): [Element, string] => [r, String(k - x)]; };
    // A relay wired back up to a rail over it, its wire clear of its box and its contact table over past that; and its
    // contact fed from a rail under it, the wire round it.
    const [live, zero] = [bar(V24!.id, 6, 8, 52), bar(V0!.id, 6, 12, 52)];
    const under = rail(V24!.id, 6, 48, 10);
    const relay = (x: number, label: string, params: Record<string, ParamValue> = {}) => {
      const button = add("pushbutton", x - 10, 18, { label: "ON" });
      const coil = add("coil", x, 28, { label, params });
      w(live(x - 10), [button, "13"]);
      w([button, "14"], [coil, "A1"]);
      w([coil, "A2"], zero(x));
      return coil;
    };
    const clear = (parts.wireClear = relay(22, "CLEAR"));
    const fed = (parts.wireRound = add("contact", 12, 40));
    linkContact(p, fed.id, clear.id);
    w([under, "6"], [fed, "13"]);
    // Its colour past the wire, which goes over where it was.
    updateElement(p, page.id, under.id, { codeAt: { end: "left", at: 6.5 } });
    const lamp = add("lamp", 24, 50, { label: "ROUND" });
    w([fed, "14"], [lamp, "+V"]);
    const foot = bar(V0!.id, 20, 56, 38);
    w([lamp, "-V"], foot(24));
    // The same with no room beside it: a wire down past it, so it stays as it was routed. Its table's past that, by hand.
    const tight = (parts.wireTight = relay(46, "TIGHT", { xrefDx: 3.5 }));
    const past = add("contact", 49, 38);
    linkContact(p, past.id, tight.id);
    w(live(49), [past, "13"]);
    const lit = add("lamp", 49, 50, { label: "PAST" });
    w([past, "14"], [lit, "+V"]);
    w([lit, "-V"], foot(49));
    note(4, 62, [
      "WIRES, THEIR WAY (v0.9 E902): CLEAR's relay is wired back up to 0V over it. The wire",
      "runs straight, clear of the relay's box, and its contact table is over past it.",
      "Its contact is fed from the 24V under it: the wire goes round it, not through it.",
      "TIGHT's has a wire down past it: no room to move over, so it's just inside the box.",
    ]);
    // Three of the door's label plates, shown here (v0.9 E926): one as it starts, its words a tag's size; one with lamps
    // through it, their legends on it, made smaller by its corner; and one made bigger.
    const plateOf = (text: string) => doorFront.gaItems!.find((it) => it.kind === "label" && it.text === text)!;
    const show = (text: string, x: number, y: number, w = shownStart(plateOf(text))) => add(SHOWN_PLATE, x, y, { params: { plate: plateOf(text).id, w } });
    parts.plateStart = show("ELECTRICITY", 72, 8);
    parts.plateSmall = show("FILTERS", 116, 8, 28);
    parts.plateBig = show("CAUTION\n\nTWO SUPPLIES", 72, 30, 64);
    note(72, 54, [
      "LABEL PLATES SHOWN (v0.9 E926): three of the door's, in their colours, as they're made:",
      "FILTERS with its lamps' legends and holes. Any size, by its corner, its shape kept. One",
      "to make of each, as before. Changed on the door, they change here; deleted, they go.",
    ]);
    // Where a wire's size changes (v0.9 E921, E928): Mains' 2.5 taken down to 1.0 past a breaker with one pole, its neutral
    // the same all the way back to the rail, and past one with two, its neutral down there with it; and Controls' 1.0 to
    // 0.75 past a fused terminal, its return back up to 1.0 at a terminal.
    const [mL, mN, mBack] = [bar(L!.id, 72, 65, 30), bar(N!.id, 72, 68, 30), bar(N!.id, 72, 85, 16)];
    const breaker = (x: number, label: string, poles: number) => {
      const q = add("isolator", x, 71, { label, params: { function: "breaker", poles, rating: "6A" } });
      w(mL(x), [q, "1"]);
      return q;
    };
    const one = (parts.stepOne = breaker(80, "ONE POLE", 1));
    const oneLamp = add("lamp", 80, 80, { label: "FOLLOWS" });
    wires.stepOne = w([one, "2"], [oneLamp, "+V"]);
    wires.stepBack = w([oneLamp, "-V"], mBack(80));
    const two = (parts.stepTwo = breaker(96, "TWO POLES", 2));
    w(mN(98), [two, "3"]);
    const twoLamp = add("lamp", 92, 80, { label: "WITH IT" });
    wires.stepTwo = w([two, "2"], [twoLamp, "+V"]);
    // Round the outside of it, by hand.
    wires.stepTwoBack = w([twoLamp, "-V"], [two, "4"]);
    const [from, to] = [terminalPoint(twoLamp, "-V")!, terminalPoint(two, "4")!];
    Object.assign(wires.stepTwoBack, { route: "manual", points: [from, [from[0], from[1] + 1], [to[0], from[1] + 1], to] });
    const [c24, c0] = [bar(V24!.id, 112, 65, 30), bar(V0!.id, 112, 85, 30)];
    const fuse = add("terminal", 124, 71, { params: { strip: "X38", function: "fuse", rating: "1A" } });
    const third = add("lamp", 124, 76, { label: "AT A TERMINAL" });
    const foot2 = (parts.stepTerminal = add("terminal", 124, 81, { params: { strip: "X38" } }));
    w(c24(124), [fuse, "1"]);
    wires.stepThird = w([fuse, "2"], [third, "+V"]);
    wires.stepThirdBack = w([third, "-V"], [foot2, "1"]);
    wires.stepUp = w([foot2, "2"], c0(124));
    refreshConductors(p);
    setWires(p, page.id, [wires.stepOne.id, wires.stepTwo.id], { size: "1.0" });
    setWires(p, page.id, [wires.stepThird.id], { size: "0.75" });
    setWires(p, page.id, [wires.stepUp.id], { size: "1.0" });
    note(4, 73, [
      "SIZES (v0.9 E921, E928): Mains is 2.5, Controls 1.0. A size is set once, and prints there:",
      "FOLLOWS' wire is 1.0 past its breaker, and its neutral with it, as far as the rail. WITH IT's",
      "neutral goes down in the breaker. AT A TERMINAL's is 0.75, then 1.0 past X38. So Check",
      "says N has nowhere to step down for FOLLOWS, its breaker having one pole; not for 0V.",
    ]);
    renumber(p);
    refreshConductors(p);
    routePage(avoid, wireSheet);
  }
  // Every power point given its voltage (v0.9 E611, required): its device's where it says, else what it is: the
  // three-phase points with no device 400 V AC; the 24 V actuators, the active sensors and the routers on Controls (24 V
  // AC) with +V and 0V drawn, either (AC/DC), as such kit is; the rest as fed.
  giveVoltages(p, {
    "B33-5": "24 V AC/DC",
    "B33-13": "24 V AC/DC",
    "B33-28": "24 V AC/DC",
    "E34-13": "230 V AC",
    [plant.cabled!.tag]: "230 V AC",
    "E34-21": "230 V AC",
    "EF-45-32": "230 V AC",
    "EF-45-41": "230 V AC",
    "M1-25": "400 V AC",
    "M5-34": "24 V AC/DC",
    "M6-64": "400 V AC",
    "M7-17": "400 V AC",
    "M10-51": "400 V AC",
    "M33-43": "24 V AC/DC",
    "M36-39": "230 V AC",
    "M36-54": "400 V AC",
    "M37-11": "230 V AC",
    "M37-36": "400 V AC",
    "T40-50": "400 V AC",
    "T40-50A": "400 V AC",
    "U11-21": "24 V AC/DC",
    "U11-21A": "24 V AC/DC",
    "U11-41": "24 V AC/DC",
    "U18-11": "24 V DC",
    "U20-9": "24 V DC",
  });
  // *Supplies*' built-in rows (v0.9 E921, E952): signals pink and external ELV violet, 0.75 mm²; external LV yellow, 1.0. Last,
  // as what's on each is read from the whole drawing.
  setWireRow(p, "signals", { colour: "Pk", size: "0.75" });
  setWireRow(p, "external-elv", { colour: "Vt", size: "0.75" });
  setWireRow(p, "external-lv", { colour: "Ye", size: "1.0" });
  // A network's blocks brought up to their wires, as Ferrule does as it opens one (v0.9 E771).
  syncSetBlocks(p);
  arrangeAsNet(p);
  return {
    project: p,
    sheets: { cables: cableSheet, current, nosource, field, numbers, views, check, text, contacts, chain, door, feeds, doorFront, doorPlate: doorPlate!, backup, details, wtext, devices, network: netSheet, netDiagram, run: runSheet, plates: doorFront, insideDoor, filters: filterSheet, plateDetails, legends: legendSheet, netEquipment: eqSheet, fields: fieldsSheet, fields2: fieldsSheet2, blank, below, rightSide, pan: panSheet, board: boardSheet, sockets: socketSheet, title: titleSheet, stacked: stackSheet, family: familySheet, sensors: sensorSheet, earthWires: earthSheet, logic: logicSheet, wires: wireSheet },
    ga,
    parts,
    wires,
    plant,
  };
}

/** Built once a test run, each test given a copy (E851). */
export const buildKs01 = once("ks01", build);
