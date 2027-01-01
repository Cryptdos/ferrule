/**
 * The DB-01 fixture (docs/benchmark-db01.md): a 14-sheet three-phase
 * distribution board, redrawn generically from a set the user supplied.
 * Every name in it is invented: the building, the client, the plant, the
 * makers and the parts.
 *
 * Drawn entirely through the core operations, as the editor and the MCP
 * tools draw. Tags and wire numbers come from Renumber.
 *
 * - A four-pole main isolator, its supply by others, onto a rail for each
 *   line and the neutral, and a local earth bar, carried across the sheets
 *   by their names at both ends.
 * - Six three-phase ways: one through an energy meter in the panel (a
 *   *Through* point for each line and the neutral, its comms port on a
 *   Modbus network) to plant by others; one to an extract fan; one split to
 *   its lines, L1 feeding an anti-condensation heater through a panel
 *   thermostat; the rest spare, their breakers drawn and noted.
 * - The cover's wire sizes table, a revision list with its status, the door
 *   with its rain hood, danger label plate and panel data, the backplate.
 */
import { fillDevicesFromParts } from "./devicefill";
import { isStripCand, layStripAt, withStrips } from "./strips";
import type { Avoid } from "libavoid-js";
import { refreshConductors } from "../core/conductors";
import { addSystem, setPlantDesign } from "../core/design";
import { addNetwork, putOnNetwork } from "../core/network";
import { setAddress, setNetworkSetting } from "../core/addresses";
import { GA_ORIGIN, fitScale, gaCandidates } from "../core/ga";
import { UNIT_MM } from "../core/geometry";
import { type Element, type IoPoint, type Page, type ParamValue, type PinRole, type PlantItem, type PlantMark, type Project, EARTH_DIST, newProject } from "../core/model";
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
  addSection,
  addSupply,
  conductorsOf,
  connect,
  placePlantView,
  setBoundary,
  setWires,
  setDevices,
  setFlip,
  setGroupSide,
  updateDistribution,
  updateProjectInfo,
  updateRevision,
  setWireKind,
  setStripSettings,
} from "../core/ops";
import { deviceRows, newDeviceFor } from "../core/devicerows";
import type { ProjectDevice } from "../core/devices";
import { renumber } from "../core/renumber";
import { routePage } from "../core/routing";
import { terminalPoint } from "../core/symbols";
import { syncSetBlocks } from "../core/runs";
import { slideCodesClear } from "./railcodes";
import { giveVoltages } from "./voltages";
import { once } from "./once";

type End = [Element, string];

interface Db01 {
  project: Project;
  /** Plant by a short name, for tests. */
  plant: Record<string, PlantItem>;
  /** Parts by a short name, for tests. */
  parts: Record<string, Element>;
}

// The board's boundary and where the plant it feeds hangs below it.
const B = 60;
const F = 68;
// The rails across the top of each distribution sheet: L1, L2, L3, N and the earth bar.
const RY = [5, 7, 9, 11, 13];
const RX = 6;
const RLEN = 136;

function build(avoid: Avoid | null): Db01 {
  const p = newProject("db-01", "Example Office Building");
  updateProjectInfo(p, {
    panelName: "DB-01 MECHANICAL DISTRIBUTION BOARD",
    client: "Example Client",
    jobNo: "J0004",
    drawingNo: "DB01-E",
    drawnBy: "FERRULE",
    drawnDate: "30/11/26",
  });
  // A fixed serial (v0.8 E7), so the fixture prints the same every build; one added from the project list gets its own.
  p.project.serialNo = "100-2026-002";
  updateRevision(p, 0, { date: "30/11/26", drawnBy: "FERRULE", description: "First issue", status: "Issued for construction" });

  const MECH = addSystem(p, "Mechanical services");
  const sys = (it: PlantItem) => {
    setPlantDesign(p, it.id, { system: MECH });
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

  // --- Plant -----------------------------------------------------------------------------
  // The energy meter in the panel: each line and the neutral pass through it, in on one terminal
  // and out on the next; its comms port on the metering bus.
  const EM = marked(
    addPlant(p, "EM-01", "Energy meter, three phase, direct connected", ["1", "3", "5", "7", "2", "4", "6", "8", "D+", "D-", "0V"], {
      // The supply in along the top, out along the bottom (placed on the sheet), the comms port on the right.
      pins: {
        ...Object.fromEntries(["1", "3", "5", "7"].map((t) => [t, { group: "IN" }])),
        ...Object.fromEntries(["2", "4", "6", "8"].map((t) => [t, { group: "OUT" }])),
        "D+": { group: "RS-485", port: true },
        "D-": { group: "RS-485", port: true },
        "0V": { group: "RS-485", port: true },
      },
      points: [
        pt("L1", "through", ["1", "2"], ["in", "out"]),
        pt("L2", "through", ["3", "4"], ["in", "out"]),
        pt("L3", "through", ["5", "6"], ["in", "out"]),
        pt("N", "through", ["7", "8"], ["in", "out"]),
        pt("Modbus", "comms", ["D+", "D-", "0V"]),
      ],
    }),
    "meter",
  );
  setPlantDesign(p, EM.id, { inPanel: true, connects: "comms", protocol: "Modbus RTU" });
  // The anti-condensation heater in the panel, on its thermostat.
  const HTR = addPlant(p, "HTR-01", "Anti-condensation heater, 30 W", ["L", "N"], { prefix: "E", points: [pt("Power", "supply-in", ["L", "N"], ["line", "neutral"])] });
  setPlantDesign(p, HTR.id, { inPanel: true });
  // What the ways feed, in the field: power only.
  const load = (tag: string, desc: string, mark?: PlantMark) => {
    const it = sys(addPlant(p, tag, desc, ["L1", "L2", "L3", "N", "E"], { points: [pt("Power", "supply-in", ["L1", "L2", "L3", "N", "E"], ["line", "line", "line", "neutral", "earth"])] }));
    if (mark) marked(it, mark);
    return it;
  };
  const AHU = load("AHU-02", "Toilet air handling unit, 400 V");
  const EF = load("EF-02", "Kitchenette extract fan, 400 V", "fan");

  // --- Supply and its conductors -----------------------------------------------------------
  const mains = addSupply(p, {
    name: "Mains",
    voltage: 400,
    system: "3ph-n",
    conductors: [
      { name: "L1", colour: "Bn" },
      { name: "L2", colour: "Bk" },
      { name: "L3", colour: "Gy" },
      { name: "N", colour: "Bu" },
    ],
  });
  const [L1, L2, L3, N] = conductorsOf(p, mains.id).map((d) => ({ id: d.id })) as [{ id: string }, { id: string }, { id: string }, { id: string }];
  for (const d of [L1, L2, L3, N]) updateDistribution(p, d.id, { size: "2.5" });

  // --- The metering bus ----------------------------------------------------------------------
  const bus = addNetwork(p, "bus", "Modbus RTU");
  bus.name = "Metering bus";
  putOnNetwork(p, [EM.id], bus.id);
  setNetworkSetting(p, bus.id, "baud", "9600");
  setNetworkSetting(p, bus.id, "framing", "8N1");
  setAddress(p, EM.id, bus.id, "unit", "1");

  // --- Drawing helpers ---------------------------------------------------------------------
  let page: Page = p.pages[0]!;
  const add = (symbol: string, x: number, y: number, opts: { rot?: 0 | 90 | 180 | 270; label?: string; params?: Record<string, ParamValue>; sizeRows?: { name: string; colour: string; size: string }[] } = {}) =>
    addElement(p, page.id, symbol, [x, y], opts);
  const w = (a: End, b: End) => connect(p, page.id, [a[0].id, a[1]], [b[0].id, b[1]]);
  const tap = (rail: Element, x: number): End => [rail, String(x - rail.pos[0])];
  // A module placed with nothing named shows every channel still free (v0.8 E94: a view placed by hand starts blank).
  const view = (it: PlantItem, x: number, y: number, show?: string[]) => placePlantView(p, page.id, it.id, [x, y], show);
  const xOf = (v: Element, pin: string) => terminalPoint(v, pin)![0];
  const text = (x: number, y: number, s: string, size = "note", align = "start", width = 0) => {
    const mark = size === "title" ? "# " : size === "heading" ? "## " : "";
    return add("text", x, y, { label: s.split("\n").map((l) => (l && mark ? mark + l : l)).join("\n"), params: { align, ...(width ? { width } : {}) } });
  };
  /** The five bars across the top of a distribution sheet, named at both ends. */
  const bars = () => {
    const [l1, l2, l3, n] = [L1, L2, L3, N].map((d, i) => add("rail", RX, RY[i]!, { params: { dist: d.id, length: RLEN, bothEnds: true } }));
    // The earth bar, on the panel's Earth (v0.8 E149): dash-dot, the earth sign by its name.
    const e = add("rail", RX, RY[4]!, { params: { dist: EARTH_DIST, length: RLEN, bothEnds: true } });
    return { l1: l1!, l2: l2!, l3: l3!, n: n!, e };
  };
  type Bars = ReturnType<typeof bars>;
  const breaker = (x: number, y: number, poles: number, label: string) => add("isolator", x, y, { label, params: { function: "breaker", poles, operator: "none" } });
  /** A three-pole breaker at x, its poles tapped off L1, L2 and L3. */
  const threePole = (b: Bars, x: number, y: number, label: string) => {
    const q = breaker(x, y, 3, label);
    w(tap(b.l1, x), [q, "1"]);
    w(tap(b.l2, x + 3), [q, "3"]);
    w(tap(b.l3, x + 6), [q, "5"]);
    return q;
  };
  const sheet = (title: string) => {
    page = addPage(p, title);
    setBoundary(p, page.id, B);
    addSection(p, page.id, title.toUpperCase(), [2, 2, 146, B - 4]);
    return page;
  };
  /** A wire out to the field: through a terminal of the outgoing strip, at the boundary straight above the plant's pin. */
  const out = (from: End, v: Element, pin: string, fn = "plain") => {
    const t = add("terminal", xOf(v, pin), B, { params: { function: fn, strip: "X1" } });
    w(from, [t, "1"]);
    w([t, "2"], [v, pin]);
    return t;
  };
  const notFitted = (x: number, y: number) => text(x, y, "BREAKER\nNOT FITTED");

  // ===========================================================================
  // Sheet 1: cover. The wire sizes and colours, the field terminal note, the title.
  page.title = "Cover sheet";
  // The rows it printed before v0.8 E38, kept as rows added by hand.
  add("wiresizes", 6, 6, { sizeRows: [{ name: "Signals", colour: "", size: "" }, { name: "Earth", colour: "GnYe", size: "2.5" }] });
  text(6, 30, "## Cable colours\nPhases brown, black or grey by phase (Bn, Bk, Gy). Neutral blue (Bu). Earth green and yellow.\nCommunication cables to suit their data rates.", "note", "start", 70);
  text(84, 6, "## Field terminals\nIdentified from left to right, read from the cable's end.", "note", "start", 60);
  // Its contents, at the right (v0.9 E858).
  addElement(p, page.id, "contents", [119, 6]);
  text(75, 50, "{project:title}", "title", "middle");
  text(75, 60, "{project:panelName}", "heading", "middle");
  text(75, 70, "CLIENT: {project:client}   JOB No.: {project:jobNo}\nDRAWING No.: {project:drawingNo}   SHEETS: {sheets}   REVISION: {rev}", "note", "middle");

  // Sheet 2: the revision list.
  page = addPage(p, "Revision list");
  addElement(p, page.id, "revtable", [4, 4], { params: { rows: 24, size: "note" } });
  const revSheet = page;

  // Sheets 5 to 9: spare, as in the original. The two GA sheets (3 and 4) go in after the schematics are drawn.
  let spare = addLayoutSheet(p, "Spare", revSheet.id);
  const firstSpare = spare;
  for (let i = 0; i < 4; i++) spare = addLayoutSheet(p, "Spare", spare.id);
  page = spare;

  // ===========================================================================
  // Sheet 10: the mains incomer. The supply from below, by others; the four-pole isolator; up to the bars.
  // As CP-01's power sheet: no boundary, the supply's arrows coming up from below.
  page = addPage(p, "Mains incomer", spare.id);
  addSection(p, page.id, "MAINS INCOMER", [2, 2, 146, 84]);
  const b10 = bars();
  const qInc = add("isolator", 12, 40, { label: "250A MAIN\nINCOMER\nISOLATOR", params: { poles: 4, aux: 0, operator: "door" } });
  const inc = add("supply", 12, 80, { params: { supply: mains.id } });
  setFlip(p, page.id, [inc.id], true);
  text(26, 80, "400V 3PH+N+E 50Hz\nSUPPLY (BY OTHERS)");
  const legs = (["L1", "L2", "L3", "N"] as const).map((c, i) => w([inc, c], [qInc, String(2 * i + 2)]));
  // The incoming cable's legs are field wires, set by hand (v0.8 E82), as a drafter would.
  setWireKind(p, page.id, legs.map((x) => x.id), { field: true });
  w([qInc, "1"], tap(b10.l1, 12));
  w([qInc, "3"], tap(b10.l2, 15));
  w([qInc, "5"], tap(b10.l3, 18));
  w([qInc, "7"], tap(b10.n, 21));
  // The supply's earth onto the earth bar.
  const eInc = add("earth", 30, 65, { params: { type: "protective" } });
  w(tap(b10.e, 30), [eInc, "E"]);
  const incSheet = page;

  // ===========================================================================
  // Sheet 11: way 1, through the energy meter to the toilet AHU.
  sheet("Way 1: toilet AHU, metered");
  const b11 = bars();
  const q1 = threePole(b11, 12, 24, "C32A");
  const em = view(EM, 12, 36);
  setGroupSide(p, page.id, em.id, "OUT", "bottom");
  // Its supply in straight under the breaker's outputs.
  em.pos[0] += 12 - xOf(em, "1");
  // With terminals on its top and bottom, its mark goes on its left edge and its tag and description beside it (moved by hand, as E7 says).
  em.params.markAt = 3.5;
  em.labelAt = [22, -8];
  w([q1, "2"], [em, "1"]);
  w([q1, "4"], [em, "3"]);
  w([q1, "6"], [em, "5"]);
  w(tap(b11.n, xOf(em, "7")), [em, "7"]);
  const ahu = view(AHU, 12, F);
  ahu.pos[0] += xOf(em, "2") - xOf(ahu, "L1");
  out([em, "2"], ahu, "L1");
  out([em, "4"], ahu, "L2");
  out([em, "6"], ahu, "L3");
  out([em, "8"], ahu, "N");
  out(tap(b11.e, xOf(ahu, "E")), ahu, "E", "earth");
  const way1 = page;
  const way1Earth = b11.e;
  text(xOf(em, "0V") + 4, 30, "RS-485 MODBUS RTU\nTO THE BMS (BY OTHERS)");
  text(40, F + 10, "OUTGOING WAY 1\nL1/L2/L3");

  // ===========================================================================
  // Sheet 12: way 2, spare, a future kitchen exhaust fan.
  sheet("Way 2: spare");
  const b12 = bars();
  const q2 = threePole(b12, 30, 28, "SPARE");
  notFitted(42, 30);
  text(30, 40, "SPARE OUTGOING WAY 2, L1/L2/L3\nFUTURE PROVISION: KITCHEN EXHAUST FAN");

  // ===========================================================================
  // Sheet 13: way 3 to the kitchenette extract fan; way 4 split to its lines, L1 the heater on its thermostat.
  sheet("Ways 3 and 4: extract fan, heater");
  const b13 = bars();
  const q3 = threePole(b13, 12, 28, "B4A");
  const ef = view(EF, 12, F);
  out([q3, "2"], ef, "L1");
  out([q3, "4"], ef, "L2");
  out([q3, "6"], ef, "L3");
  out(tap(b13.n, xOf(ef, "N")), ef, "N");
  out(tap(b13.e, xOf(ef, "E")), ef, "E", "earth");
  text(36, F + 10, "OUTGOING WAY 3\nL1/L2/L3");
  // Way 4, L1: the heater, through the panel thermostat, back to the neutral.
  const q4a = breaker(60, 28, 1, "B6A");
  w(tap(b13.l1, 60), [q4a, "1"]);
  const stat = add("contact", 60, 38, { label: "PANEL\nTHERMOSTAT", params: { operatedBy: "temperature" } });
  w([q4a, "2"], [stat, "13"]);
  const htr = view(HTR, 60, 46);
  w([stat, "14"], [htr, "L"]);
  w(tap(b13.n, xOf(htr, "N")), [htr, "N"]);
  text(70, 50, "OUTGOING WAY 4, L1");
  // Way 4, L2 and L3: spare.
  const q4b = breaker(84, 28, 1, "SPARE");
  w(tap(b13.l2, 84), [q4b, "1"]);
  notFitted(88, 30);
  const q4c = breaker(108, 28, 1, "SPARE");
  w(tap(b13.l3, 108), [q4c, "1"]);
  notFitted(112, 30);
  text(84, 40, "SPARE OUTGOING WAY 4, L2");
  text(108, 40, "SPARE OUTGOING WAY 4, L3");

  // ===========================================================================
  // Sheet 14: ways 5 and 6, spare.
  sheet("Ways 5 and 6: spare");
  const b14 = bars();
  const q5 = threePole(b14, 12, 28, "SPARE");
  notFitted(24, 30);
  text(12, 40, "SPARE OUTGOING WAY 5\nL1/L2/L3");
  const q6 = threePole(b14, 60, 28, "SPARE");
  notFitted(72, 30);
  text(60, 40, "SPARE OUTGOING WAY 6\nL1/L2/L3");

  // --- Devices: what the loads take, then a generic one for each kind of part -----------------
  const plantDevice = (items: PlantItem[], name: string, extra: Partial<ProjectDevice>) =>
    setDevices(p, items.map((it) => `plant:${it.id}`), addProjectDevice(p, { name, maker: "", part: "", d: 0, ...newDeviceFor(p, `plant:${items[0]!.id}`), ...extra }).id);
  // Three-phase loads take 230 V to earth (U0), as Check reads a plant's power in: line to neutral.
  plantDevice([AHU], "Air handling unit, 400 V three phase (230 V U0)", { takes: { v: 230, kind: "ac" } });
  plantDevice([EF], "Extract fan, 400 V three phase (230 V U0)", { takes: { v: 230, kind: "ac" } });
  plantDevice([HTR], "Enclosure heater 30 W, 230 V", { takes: { v: 230, kind: "ac" }, model3d: "heater" });
  plantDevice([EM], "Energy meter, three phase, 100 A direct, Modbus RTU", { takes: { v: 230, kind: "ac" } });
  {
    const made = new Map<string, string>();
    for (const r of deviceRows(p)) {
      if (r.device) continue;
      const kind = r.suits[0] ?? "";
      const plant = r.key.startsWith("plant:") ? p.plant.find((x) => `plant:${x.id}` === r.key) : undefined;
      const el = r.key.startsWith("el:") ? p.pages.flatMap((pg) => pg.elements).find((e) => `el:${e.id}` === r.key) : undefined;
      const poles = el?.symbol === "isolator" ? `, ${el.params.poles} pole` : "";
      const [name, extra]: [string, Partial<ProjectDevice>] = plant ? [plant.description, {}] : [r.what.replace(/ · /g, ", ") + poles, {}];
      let id = made.get(`${kind}:${name}`);
      if (!id) {
        id = addProjectDevice(p, { name, maker: "Generic", part: "", d: 0, ...newDeviceFor(p, r.key), ...extra }).id;
        made.set(`${kind}:${name}`, id);
      }
      setDevices(p, [r.key], id);
    }
  }

  // ===========================================================================
  // Sheet 3: the door, front, with the rain hood over it, the isolator's handle, the danger
  // label plate (the original's label sheet) and the panel data.
  const encl = { w: 800, h: 1200 };
  // A surface of the panel (v0.9 E1), shown on its layout sheet.
  const door = addGaPage(p, "Door", { scale: fitScale(encl.w, encl.h), enclosure: encl, view: "door-front" });
  const doorSheet = addLayoutSheet(p, "General arrangement: door", revSheet.id);
  placeView(p, doorSheet.id, door.id);
  // The rain hood isn't a part: a box over the enclosure, at the sheet's scale (1 unit is 1.847 mm on paper).
  {
    const k = 1 / (door.ga!.scale * UNIT_MM);
    // Overhanging the top by 40 mm each side, 20 mm deep: under the width's dimension, named beside it.
    addElement(p, door.id, "box", [GA_ORIGIN[0] - 40 * k, GA_ORIGIN[1] - 20 * k], { params: { w: 880 * k, h: 20 * k } });
    addElement(p, door.id, "text", [GA_ORIGIN[0] + 860 * k, GA_ORIGIN[1] - 10 * k], { label: "RAIN HOOD" });
  }
  addGaItem(p, door.id, { kind: "label", x: 250, y: 200, w: 300, h: 90, text: "DANGER 400 VOLTS\nISOLATE BEFORE OPENING\nDB-01", textMm: 3 });
  const handle = gaCandidates(p, (el) => el.tag).find((c) => c.part === "handle");
  if (handle) addGaItem(p, door.id, { kind: "device", x: 400 - handle.w / 2, y: 820, w: handle.w, h: handle.h, refs: handle.refs, part: "handle" });
  // The panel data, held once on the project (v0.9 E14; one value a row and its two ticks, v0.9 E537), shown by a Panel
  // data table on the door's layout sheet where the surface had it beside the door.
  p.panelData = JSON.stringify({
    maker: { value: "Example Panels Ltd" },
    type: { value: "DB-01" },
    builtTo: { value: "BS EN 61439-2" },
    un: { value: "400 V 3PH+N" },
    freq: { value: "50 Hz" },
    ue: { value: "400/230 V AC" },
    ina: { value: "250 A" },
    icw: { value: "10 kA 1 s" },
    scpd: { value: "By others, upstream" },
    earthing: { panel: true, value: "TN-S" },
    ip: { value: "IP66" },
    location: { panel: true, value: "Outdoor, under a rain hood" },
    // Its size is the panel's since v0.9 E457, printed from it (800 × 1200 × 400 mm), alone since v0.9 E568: what followed
    // it in the row, its material and colour, in their own rows, ticked for the Panel data table where they were printed
    // and not for Build notes, which it has none of.
    encMaterial: { panel: true, build: false, value: "Steel" },
    encFinish: { panel: true, build: false, value: "Grey" },
  });
  addElement(p, doorSheet.id, "paneldata", [84, 6]);
  addElement(p, door.id, "text", [84, 52], { params: { width: 50 }, label: ["POWER SECTION", "BOTTOM ENTRY"].join("\n") });

  // Sheet 4: the backplate, every part in the board.
  const back = addGaPage(p, "Backplate", { scale: fitScale(encl.w, encl.h), enclosure: encl, view: "backplate" });
  const backSheet = addLayoutSheet(p, "General arrangement: backplate", doorSheet.id);
  placeView(p, backSheet.id, back.id);
  {
    const railsY = [200, 520, 840];
    for (const y of railsY) addGaItem(p, back.id, { kind: "rail", x: 60, y: y - 17.5, w: 680, h: 35 });
    const cands = gaCandidates(p, () => "").filter((c) => !c.door && c.part !== "handle");
    // The incomer, the meter and the heater on the top rail; the breakers on the next; the outgoing terminals on the last.
    const breakers = cands.filter((c) => c.label.startsWith("Isolator") && c.w < 70);
    // The strips (v0.9 E397) laid on their rail as blocks, at their length as built.
    const strips = withStrips(p, []);
    const rows = [cands.filter((c) => !breakers.includes(c)), breakers, strips];
    rows.forEach((row, r) => {
      let x = 70;
      for (const c of row) {
        // Screw blocks, as its generic terminal devices had it at 0.9.132 (v0.9 E397: the strip's setting now).
        if (isStripCand(c)) {
          setStripSettings(p, c.strip, { connection: "screw" });
          layStripAt(p, back.id, c.strip, x, railsY[r]!);
        }
        else addGaItem(p, back.id, { kind: "device", x, y: railsY[r]! - c.h / 2, w: c.w, h: c.h, refs: c.refs, ...(c.modules ? { module: c.modules[0]!.id } : {}) });
        x += c.w + 8;
      }
    });
    // The earth bar under the terminals (v0.8 E149), as one commonly found in a panel.
    addEarthBar(p, back.id, [285, 945]);
  }
  void firstSpare;

  // --- Finish: number everything, route every wire ---------------------------------------
  for (const pg of p.pages) routePage(avoid, pg);
  // Way 1's earth runs down beside the meter: its label low, clear of the meter's comms port.
  for (const sg of way1.segments) if (sg.from[0] === way1Earth.id || sg.to[0] === way1Earth.id) sg.labelAt = 0.85;
  renumber(p);
  refreshConductors(p);
  // The incomer's cables are larger than the bars' wiring.
  for (const pg of p.pages) setWires(p, pg.id, pg.segments.filter((s) => [s.from[0], s.to[0]].some((id) => id === qInc.id || id === inc.id)).map((s) => s.id), { size: "120" });
  void incSheet;
  // The top rails' colours clear of their section's title, their column with them (v0.9 E854).
  slideCodesClear(p);
  // Its devices say what their parts are drawn with (v0.8 E291).
  fillDevicesFromParts(p);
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
    plant: { EM, HTR, AHU, EF },
    parts: { qInc, q1, q2, q3, q4a, q4b, q4c, q5, q6, stat, em, htr, ahu, ef },
  };
}

/** Built once a test run, each test given a copy (E851). */
export const buildDb01 = once("db01", build);
