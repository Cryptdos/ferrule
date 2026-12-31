/**
 * A device drives its part, for every kind (v0.8 E291, R46, R48).
 *
 * Each property a device can set on the part it suits is one row here: the device's field, the part's param, the
 * kinds of device that offer it and the parts it reaches. A property that changes nothing of the part's terminals
 * (a timer's kind of timing, its maker's code, a transformer's *Safety isolating*) is read from
 * the device as the part is drawn and simulated, as a lamp's colour is (E264). One that changes its terminals
 * (poles, auxiliaries, changeover, positions, a lamp's T, ways) is never redrawn by itself (R31): the part keeps what
 * Draft set, Properties shows the device's greyed and says where they differ, Check says so, and *Take the
 * device's* redraws the part to it by hand. A field the device leaves empty leaves the part's own standing.
 */
import { deviceById, elementDevice } from "./ga";
import type { Element, GaItem, ParamValue, Project } from "./model";
import { EARTH_BAR_THREADS } from "./model";
import { DEVICE_COL_LABELS, deviceCell, kindColumns, noShaft, type ProjectDevice } from "./devices";
import { getSymbol, selectorMade, TIMER_FUNCTIONS } from "./symbols";

/** One property a device can set on its part. */
export interface Drive {
  /** The device's field. */
  field: "code" | "timing" | "poles" | "aux" | "auxNc" | "mainNc" | "safety" | "testPin" | "ways" | "positions" | "made";
  /** The part's param it sets. */
  param: string;
  /** As the device's page and the part's Properties name it. */
  label: string;
  /** The kinds of device that offer it (a device for anything offers all). */
  kinds: string[];
  /** The parts it reaches. */
  symbols: string[];
  /** Changes the part's terminals: shown, flagged and taken by hand, never drawn from the device by itself. */
  terminals: boolean;
  /** How it's entered on the device. */
  type: "number" | "bool" | "text" | "select";
  min?: number;
  max?: number;
  options?: { value: string; label: string }[];
}

// A timer's choices are read when asked for: symbols.ts, which they come from, is still loading when this is.
export const DRIVES: Drive[] = [
  { field: "timing", param: "mode", label: "Timing", kinds: ["timer"], symbols: ["coil"], terminals: false, type: "select", get options() { return TIMER_FUNCTIONS.map((f) => ({ value: f.value, label: f.label })); } },
  { field: "code", param: "code", label: "Maker's function code", kinds: ["timer"], symbols: ["coil"], terminals: false, type: "text" },
  // A selector's and a push button's device says how many contacts it carries, on it and apart: Check's (v0.8 E363).
  { field: "poles", param: "poles", label: "Poles", kinds: ["mcb", "isolator", "fuse"], symbols: ["isolator", "fuse"], terminals: true, type: "number", min: 1, max: 4 },
  { field: "aux", param: "aux", label: "Auxiliary poles NO", kinds: ["mcb", "isolator"], symbols: ["isolator"], terminals: true, type: "number", min: 0, max: 3 },
  { field: "auxNc", param: "auxNc", label: "Auxiliary poles NC", kinds: ["mcb", "isolator"], symbols: ["isolator"], terminals: true, type: "number", min: 0, max: 3 },
  { field: "mainNc", param: "mainNc", label: "Normally closed main poles", kinds: ["contactor"], symbols: ["isolator"], terminals: true, type: "number", min: 0, max: 4 },
  { field: "positions", param: "positions", label: "Positions", kinds: ["selector"], symbols: ["selector"], terminals: true, type: "select", options: [{ value: "2", label: "2" }, { value: "3", label: "3" }, { value: "4", label: "4" }] },
  // Its positions table (v0.8 E363), a pole each: in place of *Changeover*.
  { field: "made", param: "made", label: "Positions table", kinds: ["selector"], symbols: ["selector"], terminals: true, type: "text" },
  { field: "testPin", param: "testPin", label: "Test terminal (T)", kinds: ["lamp"], symbols: ["lamp"], terminals: true, type: "bool" },
  { field: "ways", param: "terminals", label: "Terminals", kinds: ["connBlock"], symbols: ["connector-block"], terminals: true, type: "number", min: 2, max: 24 },
  { field: "ways", param: "ways", label: "Ways", kinds: ["plugSocket"], symbols: ["plug-socket"], terminals: true, type: "number", min: 1, max: 12 },
  { field: "safety", param: "safety", label: "Safety isolating", kinds: ["transformer"], symbols: ["transformer"], terminals: false, type: "bool" },
];

/**
 * The fields a device of a kind offers its part (v0.8 E291), each once, in the table's order; a device for anything
 * offers every one. *Ways* for a distribution block is the device's own (Check reads it), not a part's.
 */
export function kindDrives(kind: string): Drive[] {
  const out: Drive[] = [];
  for (const d of DRIVES) if ((!kind || d.kinds.includes(kind)) && !out.some((x) => x.field === d.field)) out.push(d);
  return out;
}

/** A device's value for a drive as the part's param holds it: a selector's positions as text. */
function asParam(d: Drive, v: unknown): ParamValue | undefined {
  if (v === undefined || v === null || v === "") return undefined;
  if (d.field === "positions") return String(v);
  if (d.type === "number") return typeof v === "number" ? Math.min(d.max ?? v, Math.max(d.min ?? v, v)) : undefined;
  if (d.type === "bool") return typeof v === "boolean" ? v : undefined;
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

/** A part's own value for a param: as Draft set it, or the symbol's default. */
export function ownParam(el: Pick<Element, "symbol" | "params">, key: string): ParamValue {
  const v = el.params[key];
  if (v !== undefined) return v;
  return getSymbol(el.symbol)?.params.find((p) => p.key === key)?.default ?? "";
}

/** One property a part's device sets (v0.8 E291): the row, the device's value, and the part's own. */
interface DrivenParam {
  drive: Drive;
  value: ParamValue;
  own: ParamValue;
}

/** The drives that reach a part from a device, whatever it sets. */
function drivesOf(dev: ProjectDevice | undefined, el: Pick<Element, "symbol">): Drive[] {
  if (!dev) return [];
  return DRIVES.filter((d) => d.symbols.includes(el.symbol) && (!dev.kind || d.kinds.includes(dev.kind)));
}

/**
 * Every property a part's device sets (v0.8 E291): each with the device's value and the part's own. A field the
 * device leaves empty isn't here; what Draft set stands for it. A terminal's device is its strip's, which sets none.
 */
export function partDriven(project: Project, el: Element): DrivenParam[] {
  return drivenBy(elementDevice(project, el), el);
}

/**
 * What a device would set on a part (v0.9 E523: a device that doesn't fit, given after a warning, says what changes):
 * each property with the device's value and the part's own, as `partDriven` has its own device's.
 */
export function drivenBy(dev: ProjectDevice | undefined, el: Element): DrivenParam[] {
  if (el.symbol === "terminal") return [];
  const out: DrivenParam[] = [];
  for (const d of drivesOf(dev, el)) {
    const value = asParam(d, (dev as unknown as Record<string, unknown>)[d.field]);
    if (value === undefined) continue;
    // A positions table compared as the part has it (v0.8 E363): its poles, in its positions.
    if (d.field === "made") out.push({ drive: d, value: selectorMade({ ...el, params: { ...el.params, made: value } } as Element), own: selectorMade(el as Element) });
    else out.push({ drive: d, value, own: ownParam(el, d.param) });
  }
  return out;
}

/** What the part is drawn and simulated with from its device (v0.8 E291): the settings that change no terminal. */
export function drawnFromDevice(project: Project, el: Element): Record<string, ParamValue> | undefined {
  const set = partDriven(project, el).filter((x) => !x.drive.terminals);
  return set.length ? Object.fromEntries(set.map((x) => [x.drive.param, x.value])) : undefined;
}

/** A part with what its device sets that changes no terminal (v0.8 E291): what's drawn and simulated. */
export function withDevice(project: Project, el: Element): Element {
  const p = drawnFromDevice(project, el);
  return p ? { ...el, params: { ...el.params, ...p } } : el;
}

/** The settings that change a part's terminals where it and its device differ (v0.8 E291): taken by hand. */
export function partDiffers(project: Project, el: Element): DrivenParam[] {
  return partDriven(project, el).filter((x) => x.drive.terminals && String(x.value) !== String(x.own));
}

/** A value as Properties and Check write it: *Yes*, *No*, a number, a word. */
export function drivenText(v: ParamValue): string {
  return v === true ? "Yes" : v === false ? "No" : String(v);
}

// ---------------------------------------------------------------------------
// An earth bar on the layout (v0.8 E291): its thread and its ways from its device, taken by hand, as its size goes
// with them (E254) and nothing moves by itself.

/** An earth bar's thread and ways as its device sets them, where it does, against its own. */
export function earthBarDriven(project: Project, it: GaItem): { field: "thread" | "ways"; label: string; value: string | number; own: string | number }[] {
  if (it.kind !== "earthbar") return [];
  const dev = deviceById(project, it.device);
  if (!dev || (dev.kind && dev.kind !== "earthBar")) return [];
  const out: { field: "thread" | "ways"; label: string; value: string | number; own: string | number }[] = [];
  if (dev.thread && (EARTH_BAR_THREADS as readonly string[]).includes(dev.thread)) out.push({ field: "thread", label: "Thread", value: dev.thread, own: it.hole ?? "M5" });
  if (typeof dev.ways === "number") out.push({ field: "ways", label: "Ways", value: Math.min(40, Math.max(2, dev.ways)), own: it.points ?? 10 });
  return out;
}

/** Where an earth bar and its device differ (v0.8 E291). */
export function earthBarDiffers(project: Project, it: GaItem): ReturnType<typeof earthBarDriven> {
  return earthBarDriven(project, it).filter((x) => String(x.value) !== String(x.own));
}

// ---------------------------------------------------------------------------
// A device's chips (v0.8 E290): what matters for its kind, short and labelled, on its row and its page's heading.

/** One chip: *Takes 24 V AC*, *Draw not set* (amber). */
interface DeviceChip {
  key: string;
  label: string;
  text: string;
  unset: boolean;
}

const CHIP_LABEL: Partial<Record<Drive["field"], string>> = { aux: "Aux NO", auxNc: "Aux NC", testPin: "Test terminal", safety: "Safety isolating", code: "Code" };

/**
 * What a device's row and page heading show (v0.8 E290): its kind's figures (E125), amber where one Simulate reads
 * isn't set, then each setting it gives its part (E291) that's set, and an earth bar's thread. Never a figure twice.
 */
export function deviceChips(d: Partial<ProjectDevice>, kind: string): DeviceChip[] {
  // An illuminated push button's figures are its lamp's (v0.9 E156).
  const as = kind === "pushbutton" && d.illuminated ? "lamp" : kind;
  const out: DeviceChip[] = kindColumns(as, [d]).map((c) => {
    const v = deviceCell(d, c, as);
    return { key: c, label: DEVICE_COL_LABELS[c], text: v.unset ? "not set" : v.text || "–", unset: v.unset };
  });
  const rec = d as Record<string, unknown>;
  // A plant device's figures are its ticks': none for a trait it hasn't got, nor for one with nothing said (Draw apart).
  const h = kind === "plant" ? d.has : undefined;
  if (h) out.splice(0, out.length, ...out.filter((c) => c.unset || (c.text !== "–" && !((c.key === "takes" || c.key === "va") && h.power === "none") && !(c.key === "gives" && h.power !== undefined && h.power !== "gives") && !(c.key === "comms" && h.net === false))));
  if (h && (h.power === "none" || h.power === "others" || h.panel === false)) out.unshift({ key: "has", label: [h.panel === false ? "Field" : "", h.power === "none" ? "Passive" : h.power === "others" ? "Powered by others" : ""].filter(Boolean).join(", "), text: "", unset: false });
  for (const x of kindDrives(kind)) {
    const v = rec[x.field];
    if (v === undefined || out.some((c) => c.key === x.field)) continue;
    const text = x.field === "timing" ? (x.options?.find((o) => o.value === v)?.label.split(":")[0] ?? String(v)) : drivenText(v as ParamValue);
    out.push({ key: x.field, label: kind === "connBlock" && x.field === "ways" ? "Terminals" : (CHIP_LABEL[x.field] ?? x.label), text, unset: false });
  }
  if (typeof rec.ways === "number" && !out.some((c) => c.key === "ways")) out.push({ key: "ways", label: kind === "connBlock" ? "Terminals" : "Ways", text: String(rec.ways), unset: false });
  if (typeof rec.thread === "string") out.push({ key: "thread", label: "Thread", text: rec.thread, unset: false });
  if (kind === "pushbutton" && d.illuminated) out.push({ key: "illuminated", label: "Illuminated", text: "", unset: false });
  if (typeof rec.colour === "string" && (kind === "lamp" || kind === "pushbutton")) out.push({ key: "colour", label: "Colour", text: rec.colour, unset: false });
  if (typeof rec.cutout === "string" && (kind === "lamp" || kind === "pushbutton" || kind === "selector")) out.push({ key: "cutout", label: "Cut-out", text: rec.cutout, unset: false });
  return out;
}

/** The door kinds: a lamp, a push button and a selector, always on a door (v0.8 E297). */
const DOOR_KINDS = new Set(["lamp", "pushbutton", "selector"]);

/**
 * What a device's page shows in the section named for its kind (v0.9 E44): everything its kind sets on its part. Every
 * kind has its mountings and cut-out (v0.9 E3, E5) and, off the door, its clearances (v0.9 E9), so every kind's page
 * shows the section; an isolator's adds its handle (v0.9 E7), a lever its length. Before E44 the section showed only for
 * a kind that drove a field or was one of a few, so an isolator's, an MCB's or a relay's page never showed it.
 */
/** Whether a device goes through a door or a side, and so stands proud of it (v0.9 E127). */
export const goesThrough = (dev: { kind?: string; style?: string; cutout?: string; mounting?: readonly string[] }): boolean =>
  DOOR_KINDS.has(dev.kind ?? "") || (dev.kind === "isolator" && !noShaft(dev)) || !!dev.cutout || !!dev.mounting?.some((m) => m === "door" || m === "side");
export function kindSection(dev: { kind?: string; handle?: "rotary" | "lever"; style?: string; cutout?: string; mounting?: readonly string[] }): string[] {
  const kind = dev.kind ?? "";
  // A pan assembly (v0.9 E153) has a section of its own for what it's made of, and no more.
  if (kind === "assembly") return [];
  const ELECTRICAL = new Set(["aux", "auxNc", "testPin", "safety", "poles", "ways"]);
  const rows = kindDrives(kind).filter((d) => !ELECTRICAL.has(d.field)).map((d) => d.label);
  if (kind === "pushbutton") rows.push("Illuminated");
  if (kind === "lamp" || kind === "pushbutton") rows.push("Colour");
  if (DOOR_KINDS.has(kind)) rows.push("Door cut-out", "Has its own legend plate", "Mounting");
  else rows.push("Cut-out", "Mounting", "Clear above, below");
  if (kind === "selector" || kind === "isolator") rows.push("Style");
  if (kind === "selector" && dev.style === "cam") rows.push("Front plate");
  if (kind === "isolator" && !noShaft(dev)) rows.push("Handle", "Handle's size", "Handle colours", ...(dev.handle === "lever" ? ["Length (mm)"] : []));
  if (kind === "earthBar" || !kind) rows.push("Thread");
  if (kind === "plant") rows.push("3D model");
  if (goesThrough(dev)) rows.push("Stands proud");
  return rows;
}
