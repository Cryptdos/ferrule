/**
 * Benchmark LSP-01 (docs/benchmark-lsp01.md): the 12-sheet life safety
 * panel set, drawn entirely through the core operations — the same ones the
 * editor and the MCP tools use. Nothing is typed that the tool can
 * generate: tags, terminal and wire numbers come from Renumber, and every
 * label that names plant uses a {plant:…} field.
 *
 * Sheets 3–6 are stamped from one starter template; sheets 8–9 from one
 * controls template.
 *
 * The control logic follows the sanitised description, which says the
 * original is believed to have bugs; the keyswitch wiring on sheets 8–9 is
 * marked "to be confirmed" there and is a sensible guess here.
 */
import type { Avoid } from "libavoid-js";
import { refreshConductors } from "../core/conductors";
import type { Vec } from "../core/geometry";
import { type Distribution, type Element, type Page, type ParamValue, type Project, newProject } from "../core/model";
import {
  addSupply,
  conductorsOf,
  addCloud,
  addElement,
  addGaDim,
  addGaItem,
  addGaPage,
  addSparePage,
  addPage,
  addPlant,
  addRevision,
  addSection,
  connect,
  linkContact,
  pairLinkEnds,
  setBoundary,
  updateProjectInfo,
  updateRevision,
  wire,
} from "../core/ops";
import { renumber } from "../core/renumber";
import { ENCL, fitScale, gaCandidates, gaFrame, gaToSheet, type GaCandidate } from "../core/ga";
import { routePage } from "../core/routing";
import { terminalPoint } from "../core/symbols";
import { saveSheetTemplate, stampTemplate } from "../core/templates";
import { placePlantView, setExpectation, setFlip } from "../core/ops";
import { pointRef } from "../core/points";

type End = [Element, string];

export interface Lsp01 {
  project: Project;
  /** Ids of the two templates, for checking where sheets came from. */
  starterTemplate: string;
  controlsTemplate: string;
}

export function buildLsp01(avoid: Avoid | null): Lsp01 {
  const p = newProject("lsp-01", "Example Building");
  updateProjectInfo(p, {
    panelName: "LSP-01 LIFE SAFETY PANEL",
    client: "Example Client",
    jobNo: "J0001",
    drawingNo: "LSP01-E",
    drawnBy: "FERRULE",
    drawnDate: "20/11/26",
  });
  updateRevision(p, 0, { date: "20/11/26", drawnBy: "FERRULE", description: "First issue" });

  // --- Plant -----------------------------------------------------------------
  const fanTerms = ["U", "V", "W", "PE"];
  const SF1 = addPlant(p, "SF-01", "Supply fan 1, 1.73 kW, 3.48 A FLC", fanTerms);
  const SF2 = addPlant(p, "SF-02", "Supply fan 2, 1.73 kW, 3.48 A FLC", fanTerms);
  const EF1 = addPlant(p, "EF-01", "Extract fan 1, 1.73 kW, 3.48 A FLC", fanTerms);
  const EF2 = addPlant(p, "EF-02", "Extract fan 2, 1.73 kW, 3.48 A FLC", fanTerms);
  // Points (controller.md §3): the airflow switch and the fire alarm's interlock are
  // contacts clicked in Simulate; the fire alarm's monitoring inputs sense the
  // panel's volt-free running contacts, with expectations to say what they should see.
  const dpsTerms = ["C", "NO"];
  const dps = (tag: string, desc: string) =>
    addPlant(p, tag, desc, dpsTerms, { points: [{ name: "Airflow proven", form: "contact", pins: ["C", "NO"], roles: { C: "common", NO: "no" } }] });
  const DPS = {
    SF1: dps("DPS-SF-01", "Supply airflow proving, SF-01"),
    SF2: dps("DPS-SF-02", "Supply airflow proving, SF-02"),
    EF1: dps("DPS-EF-01", "Extract airflow proving, EF-01"),
    EF2: dps("DPS-EF-02", "Extract airflow proving, EF-02"),
  };
  const FA = addPlant(p, "FA", "Fire alarm system interlock (by others)", ["1", "2"], {
    points: [{ name: "Fire alarm", form: "contact", pins: ["1", "2"], roles: { "1": "common", "2": "no" } }],
  });
  const monitoring = (tag: string, desc: string, a: string, b: string) =>
    addPlant(p, tag, desc, ["1", "2", "3", "4"], {
      points: [
        { name: `${a} running`, form: "dry-in", pins: ["1", "2"], roles: { "1": "input", "2": "common" } },
        { name: `${b} running`, form: "dry-in", pins: ["3", "4"], roles: { "3": "input", "4": "common" } },
      ],
    });
  const FAM_SF = monitoring("FA-SF", "Fire alarm monitoring, supply fans (by others)", "SF-01", "SF-02");
  const FAM_EF = monitoring("FA-EF", "Fire alarm monitoring, extract fans (by others)", "EF-01", "EF-02");
  const tag = (id: string) => `{plant:${id}.tag}`;

  // --- Distributions: what the busbars, arrows and the incoming supply carry ---
  // Supplies (v0.6 E29): the 400 V three-phase mains, and the 24 V AC controls.
  const mains = addSupply(p, {
    name: "Mains",
    voltage: 400,
    system: "3ph-n",
    conductors: [{ colour: "Bn" }, { colour: "Bk" }, { colour: "Gy" }, { name: "N", colour: "Bu" }],
  });
  const ctlSupply = addSupply(p, { name: "Controls", voltage: 24, system: "1ph", conductors: [{ name: "CCT", colour: "Rd" }, { name: "0V", colour: "Wh" }] });
  const [L1, L2, L3, N] = conductorsOf(p, mains.id);
  const [CCT, OV] = conductorsOf(p, ctlSupply.id);
  const D = { L1: L1!, L2: L2!, L3: L3!, N: N!, CCT: CCT!, OV: OV! };

  // --- Drawing helpers -----------------------------------------------------------
  let page: Page = p.pages[0]!;
  const add = (symbol: string, x: number, y: number, opts: { rot?: 0 | 90 | 180 | 270; label?: string; params?: Record<string, ParamValue> } = {}) =>
    addElement(p, page.id, symbol, [x, y], opts);
  const w = (a: End, b: End) => connect(p, page.id, [a[0].id, a[1]], [b[0].id, b[1]]);
  const tee = (from: End, to: End, at: Vec) => {
    const seg = page.segments.find((s) => s.to[0] === to[0].id && s.to[1] === to[1]);
    if (!seg) throw new Error("No wire to tee into");
    return wire(p, page.id, { terminal: [from[0].id, from[1]] }, { wire: seg.id, at });
  };
  const tap = (rail: Element, x: number): End => [rail, String(x - rail.pos[0])];
  // Busbars: distribution (thick) for power, control (thin) for CCT and 0V; on a
  // distribution, or local (null) when they join nothing else.
  const bus = (d: Distribution | null, x: number, y: number, length: number, label = "") =>
    add("busbar", x, y, { label, params: { dist: d?.id ?? "", length } });
  const ctl = (d: Distribution | null, x: number, y: number, length: number, name = "") =>
    add("rail", x, y, { params: { dist: d?.id ?? "", name, length, bothEnds: true } });
  // Link ends (A27): a wire drawn out to bare paper leaves the sheet there; one drawn from
  // bare paper arrives there. Each points along its wire.
  const endOf = (seg: { from: [string, string]; to: [string, string] }) =>
    page.elements.find((e) => e.symbol === "link" && (e.id === seg.from[0] || e.id === seg.to[0]))!;
  const linkOut = (from: End, x: number, y: number, label = "") =>
    endOf(wire(p, page.id, { terminal: [from[0].id, from[1]] }, { free: [x, y], label }));
  const linkIn = (x: number, y: number, to: End, label = "") =>
    endOf(wire(p, page.id, { free: [x, y], label }, { terminal: [to[0].id, to[1]] }));
  // Text sizes are Markdown headings (# Title, ## Heading); body text is Note.
  const text = (x: number, y: number, s: string, size = "note", align = "start") => {
    const mark = size === "title" ? "# " : size === "heading" ? "## " : "";
    return add("text", x, y, { label: s.split("\n").map((l) => mark + l).join("\n"), params: { align } });
  };
  const box = (x: number, y: number, bw: number, bh: number, label = "", dashed = false) =>
    add("box", x, y, { label, params: { w: bw, h: bh, dashed } });
  // Door labels on the not-to-scale GA are boxes named for them; real label plates go on the door GA.
  const plate = (x: number, y: number, bw: number, bh: number, label: string) =>
    add("box", x, y, { label: label.replace(/\n/g, " "), params: { w: bw, h: bh, labelWidth: bw - 1 } });
  const at = (pg: Page, symbol: string, x: number, y: number) => {
    const el = pg.elements.find((e) => e.symbol === symbol && e.pos[0] === x && e.pos[1] === y);
    if (!el) throw new Error(`Nothing (${symbol}) at ${x},${y} on sheet ${pg.number}`);
    return el;
  };

  // ===========================================================================
  // Sheet 1: cover
  page.title = "Cover sheet";
  box(8, 4, 134, 76);
  // The company logo (set under Project…) shows here as well as in the title block.
  addElement(p, page.id, "image", [14, 9], { params: { asset: "@logo", w: 27, h: 12 } });
  text(75, 32, "{project:title}", "title", "middle");
  text(75, 40, "{project:panelName}", "heading", "middle");
  text(75, 47, "ELECTRICAL SCHEMATIC DRAWINGS", "heading", "middle");
  text(20, 62, "CLIENT: {project:client}\nJOB No.: {project:jobNo}");
  text(86, 62, "DRAWING No.: {project:drawingNo}\nSHEETS: {sheets}   REVISION: {rev}");

  // ===========================================================================
  // Sheet 2: main incoming section
  page = addPage(p, "Main incoming section");
  addSection(p, page.id, "MAIN INCOMING SECTION", [2, 2, 146, 70]);
  // Where the power comes in: the simulator's source, wired through the main isolator to the busbars.
  const incoming = add("supply", 22, 11, { label: "415V 3PH+N 50Hz SUPPLY (BY OTHERS)", params: { supply: mains.id } });
  const x0 = [22, 25, 28, 31].map((x, i) => add("terminal", x, 14, { label: ["L1", "L2", "L3", "N"][i], params: { strip: "X0" } }));
  x0.forEach((t, i) => w([incoming, ["L1", "L2", "L3", "N"][i]!], [t, "1"]));
  const qMain = add("isolator", 22, 24, { label: "63A DOOR\nINTERLOCKED", params: { poles: 4, aux: 0, operator: "door" } });
  x0.forEach((t, i) => w([t, "2"], [qMain, String(2 * i + 1)]));
  const busL1 = bus(D.L1, 14, 34, 124, "80A DISTRIBUTION BLOCKS");
  const busL2 = bus(D.L2, 14, 38, 124);
  const busL3 = bus(D.L3, 14, 42, 124);
  const busN = bus(D.N, 14, 46, 124);
  [busL1, busL2, busL3, busN].forEach((b, i) => w([qMain, String(2 * i + 2)], tap(b, 22 + 3 * i)));
  const fPower = add("fuse", 112, 56, { params: { rating: "4A" } });
  const hPower = add("lamp", 112, 66, { label: "POWER ON", params: { colour: "Ye" } });
  w(tap(busL1, 112), [fPower, "1"]);
  w([fPower, "2"], [hPower, "+V"]);
  w([hPower, "-V"], tap(busN, 118));
  text(64, 54, "L1, L2, L3 AND N CONTINUE TO THE FAN\nSTARTER SECTIONS, SHEETS 3–6");

  // ===========================================================================
  // Sheet 3: fan starter for SF-01 (the starter template)
  page = addPage(p, `${tag(SF1.id)} starter section`);
  setBoundary(p, page.id, 64);
  addSection(p, page.id, `${tag(SF1.id)} STARTER SECTION`, [2, 2, 146, 60]);
  // Power: 3 poles at x 18, 21, 24; the isolator's auxiliary poles at 28 and 31.
  const L = [bus(D.L1, 12, 6, 12), bus(D.L2, 12, 9, 12), bus(D.L3, 12, 12, 12)];
  const qFan = add("isolator", 18, 25, { label: "40A DOOR\nINTERLOCKED", params: { poles: 3, aux: 2, operator: "turn" } });
  const fuses = add("fuse", 18, 35, { params: { poles: 3, rating: "10A" } });
  const km = add("isolator", 18, 45, { params: { function: "contactor", poles: 3 } });
  // The fan terminals start strip X1, after the incoming supply's X0 (strips follow on, v0.5 A51).
  const xFan = [18, 21, 24].map((x, i) => add("terminal", x, 64, i === 0 ? { params: { strip: "X1" } } : {}));
  const qLocal = add("isolator", 18, 70, { label: "LOCAL ISOLATOR", params: { poles: 3, aux: 0, operator: "turn" } });
  const fan = placePlantView(p, page.id, SF1.id, [18, 76]);
  for (let i = 0; i < 3; i++) {
    const [a, b] = [String(2 * i + 1), String(2 * i + 2)];
    w(tap(L[i]!, 18 + 3 * i), [qFan, a]);
    w([qFan, b], [fuses, a]);
    w([fuses, b], [km, a]);
    w([km, b], [xFan[i]!, "1"]);
    w([xFan[i]!, "2"], [qLocal, a]);
    w([qLocal, b], [fan, ["U", "V", "W"][i]!]);
  }
  // Control circuit, through the isolator's auxiliary poles.
  linkIn(28, 18, [qFan, "13"]);
  linkIn(31, 21, [qFan, "23"]);
  // After the isolator's auxiliary poles: this starter's own control busbars.
  const cctLocal = add("rail", 36, 30, { params: { length: 50 } });
  const ovLocal = add("rail", 36, 58, { params: { length: 50 } });
  w([qFan, "14"], tap(cctLocal, 36));
  w([qFan, "24"], tap(ovLocal, 36));
  // Destinations show their source's label, so the starter's link ends say whose they are.
  const kmCoil = add("coil", 46, 50, { label: `${tag(SF1.id)}\nCONTACTOR`, params: { type: "contactor" } });
  linkOut(tap(cctLocal, 46), 46, 31, `${tag(SF1.id)}\nENABLE`);
  linkIn(46, 42, [kmCoil, "A1"], "ENABLE");
  w([kmCoil, "A2"], tap(ovLocal, 46));
  linkContact(p, km.id, kmCoil.id);
  const kmRun = add("contact", 62, 35);
  const hRun = add("lamp", 62, 50, { label: `${tag(SF1.id)}\nRUNNING`, params: { colour: "Gn" } });
  w(tap(cctLocal, 62), [kmRun, "13"]);
  w([kmRun, "14"], [hRun, "+V"]);
  w([hRun, "-V"], tap(ovLocal, 62));
  linkContact(p, kmRun.id, kmCoil.id);
  const kmSig = add("contact", 78, 35);
  w(tap(cctLocal, 78), [kmSig, "13"]);
  linkOut([kmSig, "14"], 78, 43, `${tag(SF1.id)}\nRUN`);
  linkContact(p, kmSig.id, kmCoil.id);
  const starterSheet = page;
  const starter = saveSheetTemplate(p, page.id, "Fan starter section");

  // Sheets 4–6: stamped for the other fans.
  let after = page;
  for (const target of [SF2, EF1, EF2]) {
    const r = stampTemplate(p, starter.id, {
      afterPageId: after.id,
      plant: { [SF1.id]: { plant: target.id } },
    });
    after = r.page;
  }
  const starters = [SF1, SF2, EF1, EF2].map((f, i) => ({ plant: f, page: p.pages[2 + i]! }));

  // ===========================================================================
  // Sheet 7: controls section, supplies
  page = addPage(p, "Controls section: supplies", after.id);
  setBoundary(p, page.id, 70);
  addSection(p, page.id, "CONTROLS SECTION: SUPPLIES", [2, 2, 146, 66]);
  const sL1 = bus(D.L1, 11, 6, 29);
  const sN = bus(D.N, 11, 9, 29);
  const cmcb = add("isolator", 12, 17, { label: "6A TYPE D", params: { function: "breaker", poles: 2, operator: "none" } });
  const socket = add("socket", 12, 30, { label: "13A SOCKET\n(LAPTOP)" });
  w(tap(sL1, 12), [cmcb, "1"]);
  w(tap(sN, 15), [cmcb, "3"]);
  w([cmcb, "2"], [socket, "L"]);
  w([cmcb, "4"], [socket, "N"]);
  // The socket's earth goes out of its side to a protective earth.
  const pe = add("earth", 20, 30, { params: { type: "protective" } });
  w([socket, "E"], [pe, "E"]);
  const pmcb = add("isolator", 28, 17, { label: "6A TYPE D", params: { function: "breaker", poles: 2, operator: "none" } });
  const tx = add("transformer", 28, 28, { label: "TX1", params: { rating: "240/24V 300VA", safety: true } });
  // Its body is earthed, from its earth terminal (v0.6 E7).
  const txE = add("earth", 36, 32, { params: { type: "protective" } });
  w([tx, "E"], [txE, "E"]);
  w(tap(sL1, 28), [pmcb, "1"]);
  w(tap(sN, 31), [pmcb, "3"]);
  w([pmcb, "2"], [tx, "P1"]);
  w([pmcb, "4"], [tx, "P2"]);
  const smcb = add("isolator", 28, 39, { label: "10A TYPE D", params: { function: "breaker", poles: 1, operator: "none" } });
  w([tx, "S1"], [smcb, "1"]);
  const cct = ctl(D.CCT, 36, 46, 110);
  const ov = ctl(D.OV, 36, 66, 110);
  w([smcb, "2"], tap(cct, 38));
  w([tx, "S2"], tap(ov, 38));
  const hHealthy = add("lamp", 48, 58, { label: "CONTROL CCT\nHEALTHY", params: { colour: "Wh", testPin: true } });
  w(tap(cct, 48), [hHealthy, "+V"]);
  w([hHealthy, "-V"], tap(ov, 48));
  const faView = placePlantView(p, page.id, FA.id, [56, 76]);
  const xFa = [56, 59].map((x) => add("terminal", x, 70));
  const fr = add("coil", 70, 58, { label: "FIRE ALARM\nRELAY" });
  w(tap(cct, 56), [xFa[0]!, "1"]);
  w([xFa[0]!, "2"], [faView, "1"]);
  w([faView, "2"], [xFa[1]!, "2"]);
  w([xFa[1]!, "1"], [fr, "A1"]);
  w([fr, "A2"], tap(ov, 70));
  const frLamp = add("contact", 86, 51);
  const hFire = add("lamp", 86, 60, { label: "FIRE ALARM\nACTIVATED", params: { colour: "Rd", testPin: true } });
  w(tap(cct, 86), [frLamp, "13"]);
  w([frLamp, "14"], [hFire, "+V"]);
  w([hFire, "-V"], tap(ov, 86));
  linkContact(p, frLamp.id, fr.id);
  const sLt = add("pushbutton", 96, 51, { label: "LAMP TEST" });
  const lt = ctl(null, 96, 57, 6, "LT");
  w(tap(cct, 96), [sLt, "13"]);
  w([sLt, "14"], tap(lt, 96));
  // Lamp test: the LT rail feeds each lamp's test terminal.
  w(tap(lt, 96), [hFire, "LT"]);
  w([hFire, "LT"], [hHealthy, "LT"]);
  // CCT and 0V out to the four starters and the two controls sheets.
  // Eight units apart: each link end has its wire's label to the left and its reference to the right.
  const cctOuts = [102, 110, 118, 126, 134, 142].map((x) => linkOut(tap(cct, x), x, 49));
  const ovOuts = [102, 110, 118, 126, 134, 142].map((x) => linkIn(x, 63, tap(ov, x)));
  text(106, 41, "CCT AND 0V TO SHEETS 3–6, 8 AND 9");
  const supplies = page;

  // ===========================================================================
  // Sheet 8: supply fans duty/standby (the controls template)
  page = addPage(p, `Controls section: ${tag(SF1.id)}/${tag(SF2.id)} duty/standby`, supplies.id);
  setBoundary(p, page.id, 70);
  addSection(p, page.id, `${tag(SF1.id)} / ${tag(SF2.id)} DUTY/STANDBY CONTROL`, [2, 1, 146, 65]);
  const c = ctl(D.CCT, 4, 6, 143);
  const o = ctl(D.OV, 4, 62, 143);
  linkIn(147, 4, tap(c, 147));
  linkOut(tap(o, 147), 147, 64);
  // Enable: AUTO/TEST (fire alarm or test), fans-fail latch, duty selector.
  const sAt = add("selector", 10, 13, { label: "AUTO/TEST", params: { key: true, pos0: "AUTO", pos1: "TEST" } });
  const frEn = add("contact", 16, 13);
  const ffEn = add("contact", 10, 24, { params: { contact: "nc" } });
  // Flipped, its common on top (a changeover flips, v0.6 E5): 14 straight down to SF1's relay, 12 to SF2's on its left.
  const sDuty = add("selector", 20, 35, { label: "DUTY\nSELECTOR", params: { changeover: true, key: true, pos0: "1", pos1: "2" } });
  setFlip(p, page.id, [sDuty.id], true);
  const er1 = add("coil", 20, 56, { label: `${tag(SF1.id)}\nENABLE` });
  const er2 = add("coil", 10, 56, { label: `${tag(SF2.id)}\nENABLE` });
  w(tap(c, 10), [sAt, "13"]);
  w([sAt, "14"], [ffEn, "21"]);
  w(tap(c, 16), [frEn, "13"]);
  tee([frEn, "14"], [ffEn, "21"], [10, 19]);
  w([ffEn, "22"], [sDuty, "11"]);
  w([sDuty, "14"], [er1, "A1"]);
  w([sDuty, "12"], [er2, "A1"]);
  w([er1, "A2"], tap(o, 20));
  w([er2, "A2"], tap(o, 10));
  // Enable loops out to the starters, one above the other.
  const enLoop = (y: number, er: Element, fanTag: string) => {
    const k = add("contact", 28, y + 7);
    linkIn(28, y + 2, [k, "13"], `${fanTag}\nENABLE`);
    linkOut([k, "14"], 28, y + 12, `${fanTag}\nENABLE`);
    linkContact(p, k.id, er.id);
  };
  enLoop(11, er1, tag(SF1.id));
  enLoop(33, er2, tag(SF2.id));
  // Running relays, from each starter's run signal.
  const runRelay = (x: number, fanTag: string) => {
    const k = add("coil", x, 56, { label: `${fanTag}\nRUNNING` });
    linkIn(x, 46, [k, "A1"], `${fanTag}\nRUN`);
    w([k, "A2"], tap(o, x));
    return k;
  };
  const rr1 = runRelay(45, tag(SF1.id));
  const rr2 = runRelay(55, tag(SF2.id));
  // Volt-free running signals to the fire alarm system, below the enable loops.
  const fam = placePlantView(p, page.id, FAM_SF.id, [31, 74]);
  // Straight down onto the view's terminals, 3 apart (v0.6 E1).
  const xm = ["1", "2", "3", "4"].map((t) => add("terminal", terminalPoint(fam, t)![0], 70));
  xm.forEach((t, i) => w([t, "2"], [fam, String(i + 1)]));
  const monitor = (x: number, rr: Element, xa: Element, xb: Element) => {
    const k = add("contact", x, 56);
    w([xa, "1"], [k, "14"]);
    w([k, "13"], [xb, "1"]);
    linkContact(p, k.id, rr.id);
  };
  monitor(32, rr1, xm[0]!, xm[1]!);
  monitor(37, rr2, xm[2]!, xm[3]!);
  // Airflow proving and fail timers, one set per fan.
  const proving = (x: number, er: Element, dps: string, fanTag: string) => {
    const k1 = add("contact", x, 13);
    const xa = add("terminal", x, 70);
    const xb = add("terminal", x + 3, 70);
    const view = placePlantView(p, page.id, dps, [x, 74]);
    const pr = add("coil", x + 7, 56, { label: `${fanTag}\nPROVEN` });
    w(tap(c, x), [k1, "13"]);
    w([k1, "14"], [xa, "1"]);
    w([xa, "2"], [view, "C"]);
    w([view, "NO"], [xb, "2"]);
    w([xb, "1"], [pr, "A1"]);
    w([pr, "A2"], tap(o, x + 7));
    linkContact(p, k1.id, er.id);
    const k2 = add("contact", x + 17, 13);
    const prNc = add("contact", x + 17, 25, { params: { contact: "nc" } });
    const t = add("coil", x + 17, 56, { label: `${fanTag}\nFAIL TIMER`, params: { type: "timer", mode: "on", time: "10s" } });
    w(tap(c, x + 17), [k2, "13"]);
    w([k2, "14"], [prNc, "21"]);
    w([prNc, "22"], [t, "A1"]);
    w([t, "A2"], tap(o, x + 17));
    linkContact(p, k2.id, er.id);
    linkContact(p, prNc.id, pr.id);
    return t;
  };
  const t1 = proving(66, er1, DPS.SF1.id, tag(SF1.id));
  const t2 = proving(93, er2, DPS.SF2.id, tag(SF2.id));
  // Fans-fail latch.
  // Contacts of the fail timers: timed by their coils (the delay mark is drawn for them).
  const t1c = add("contact", 120, 13);
  const t2c = add("contact", 127, 13);
  const ffHold = add("contact", 133, 13);
  const sReset = add("pushbutton", 120, 33, { label: "FANS TRIP\nRESET", params: { contact: "nc" } });
  const ff = add("coil", 120, 56, { label: "FANS\nFAIL" });
  w(tap(c, 120), [t1c, "13"]);
  w([t1c, "14"], [sReset, "11"]);
  w(tap(c, 127), [t2c, "13"]);
  tee([t2c, "14"], [sReset, "11"], [120, 21]);
  w(tap(c, 133), [ffHold, "13"]);
  tee([ffHold, "14"], [sReset, "11"], [120, 23]);
  w([sReset, "12"], [ff, "A1"]);
  w([ff, "A2"], tap(o, 120));
  linkContact(p, t1c.id, t1.id);
  linkContact(p, t2c.id, t2.id);
  linkContact(p, ffHold.id, ff.id);
  linkContact(p, ffEn.id, ff.id);
  // Tripped lamps.
  const tripped = (x: number, t: Element, fanTag: string) => {
    const k = add("contact", x, 25);
    const h = add("lamp", x, 56, { label: `${fanTag}\nTRIPPED`, params: { colour: "Rd" } });
    w(tap(c, x), [k, "13"]);
    w([k, "14"], [h, "+V"]);
    w([h, "-V"], tap(o, x));
    linkContact(p, k.id, t.id);
  };
  tripped(137, t1, tag(SF1.id));
  tripped(146, t2, tag(SF2.id));
  const controlsSheet = page;
  const controls = saveSheetTemplate(p, page.id, "Fans duty/standby controls");

  // Sheet 9: stamped for the extract fans.
  const efSheet = stampTemplate(p, controls.id, {
    afterPageId: page.id,
    plant: {
      [SF1.id]: { plant: EF1.id },
      [SF2.id]: { plant: EF2.id },
      [DPS.SF1.id]: { plant: DPS.EF1.id },
      [DPS.SF2.id]: { plant: DPS.EF2.id },
      [FAM_SF.id]: { plant: FAM_EF.id },
    },
  }).page;

  // --- Links between sheets ----------------------------------------------------
  // The fire alarm relay drives the AUTO path on both controls sheets.
  for (const sh of [controlsSheet, efSheet]) linkContact(p, at(sh, "contact", 16, 13).id, fr.id);
  // CCT and 0V from the supplies sheet to every section that uses them.
  const fed = [...starters.map((s) => s.page), controlsSheet, efSheet];
  fed.forEach((sh, i) => {
    const isStarter = i < 4;
    pairLinkEnds(p, cctOuts[i]!.id, at(sh, "link", isStarter ? 28 : 147, isStarter ? 18 : 4).id);
    pairLinkEnds(p, ovOuts[i]!.id, at(sh, "link", isStarter ? 31 : 147, isStarter ? 21 : 64).id);
  });
  // Enable loops and run signals between each starter and its controls sheet.
  starters.forEach((s, i) => {
    const sh = i < 2 ? controlsSheet : efSheet;
    const y = i % 2 === 0 ? 11 : 33;
    pairLinkEnds(p, at(s.page, "link", 46, 31).id, at(sh, "link", 28, y + 2).id);
    pairLinkEnds(p, at(sh, "link", 28, y + 12).id, at(s.page, "link", 46, 42).id);
    pairLinkEnds(p, at(s.page, "link", 78, 43).id, at(sh, "link", i % 2 === 0 ? 45 : 55, 46).id);
  });
  void starterSheet;

  // --- Expectations (controller.md §6) -------------------------------------------
  // The fire alarm should see each fan running exactly when its running relay is in;
  // and a duty/standby pair is never enabled together.
  for (const [sh, mon, a, b] of [
    [controlsSheet, FAM_SF, "SF-01", "SF-02"],
    [efSheet, FAM_EF, "EF-01", "EF-02"],
  ] as const) {
    setExpectation(p, { kind: "should", point: pointRef(mon.id, `${a} running`), when: [{ ref: at(sh, "coil", 45, 56).id, on: true }] });
    setExpectation(p, { kind: "should", point: pointRef(mon.id, `${b} running`), when: [{ ref: at(sh, "coil", 55, 56).id, on: true }] });
    setExpectation(p, {
      kind: "never",
      when: [
        { ref: at(sh, "coil", 10, 56).id, on: true },
        { ref: at(sh, "coil", 20, 56).id, on: true },
      ],
      join: "and",
      note: "Duty and standby never run together",
    });
  }

  // ===========================================================================
  // Sheet 10: general arrangement (not to scale)
  page = addPage(p, "General arrangement", efSheet.id);
  text(8, 5, "GENERAL ARRANGEMENT — FRONT VIEW (NOT TO SCALE)", "heading");
  const sections: [string, number][] = [
    ["MAIN SECTION", 36],
    [tag(SF1.id), 16],
    [tag(SF2.id), 16],
    [tag(EF1.id), 16],
    [tag(EF2.id), 16],
    ["CONTROLS", 36],
  ];
  const widths = ["1000", "400", "400", "400", "400", "1000"];
  let gx = 7;
  sections.forEach(([name, bw], i) => {
    box(gx, 10, bw, 62, "", false);
    text(gx + bw / 2, 14, name, "note", "middle");
    text(gx + bw / 2, 76, widths[i]!, "note", "middle");
    if (i === 0) {
      box(gx + 13, 32, 10, 8, "MAIN ISOL.");
      plate(gx + 11, 19, 14, 5, "POWER ON");
    } else if (i < 5) {
      box(gx + 3, 32, 10, 8, "ISOL.");
      plate(gx + 2, 19, 12, 6, `${name}\nRUNNING`);
    } else {
      plate(gx + 3, 19, 30, 4, "CONTROL CIRCUIT HEALTHY");
      plate(gx + 3, 25, 14, 4, "LAMP TEST");
      plate(gx + 19, 25, 14, 4, "FIRE ALARM");
      plate(gx + 3, 32, 30, 4, `${tag(SF1.id)}/${tag(SF2.id)} CONTROLS`);
      plate(gx + 3, 38, 30, 4, `${tag(EF1.id)}/${tag(EF2.id)} CONTROLS`);
    }
    gx += bw;
  });
  text(7, 83, "OVERALL PANEL DEPTH 800 mm. DIMENSIONS IN mm.");

  // ===========================================================================
  // Sheet 11: general arrangement of the controls backplate, at true scale.
  // DIN rails and trunking, and the relays, timers and terminals from the
  // schematic sized from the generic library; the rest wait in the GA
  // workbench's list to be placed.
  {
    const encl = { w: 1000, h: 1600 };
    const gaPg = addGaPage(p, "General arrangement: controls backplate", { scale: fitScale(encl.w, encl.h), enclosure: encl, view: "backplate" }, p.pages[p.pages.length - 1]!.id);
    // Laid out on the plate, 25 mm in from the enclosure: 950 × 1550, measured from its corner (v0.5 A58).
    addGaItem(p, gaPg.id, { kind: "trunking", x: 0, y: 0, w: 40, h: 1550 });
    addGaItem(p, gaPg.id, { kind: "trunking", x: 910, y: 0, w: 40, h: 1550 });
    const rails = [155, 455, 755, 1055];
    rails.forEach((y, i) => {
      addGaItem(p, gaPg.id, { kind: "rail", x: 55, y: y - 17.5, w: 840, h: 35 });
      addGaItem(p, gaPg.id, { kind: "trunking", x: 55, y: y + 80 + (i === rails.length - 1 ? 40 : 0), w: 840, h: 60 });
    });
    // A note on a GA is an ordinary Text annotation (note 46).
    addElement(p, gaPg.id, "text", gaToSheet(gaFrame(p, gaPg), [55, 1465]), { label: "35 mm DIN RAIL. TRUNKING 60 × 60." });
    // Relays and timers on the first two rails, terminals on the last; the rest left to place by hand.
    const wanted = (c: GaCandidate) => {
      const el = p.pages.flatMap((pg) => pg.elements).find((e) => e.id === c.refs[0]);
      return el && (el.symbol === "coil" || el.symbol === "terminal") && !c.door;
    };
    const cands = gaCandidates(p, () => "").filter(wanted);
    // Fill the first two rails with relays and timers, the bottom rail with terminal strips.
    let rail = 0;
    let x = 65;
    let tx = 65;
    for (const c of cands) {
      const strip = p.pages.flatMap((pg) => pg.elements).find((e) => e.id === c.refs[0])?.symbol === "terminal";
      if (strip) {
        if (tx + c.w > 885) continue;
        addGaItem(p, gaPg.id, { kind: "device", x: tx, y: rails[3]! - c.h / 2, w: c.w, h: c.h, refs: c.refs });
        tx += c.w + 10;
        continue;
      }
      if (x + c.w > 885) {
        rail++;
        x = 65;
      }
      if (rail > 1) continue;
      addGaItem(p, gaPg.id, { kind: "device", x, y: rails[rail]! - c.h / 2, w: c.w, h: c.h, refs: c.refs });
      x += c.w + 5;
    }
  }

  // ===========================================================================
  // Sheets 14 and 15: the door, front and back. Two leaves; the lamps, push
  // buttons and keyswitches drawn from the schematic parts on the left leaf,
  // the main isolator's handle on the right, a label plate at true size, and
  // dimensions setting out the rows. The back is the same door from inside,
  // mirrored, with the 22.3 mm cut-outs.
  {
    const encl = { w: 1000, h: 1600 };
    const last = p.pages[p.pages.length - 1]!.id;
    const front = addGaPage(
      p,
      "General arrangement: door front",
      {
        scale: fitScale(encl.w, encl.h),
        enclosure: encl,
        view: "door-front",
        leaves: [
          { w: 500, hinge: "left" },
          { w: 500, hinge: "right" },
        ],
      },
      last,
    );
    const door = gaCandidates(p, (el) => el.tag).filter((c) => c.door);
    const rows = [300, 420, 540, 660];
    const xs = [100, 160, 220, 280, 340];
    const placed: string[] = [];
    door
      .filter((c) => !c.part)
      .forEach((c, i) => {
        const x = xs[i % xs.length]!;
        const y = rows[Math.floor(i / xs.length)];
        if (y === undefined) return;
        placed.push(addGaItem(p, front.id, { kind: "device", x, y, w: c.w, h: c.h, refs: c.refs, cutout: "22.3" }).id);
      });
    const handle = door.find((c) => c.part === "handle");
    let handleId = "";
    if (handle) handleId = addGaItem(p, front.id, { kind: "device", x: 720, y: 300, w: handle.w, h: handle.h, refs: handle.refs, part: "handle", cutout: "22.5" }).id;
    addGaItem(p, front.id, { kind: "label", x: 100, y: 150, w: 300, h: 60, text: "LSP-01\nLIFE SAFETY PANEL", textMm: 12 });
    // The door's label plates (label plates are GA items: v0.2.1 note 3).
    addGaItem(p, front.id, { kind: "label", x: 540, y: 120, w: 420, h: 50, text: "DANGER 400V\nISOLATE BEFORE OPENING", textMm: 6 });
    addGaItem(p, front.id, { kind: "label", x: 640, y: 210, w: 220, h: 30, text: "POWER SECTION", textMm: 8 });
    // Dimensions: the columns across the top row from the door's edge, and the rows from its top.
    const top = (p.pages.find((x) => x.id === front.id)!.gaItems ?? []).filter((it) => placed.includes(it.id) && it.y === rows[0]);
    addGaDim(p, front.id, {
      axis: "h",
      style: "chain",
      points: [{ v: 0, item: ENCL, edge: "start" }, ...top.map((it) => ({ v: it.x + it.w / 2, item: it.id, edge: "mid" as const }))],
      at: 250,
    });
    const firstCol = (p.pages.find((x) => x.id === front.id)!.gaItems ?? []).filter((it) => placed.includes(it.id) && it.x === xs[0]);
    addGaDim(p, front.id, {
      axis: "v",
      style: "chain",
      points: [{ v: 0, item: ENCL, edge: "start" }, ...firstCol.map((it) => ({ v: it.y, item: it.id, edge: "start" as const }))],
      at: -90,
    });
    if (handleId) {
      addGaDim(p, front.id, {
        axis: "h",
        style: "chain",
        points: [
          { v: 500, item: handleId, edge: "mid" },
          { v: 1000, item: ENCL, edge: "end" },
        ],
        at: 420,
      });
    }
    addGaPage(p, "General arrangement: door back", { scale: fitScale(encl.w, encl.h), enclosure: encl, view: "door-back", of: front.id }, front.id);
  }

  // --- Revision B: the proving and timer area on sheet 8 is clouded ----------
  addRevision(p, { date: "21/11/26", drawnBy: "FERRULE", description: "Airflow proving revised" });
  addCloud(p, controlsSheet.id, [63, 10, 55, 52]);

  // --- Sheet 14 (after the door GA sheets 12 and 13): notes, revisions and the symbol legend (annotations only) ---
  {
    const notes = addSparePage(p, p.pages[p.pages.length - 1]!.id);
    notes.title = "Notes, revisions and symbols";
    addElement(p, notes.id, "text", [4, 4], {
      params: { width: 70 },
      label: [
        "## General notes",
        "1. Control wiring **1.0 mm²** tri-rated, Bu for 24V DC, Bk for 230V AC controls.",
        "2. Field cables LSF, sizes as below unless the fire strategy says otherwise.",
        "3. All terminals numbered as drawn; wire numbers at both ends.",
        "",
        "| Circuit | Cable | Size |",
        "|---|---|---|",
        "| Supply fans | 4C SWA | 2.5 mm² |",
        "| Extract fans | 4C SWA | 2.5 mm² |",
        "| Fire alarm interface | 2C FP200 | 1.5 mm² |",
        "| Airflow proving | 2C screened | 0.75 mm² |",
      ].join("\n"),
    });
    addElement(p, notes.id, "revtable", [82, 4], { params: { rows: 6, size: "detail" } });
    addElement(p, notes.id, "legend", [4, 46], { params: { cols: 4, size: "detail" } });
  }

  // --- Finish: number everything, route every wire ---------------------------
  for (const pg of p.pages) routePage(avoid, pg);
  renumber(p);
  refreshConductors(p);
  return { project: p, starterTemplate: starter.id, controlsTemplate: controls.id };
}
