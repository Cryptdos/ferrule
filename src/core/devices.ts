/**
 * The GA device table: real devices with their sizes (from a datasheet), kept
 * in a shared library beside the projects and copied into each project that
 * uses one, so a project file always has the sizes it needs.
 */

import { parsePan, type PanSpec } from "./pan";
import { parseDevicePoints, pointsSaid } from "./devicepoints";
import type { IoPoint, ModuleType, NetPort, OutputType, PinInfo, PinRole, PlantMark, PortKind, SupplyType } from "./model";
import type { DeviceComms } from "./addresses";
import { PLANT_MARKS, isDigitalVoltage, sortDigital, DRIVEN_SIGNALS, EARTH_BAR_THREADS, POINT_FORMS, POINT_ROLES, PORT_KINDS, READ_SIGNALS, clone, isOutputType, netPortsOf } from "./model";
import { analogueSignal } from "./iotype";
import { MODULE_TYPES as TYPES } from "./modules";
import { SUITS, isAngle } from "./ga";
import { mmFigure, type FieldValues, type ValueFields } from "./valuefields";

/**
 * A controller module's model as entered from its datasheet (controller.md
 * §4): its type, channels and pins table, so the next one takes seconds.
 */
export interface ModuleTemplate {
  type: ModuleType;
  channels?: number;
  terminals: string[];
  pins?: Record<string, PinInfo>;
  /** Its points: name, form, pins (what they follow and job labels belong to the job, not the model). */
  points?: IoPoint[];
}

const MODULE_TYPES = new Set<string>(TYPES.map((t) => t.value));

/**
 * What a universal channel can be (v0.8 E340): a digital input, a digital output, an analogue input reading the
 * signals ticked, an analogue output driving those ticked; and whether, as an analogue input, it powers a 4–20 mA
 * loop (E341). An input excites a passive sensor where it reads a resistance (PT1000, NTC 10k), and reads a driven
 * one where it reads a voltage or a current.
 */
export interface ChannelCaps {
  di: boolean;
  do: boolean;
  ai: string[];
  ao: string[];
  loop: boolean;
}
/** A module device's channel capabilities (v0.8 E340): for all its universal channels, and any channel apart. */
export interface ChannelCapsSet {
  all: ChannelCaps;
  by?: Record<string, ChannelCaps>;
}
/** Everything ticked: what a channel with nothing set takes. */
export const everyCap = (): ChannelCaps => ({ di: true, do: true, ai: [...READ_SIGNALS], ao: [...DRIVEN_SIGNALS], loop: true });

function parseCaps(v: unknown): ChannelCaps | undefined {
  if (typeof v !== "object" || v === null) return undefined;
  const o = v as Record<string, unknown>;
  const list = (x: unknown, from: string[], driven: boolean) => {
    const has = new Set((Array.isArray(x) ? x : []).map((v) => (from.includes(String(v)) ? String(v) : analogueSignal(String(v), driven))));
    return from.filter((v) => has.has(v));
  };
  return { di: o.di === true, do: o.do === true, ai: list(o.ai, READ_SIGNALS, false), ao: list(o.ao, DRIVEN_SIGNALS, true), loop: o.loop === true };
}

/** A device's channel capabilities as read from a file or the library: all of them, and any channel apart. */
export function parseChannelCaps(v: unknown): ChannelCapsSet | undefined {
  if (typeof v !== "object" || v === null) return undefined;
  const o = v as Record<string, unknown>;
  const all = parseCaps(o.all);
  if (!all) return undefined;
  const by: Record<string, ChannelCaps> = {};
  if (typeof o.by === "object" && o.by !== null) for (const [k, c] of Object.entries(o.by as Record<string, unknown>)) if (k.trim() && parseCaps(c)) by[k] = parseCaps(c)!;
  return Object.keys(by).length ? { all, by } : { all };
}
const FORM_SET = new Set<string>(POINT_FORMS.map((f) => f.value));

/**
 * What's known of each terminal, as read from a file or the library: its id and its group, a serial port, a plant common,
 * and a socket it's shown as. A plant's, a module's and a kept module's are read the same way (v0.9 E751).
 */
export function readPins(v: unknown, has: (terminal: string) => boolean = () => true): Record<string, PinInfo> | undefined {
  if (typeof v !== "object" || v === null) return undefined;
  const out: Record<string, PinInfo> = {};
  for (const [k, p] of Object.entries(v as Record<string, unknown>)) {
    if (!has(k) || typeof p !== "object" || p === null) continue;
    const q = p as Record<string, unknown>;
    const id = typeof q.id === "string" ? q.id : "";
    const group = typeof q.group === "string" ? q.group : "";
    const shownAs = PORT_KINDS.find((x) => x.value === q.shownAs)?.value;
    if (!id && !group && q.common !== true && !shownAs) continue;
    out[k] = {
      ...(id ? { id } : {}),
      ...(group ? { group } : {}),
      ...(group && q.port === true ? { port: true as const } : {}),
      ...(q.common === true ? { common: true as const } : {}),
      ...(shownAs ? { shownAs } : {}),
      ...(shownAs === "fibre" && (q.connector === "sc" || q.connector === "lc") ? { connector: q.connector } : {}),
    };
  }
  return Object.keys(out).length ? out : undefined;
}

export function parseModuleTemplate(v: unknown): ModuleTemplate | undefined {
  if (typeof v !== "object" || v === null) return undefined;
  const o = v as Record<string, unknown>;
  if (!MODULE_TYPES.has(o.type as string)) return undefined;
  const strs = (x: unknown) => (Array.isArray(x) ? x.filter((t): t is string => typeof t === "string") : []);
  const terminals = strs(o.terminals);
  const out: ModuleTemplate = { type: o.type as ModuleType, terminals };
  if (typeof o.channels === "number" && o.channels >= 1) out.channels = Math.min(64, Math.floor(o.channels));
  const pins = readPins(o.pins, (k) => terminals.includes(k));
  if (pins) out.pins = pins;
  if (Array.isArray(o.points)) {
    const points = o.points
      .filter((p): p is Record<string, unknown> => typeof p === "object" && p !== null && typeof (p as Record<string, unknown>).name === "string")
      .map((p) => {
        const q: IoPoint = { name: p.name as string, form: (FORM_SET.has(p.form as string) ? p.form : "dry-in") as IoPoint["form"], pins: strs(p.pins).filter((t) => terminals.includes(t)) };
        if (p.universal === "in" || p.universal === "io") q.universal = p.universal;
        // Each terminal's role (v0.6 E27), kept to the point's terminals and the roles its form offers.
        if (typeof p.roles === "object" && p.roles !== null) {
          const offered = new Set<string>(POINT_ROLES[q.form].map((r) => r.role));
          const roles = Object.fromEntries(Object.entries(p.roles as Record<string, unknown>).filter(([t, r]) => q.pins.includes(t) && typeof r === "string" && offered.has(r))) as Record<string, PinRole>;
          if (Object.keys(roles).length) q.roles = roles;
        }
        return q;
      })
      .filter((p) => p.name && p.pins.length);
    if (points.length) out.points = points;
  }
  return out;
}

/**
 * A plant device's terminal (v0.8 E267), a row as a plant's Terminals window has: its number (a whole number; none on
 * a port), what's read at it (its id: L, N, COM), its group, and how it's shown (a port's symbol). A plant given the
 * device takes them, with its points (E719).
 */
export interface DeviceTerminal {
  n: string;
  id?: string;
  group?: string;
  shownAs?: PortKind;
}

/** A device's terminals as read from a file or the library (v0.8 E267): a row each, in order. */
export function parseDeviceTerminals(v: unknown): DeviceTerminal[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const kinds = new Set<string>(PORT_KINDS.map((k) => k.value));
  const out = v
    .filter((t): t is Record<string, unknown> => typeof t === "object" && t !== null)
    .map((t) => {
      const n = typeof t.n === "string" && /^\d+$/.test(t.n.trim()) ? t.n.trim() : "";
      const id = typeof t.id === "string" ? t.id.trim() : "";
      const group = typeof t.group === "string" ? t.group.trim() : "";
      const shownAs = typeof t.shownAs === "string" && kinds.has(t.shownAs) ? (t.shownAs as PortKind) : undefined;
      return { n: shownAs ? "" : n, ...(id ? { id } : {}), ...(group ? { group } : {}), ...(shownAs ? { shownAs } : {}) };
    })
    .filter((t) => t.n || t.shownAs);
  return out.length ? out : undefined;
}
const withTerminals = (v: unknown): { terminals?: DeviceTerminal[] } => {
  const t = parseDeviceTerminals(v);
  return t ? { terminals: t } : {};
};
/** Its points and its mark (E719), its points' terminals those it has. */
const withPoints = (o: Record<string, unknown>): { points?: IoPoint[]; mark?: PlantMark; markText?: string; hideNumbers?: boolean } => {
  const p = parseDevicePoints(o.points, parseDeviceTerminals(o.terminals) ?? []);
  const mark = PLANT_MARKS.find((m) => m.value === o.mark)?.value;
  const letters = mark === "other" && typeof o.markText === "string" ? o.markText.trim() : "";
  return { ...(p ? { points: p } : {}), ...(mark ? { mark } : {}), ...(letters ? { markText: letters } : {}), ...(o.hideNumbers === true ? { hideNumbers: true } : {}) };
};

/** "door" (all door devices) from before "suits" listed schematic parts: now any part. */
const suitsFrom = (k: unknown) => {
  const v = typeof k === "string" ? k : "";
  return v === "door" ? "" : (KINDS_GONE[v] ?? v);
};
/**
 * Kinds of device that are gone, and what one in the shared library becomes (v0.9 E216): the library outlives any
 * project, so nothing in it is lost. A motor's is a plant's; a socket outlet's (E219) and a metal
 * shelf's (E226) suit nothing now, and stay to be deleted by hand.
 */
const KINDS_GONE: Record<string, string> = {
  motor: "plant",
  socket: "",
  shelf: "",
  // Terminals aren't driven by devices (v0.9 E397, 09:57): a strip's blocks are set up in the *Terminals* window.
  terminal: "",
  fuseTerminal: "",
  disconnectTerminal: "",
  earthTerminal: "",
  endPlate: "",
  endClamp: "",
  markerCarrier: "",
  jumper: "",
};
/** The kinds that went with v0.9 E397: a terminal's, a strip part's and a jumper's. */
const TERMINAL_GONE = ["terminal", "fuseTerminal", "disconnectTerminal", "earthTerminal", "endPlate", "endClamp", "markerCarrier", "jumper"];
/** What a device of a kind that's gone said and its new kind can't: a line for its notes, so it isn't lost (v0.9 E216). */
const goneNote = (o: Record<string, unknown>): string => {
  const was =
    o.kind === "motor" && typeof o.rating === "string" && o.rating.trim()
      ? `Rating: ${o.rating.trim()}`
      : o.kind === "socket"
        ? ["Socket outlet", ...(o.gangs === 1 || o.gangs === 2 ? [`${o.gangs} gang`] : []), ...(typeof o.rcd === "boolean" ? [o.rcd ? "with RCD" : "no RCD"] : [])].join(", ")
        : o.kind === "shelf"
          ? `Metal shelf, ${o.w} wide, ${o.h} up the plate, ${o.d} out`
          : TERMINAL_GONE.includes(String(o.kind))
            ? `Was a terminal strip part (${String(o.kind)}): a strip's blocks are set up in the Terminals window now`
            : "";
  const notes = typeof o.notes === "string" ? o.notes : "";
  return was && !notes.includes(was) ? [notes.trimEnd(), was].filter(Boolean).join("\n") : notes;
};

/** A picture of a device, kept in the shared library (v0.8 E14: pictures only, no datasheets). */
export interface DeviceFile {
  /** File name as stored, e.g. "relay.webp". */
  name: string;
  bytes: number;
}

/** What a device's picture can be stored as. */
const PICTURE_RE = /\.(png|jpe?g|webp|gif)$/i;

/** A device in the shared library. */
export interface DeviceEntry {
  id: string;
  /**
   * Its serial (v0.8 E114): a random code of eight letters and digits, given when it's made, never typed or
   * reused. It travels with the device into a project and back, and is how the two are matched, never the name.
   */
  serial: string;
  /** What it's called on a GA and in the list, e.g. "Relay 4CO 24V DC with base". */
  name: string;
  maker: string;
  part: string;
  /** Which kind of schematic part it suits (ga.ts SUITS: relay, contactor, lamp…), or "" for any. */
  kind: string;
  /** Width × height as seen on the backplate, and depth, in mm. */
  w: number;
  h: number;
  d: number;
  notes: string;
  files: DeviceFile[];
  /** A controller module's model: its pins as entered from the datasheet. */
  module?: ModuleTemplate;
  /** A plant device's terminals (v0.8 E267), a row each, in order. */
  terminals?: DeviceTerminal[];
  /** Its points (E719), and what's drawn in its box: as on a project's device. */
  points?: IoPoint[];
  mark?: PlantMark;
  markText?: string;
  hideNumbers?: boolean;
  has?: DeviceHas;
  /** Its expected draw, VA (v0.4.x M12). */
  va?: number;
  /** What it takes (v0.5 A38): a voltage, and AC, DC or either. */
  takes?: Takes;
  /** A supply's: what it gives, its rating (VA) and its efficiency (0 to 1). */
  gives?: Gives;
  ratingVa?: number;
  efficiency?: number;
  /** A relay's or contactor's poles (v0.5 A70): Check warns when its contacts use more. */
  poles?: number;
  /** A protective or switching device's rated current, A, and what prints with it (v0.8 E107). */
  ratedA?: number;
  prints?: string;
  /** A distribution block's ways (v0.5 A23): Check warns when a block needs more. */
  ways?: number;
  /** A push button's colour (v0.8 E141), a lamp's, or an illuminated push button's lamp's. */
  colour?: string;
  /** What a pan assembly is made of (v0.9 E153): its ways, its incomer's place, its bars. Its `w`, `h`, `d` its outer size. */
  pan?: PanSpec;
  /** A push button with a lamp in it (v0.9 E156): its colour, what it takes and what it draws are its lamp's. */
  illuminated?: boolean;
  /** Its door cut-out (v0.8 E297), mm, as typed: *22.3* round or *92 x 92*. Set, every door device given it takes it. */
  cutout?: string;
  /** What a device sets on its part (v0.8 E291, src/core/drives.ts): a timer's kind of timing and its maker's code. */
  timing?: string;
  code?: string;
  /** An isolator's or breaker's auxiliary poles, NO and NC (v0.8 E291). */
  aux?: number;
  auxNc?: number;
  /** A contactor's normally closed main poles (v0.8 E369): Check compares its main contacts'. */
  mainNc?: number;
  /** A selector's positions (v0.8 E291) and its positions table (v0.8 E363, in place of *Changeover*): `1;0,2`. */
  positions?: number;
  made?: string;
  /**
   * How it can be mounted (v0.9 E3, ticks in place of v0.8 E378's one): on a DIN rail, screwed to the backplate, on a
   * door; one or more. A placed part is mounted one of the ways ticked. None: placed as before.
   */
  mounting?: Mounting[];
  /** A door device with its own legend plate (v0.8 E377): its words on its face, and no plate made for it. */
  ownPlate?: boolean;
  /** What the 3D view draws it as (v0.9 E195), where nothing on the drawing says: a plant's. */
  model3d?: Model3d;
  /** An isolator's door handle (v0.9 E7): *Rotary* (unset) or *Lever*, a lever its arm's length from its shaft, mm. */
  handle?: "rotary" | "lever";
  /**
   * A selector's or a rotary handle's positions' angles (v0.9 E26), degrees from straight up in 7.5° steps: a selector's
   * left to right, a handle's 0 then I. Unset, the defaults (a selector's spread over the top, a handle's 0 at 12, I at 3).
   */
  angles?: number[];
  leverLength?: number;
  /**
   * Its look: a selector's *22 mm* (unset) or *Cam switch*, a square front plate and a lever (v0.9 E151); a switch
   * disconnector's *Rotary* (unset), *Modular*, 18 mm a pole with one toggle across its poles (v0.9 E158), or *Block*, a
   * moulded case screwed down, a lever on its own front (v0.9 E187).
   */
  style?: DeviceStyle;
  /**
   * Its part on the door (v0.9 E93), mm: an isolator's handle or a cam switch's front plate, while `w`, `h` and `d` are
   * its body's, behind the door. Unset, the generic handle's, or a cam switch's body's.
   */
  handleW?: number;
  handleH?: number;
  /** How far it stands in front of the door or the side it's through, mm (v0.9 E127), for the 3D view; unset, a usual one for its kind. */
  proud?: number;
  /** A door isolator's colours (v0.9 E98), shown in 3D: *Red on yellow* (unset) or *Black and grey*. */
  handleColours?: "black-grey";
  /**
   * A contactor's auxiliaries built in (v0.9 E276): none to start, 1 NO (13 14), 1 NC (21 22) or both, as it depends on
   * its range and size. Only its 3D model reads it: its body marks those, and its contacts drawn past them go on a block.
   */
  builtInAux?: "no" | "nc" | "nonc";
  /**
   * The contact block added to its front for contacts past those built in (v0.9 E276, ruled 22 Dec 2026): a setting of the
   * contactor's, not a device of its own; how far it stands proud of the contactor, mm (34 where it's empty), drawn so in
   * 3D and counted in Check's depth test; and its maker's part, so the bill lists it under the contactor.
   */
  auxBlockD?: number;
  auxBlockPart?: string;
  /**
   * Room to keep clear above and below it, mm (v0.9 E9: a drive's 100), for its air: Check says what's fitted there.
   * Unset, the panel's own (*Room from trunking*, v0.9 E142); 0, none.
   */
  clearAbove?: number;
  clearBelow?: number;
  /**
   * What a controller module's universal channels can be (v0.8 E340), and what an analogue input does with a sensor
   * (E341): for all of them, or by channel where its channels differ. Unset, every universal channel takes everything.
   */
  channelCaps?: ChannelCapsSet;
  /** A controller module's digital outputs (v0.8 E338): their kind and the most each can switch, amps; governing its modules' (R46). */
  doType?: OutputType;
  doMaxA?: number;
  /** A controller module's power output, its 24 V out (v0.8 E339): the most it can give, amps; governing its modules'. */
  outMaxA?: number;
  /**
   * A controller module's digital inputs (v0.9 E61): the voltage it wets a volt-free contact at, and the voltages it
   * reads, which vary by maker; governing its modules' (R46).
   */
  diWets?: string;
  diReads?: string[];
  /**
   * A controller module's commons (v0.9 E330, R46): *linked* inside it, as most datasheets have them, or *each* its own;
   * said here, every module that's this device takes it, and its *Commons* step shows the device's.
   */
  commons?: "linked" | "each";
  /** A lamp's test terminal (v0.8 E291). */
  testPin?: boolean;
  /** A transformer's safety isolating mark (v0.8 E291). */
  safety?: boolean;
  /** An earth bar's thread (v0.8 E291): M4 (v0.9 E343), M5, M6, M8 or M10; its ways are `ways`. */
  thread?: string;
  /** What a host can do on a network (v0.7 E22). */
  comms?: DeviceComms;
  /**
   * Network equipment's interfaces (v0.9 E669): the product's, held on its device; equipment given it takes them, edited
   * here alone.
   */
  ports?: NetPort[];
  /**
   * The kind of network equipment it is (v0.9 E669): a switch is offered switches' devices, a converter converters', a
   * patch point patch points'. Unset, as its interfaces say (`deviceKind`).
   */
  equipKind?: "switch" | "converter" | "patch";
  /** The unit load it puts on a bus (v0.9 E668), a decimal as its data sheet gives it; unset, a whole one. */
  unitLoad?: number;
  /** Which of its Ethernet ports can be bridged into one LAN, a built-in switch (v0.9 E677 B); unset, all. */
  bridges?: string[];
  /** The most an RSTP ring off it takes, itself among them (v0.9 E677 B), as its data sheet gives it. */
  ringMost?: number;
  /** The most of it recommended in one daisy chain (v0.9 E677 B), as its maker gives it. */
  chainMost?: number;
}

/**
 * What a device takes (v0.5 A38): *24 V AC*, *24 V DC*, or *24 V Either*
 * (both). AC or DC starts with nothing picked (v0.6 E30): a voltage with
 * none is kept, shown in amber, and left out of every check until it's picked.
 */
export interface Takes {
  /** Its voltage; with *Range* (v0.8 E370), the lowest. */
  v: number;
  /** *Range* (v0.8 E370): the highest it takes. Unset, it takes `v` alone. */
  to?: number;
  kind?: "ac" | "dc" | "both";
  /** *Separate AC and DC* (v0.8 E370), with *Either* only: what it takes on DC; `v` and `to` are then AC's. */
  dc?: { v: number; to?: number };
}

/** A device's *Takes* as held (v0.8 E370): a voltage, or a range low to high, and a kind; anything else is dropped. */
export function parseTakes(t: unknown): Takes | undefined {
  const pos = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;
  if (!t || typeof t !== "object") return undefined;
  const o = t as Record<string, unknown>;
  if (!pos(o.v)) return undefined;
  const kind = o.kind === "ac" || o.kind === "dc" || o.kind === "both" ? o.kind : undefined;
  const span = (v: number, to: unknown) => (pos(to) && to > v ? { to } : {});
  const dc = kind === "both" && o.dc && typeof o.dc === "object" && pos((o.dc as Record<string, unknown>).v) ? (o.dc as Record<string, unknown>) : undefined;
  return {
    v: o.v,
    ...span(o.v, o.to),
    ...(kind ? { kind } : {}),
    ...(dc ? { dc: { v: dc.v as number, ...span(dc.v as number, dc.to) } } : {}),
  };
}

/**
 * *Takes* edited from its boxes (v0.8 E351): a kind picked before the voltage is held (`first`) and saved with the
 * voltage when it's typed, so either order ends the same; the voltage cleared clears both.
 */
export function editTakes(s: { held?: Takes; first?: Takes["kind"] }, e: { v: number } | { kind: Takes["kind"] }): { held?: Takes; first?: Takes["kind"] } {
  if ("v" in e) {
    if (!(e.v > 0)) return {};
    const kind = s.held?.kind ?? s.first;
    return { held: { ...(s.held ?? {}), v: e.v, ...(kind ? { kind } : {}) } };
  }
  if (!s.held) return { first: e.kind };
  const { kind: _k, dc, ...rest } = s.held;
  // *Separate AC and DC* is Either's alone (v0.8 E370).
  return { held: { ...rest, ...(e.kind ? { kind: e.kind } : {}), ...(e.kind === "both" && dc ? { dc } : {}) } };
}

/** *Gives* edited from its boxes (v0.8 E351), as *Takes* is: AC or DC picked first is saved with the voltage. */
export function editGives(s: { held?: Gives; first?: boolean }, e: { v: number } | { ac: boolean | undefined }): { held?: Gives; first?: boolean } {
  if ("v" in e) {
    if (!(e.v > 0)) return {};
    const ac = s.held ? s.held.ac : s.first;
    return { held: { v: e.v, ...(ac === undefined ? {} : { ac }) } };
  }
  if (!s.held) return { first: e.ac };
  return { held: { v: s.held.v, ...(e.ac === undefined ? {} : { ac: e.ac }) } };
}

/** A supply a device takes (v0.8 E370): a voltage, or a range `v` to `to`, AC or DC. */
export interface Taken extends SupplyType {
  to?: number;
}

/** What a device gives (v0.6 E30): a voltage, and AC or DC, nothing picked to start with. */
export interface Gives {
  v: number;
  ac?: boolean;
}

/** The supplies a device can take, as supply types: Either is two; nothing picked, none. */
export function takesList(t: Takes | undefined): Taken[] {
  if (!t?.kind) return [];
  const at = (v: number, to: number | undefined, ac: boolean): Taken => ({ v, ...(to ? { to } : {}), ac });
  if (t.kind !== "both") return [at(t.v, t.to, t.kind === "ac")];
  // Either: the same on both, or (*Separate AC and DC*, v0.8 E370) each its own.
  return [at(t.v, t.to, true), t.dc ? at(t.dc.v, t.dc.to, false) : at(t.v, t.to, false)];
}

/** What a device gives, once AC or DC is picked (v0.6 E30): until then nothing is checked against it. */
export const givesOf = (g: Gives | undefined): SupplyType | undefined => (g && g.ac !== undefined ? { v: g.v, ac: g.ac } : undefined);

/** A device a project uses: a copy of the library entry's details (or the project's own). */
export interface DeviceHas {
  /** Mounted in the panel; false, out in the field. */
  panel?: boolean;
  /** Powered: none is passive, as a thermistor is. */
  /** *others* is worked out, never kept: it takes power, and every plant that's it is powered by others. */
  power?: "none" | "takes" | "gives" | "others";
  net?: boolean;
}
export interface ProjectDevice {
  id: string;
  /** Its serial (v0.8 E114), shared with its library twin: how the two are matched. */
  serial: string;
  name: string;
  maker: string;
  part: string;
  kind: string;
  w: number;
  h: number;
  d: number;
  /** A controller module's model: its pins as entered from the datasheet. */
  module?: ModuleTemplate;
  /** A plant device's terminals (v0.8 E267), a row each, in order: a plant given it takes them. */
  terminals?: DeviceTerminal[];
  /** Its points (E719): what the product has, each with its IO type, signal and terminals' roles. A plant given it takes them. */
  points?: IoPoint[];
  /** What's drawn in its box (a fan, a T in a circle), taken by a plant with none of its own. */
  mark?: PlantMark;
  markText?: string;
  /** *Hide terminal numbers* (E721): on every plant that's it, but one with its own answer. */
  hideNumbers?: boolean;
  /**
   * What a plant device is, ticked first: in the panel, powered, on a network. Each opens the settings that follow from it;
   * not said, it's read from what's set and from the plant that's it (`deviceHas`).
   */
  has?: DeviceHas;
  /** Its expected draw, VA (v0.4.x M12). */
  va?: number;
  /** What it takes, gives, its rating and efficiency, its poles (v0.5 A38, A70). */
  takes?: Takes;
  gives?: Gives;
  ratingVa?: number;
  efficiency?: number;
  poles?: number;
  /**
   * A protective or switching device's rated current, amps (v0.8 E107): what Simulate's load through it
   * is read against, and printed on the part with `prints` after it (*10 A type B*).
   */
  ratedA?: number;
  /** What else prints with its rated current (v0.8 E107): a curve, a breaking capacity (*type B*, *6 kA*). */
  prints?: string;
  /** A distribution block's ways (v0.5 A23). */
  ways?: number;
  /**
   * A push button's colour (v0.8 E141), a code from `BUTTON_COLOURS`; with none, black. Shown on the door layout only.
   * A lamp's (v0.8 E264): set, every lamp given the device is that colour, its own kept under it; empty, its own stands.
   * An illuminated push button's is its lamp's.
   */
  colour?: string;
  /** What a pan assembly is made of (v0.9 E153): its ways, its incomer's place, its bars. Its `w`, `h`, `d` its outer size. */
  pan?: PanSpec;
  /** A push button with a lamp in it (v0.9 E156): its colour, what it takes and what it draws are its lamp's. */
  illuminated?: boolean;
  /** Its door cut-out (v0.8 E297), mm, as typed: *22.3* round or *92 x 92*. Set, every door device given it takes it. */
  cutout?: string;
  /** What a device sets on its part (v0.8 E291, src/core/drives.ts): a timer's kind of timing and its maker's code. */
  timing?: string;
  code?: string;
  /** An isolator's or breaker's auxiliary poles, NO and NC (v0.8 E291). */
  aux?: number;
  auxNc?: number;
  /** A contactor's normally closed main poles (v0.8 E369): Check compares its main contacts'. */
  mainNc?: number;
  /** A selector's positions (v0.8 E291) and its positions table (v0.8 E363, in place of *Changeover*): `1;0,2`. */
  positions?: number;
  made?: string;
  /**
   * How it can be mounted (v0.9 E3, ticks in place of v0.8 E378's one): on a DIN rail, screwed to the backplate, on a
   * door; one or more. A placed part is mounted one of the ways ticked. None: placed as before.
   */
  mounting?: Mounting[];
  /** A door device with its own legend plate (v0.8 E377): its words on its face, and no plate made for it. */
  ownPlate?: boolean;
  /** What the 3D view draws it as (v0.9 E195), where nothing on the drawing says: a plant's. */
  model3d?: Model3d;
  /** An isolator's door handle (v0.9 E7): *Rotary* (unset) or *Lever*, a lever its arm's length from its shaft, mm. */
  handle?: "rotary" | "lever";
  /**
   * A selector's or a rotary handle's positions' angles (v0.9 E26), degrees from straight up in 7.5° steps: a selector's
   * left to right, a handle's 0 then I. Unset, the defaults (a selector's spread over the top, a handle's 0 at 12, I at 3).
   */
  angles?: number[];
  leverLength?: number;
  /**
   * Its look: a selector's *22 mm* (unset) or *Cam switch*, a square front plate and a lever (v0.9 E151); a switch
   * disconnector's *Rotary* (unset), *Modular*, 18 mm a pole with one toggle across its poles (v0.9 E158), or *Block*, a
   * moulded case screwed down, a lever on its own front (v0.9 E187).
   */
  style?: DeviceStyle;
  /**
   * Its part on the door (v0.9 E93), mm: an isolator's handle or a cam switch's front plate, while `w`, `h` and `d` are
   * its body's, behind the door. Unset, the generic handle's, or a cam switch's body's.
   */
  handleW?: number;
  handleH?: number;
  /** How far it stands in front of the door or the side it's through, mm (v0.9 E127), for the 3D view; unset, a usual one for its kind. */
  proud?: number;
  /** A door isolator's colours (v0.9 E98), shown in 3D: *Red on yellow* (unset) or *Black and grey*. */
  handleColours?: "black-grey";
  /**
   * A contactor's auxiliaries built in (v0.9 E276): none to start, 1 NO (13 14), 1 NC (21 22) or both, as it depends on
   * its range and size. Only its 3D model reads it: its body marks those, and its contacts drawn past them go on a block.
   */
  builtInAux?: "no" | "nc" | "nonc";
  /**
   * The contact block added to its front for contacts past those built in (v0.9 E276, ruled 22 Dec 2026): a setting of the
   * contactor's, not a device of its own; how far it stands proud of the contactor, mm (34 where it's empty), drawn so in
   * 3D and counted in Check's depth test; and its maker's part, so the bill lists it under the contactor.
   */
  auxBlockD?: number;
  auxBlockPart?: string;
  /**
   * Room to keep clear above and below it, mm (v0.9 E9: a drive's 100), for its air: Check says what's fitted there.
   * Unset, the panel's own (*Room from trunking*, v0.9 E142); 0, none.
   */
  clearAbove?: number;
  clearBelow?: number;
  /**
   * What a controller module's universal channels can be (v0.8 E340), and what an analogue input does with a sensor
   * (E341): for all of them, or by channel where its channels differ. Unset, every universal channel takes everything.
   */
  channelCaps?: ChannelCapsSet;
  /** A controller module's digital outputs (v0.8 E338): their kind and the most each can switch, amps; governing its modules' (R46). */
  doType?: OutputType;
  doMaxA?: number;
  /** A controller module's power output, its 24 V out (v0.8 E339): the most it can give, amps; governing its modules'. */
  outMaxA?: number;
  /**
   * A controller module's digital inputs (v0.9 E61): the voltage it wets a volt-free contact at, and the voltages it
   * reads, which vary by maker; governing its modules' (R46).
   */
  diWets?: string;
  diReads?: string[];
  /**
   * A controller module's commons (v0.9 E330, R46): *linked* inside it, as most datasheets have them, or *each* its own;
   * said here, every module that's this device takes it, and its *Commons* step shows the device's.
   */
  commons?: "linked" | "each";
  /** A lamp's test terminal (v0.8 E291). */
  testPin?: boolean;
  /** A transformer's safety isolating mark (v0.8 E291). */
  safety?: boolean;
  /** An earth bar's thread (v0.8 E291): M4 (v0.9 E343), M5, M6, M8 or M10; its ways are `ways`. */
  thread?: string;
  /** What a host can do on a network (v0.7 E22): the protocols each kind of port speaks, the most devices a bus port takes, its BACnet profile, BBMD and routing. */
  comms?: DeviceComms;
  /**
   * Network equipment's interfaces (v0.9 E669): the product's, held on its device; equipment given it takes them, edited
   * here alone.
   */
  ports?: NetPort[];
  /**
   * The kind of network equipment it is (v0.9 E669): a switch is offered switches' devices, a converter converters', a
   * patch point patch points'. Unset, as its interfaces say (`deviceKind`).
   */
  equipKind?: "switch" | "converter" | "patch";
  /** The unit load it puts on a bus (v0.9 E668), a decimal as its data sheet gives it; unset, a whole one. */
  unitLoad?: number;
  /** Which of its Ethernet ports can be bridged into one LAN, a built-in switch (v0.9 E677 B); unset, all. */
  bridges?: string[];
  /** The most an RSTP ring off it takes, itself among them (v0.9 E677 B), as its data sheet gives it. */
  ringMost?: number;
  /** The most of it recommended in one daisy chain (v0.9 E677 B), as its maker gives it. */
  chainMost?: number;
}

/** What a device says about its supply and load, as read from a file or the library (v0.5 A38). */
/** A device's comms as read from a file or the library (v0.7 E22). */
export function parseComms(v: unknown): DeviceComms | undefined {
  if (!v || typeof v !== "object") return undefined;
  const o = v as Record<string, unknown>;
  const list = (x: unknown) => (Array.isArray(x) ? x.filter((p): p is string => typeof p === "string" && !!p.trim()) : []);
  const out: DeviceComms = {
    ...(list(o.ethernet).length ? { ethernet: list(o.ethernet) } : {}),
    ...(list(o.serial).length ? { serial: list(o.serial) } : {}),
    ...(typeof o.busMax === "number" && Number.isInteger(o.busMax) && o.busMax > 0 ? { busMax: o.busMax } : {}),
    ...(typeof o.bacnetProfile === "string" && o.bacnetProfile.trim() ? { bacnetProfile: o.bacnetProfile.trim() } : {}),
    ...(o.bbmd === true ? { bbmd: true } : {}),
    ...(o.router === true ? { router: true } : {}),
  };
  return Object.keys(out).length ? out : undefined;
}

/** A push button's colours (v0.8 E141): black to start. */
export const BUTTON_COLOURS: { code: string; label: string }[] = [
  { code: "Bk", label: "Black" },
  { code: "Rd", label: "Red" },
  { code: "Gn", label: "Green" },
  { code: "Bu", label: "Blue" },
  { code: "Ye", label: "Yellow" },
  { code: "Wh", label: "White" },
];

/**
 * A terminal's colours (v0.9 E273), as its device sets it: beige to start, as most are, and the rest as they're made.
 * Ferrule doesn't choose one or check it, as what each is for varies by firm. An earth terminal is green and yellow, with
 * none to set; a fuse terminal black to start (v0.9 E283).
 */
export const TERMINAL_COLOURS: { code: string; label: string }[] = [
  { code: "Be", label: "Beige" },
  { code: "Lg", label: "Light grey" },
  { code: "Gy", label: "Grey" },
  { code: "Bu", label: "Blue" },
  { code: "Bn", label: "Brown" },
  { code: "Bk", label: "Black" },
  { code: "Ye", label: "Yellow" },
  { code: "Og", label: "Orange" },
  { code: "Rd", label: "Red" },
  { code: "Wh", label: "White" },
  { code: "Gn", label: "Green" },
];
/** A terminal's colour where its device sets none (v0.9 E273, E283): a fuse terminal's black, the rest beige. */
export const terminalColourStart = (suits: string | undefined): string => (suits === "fuseTerminal" ? "Bk" : "Be");
/**
 * A terminal's colour (v0.9 E273): an earth terminal's green and yellow (*GnYe*), whatever its device; otherwise its
 * device's, or its start by what it suits.
 */
export function terminalColour(dev: { colour?: string } | undefined, suits: string | undefined): string {
  if (suits === "earthTerminal") return "GnYe";
  return dev?.colour && TERMINAL_COLOURS.some((c) => c.code === dev.colour) ? dev.colour : terminalColourStart(suits);
}
/** A terminal's colour as the builder reads it: *Beige*, *Green and yellow*. */
export const terminalColourName = (code: string): string => (code === "GnYe" ? "Green and yellow" : (TERMINAL_COLOURS.find((c) => c.code === code)?.label ?? code));

/** A door cut-out as typed (v0.8 E297): a diameter (*22.3*) or a width by a height (*92 x 92*, *92 × 92*), mm. */
export const CUTOUT_RE = /^\s*\d+(?:[.,]\d+)?\s*(?:[x×*]\s*\d+(?:[.,]\d+)?\s*)?$/i;

/**
 * A device's cut-out as a value of several (v0.9 E570, ruled 27 Dec 2026, 07:27): *Shape*, *Not set*, *Round* or
 * *Rectangle*, then a round one's *Diameter*, or a rectangle's *Width* and *Height*, each in mm and checked as it's typed;
 * set in the *Values* window (v0.9 E568) and shown joined as it's kept, *22.3* round, *92 × 92*; cells pasted into it
 * fill its fields in order (*Round*, *22.3*; *Rectangle*, *92*, *92*; two figures a rectangle's, one a round one's).
 * `door`: a door device's, which takes each part's own where it's not set; else none is set.
 */
export function cutoutFields(value: string | undefined, door: boolean): ValueFields {
  const m = /^\s*(\d+(?:[.,]\d+)?)\s*(?:[x×*]\s*(\d+(?:[.,]\d+)?))?\s*$/i.exec(value ?? "");
  const values = !m ? { shape: "none", d: "", w: "", h: "" } : m[2] ? { shape: "rect", d: "", w: m[1]!, h: m[2] } : { shape: "round", d: m[1]!, w: "", h: "" };
  const round = (v: FieldValues) => v.shape === "round";
  const rect = (v: FieldValues) => v.shape === "rect";
  const label = door ? "Door cut-out" : "Cut-out";
  return {
    title: label,
    from: door ? "This device · every door device given it takes it" : "This device · any part of it through a door or a side takes it",
    fields: [
      { id: "shape", label: "Shape", kind: "choice", options: [{ value: "none", label: door ? "Not set: each one's own" : "Not set" }, { value: "round", label: "Round" }, { value: "rect", label: "Rectangle" }], why: door ? "Round or a rectangle; not set, each door device takes its own, or 22.3 round" : "Round or a rectangle; not set, none" },
      { id: "d", label: "Diameter", kind: "number", unit: "mm", shows: round, check: mmFigure, why: "The hole's diameter, in mm" },
      { id: "w", label: "Width", kind: "number", unit: "mm", shows: rect, check: mmFigure, why: "Its width, across, in mm" },
      { id: "h", label: "Height", kind: "number", unit: "mm", shows: rect, check: mmFigure, why: "Its height, up and down, in mm" },
    ],
    values,
    join: (v: FieldValues) => (v.shape === "round" ? `${v.d}`.trim() : v.shape === "rect" ? `${v.w} × ${v.h}` : ""),
    read: (cells) => {
      const fig = (s: string | undefined) => String(s ?? "").replace(/\s*mm$/i, "").trim();
      const say = (v: Record<string, string>) => {
        const bad = (v.shape === "round" ? [["Diameter", v.d]] : [["Width", v.w], ["Height", v.h]]).map(([n, x]) => [n, mmFigure(x ?? "")] as const).find(([, f]) => f);
        return bad ? `Not pasted into ${label}: ${bad[0]}: ${bad[1]!.charAt(0).toLowerCase()}${bad[1]!.slice(1)}` : v;
      };
      const [a, b, c] = cells;
      if (cells.length === 3 && /^rect/i.test(a ?? "")) return say({ shape: "rect", d: "", w: fig(b), h: fig(c) });
      if (cells.length === 2 && /^round/i.test(a ?? "")) return say({ shape: "round", d: fig(b), w: "", h: "" });
      if (cells.length === 2) return say({ shape: "rect", d: "", w: fig(a), h: fig(b) });
      if (cells.length === 1 && !/[x×*]/i.test(a ?? "")) return say({ shape: "round", d: fig(a), w: "", h: "" });
      return `${label} takes a shape and its sizes: Round and a diameter, or Rectangle, a width and a height (two figures a rectangle's, one a round one's). Click it to set them in its Values window`;
    },
  };
}

/** The ways a device can be mounted (v0.9 E3), in the order they're ticked. */
export const MOUNTINGS = ["din", "backplate", "door", "side"] as const;
export type Mounting = (typeof MOUNTINGS)[number];
export const MOUNTING_NAMES: Record<Mounting, string> = { din: "DIN rail", backplate: "Backplate", door: "Door", side: "Side" };
/** A device's mounting ticks from a file or a patch: each known one once, in their order. */
export function parseMounting(v: unknown): Mounting[] {
  const given = Array.isArray(v) ? v : typeof v === "string" ? [v] : [];
  return MOUNTINGS.filter((m) => given.includes(m));
}

/** A device's *Style* (v0.9 E151, E158): the one its kind has beside its usual look, or undefined. */
/** What a plant with no mark for it is drawn as in 3D (v0.9 E195): five, and no more. */
/** What a plant's device is drawn as in 3D (v0.9 E195), picked; *Drive* (v0.9 E288), which its letter T said before. */
export const MODELS_3D = [["heater", "Heater"], ["fan", "Filter fan"], ["filter", "Exhaust filter"], ["light", "Enclosure light"], ["thermostat", "Thermostat"], ["drive", "Drive"]] as const;
export type Model3d = (typeof MODELS_3D)[number][0];
export const isModel3d = (v: unknown): v is Model3d => MODELS_3D.some(([k]) => k === v);
export type DeviceStyle = "cam" | "modular" | "block" | "mccb" | "converter";
/** A device's *Style*, by its kind: a selector's *Cam switch*, an isolator's *Modular* or *Block*, a breaker's *Moulded case*, network equipment's *Converter* (v0.9 E282). */
export const styleOf = (kind: unknown, v: unknown): DeviceStyle | undefined =>
  kind === "selector" && v === "cam" ? "cam" : kind === "isolator" && (v === "modular" || v === "block") ? v : kind === "mcb" && v === "mccb" ? "mccb" : kind === "netEquipment" && v === "converter" ? "converter" : undefined;
/**
 * A moulded-case circuit breaker (v0.9 E268): a breaker's *Style*, *Moulded case* in place of *Modular*. 3 or 4 pole,
 * screwed to the backplate or to a pan, never on a rail; on the schematic it's the breaker's part and symbol, as before.
 */
export const isMccb = (d: { style?: unknown } | undefined): boolean => d?.style === "mccb";
/**
 * A moulded-case breaker's usual size where none's typed (v0.9 E268), mm: a compact frame to 160 A, 25.4 mm a pole, 130
 * high and 70 deep, 3 or 4 pole. Not the block switch disconnector's (E187), which is bigger.
 */
export const mccbSize = (poles: number | undefined): { w: number; h: number; d: number } => ({ w: Math.round(25.4 * (poles === 4 ? 4 : 3)), h: 130, d: 70 });
/** A switch disconnector worked by itself, inside the panel (v0.9 E158, E187): *Modular* or *Block*. It has no shaft, so no handle on a door. */
export const noShaft = (d: { style?: unknown } | undefined): boolean => d?.style === "modular" || d?.style === "block";
/** Whether it has a part on the door with a size of its own (v0.9 E93): a rotary isolator's handle, a cam switch's front plate. */
export const hasFront = (d: { kind?: unknown; style?: unknown }): boolean => (d.kind === "isolator" && !noShaft(d)) || (d.kind === "selector" && d.style === "cam");

function electrics(o: Record<string, unknown>): Pick<ProjectDevice, "va" | "takes" | "gives" | "ratingVa" | "efficiency" | "poles" | "ratedA" | "prints" | "ways" | "comms" | "colour" | "cutout" | "mounting" | "ownPlate" | "model3d" | "handle" | "angles" | "leverLength" | "style" | "illuminated" | "pan" | "handleW" | "handleH" | "proud" | "handleColours" | "builtInAux" | "auxBlockD" | "auxBlockPart" | "clearAbove" | "clearBelow" | "channelCaps" | "doType" | "doMaxA" | "outMaxA" | "diWets" | "diReads" | "commons" | "ports" | "equipKind" | "unitLoad" | "bridges" | "ringMost" | "chainMost" | DrivenField> {
  const pos = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v > 0;
  const t = o.takes as Record<string, unknown> | undefined;
  const g = o.gives as Record<string, unknown> | undefined;
  return {
    ...(pos(o.va) ? { va: o.va as number } : {}),
    ...(parseTakes(t) ? { takes: parseTakes(t)! } : {}),
    ...(g && typeof g === "object" && pos(g.v) ? { gives: { v: g.v as number, ...(typeof g.ac === "boolean" ? { ac: g.ac } : {}) } } : {}),
    ...(parseHas(o.has) ? { has: parseHas(o.has)! } : {}),
    ...(pos(o.ratingVa) ? { ratingVa: o.ratingVa as number } : {}),
    ...(pos(o.efficiency) && (o.efficiency as number) <= 1 ? { efficiency: o.efficiency as number } : {}),
    ...(pos(o.poles) ? { poles: Math.min(24, Math.floor(o.poles as number)) } : {}),
    ...(pos(o.ratedA) ? { ratedA: o.ratedA as number } : {}),
    ...(typeof o.prints === "string" && o.prints.trim() ? { prints: o.prints.trim() } : {}),
    ...(typeof o.ways === "number" && Number.isFinite(o.ways) && o.ways >= 1 ? { ways: Math.min(999, Math.floor(o.ways)) } : {}),
    ...(parseComms(o.comms) ? { comms: parseComms(o.comms)! } : {}),
    // Ticks (v0.9 E3): each once, in their order; v0.8 E378's one way read as its one tick.
    ...(parseMounting(o.mounting).length ? { mounting: parseMounting(o.mounting) } : {}),
    ...(o.ownPlate === true ? { ownPlate: true as const } : {}),
    ...(o.kind === "plant" && isModel3d(o.model3d) ? { model3d: o.model3d } : {}),
    ...(o.handle === "lever" ? { handle: "lever" as const } : {}),
    ...(Array.isArray(o.angles) && o.angles.length >= 2 && o.angles.length <= 4 && o.angles.every(isAngle) ? { angles: o.angles as number[] } : {}),
    ...(o.handle === "lever" && pos(o.leverLength) ? { leverLength: o.leverLength as number } : {}),
    ...(styleOf(o.kind, o.style) ? { style: styleOf(o.kind, o.style)! } : {}),
    ...(hasFront(o) && pos(o.handleW) ? { handleW: o.handleW as number } : {}),
    ...(hasFront(o) && pos(o.handleH) ? { handleH: o.handleH as number } : {}),
    ...(pos(o.proud) ? { proud: o.proud as number } : {}),
    ...(o.kind === "isolator" && o.handleColours === "black-grey" ? { handleColours: "black-grey" as const } : {}),
    ...(o.kind === "contactor" && (o.builtInAux === "no" || o.builtInAux === "nc" || o.builtInAux === "nonc") ? { builtInAux: o.builtInAux } : {}),
    ...(o.kind === "contactor" && pos(o.auxBlockD) ? { auxBlockD: o.auxBlockD as number } : {}),
    ...(o.kind === "contactor" && typeof o.auxBlockPart === "string" && o.auxBlockPart.trim() ? { auxBlockPart: o.auxBlockPart.trim() } : {}),
    // Its own clearances, 0 among them (v0.9 E142): none needed, whatever the panel's is.
    ...(pos(o.clearAbove) || o.clearAbove === 0 ? { clearAbove: o.clearAbove as number } : {}),
    ...(pos(o.clearBelow) || o.clearBelow === 0 ? { clearBelow: o.clearBelow as number } : {}),
    ...(parseChannelCaps(o.channelCaps) ? { channelCaps: parseChannelCaps(o.channelCaps)! } : {}),
    ...(isOutputType(o.doType) ? { doType: o.doType } : {}),
    ...(typeof o.diWets === "string" && isDigitalVoltage(o.diWets) ? { diWets: o.diWets } : {}),
    ...(Array.isArray(o.diReads) && sortDigital(o.diReads.map(String)).length ? { diReads: sortDigital(o.diReads.map(String)) } : {}),
    ...(o.commons === "linked" || o.commons === "each" ? { commons: o.commons } : {}),
    ...(pos(o.doMaxA) ? { doMaxA: o.doMaxA as number } : {}),
    ...(pos(o.outMaxA) ? { outMaxA: o.outMaxA as number } : {}),
    ...(o.kind === "assembly" ? { pan: parsePan(o.pan) } : {}),
    ...(o.kind === "pushbutton" && o.illuminated === true ? { illuminated: true as const } : {}),
    // A push button's or a lamp's alone (v0.9 E98): an isolator's is its handle's colours.
    ...(typeof o.colour === "string" && o.kind !== "isolator" && BUTTON_COLOURS.some((c) => c.code === o.colour) ? { colour: o.colour } : {}),
    ...(typeof o.cutout === "string" && CUTOUT_RE.test(o.cutout) ? { cutout: o.cutout.trim() } : {}),
    // Network equipment's interfaces and its kind (v0.9 E669), read as an item's are (a key or name given twice dropped).
    ...(o.kind === "netEquipment" && Array.isArray(o.ports) && netPortsOf(o.ports).length ? { ports: netPortsOf(o.ports) } : {}),
    ...(o.kind === "netEquipment" && (o.equipKind === "switch" || o.equipKind === "converter" || o.equipKind === "patch") ? { equipKind: o.equipKind } : {}),
    // A bus's unit load, the ports that can be bridged and the mosts a ring and a chain take (v0.9 E668, E677 B).
    ...(pos(o.unitLoad) ? { unitLoad: o.unitLoad as number } : {}),
    ...(Array.isArray(o.bridges) ? { bridges: [...new Set(o.bridges.filter((x): x is string => typeof x === "string" && !!x.trim()))] } : {}),
    ...(pos(o.ringMost) && (o.ringMost as number) >= 2 ? { ringMost: Math.floor(o.ringMost as number) } : {}),
    ...(pos(o.chainMost) && (o.chainMost as number) >= 2 ? { chainMost: Math.floor(o.chainMost as number) } : {}),
    ...drivenFields(o),
  };
}

/** The fields a device sets on its part (v0.8 E291), by name. */
export type DrivenField = "timing" | "code" | "aux" | "auxNc" | "mainNc" | "positions" | "made" | "testPin" | "safety" | "thread";
/** Each as read from a file or the library (v0.8 E291): a value it can be, or nothing. */
export function drivenFields(o: Record<string, unknown>): Pick<ProjectDevice, DrivenField> {
  const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
  const count = (v: unknown, lo: number, hi: number) => (typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi ? v : undefined);
  const out: Pick<ProjectDevice, DrivenField> = {
    timing: typeof o.timing === "string" && TIMINGS.includes(o.timing) ? o.timing : undefined,
    code: text(o.code),
    aux: count(o.aux, 0, 3),
    auxNc: count(o.auxNc, 0, 3),
    mainNc: count(o.mainNc, 0, 4),
    positions: count(o.positions, 2, 4),
    made: typeof o.made === "string" && /^[0-9,;]+$/.test(o.made) ? o.made : undefined,
    testPin: typeof o.testPin === "boolean" ? o.testPin : undefined,
    safety: typeof o.safety === "boolean" ? o.safety : undefined,
    thread: typeof o.thread === "string" && EARTH_THREADS.includes(o.thread) ? o.thread : undefined,
  };
  for (const k of Object.keys(out) as DrivenField[]) if (out[k] === undefined) delete out[k];
  return out;
}
/** A timer's kinds of timing as stored (`TIMER_FUNCTIONS` in symbols.ts). */
const TIMINGS = ["on", "off", "on-off", "interval", "flash-on", "flash-off"];
/** An earth bar device's threads: the bar's own (M4 since v0.9 E343). */
const EARTH_THREADS: readonly string[] = EARTH_BAR_THREADS;

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const mm = (v: unknown, dflt: number) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.round(v * 10) / 10 : dflt);

export function parseDeviceFile(v: unknown): DeviceFile | null {
  if (typeof v !== "object" || v === null) return null;
  const o = v as Record<string, unknown>;
  const name = str(o.name);
  // A file that isn't a picture (a datasheet kept before v0.8 E14) is read without it; the file itself stays in the library's folder.
  if (!name || !PICTURE_RE.test(name)) return null;
  return { name, bytes: typeof o.bytes === "number" ? o.bytes : 0 };
}

export function parseDeviceEntry(v: unknown, id?: string): DeviceEntry {
  const o = (typeof v === "object" && v !== null ? v : {}) as Record<string, unknown>;
  const name = str(o.name);
  if (!name) throw new Error("A device needs a name");
  return {
    id: id ?? (str(o.id) || ""),
    serial: isSerial(o.serial) ? o.serial : "",
    name,
    maker: str(o.maker),
    part: str(o.part),
    kind: suitsFrom(o.kind),
    w: mm(o.w, 18),
    h: mm(o.h, 90),
    d: typeof o.d === "number" && o.d > 0 ? mm(o.d, 0) : 0,
    notes: goneNote(o),
    files: Array.isArray(o.files) ? o.files.map(parseDeviceFile).filter((f): f is DeviceFile => !!f) : [],
    ...withModule(o.module),
    ...withTerminals(o.terminals),
    ...withPoints(o),
    ...electrics(o),
  };
}

const withModule = (v: unknown): { module?: ModuleTemplate } => {
  const m = parseModuleTemplate(v);
  return m ? { module: m } : {};
};

export function parseProjectDevices(v: unknown): ProjectDevice[] {
  if (!Array.isArray(v)) return [];
  const out: ProjectDevice[] = [];
  for (const x of v) {
    if (typeof x !== "object" || x === null) continue;
    const o = x as Record<string, unknown>;
    const id = str(o.id);
    const name = str(o.name);
    if (!id || !name || out.some((d) => d.id === id)) continue;
    out.push({
      id,
      serial: isSerial(o.serial) && !out.some((d) => d.serial === o.serial) ? o.serial : newSerial(),
      name,
      maker: str(o.maker),
      part: str(o.part),
      kind: suitsFrom(o.kind),
      w: mm(o.w, 18),
      h: mm(o.h, 90),
      d: typeof o.d === "number" && o.d > 0 ? mm(o.d, 0) : 0,
      ...withModule(o.module),
      ...withTerminals(o.terminals),
      ...withPoints(o),
      ...electrics(o),
    });
  }
  return out;
}

/** The project's copy of a library entry. */
export function projectCopy(e: DeviceEntry): ProjectDevice {
  return { id: e.id, serial: e.serial || newSerial(), name: e.name, maker: e.maker, part: e.part, kind: e.kind, w: e.w, h: e.h, d: e.d, ...(e.module ? { module: clone(e.module) } : {}), ...withTerminals(e.terminals), ...withPoints(e as unknown as Record<string, unknown>), ...electrics(e as unknown as Record<string, unknown>) };
}

/**
 * A device's Ethernet and fibre ports by name (v0.9 E677 B), where it says them: network equipment's interfaces (v0.9
 * E669), a plant device's terminals shown as Ethernet or fibre (by their group), a module's pins grouped so. Which of
 * them can be bridged is said against these names.
 */
export function deviceLinkNames(d: Pick<ProjectDevice, "kind" | "ports" | "terminals" | "module">): string[] {
  if (d.kind === "netEquipment") return (d.ports ?? []).filter((p) => p.kind === "ethernet" || p.kind === "fibre").map((p) => p.name);
  const names: string[] = [];
  const add = (g: string | undefined) => g && !names.includes(g) && names.push(g);
  for (const t of d.terminals ?? []) if (t.shownAs === "ethernet" || t.shownAs === "fibre") add(t.group || t.id);
  if (d.module) for (const k of d.module.terminals) { const pin = d.module.pins?.[k]; if (pin?.shownAs === "ethernet" || pin?.shownAs === "fibre") add(pin.group || pin.id); }
  return names;
}

/** "Relay 4CO (Maker 1234…) 30.6 × 101.8" for lists. */
export function deviceLabel(d: Pick<ProjectDevice, "name" | "maker" | "part" | "w" | "h">): string {
  const who = [d.maker, d.part].filter(Boolean).join(" ");
  return `${d.name}${who ? ` (${who})` : ""} · ${d.w} × ${d.h}`;
}

/**
 * What a device says, by what it suits (v0.5 A38, A70): a load what it takes
 * and draws, a supply what it gives with its rating and efficiency, a relay
 * its poles, a block its ways. A device for anything says all of it.
 */
export function deviceSays(kind: string, illuminated = false): { takes: boolean; gives: boolean; poles: boolean; ways: boolean; comms: boolean; rated: boolean } {
  const any = !kind;
  return {
    // What it can do on a network (v0.7 E22): a controller's module or plant.
    comms: any || ["module", "plant"].includes(kind),
    // An illuminated push button's lamp is one (v0.9 E156).
    takes: any || illuminated || ["relay", "contactor", "timer", "lamp", "transformer", "module", "plant"].includes(kind),
    gives: any || ["transformer", "module", "plant"].includes(kind),
    // A switching or protective part's poles are its part's (v0.8 E291) as well as a relay's for Check.
    poles: any || ["relay", "contactor", "timer", "mcb", "isolator", "fuse", "pushbutton", "selector"].includes(kind),
    // An earth block's terminals, a connector's ways and an earth bar's ways are its part's (v0.8 E291).
    ways: any || ["block", "connBlock", "plugSocket", "earthBar"].includes(kind),
    // A protective or switching device's rated current and what prints with it (v0.8 E107).
    rated: any || ["mcb", "isolator", "fuse", "contactor"].includes(kind),
  };
}


/** "24 V AC", "24 V DC", "24 V AC or DC"; with nothing picked, "24 V". */
export const formatTakes = (t: Takes): string => {
  const span = (v: number, to?: number) => (to ? `${v}–${to}` : `${v}`);
  // A range (v0.8 E370): *12–240 V AC/DC*; AC and DC apart, *24–240 V AC · 24–48 V DC*.
  if (t.kind === "both" && t.dc) return `${span(t.v, t.to)} V AC · ${span(t.dc.v, t.dc.to)} V DC`;
  if (t.kind === "both" && t.to) return `${span(t.v, t.to)} V AC/DC`;
  return `${span(t.v, t.to)} V${t.kind ? ` ${t.kind === "both" ? "AC or DC" : t.kind.toUpperCase()}` : ""}`;
};

/** A transformer's rating as printed from its device (v0.8 E135): *400/24V 50VA*, as a typed one is written. */
export function transformerRatingText(d: Pick<ProjectDevice, "takes" | "gives" | "ratingVa"> | undefined): string | undefined {
  if (!d || !(typeof d.ratingVa === "number" && d.ratingVa > 0)) return undefined;
  const volts = d.takes?.v && d.gives?.v ? `${d.takes.v}/${d.gives.v}V ` : "";
  return `${volts}${Math.round(d.ratingVa * 100) / 100}VA`;
}

/** A thing listed with no device yet (v0.9 E224), on the bill of materials and in the pack: what it is, then that it's still to pick. */
export const notPicked = (what: string): string => `${what} (no device picked)`;

/** "10 A", "6.3 A": a rated current as printed. */
export const ampsRating = (a: number): string => `${Math.round(a * 100) / 100} A`;

/** What a device with a rated current prints on its part (v0.8 E107): *10 A type B*; undefined without one. */
export function deviceRatingText(d: Pick<ProjectDevice, "ratedA" | "prints"> | undefined): string | undefined {
  if (!d || !(typeof d.ratedA === "number" && d.ratedA > 0)) return undefined;
  return [ampsRating(d.ratedA), d.prints?.trim()].filter(Boolean).join(" ");
}

// ---------------------------------------------------------------------------
// Serials and syncing by hand (v0.8 E114, docs/design-device-management.md)

const SERIAL_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/** A new serial: eight letters and digits, at random (no 0, O, 1 or I, so it reads plainly). */
export function newSerial(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => SERIAL_CHARS[b % SERIAL_CHARS.length]).join("");
}
export const isSerial = (v: unknown): v is string => typeof v === "string" && /^[A-Z0-9]{8}$/.test(v);

/** What a sync never carries: a device's own id and serial, and the library's notes and pictures (it has them alone). */
const NOT_SYNCED = new Set(["id", "serial", "library", "notes", "files"]);
/** Labels, in the order a rundown lists them; a field a later build adds and this doesn't name follows, by its key. */
const FIELD_LABEL: Record<string, string> = {
  name: "Name",
  maker: "Maker",
  part: "Part",
  kind: "Suits",
  w: "Width (mm)",
  h: "Height (mm)",
  d: "Depth (mm)",
  // *Voltage* (ruled 25 Dec 2026, 07:20: *Takes* reads better as *Voltage*), as the device's page names it.
  takes: "Voltage",
  va: "Draw (VA)",
  gives: "Gives",
  ratingVa: "Rating (VA)",
  efficiency: "Efficiency %",
  ratedA: "Rated current (A)",
  cutout: "Door cut-out (mm)",
  gangs: "Gangs",
  rcd: "RCD",
  model3d: "3D model",
  prints: "Prints",
  poles: "Poles",
  ways: "Ways",
  timing: "Timing",
  code: "Maker's function code",
  aux: "Auxiliary poles NO",
  auxNc: "Auxiliary poles NC",
  mainNc: "Normally closed main poles",
  positions: "Positions",
  made: "Positions table",
  testPin: "Test terminal (T)",
  safety: "Safety isolating",
  thread: "Thread",
  comms: "Network",
  module: "Module's terminals",
  terminals: "Terminals",
  points: "Points",
  mark: "Mark",
  markText: "Mark's letters",
  hideNumbers: "Hide terminal numbers",
  has: "What it is",
};
const ORDER = Object.keys(FIELD_LABEL);
type Fields = Record<string, unknown>;

/** A field's value as a rundown writes it: *24 V AC*, *5*, *–* for none. */
export function fieldText(k: string, d: object): string {
  const v = (d as Fields)[k];
  if (v === undefined || v === null || v === "") return k === "kind" ? "Anything" : "–";
  if (k === "takes") return formatTakes(v as Takes);
  if (k === "gives") {
    const g = v as Gives;
    return `${g.v} V${g.ac === undefined ? "" : g.ac ? " AC" : " DC"}`;
  }
  if (k === "efficiency") return `${Math.round((v as number) * 100)}`;
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (k === "kind") return SUITS.find((x) => x.key === v)?.label ?? String(v);
  if (k === "module") return `${(v as ModuleTemplate).type}, ${(v as ModuleTemplate).terminals.length} terminals`;
  // A plant device's terminals (v0.8 E267): how many, and each as it's read (*3 terminals: 1 L, 2 N, 3 PE*).
  if (k === "terminals") {
    const t = v as DeviceTerminal[];
    return `${t.length} terminal${t.length === 1 ? "" : "s"}: ${t.map((x) => [x.n, x.id].filter(Boolean).join(" ") || x.shownAs).join(", ")}`;
  }
  if (k === "points") return pointsSaid(v as IoPoint[]);
  if (k === "mark") return PLANT_MARKS.find((m) => m.value === v)?.label ?? String(v);
  if (k === "has") {
    const h = v as DeviceHas;
    return [h.power === "none" ? "Passive" : h.power === "gives" ? "Powered, gives power" : h.power ? "Powered" : "", h.panel ? "in the panel" : h.panel === false ? "in the field" : "", h.net ? "on a network" : ""].filter(Boolean).join(", ") || "–";
  }
  if (k === "comms") {
    const c = v as DeviceComms;
    return [...(c.ethernet ?? []), ...(c.serial ?? [])].join(", ") || "set";
  }
  return typeof v === "object" ? JSON.stringify(v) : String(v);
}
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** Every field the two devices could carry, in a rundown's order: what either has, never a list to keep up. */
function fieldsOf(a: object, b: object): string[] {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)].filter((k) => !NOT_SYNCED.has(k)));
  return [...ORDER.filter((k) => keys.has(k)), ...[...keys].filter((k) => !ORDER.includes(k)).sort()];
}

/** One line of a rundown: a field, from what to what. */
interface FieldChange {
  field: string;
  label: string;
  from: string;
  to: string;
}

/**
 * Every field that differs between a device and the one it's synced from (v0.8 E114's rundown): `from` is
 * what the device being changed has now, `to` what it will have.
 */
export function deviceDiff(now: object, source: object): FieldChange[] {
  return fieldsOf(now, source)
    .filter((k) => !same((now as Fields)[k], (source as Fields)[k]))
    .map((k) => ({ field: k, label: FIELD_LABEL[k] ?? k, from: fieldText(k, now), to: fieldText(k, source) }));
}

/** The ticked fields as `source` has them: a value, or undefined where it has none (cleared on the other side). */
export function syncPatch(source: object, fields: string[]): Fields {
  const out: Fields = {};
  for (const k of fields) if (!NOT_SYNCED.has(k)) out[k] = (source as Fields)[k] === undefined ? undefined : clone((source as Fields)[k]);
  return out;
}

/** A device's fields as sent to the other side: everything but its id, serial and the library's own. */
export function deviceFields(d: object): Fields {
  return syncPatch(d, Object.keys(d));
}

/** A name not yet taken among `names`: *Name (2)*, *Name (3)*… */
export function nextName(name: string, names: string[]): string {
  const base = name.replace(/ \(\d+\)$/, "");
  for (let i = 2; ; i++) if (!names.includes(`${base} (${i})`)) return `${base} (${i})`;
}


/** A column of the Devices window's table, by kind (v0.8 E125): a field a device says. */
export type DeviceCol = "takes" | "va" | "poles" | "ratedA" | "prints" | "gives" | "ratingVa" | "efficiency" | "ways" | "comms";
/** Each column's heading. */
export const DEVICE_COL_LABELS: Record<DeviceCol, string> = {
  // *Voltage* (ruled 25 Dec 2026, 07:20), as the device's page names it: *Voltage 24 V AC*.
  takes: "Voltage",
  va: "Draw",
  poles: "Poles",
  ratedA: "Rated",
  prints: "Prints",
  gives: "Gives",
  ratingVa: "Rating",
  efficiency: "Efficiency",
  ways: "Ways",
  comms: "Network",
};
const COL_ORDER: DeviceCol[] = ["takes", "va", "gives", "ratingVa", "efficiency", "poles", "ratedA", "prints", "ways", "comms"];
/** The columns each kind has (v0.8 E125); a kind not named shows every one its devices have set. */
const KIND_COLS: Record<string, DeviceCol[]> = {
  relay: ["takes", "va", "poles"],
  timer: ["takes", "va", "poles"],
  contactor: ["takes", "va", "poles", "ratedA"],
  mcb: ["ratedA", "prints"],
  isolator: ["ratedA", "prints"],
  fuse: ["ratedA", "prints"],
  transformer: ["takes", "gives", "ratingVa", "efficiency"],
  lamp: ["takes", "va"],
  block: ["ways"],
  module: ["takes", "va", "gives", "comms"],
  plant: ["takes", "va", "gives", "comms"],
};
/** At most this many columns by kind, as the table has room for. */
export const KIND_COL_MAX = 4;

/**
 * The columns a group of the Devices window's table names in its heading (v0.8 E125): its kind's, or for any other
 * kind every one its devices have set, in one order, at most four.
 */
export function kindColumns(kind: string, devices: readonly Partial<ProjectDevice>[]): DeviceCol[] {
  const named = KIND_COLS[kind];
  if (named) return named;
  const set = (c: DeviceCol) => devices.some((d) => (d as Record<string, unknown>)[c] !== undefined && (d as Record<string, unknown>)[c] !== "");
  return COL_ORDER.filter(set).slice(0, KIND_COL_MAX);
}

/** What a power supply gives out of what it takes in, unless its device says (v0.8 E100). */
export const DEFAULT_EFFICIENCY = 0.85;
/**
 * A device that gives power (v0.9 E516, ruled 26 Dec 2026, 21:34, on mock-up 03): one whose *Gives* is set, a transformer,
 * a power supply, a UPS or a controller's power supply module. It draws what it gives ÷ its efficiency, worked out, so it
 * has no draw of its own to type: its own losses are in its efficiency (85% giving 10 VA draws 11.8 VA).
 */
export const givesPower = (d: { gives?: unknown } | undefined): boolean => !!d?.gives;
/** The efficiency a giving device's draw is worked out at (v0.9 E516): its own, else 85%; a transformer's 100% (v0.8 E100). */
export function givingEfficiency(d: { efficiency?: number }, kind: string): number {
  const e = d.efficiency;
  if (typeof e === "number" && e > 0 && e <= 1) return e;
  return kind === "transformer" ? 1 : DEFAULT_EFFICIENCY;
}
/** How a giving device's draw reads where its figure would be typed (v0.9 E516): *what it gives ÷ 85%*. */
export const givingDraw = (d: { efficiency?: number }, kind: string): string => `what it gives ÷ ${Math.round(givingEfficiency(d, kind) * 100)}%`;

function parseHas(v: unknown): DeviceHas | undefined {
  if (!v || typeof v !== "object") return undefined;
  const o = v as Record<string, unknown>;
  const out: DeviceHas = {
    ...(typeof o.panel === "boolean" ? { panel: o.panel } : {}),
    ...(o.power === "none" || o.power === "takes" || o.power === "gives" ? { power: o.power } : {}),
    ...(typeof o.net === "boolean" ? { net: o.net } : {}),
  };
  return Object.keys(out).length ? out : undefined;
}
/** A plant device's ticks, each what's said, else what its settings say, else what the plant that's it is; `from` says which. */
export function deviceHas(d: Partial<ProjectDevice>, users: { inPanel?: boolean; connects?: string; powered: boolean; others?: boolean }[] = []): Required<DeviceHas> & { from: Partial<Record<keyof DeviceHas, string>> } {
  const from: Partial<Record<keyof DeviceHas, string>> = {};
  const pick = <K extends keyof DeviceHas>(k: K, set: DeviceHas[K], used: DeviceHas[K], none: NonNullable<DeviceHas[K]>): NonNullable<DeviceHas[K]> => {
    const own = d.has?.[k];
    if (own !== undefined) return own as NonNullable<DeviceHas[K]>;
    if (set !== undefined) from[k] = "what's set on it";
    else if (used !== undefined) from[k] = "its plant";
    return (set ?? used ?? none) as NonNullable<DeviceHas[K]>;
  };
  const any = users.length > 0;
  const c = d.comms;
  const has = (f: string) => !!d.points?.some((q) => q.form === f);
  const power = pick("power", d.gives || has("supply-out") ? "gives" : d.takes || d.va || has("supply-in") || has("supply-io") ? "takes" : undefined, any ? (users.some((u) => u.powered) ? "takes" : "none") : undefined, "none");
  return {
    panel: pick("panel", d.cutout || d.mounting?.length || d.model3d ? true : undefined, any ? users.some((u) => u.inPanel) : undefined, false),
    // Whose supply it is is its plant's: with every one by others, its voltage and draw are nothing to this panel.
    power: power === "takes" && any && users.every((u) => u.others) ? "others" : power,
    net: pick("net", d.unitLoad || c?.ethernet || c?.serial || has("comms") ? true : undefined, any ? users.some((u) => u.connects === "comms" || u.connects === "both") : undefined, false),
    from,
  };
}

/** What Simulate reads, by kind (v0.8 E125): unset, it reads *Not set* in amber. A load's draw, a supply's rating, a rated current. */
function simulateReads(kind: string, col: DeviceCol): boolean {
  if (col === "va") return ["relay", "timer", "contactor", "lamp", "module", "plant"].includes(kind);
  if (col === "ratingVa") return kind === "transformer";
  if (col === "ratedA") return ["mcb", "isolator", "fuse", "contactor"].includes(kind);
  if (col === "efficiency") return kind === "transformer";
  return false;
}

/**
 * A device's value under a column of its group (v0.8 E125): its text, whether it's one Simulate reads that isn't set
 * (*Not set*, amber; a transformer's efficiency *Not set (100%)*), and what it sorts by.
 */
export function deviceCell(d: Partial<ProjectDevice>, col: DeviceCol, kind: string): { text: string; unset: boolean; sort: number | string } {
  // A device that gives draws what it gives ÷ its efficiency, worked out (v0.9 E516): nothing typed, never unset.
  if (col === "va" && givesPower(d)) return { text: givingDraw(d, kind), unset: false, sort: -1 };
  const v = (d as Record<string, unknown>)[col];
  if (v === undefined || v === null || v === "") {
    // A passive one draws nothing, so there's nothing to set.
    if (kind === "plant" && d.has?.power === "others" && col === "va") return { text: "–", unset: false, sort: 0 };
    if (kind === "plant" && d.has?.power === "none" && col === "va") return { text: "none", unset: false, sort: 0 };
    if (simulateReads(kind, col)) return { text: col === "efficiency" ? "Not set (100%)" : "Not set", unset: true, sort: -1 };
    return { text: "–", unset: false, sort: -1 };
  }
  if (col === "va") return { text: `${v} VA`, unset: false, sort: v as number };
  if (col === "ratingVa") return { text: `${v} VA`, unset: false, sort: v as number };
  if (col === "ratedA") return { text: ampsRating(v as number), unset: false, sort: v as number };
  if (col === "efficiency") return { text: `${Math.round((v as number) * 100)}%`, unset: false, sort: v as number };
  if (col === "poles" || col === "ways") return { text: String(v), unset: false, sort: v as number };
  if (col === "takes") return { text: fieldText("takes", d), unset: false, sort: (v as Takes).v ?? 0 };
  if (col === "gives") return { text: fieldText("gives", d), unset: false, sort: (v as Gives).v ?? 0 };
  return { text: fieldText(col, d), unset: false, sort: fieldText(col, d) };
}

/** A device's size in the table (v0.8 E125): width × height × depth, mm. */
export function sizeText(d: Partial<ProjectDevice>): string {
  return d.w || d.h || d.d ? `${d.w ?? 0} × ${d.h ?? 0} × ${d.d ?? 0}` : "–";
}

/**
 * Does a device suit a kind of part (v0.9 E49): made for that kind. A device that suits *Anything* (no kind) is offered
 * only where the part has no kind of its own to match (none does today: every part that takes a device has one), so a
 * terminal, a module or network equipment is never offered a fan or a meter. Before E49 *Anything* suited every part.
 * One rule for every *Device* list: a plant's, a part's, a module's, a strip's, network equipment's, and the op.
 */
export const suitsKind = (d: { kind?: string }, kind: string): boolean => (d.kind ? d.kind === kind : !kind);
