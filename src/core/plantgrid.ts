/**
 * Plant as a grid (v0.9 E419, N1's board 1 as redrawn at 18:45, ruled 22 Dec 2026 20:11 and 23 Dec 18:38 to 18:45): a view
 * of its own, led by the data, for setting up: **one row a point**, a plant's tag and description repeated grey on its
 * other rows; the columns *Tag*, *Description*, *Point*, *IO type*, *Signal* (E797: how it's carried), *Terminals*, *Channel*,
 * *Device* and *Network* (and *System*, a column like any other when it isn't grouped by); **drop-downs filtered by the
 * row**; **a wrong value kept as typed and flagged**, with what's meant offered (*NO doesn't suit an analogue input. You
 * may want Return*), Check counting it; Ctrl+C and Ctrl+V with a spreadsheet, a paste going through the import's review
 * first (v0.9 E422). Each change is one undo (the caller's). The list and its pages stay for everything else.
 */
import { POWER_SIGNALS, SIGNALS, ioTypeOf, readSignal, IO_TYPES } from "./iotype";
import { LEADS, PORT_KINDS, PROTOCOLS, PLANT_MARKS, isLead, DRAWN_ONLY, POINT_FORMS, POINT_ROLES, VOLTAGE_FORMS, voltageKind, type IoPoint, type PinRole, type PlantItem, type PointForm, type Project, powerVoltage } from "./model";
import { commsPoint, protocolOf, setProtocol, mightTake, moduleLabel, addDesignPlant, addDesignPoint, addSystem, allocate, pointOnChannel, pointType, renameSystem, setPlantDesign, systemGroups, updateDesignPoint, signalSaid } from "./design";
import { pinWiredAt, viewsOf } from "./modules";
import { heldByDevice, OpError, deviceKeySuits, setDevices, updatePlant, useDevicePoint } from "./ops";
import { isBlankPoint, pointsStand } from "./devicepoints";
import { onceEach } from "./grid";
import { nextTagFree } from "./tagnext";
import { pointVoltage } from "./voltage";
import { suitsKind, type ProjectDevice } from "./devices";
import { aOrAn, portNamed, commonNamed, commonRole, commonsOffered, isPowerForm, ROLE_WORDS, roleMisfit, roleOfWord, termsText } from "./points";
import { kindsFor, putOnNetwork } from "./network";
import { numberTaken, readTerms, setPointTerms } from "./pointterms";
import { channelFor, channelText } from "./channeltext";
import { onTag, ownWords, saidFront, wordsOf } from "./owntag";
import { tagForm } from "./tagform";
import { plantById } from "./elementindex";
import { tidiedOnce } from "./tidying";
import { putOnChannel } from "./wiredchannels";

export type PCol = "mark" | "power" | "system" | "tag" | "description" | "point" | "type" | "signal" | "terminals" | "channel" | "device" | "network" | "drawn";
/** The grid's columns (18:38), with *System* first where it isn't grouped by. */
/** `device`: what its device sets where it has one (E765), a shade lighter in the grid; its channel and its network are yours. */
export const PLANT_COLS: { key: PCol; label: string; w: number; least?: number; device?: true; also?: string[] }[] = [
  { key: "system", label: "System", w: 150 },
  { key: "tag", label: "Tag", w: 150 },
  { key: "description", label: "Description", w: 240, also: ["Name"] },
  { key: "mark", label: "Mark", w: 90 },
  { key: "power", label: "Power", w: 110 },
  { key: "point", label: "Point", w: 110, device: true },
  { key: "type", label: "IO type", w: 100, least: 92, device: true },
  { key: "signal", label: "Signal", w: 120, least: 104, device: true },
  { key: "terminals", label: "Terminals", w: 190, least: 130, device: true },
  { key: "channel", label: "Channel", w: 110, least: 96 },
  { key: "network", label: "Network", w: 120, least: 96 },
  { key: "device", label: "Device", w: 140, least: 110, device: true },
  { key: "drawn", label: "Drawn", w: 90 },
];

/** A row: a point, or a plant with none; `first` the plant's first row (its tag and description shown black). */
export interface PRow {
  id: string;
  plant: string;
  point?: string;
  first: boolean;
}
export interface PGroup {
  key: string;
  label: string;
  /** A system's name ("" for none, `PANEL_GROUP` for the panel's): its key, as the list folds it. */
  system: string;
  plant: number;
  points: number;
  rows: PRow[];
}

/** Each plant's rows, a point a row, in the list's order. */
export function rowsOfPlant(p: PlantItem): PRow[] {
  const pts = p.points ?? [];
  if (!pts.length) return [{ id: `${p.id}:`, plant: p.id, first: true }];
  return pts.map((q, i) => ({ id: `${p.id}:${q.name}`, plant: p.id, point: q.name, first: i === 0 }));
}

/** The panel's group's key, as the list folds it (`\u0000panel`). */
export const PANEL_GROUP = "\u0000panel";

/**
 * The grid's groups (*Group by: System*, 18:38), as the list's (`systemGroups`): the panel's first, then each system in
 * the project's order, then *No system*; keyed as the list folds them, so a group folded in one is folded in the other.
 */
export function plantGroups(project: Project): PGroup[] {
  return systemGroups(project).map((g) => {
    const key = g.panel ? PANEL_GROUP : g.name;
    return { key, label: g.panel ? "Panel" : g.name || "No system", system: key, plant: g.plant.length, points: g.plant.reduce((a, p) => a + (p.points?.length ?? 0), 0), rows: g.plant.flatMap(rowsOfPlant) };
  });
}
/** The plant the grid shows, as the list: field plant and the panel's, never a module or network equipment. */
export const gridPlant = (project: Project) => systemGroups(project).flatMap((g) => g.plant);
/** Every row, ungrouped. */
export const plantRows = (project: Project): PRow[] => plantGroups(project).flatMap((g) => g.rows);

const plantOf = (project: Project, r: Pick<PRow, "plant">) => plantById(project, r.plant);
const pointOf = (p: PlantItem | undefined, r: Pick<PRow, "point">) => (r.point ? p?.points?.find((q) => q.name === r.point) : undefined);

/** Whether a row is a plant's comms (E724): the comms point it's on its network by; or its one row where it was put on comms with no point. */
const onComms = (p: PlantItem, q: IoPoint | undefined) => (q ? commsPoint(p) === q : p.connects === "comms");
/** A point's IO type in the grid: its channel's side, *PWR* for power, *COMMS* for a comms plant's row. */
export function typeOf(p: PlantItem, q: IoPoint | undefined): string {
  if (!q) return p.connects === "comms" ? "COMMS" : "";
  if (isPowerForm(q.form) || q.form === "through") return "PWR";
  if (q.form === "comms") return "COMMS";
  return pointType(q.form) ?? "";
}

/** A cell as the grid shows it: its text, grey where it's the plant's repeated, red where it's a wrong value kept as typed. */
export interface PCell {
  text: string;
  grey?: boolean;
  wrong?: { says: string; meant?: string };
}
/** The text of a cell, as the project has it. */
function valueOf(project: Project, p: PlantItem, q: IoPoint | undefined, c: PCol): string {
  switch (c) {
    case "system":
      return p.inPanel ? "Panel" : (p.system ?? "");
    case "tag":
      // None yet is none, never the *?* it's called by: copied or exported, that came back as its tag (E815).
      return p.tag;
    case "description":
      return p.description;
    case "mark":
      return p.mark === "other" ? (p.markText ?? "") : (PLANT_MARKS.find((m) => m.value === p.mark)?.label ?? "");
    case "power":
      return p.power === "others" ? "By others" : p.power === "panel" ? "From the panel" : "None";
    case "point":
      return q?.name ?? "";
    case "type":
      return typeOf(p, q);
    case "signal":
      return q ? signalSaid(project, p, q) : "";
    case "terminals":
      // A port by its name, as it's written: how a file marks one (`~ETH`) isn't shown.
      return q ? termsText(p, q).replace(/(^| )~(?!#)/g, "$1") : "";
    case "channel":
      return channelText(project, q);
    case "device":
      return p.device ? (project.devices?.find((d) => d.id === p.device)?.name ?? "") : "";
    case "network":
      // Its comms point's (E724), as an IO point's channel is its own.
      return p.network && onComms(p, q) ? (project.networks?.find((n) => n.id === p.network)?.name ?? "") : "";
    case "drawn": {
      // Sheet and column, as everything's addressed: *1-24*.
      return [...new Set(viewsOf(project, p.id).map((v) => v.address))].join(", ");
    }
  }
}
/** A cell's value as the project has it, never what's kept as typed: what a paste leaves alone is read from it. */
export function actualOf(project: Project, r: PRow, c: PCol): string {
  const p = plantOf(project, r);
  return p ? valueOf(project, p, pointOf(p, r), c) : "";
}
/** A cell: its value, or what was typed and kept where it was wrong (with what's meant), grey on a plant's later rows. */
export function cellOf(project: Project, r: PRow, c: PCol): PCell {
  const p = plantOf(project, r);
  if (!p) return { text: "" };
  const q = pointOf(p, r);
  const kept = (q && isPointCol(c) ? q.typed?.[c] : !isPointCol(c) ? p.typed?.[c] : undefined) ?? undefined;
  if (kept !== undefined) return { text: kept, wrong: why(project, p, q, c, kept) ?? { says: "kept as typed" } };
  const text = valueOf(project, p, q, c);
  // Words copied from another plant, its tag still in them (E759): said here, where it's put right, not in Check.
  const from = c === "description" && r.first && !p.descByTag ? wordsOf(project, p, text) : undefined;
  if (from) return { text, wrong: { says: `It says ${saidFront(from.tag, text)}, as copied from ${from.tag}, not its own tag`, meant: onTag(text, from.tag, p.tag) } };
  return { text, ...(!r.first && (c === "tag" || c === "description" || c === "system" || c === "mark" || c === "power" || c === "device" || c === "drawn") ? { grey: true } : {}) };
}
/** The point's own columns (a wrong one kept on the point); the rest are the plant's. */
const isPointCol = (c: PCol) => c === "network" || c === "point" || c === "type" || c === "signal" || c === "terminals" || c === "channel";

/** The usual terminal sets for a form (18:38: *Sig=Signal Ret=Return* for an AI, *C=Common NO=NO* for a contact), named. */
export function termSets(form: PointForm, /** A power point's voltage, or what a comms point speaks, where it's known: its sets are those for it. */ voltage?: string): { text: string; says: string }[] {
  const r = (ps: [string, PinRole][]) => ps.map(([t, role]) => `${t}=${ROLE_WORDS[role]}`).join(" ");
  switch (form) {
    case "analogue-out":
      return [
        // Its supply a terminal with no role where it has one: an analogue point's roles are Signal and Return.
        { text: `+V ${r([["Sig", "signal"]])}`, says: "loop powered" },
        { text: r([["Sig", "signal"], ["Ret", "return"]]), says: "two wire" },
        { text: `+V ${r([["Sig", "signal"], ["0V", "return"]])}`, says: "three wire" },
      ];
    case "analogue-in":
      return [{ text: r([["Sig", "signal"], ["Ret", "return"]]), says: "two wire" }];
    case "contact":
      return [
        { text: r([["C", "common"], ["NO", "no"]]), says: "normally open" },
        { text: r([["C", "common"], ["NC", "nc"]]), says: "normally closed" },
        { text: r([["C", "common"], ["NO", "no"], ["NC", "nc"]]), says: "changeover" },
      ];
    case "dry-in":
    case "powered-in": {
      // A digital output's either way (E797): its terminals say which it is.
      const free = { text: r([["1", "input"], ["2", "common"]]), says: "volt-free: the controller joins them" };
      const volts = { text: r([["1", "signal"], ["2", "return"]]), says: "a voltage: the controller puts it on them" };
      return form === "dry-in" ? [free, volts] : [volts, free];
    }
    case "powered-out":
      return [{ text: r([["1", "signal"], ["2", "return"]]), says: "its signal and return" }];
    case "supply-in":
    case "supply-out":
    case "supply-io": {
      const v = voltage ? powerVoltage(voltage) : undefined;
      const [volts, k] = [v ? parseFloat(v) : undefined, voltageKind(v)];
      const mains = { text: r([["L", "line"], ["N", "neutral"], ["E", "earth"]]), says: "mains" };
      const low = { text: r([["G", "line"], ["G0", "neutral"]]), says: k === "both" ? "fed AC" : "24 V AC" };
      const dc = { text: r([["+V", "+v"], ["0V", "0v"]]), says: k === "both" ? "fed DC" : "DC" };
      const three = [
        { text: r([["L1", "line"], ["L2", "line"], ["L3", "line"], ["N", "neutral"], ["E", "earth"]]), says: "three-phase, 4-wire" },
        { text: r([["L1", "line"], ["L2", "line"], ["L3", "line"], ["E", "earth"]]), says: "three-phase, 3-wire" },
      ];
      if (volts === 400) return three;
      if (k === "dc") return [dc];
      if (k === "ac") return volts! <= 50 ? [low] : [mains];
      return k === "both" ? [low, dc] : [mains, low, dc, ...three];
    }
    case "comms": {
      // By what it speaks (ruled 30 Dec 2026, 12:43 and 12:44): a LAN's an Ethernet port, RS-485's its pair, its reference and
      // its screen; the rest their own pair.
      const eth = [
        { text: "ETH", says: "an Ethernet port" },
        { text: "ETH1 ETH2", says: "two Ethernet ports, one on to the next" },
      ];
      const rs485 = [
        { text: "A- B+", says: "RS-485" },
        { text: "A- B+ 0V", says: "RS-485 and its reference" },
        { text: "A- B+ 0V SCN", says: "RS-485, its reference and its screen" },
      ];
      const own: Record<string, { text: string; says: string }[]> = {
        // A lead to one other thing (12:44): its port is all it has.
        USB: PORT_KINDS.filter((k) => k.value.startsWith("usb")).map((k) => ({ text: k.value.toUpperCase(), says: `a ${k.label} port` })),
        "M-Bus": [{ text: "M+ M-", says: "M-Bus, its pair" }],
        DALI: [{ text: "DA+ DA-", says: "DALI, its pair" }],
        KNX: [{ text: "KNX+ KNX-", says: "KNX, its pair" }, eth[0]!],
        LonWorks: [{ text: "NETA NETB", says: "its pair, either way round" }],
      };
      const kinds = kindsFor(voltage ?? "");
      return own[voltage ?? ""] ?? (kinds.length > 1 ? [...rs485, ...eth] : kinds[0] === "lan" ? eth : rs485);
    }
    default: {
      // Its own roles; FE, drawn only, is never part of a usual set (v0.9 E611).
      const own = (POINT_ROLES[form] ?? []).filter((x) => !DRAWN_ONLY.has(x.role));
      return own.length ? [{ text: own.map((x) => `${ROLE_WORDS[x.role]}=${ROLE_WORDS[x.role]}`).join(" "), says: "" }] : [];
    }
  }
}

/** A point its device hasn't got, said with those it has that this plant doesn't use. */
function notTheirs(p: PlantItem, dev: ProjectDevice, name = ""): string {
  const more = pointsStand(p, dev).unused.map((d) => d.name);
  return `${name ? `${dev.name} has no ${name}` : `Its points are ${dev.name}'s`}: ${more.length ? `name it as one this doesn't use, ${more.join(" or ")}` : "add it to the device"}, or drop the device here`;
}
/** The protocols, a LAN's first, then a bus's, then a lead's (ruled 30 Dec 2026, 12:44): one that runs on either is with the buses. */
export const protocolsBy = (): string[] => [...[...PROTOCOLS].sort((a, b) => Number(kindsFor(a)[1] === "bus" || kindsFor(a)[0] === "bus") - Number(kindsFor(b)[1] === "bus" || kindsFor(b)[0] === "bus")), ...LEADS];
/** The names the bus sets give (`termSets`): those a point has of its own accord, never one typed. */
const BUS_NAMES = new Set(["A-", "B+", "0V", "SCN", "A", "B", "GND", "M+", "M-", "DA+", "DA-", "KNX+", "KNX-", "NETA", "NETB"]);
/**
 * A comms point's terminals by what it speaks (ruled 30 Dec 2026, 12:44): a LAN's is an Ethernet port, given to one with
 * none. Changed to speak another way, the usual set it had for the last goes, where nothing's wired to it; terminals named
 * by hand stay. A bus's and a lead's are picked: how many, and which port, is its own.
 */
export function portFor(project: Project, p: PlantItem, q: IoPoint): void {
  const speaks = protocolOf(p, q);
  if (!speaks || heldByDevice(project, p)) return;
  const kinds: string[] = isLead(speaks) ? ["usb"] : kindsFor(speaks);
  if (kinds.length > 1) return;
  const usual = (t: string): string => {
    const id = p.pins?.[t]?.id?.trim() ?? "";
    const port = portNamed(id);
    return port === "ethernet" ? "lan" : port ? "usb" : BUS_NAMES.has(id) ? "bus" : "";
  };
  const free = (t: string) => !pinWiredAt(project, p.id, t) && !(p.points ?? []).some((x) => x !== q && x.pins.includes(t));
  const goes = q.pins.length > 0 && q.pins.every((t) => usual(t) && usual(t) !== kinds[0] && free(t));
  if (kinds[0] === "lan" && (!q.pins.length || goes)) setPointTerms(project, p.id, q.name, [{ id: "ETH" }], true);
  else if (goes) setPointTerms(project, p.id, q.name, [], true);
}
/** The usual sets for a point as it's set up: a power point's by its voltage. */
export function termSetsOf(project: Project, p: PlantItem, q: IoPoint): { text: string; says: string }[] {
  const sets = termSets(q.form, q.form === "comms" ? protocolOf(p, q) : VOLTAGE_FORMS.has(q.form) ? pointVoltage(project, p, q)?.text : undefined);
  // With a common one of its other points has, first: *Sig=Signal G0=Return*, Power's G0, shared (30 Dec 2026, 12:18).
  const own = commonRole(q.form);
  const set = own && sets.find((s) => s.text.includes(`=${ROLE_WORDS[own]}`));
  if (!set || VOLTAGE_FORMS.has(q.form)) return sets;
  const name = (t: string) => p.pins?.[t]?.id?.trim() || t;
  const more = [...commonsOffered(project, p, q)]
    .filter(([t]) => !q.pins.includes(t) && commonNamed(project, p, q, name(t)) === t)
    .map(([t, at]) => ({ text: set.text.replace(new RegExp(`\\S+=${ROLE_WORDS[own]}`), `${name(t)}=${ROLE_WORDS[own]}`), says: `${at.point}'s ${name(t)}, shared` }));
  // The usual one with the same names is the shared one: what's written names the terminal there is.
  return onceEach([...more, ...sets], (s) => s.text);
}

/** The drop-down's choices for a cell, filtered by its row (18:38: the hierarchy, as everywhere). */
export function optionsOf(project: Project, r: PRow, c: PCol): string[] {
  const p = plantOf(project, r);
  if (!p) return [];
  const q = pointOf(p, r);
  switch (c) {
    case "system":
      return ["", ...(project.systems ?? [])];
    case "mark":
      // Letters of someone's own that are a mark's too (*ΔP*) are there once.
      return [...new Set(["", ...PLANT_MARKS.filter((m) => m.value !== "other").map((m) => m.label), ...project.plant.filter((x) => x.mark === "other" && x.markText).map((x) => x.markText!)])];
    case "power":
      return ["None", "By others", "From the panel"];
    case "type":
      return ["DI", "DO", "AI", "AO", "PWR", "COMMS"];
    case "signal": {
      if (!q) return [];
      const t = typeOf(p, q);
      // An output whose terminals have a voltage put on them has none of its own (v0.9 E952).
      return t === "COMMS" ? protocolsBy() : t === "PWR" ? POWER_SIGNALS : t in SIGNALS ? SIGNALS[t as "AI"].filter((x) => t !== "DO" || q.form !== "powered-in" || x.value === "Relay").map((x) => x.value) : [];
    }
    case "terminals":
      return q ? termSetsOf(project, p, q).map((s) => s.text) : [];
    case "channel": {
      if (!q) return [];
      const t = pointType(q.form);
      if (!t) return [];
      const out: string[] = [];
      for (const m of project.plant.filter((x) => x.module))
        for (const ch of m.points ?? []) {
          if (!mightTake(project, m, ch).includes(t)) continue;
          const on = pointOnChannel(project, { module: m.id, point: ch.name });
          if (on && !(on.plant === p && on.point === q)) continue;
          out.push(`${moduleLabel(project, m)} ${ch.name}`);
        }
      return ["", ...out];
    }
    case "point":
      // Its device's points it hasn't got yet (E719): one picked comes set up.
      return pointsStand(p, project.devices?.find((d) => d.id === p.device)).unused.map((d) => d.name);
    case "device": {
      // The devices that suit it, as its page's Device picks from (v0.9 E49).
      const suits = deviceKeySuits(project, `plant:${p.id}`) ?? [];
      return ["", ...(project.devices ?? []).filter((d) => suits.some((k) => suitsKind(d, k))).map((d) => d.name)];
    }
    case "network":
      return onComms(p, q) ? ["", ...(project.networks ?? []).map((n) => n.name)] : [];
    default:
      return [];
  }
}

/** An IO type in words, for a flag (18:38: *NO doesn't suit an analogue input*). */
const IO_WORDS: Record<string, string> = { DI: "digital input", DO: "digital output", AI: "analogue input", AO: "analogue output", PWR: "power supply" };

/** What's wrong with a value typed in a cell, and what's meant where it's clear; none where it's right. */
export function why(project: Project, p: PlantItem, q: IoPoint | undefined, c: PCol, typed: string): { says: string; meant?: string } | undefined {
  const t = typed.trim();
  if (!t) return undefined;
  const r: PRow = { id: "", plant: p.id, ...(q ? { point: q.name } : {}), first: true };
  const opts = optionsOf(project, r, c);
  // A system is named by typing it (E705): one spelt as another but for its case or spaces is taken as that one.
  const near = (list: string[]) => list.find((x) => x.toLowerCase() === t.toLowerCase()) ?? list.find((x) => x.toLowerCase().replace(/[\s\-–]/g, "") === t.toLowerCase().replace(/[\s\-–]/g, ""));
  switch (c) {
    case "tag": {
      // A tag another has (30 Dec 2026, 10:46): kept as typed, the next one free offered.
      const tag = tagForm(t);
      if (!project.plant.some((x) => x !== p && x.tag === tag)) return undefined;
      const free = nextTagFree(new Set(project.plant.map((x) => x.tag).filter(Boolean)), tag);
      return { says: `${tag} is taken`, ...(free ? { meant: free } : {}) };
    }
    case "type":
    case "signal":
    case "device":
    case "power":
    case "network":
    case "system": {
      if (opts.includes(t)) return undefined;
      // A comms point's protocol is typed or picked (E724): any is taken. Else any usual way of saying it (E797): *24vac*,
      // *0–10 V*, *10K3A1*, *VFC*, so only what says nothing is wrong.
      if (c === "signal") {
        if (q?.form === "comms" || (q && readSignal(ioTypeOf(q.form), t, q.form))) return undefined;
        return { says: q && q.form !== "none" ? `${t} isn't a signal for ${aOrAn(typeOf(p, q))}: ${opts.slice(0, 4).join(", ")}` : "pick its IO type first" };
      }
      if (c === "network" && !onComms(p, q)) return { says: q?.form === "comms" ? (isLead(protocolOf(p, q)) ? "a USB lead is no network" : `it's on its network by its ${commsPoint(p)?.name}`) : "only a comms point has a network" };
      if (c === "system") { const m = near(opts); return m ? { says: `${t} is ${m}`, meant: m } : undefined; }
      const m = near(opts);
      if (m !== undefined && m === t) return undefined;
      const what = c === "type" ? "an IO type" : c === "power" ? "None, From the panel or By others" : c === "device" ? "one of the project's devices" : c === "network" ? "one of the project's networks" : "one of the project's systems";
      return { says: `${t} isn't ${what}`, ...(m ? { meant: m } : {}) };
    }
    case "terminals": {
      if (!q) return { says: "terminals need a point to be on" };
      for (const tok of t.split(/[\s,]+/).filter(Boolean)) {
        const eq = tok.indexOf("=");
        if (eq < 0) continue;
        const role = roleOfWord(tok.slice(eq + 1));
        if (!role) return { says: `${tok.slice(eq + 1)} isn't a role` };
        const bad = roleMisfit(role, q.form);
        if (bad) {
          // What's meant (18:38: *You may want Return*): the form's role not written yet.
          const toks = t.split(/[\s,]+/).filter(Boolean);
          const taken = new Set(toks.map((x) => roleOfWord(x.slice(x.indexOf("=") + 1))).filter(Boolean));
          // Never *FE* (v0.9 E611): drawn only, it's offered, never what's meant.
          const meant = POINT_ROLES[q.form].map((x) => x.role).find((x) => x !== "fe" && !taken.has(x));
          const io = IO_WORDS[typeOf(p, q)] ?? POINT_FORMS.find((f) => f.value === q.form)?.label.toLowerCase() ?? "";
          return { says: `${ROLE_WORDS[role]} doesn't suit ${aOrAn(io)}`, ...(meant ? { meant: toks.map((x) => (x === tok ? `${tok.slice(0, eq)}=${ROLE_WORDS[meant]}` : x)).join(" ") } : {}) };
        }
      }
      // A number that's another point's own terminal (v0.9 E843).
      const taken = numberTaken(p, q.name, readTerms(t));
      return taken ? { says: taken } : undefined;
    }
    case "channel": {
      if (!q) return { says: "a channel needs a point" };
      const got = channelFor(project, t, pointType(q.form), { tag: p.tag, point: q.name });
      return got.why ? { says: got.why.replace(/, taken with no channel$/, "") } : undefined;
    }
    default:
      return undefined;
  }
}

/** A wrong value's meant word, for its flag's *You may want …*: the role word alone where it's a terminal's. */
export function meantWord(typed: string, meant: string): string {
  const a = typed.split(/\s+/);
  const b = meant.split(/\s+/);
  const i = b.findIndex((x, k) => x !== a[k]);
  return i >= 0 ? (b[i]!.split("=")[1] ?? b[i]!) : meant;
}

/** Keep a value as typed, flagged (18:38), on the point or the plant. */
function keep(p: PlantItem, q: IoPoint | undefined, c: PCol, typed: string): void {
  if (q && isPointCol(c)) q.typed = { ...(q.typed ?? {}), [c]: typed };
  else p.typed = { ...(p.typed ?? {}), [c]: typed };
}
/** A cell put right: what was kept as typed goes. */
function clear(p: PlantItem, q: IoPoint | undefined, c: PCol): void {
  const from = q && isPointCol(c) ? q : p;
  if (!from.typed) return;
  delete from.typed[c];
  if (!Object.keys(from.typed).length) delete from.typed;
}

/** A cell filled, pasted or copied, not typed: a description that says the tag it's from says this row's (E759). */
export function fillCell(project: Project, r: PRow, c: PCol, value: string): void {
  const p = c === "description" ? plantOf(project, r) : undefined;
  setCell(project, r, c, p ? ownWords(project, p, value.trim()) : value);
}

/**
 * A cell set (18:38): the tag renames the plant, the description and system its own, the point its name; the IO type and
 * signal its form and signal; the terminals as the one line writes them; the channel, device and network
 * theirs. **A value that isn't right is kept as typed and flagged,** never refused, until it's put right (Check counts
 * it). One undo (the caller's).
 */
export function setCell(project: Project, r: PRow, c: PCol, value: string): void {
  const p = plantOf(project, r);
  if (!p) throw new OpError("That row's plant is gone");
  const q = pointOf(p, r);
  const v = value.trim();
  // Its own system typed again in other capitals: two can't differ by those alone, so it's renamed, for all its plant.
  if (c === "system" && p.system && v && v !== p.system && v.toLowerCase() === p.system.toLowerCase()) return renameSystem(project, p.system, v);
  const bad = why(project, p, q, c, v);
  if (bad) {
    // The meant word itself typed is taken as it (a case or a dash apart).
    if (sameWord(bad.meant, c, v)) return setCell(project, r, c, bad.meant!);
    keep(p, q, c, v);
    return;
  }
  clear(p, q, c);
  switch (c) {
    case "system":
      if (v === "Panel") return;
      if (v && !(project.systems ?? []).includes(v)) addSystem(project, v);
      setPlantDesign(project, p.id, { system: v });
      // The systems are those the rows name: one with no plant left goes.
      if (project.systems) project.systems = project.systems.filter((x) => project.plant.some((y) => y.system === x));
      return;
    case "tag":
      updatePlant(project, p.id, { tag: tagForm(v) });
      return;
    case "description":
      updatePlant(project, p.id, { description: v });
      return;
    case "mark": {
      const m = PLANT_MARKS.find((x) => x.label.toLowerCase() === v.toLowerCase());
      setPlantDesign(project, p.id, (!v ? { mark: "", markText: "" } : m ? { mark: m.value, markText: "" } : { mark: "other", markText: v }) as never);
      return;
    }
    case "power":
      updatePlant(project, p.id, { power: v === "By others" ? "others" : v === "From the panel" ? "panel" : "none" } as never);
      return;
    case "point": {
      if (!v) return;
      // One of its device's points, on a row with nothing set: it comes set up, as the device has it (E719).
      const its = !q || isBlankPoint(q) ? pointsStand(p, project.devices?.find((d) => d.id === p.device)).unused.find((d) => d.name.toLowerCase() === v.toLowerCase()) : undefined;
      const h = q && isBlankPoint(q) ? heldByDevice(project, p) : undefined;
      if (its) useDevicePoint(project, p.id, its.name, q?.name);
      // Which points it has is its device's say (30 Dec 2026, 12:37).
      else if (h?.points) throw new OpError(notTheirs(p, h.dev, v));
      else if (q) updateDesignPoint(project, p.id, q.name, { name: v });
      else addDesignPoint(project, p.id, { name: v });
      return;
    }
    case "type": {
      const h = v && q && isBlankPoint(q) ? heldByDevice(project, p) : undefined;
      if (h?.points) throw new OpError(notTheirs(p, h.dev));
      // On plant with no point yet, its first.
      if (!q) return v ? setCell(project, { ...r, point: addDesignPoint(project, p.id).name }, c, v) : undefined;
      const to = IO_TYPES.find((t) => t.value === v);
      if (to?.forms.includes(q.form)) return;
      // A comms point not named yet is named for what it is.
      const name = v === "COMMS" && /^Point \d+$/.test(q.name) && !p.points?.some((x) => x.name === "Comms") ? "Comms" : undefined;
      updateDesignPoint(project, p.id, q.name, { form: to?.forms[0] ?? "none", ...(name ? { name } : {}) });
      return;
    }
    case "signal":
      if (q?.form === "comms") {
        setProtocol(project, p.id, q.name, v);
        portFor(project, p, q);
      }
      else if (q) updateDesignPoint(project, p.id, q.name, { signal: v });
      return;
    case "terminals":
      if (!q) return;
      setPointTerms(project, p.id, q.name, readTerms(v), true);
      return;
    case "channel": {
      if (!q) return;
      if (!v) return allocate(project, p.id, q.name, null);
      const got = channelFor(project, v, pointType(q.form), { tag: p.tag, point: q.name });
      if (got.ref) putOnChannel(project, p.id, q.name, { module: got.ref.module, channel: got.ref.point });
      return;
    }
    case "device": {
      const d = project.devices?.find((x) => x.name === v);
      setDevices(project, [`plant:${p.id}`], d?.id ?? null);
      return;
    }
    case "network": {
      // Its protocol with it, where it hasn't its own yet.
      putOnNetwork(project, [p.id], project.networks?.find((x) => x.name === v)?.id ?? "");
      if (q) portFor(project, p, q);
      return;
    }
  }
}

/** Words alike but for their capitals, spaces and dashes. */
const plain = (t: string) => t.toLowerCase().replace(/[\s\-–]/g, "");
const sameWord = (meant: string | undefined, c: PCol, typed: string) => !!meant && c !== "terminals" && plain(meant) === plain(typed);

/** What a point's kept values wait on first: its type, then what's read by it. */
const KEPT_IN_TURN: PCol[] = ["type", "signal", "terminals", "channel", "network"];
/**
 * **What was typed and kept is taken once it's right** (E826): the device its row names added to the project, the network
 * or the module made, the channel or the tag come free, the type its signal needs picked. After every change and in its
 * undo, so rows can come before what they name; what still isn't right stays kept, and says why.
 */
export function takeKept(project: Project): void {
  // Not in the project at all, most kept names are: one look, not one a row.
  const names = { device: named(project.devices), network: named(project.networks) };
  const once = (): boolean => {
    let took = false;
    const take = (p: PlantItem, q: IoPoint | undefined, c: PCol) => {
      const typed = (q ? q.typed : p.typed)?.[c];
      if (typed === undefined || ((c === "device" || c === "network") && !names[c].has(plain(typed)))) return;
      const bad = why(project, p, q, c, typed);
      if (bad && !sameWord(bad.meant, c, typed)) return;
      try {
        setCell(project, { id: "", plant: p.id, ...(q ? { point: q.name } : {}), first: true }, c, typed);
      } catch (e) {
        // One that can't be, as it stands, is left as it was typed: never a reason to refuse the change just made.
        if (!(e instanceof OpError)) throw e;
        return;
      }
      took = true;
    };
    for (const p of project.plant) {
      if (p.module) continue;
      if (p.typed) for (const c of Object.keys(p.typed)) take(p, undefined, c as PCol);
      for (const q of p.points ? [...p.points] : []) if (q.typed) for (const c of KEPT_IN_TURN) take(p, q, c);
    }
    return took;
  };
  // A tag taken frees the one it was, which another may be waiting on.
  tidiedOnce(project, () => {
    for (let n = 0; n < 4 && once(); n++);
  });
}
const named = (list: { name: string }[] | undefined) => new Set((list ?? []).map((x) => plain(x.name)));

/** The grid's empty row (E705): any of its cells filled in is a new plant, in its group's system. Returns the new row's id. */
export function addFromEmpty(project: Project, g: Pick<PGroup, "system" | "rows">, c: PCol, value: string): string | undefined {
  const v = value.trim();
  if (!v) return undefined;
  if (c === "drawn") return undefined;
  // Any column starts a new plant (E705): the rest of its row stands ready to fill.
  const it = addDesignPlant(project, "", g.rows[g.rows.length - 1]?.plant);
  if (g.system && g.system !== PANEL_GROUP) setPlantDesign(project, it.id, { system: g.system });
  if (g.system === PANEL_GROUP) setPlantDesign(project, it.id, { inPanel: true });
  if (!isPointCol(c)) {
    setCell(project, { id: `${it.id}:`, plant: it.id, first: true }, c, v);
    // A device picked first brings its points: the row is its first one's.
    return rowsOfPlant(plantOf(project, { plant: it.id })!)[0]!.id;
  }
  const q = addDesignPoint(project, it.id, c === "point" ? { name: v } : {});
  if (c !== "point") setCell(project, { id: "", plant: it.id, point: q.name, first: true }, c, v);
  return `${it.id}:${q.name}`;
}

/** A row's cells as a spreadsheet's line, tab-separated, in the columns given. */
export function copyRows(project: Project, rows: PRow[], cols: PCol[]): string {
  return rows.map((r) => cols.map((c) => asCell(cellOf(project, r, c).text)).join("\t")).join("\n");
}

/** A cell's words as a spreadsheet copies them: in quotes where they're on several lines, or start with one. */
export const asCell = (t: string): string => (/[\t\r\n]|^"/.test(t) ? `"${t.replace(/\t/g, " ").replace(/"/g, '""')}"` : t);
/** A spreadsheet's lines that have anything in them. */
export const parseTsv = (text: string): string[][] => cellLines(text).filter((r) => r.some((x) => x.trim()));
/**
 * A spreadsheet's lines, tab-separated (a quoted cell as a spreadsheet writes one), its empty ones among them, so a column
 * with gaps in it lands with them (E815). A spreadsheet ends its last line; a grid's own copy (`open`) doesn't.
 */
export function cellLines(text: string, open = false): string[][] {
  const out: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  // A quote opens a cell only where one closes it, at its end: *"Auto" mode* is its own words.
  const closes = (from: number): boolean => {
    for (let i = from; i < text.length; i++) {
      if (text[i] !== '"') continue;
      if (text[i + 1] === '"') i++;
      else return i + 1 >= text.length || /[\t\r\n]/.test(text[i + 1]!);
    }
    return false;
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && !cell && closes(i + 1)) quoted = true;
    else if (ch === "\t") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      out.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell || row.length || (open && /[\r\n]$/.test(text))) {
    row.push(cell);
    out.push(row);
  }
  return out;
}

/** How many cells are kept as typed, wrong (Check counts them, 18:38). */
export function keptCount(project: Project): number {
  return gridPlant(project).reduce((a, p) => a + Object.keys(p.typed ?? {}).length + (p.points ?? []).reduce((b, q) => b + Object.keys(q.typed ?? {}).length, 0), 0);
}

/** Each value kept as typed, for Check (v0.9 E419): its plant, point, column, what's typed and what's wrong. */
export function keptValues(project: Project): { plant: PlantItem; point?: IoPoint; col: PCol; typed: string; says: string; meant?: string }[] {
  const out: { plant: PlantItem; point?: IoPoint; col: PCol; typed: string; says: string; meant?: string }[] = [];
  for (const p of gridPlant(project)) {
    for (const [c, t] of Object.entries(p.typed ?? {})) out.push({ plant: p, col: c as PCol, typed: t, ...(why(project, p, undefined, c as PCol, t) ?? { says: "kept as typed" }) });
    for (const q of p.points ?? []) for (const [c, t] of Object.entries(q.typed ?? {})) out.push({ plant: p, point: q, col: c as PCol, typed: t, ...(why(project, p, q, c as PCol, t) ?? { says: "kept as typed" }) });
  }
  return out;
}
