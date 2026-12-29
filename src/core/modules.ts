/**
 * Controller modules (controller.md §4, §5): the generic module types, the
 * generator that fills a module's pins table from a pattern, and where a
 * module and its points are drawn, for references like `A3-23:DI2` that
 * always land where the point is.
 *
 * A module is a plant item with `module` set, so it's wired, scheduled and
 * simulated like any plant; its controller lists it in rail order.
 */
import { columnOf } from "./geometry";
import { POINT_FORMS, POINT_ROLES, VOLTAGE_FORMS, plantLabel, sortDigital } from "./model";
import { narrowKind, notOffered } from "./voltage";
import type { Controller, Element, IoPoint, ModuleInfo, ModuleType, OutputType, Page, PinInfo, PinRole, PlantItem, PointForm, Project, Segment } from "./model";
import { isGone, terminalNumber } from "./terminals";

export const MODULE_TYPES: {
  value: ModuleType;
  label: string;
  /** Short name, with the channel count after it: DI-8. */
  short: string;
  /** Heading over its channels on the drawing. */
  heading: string;
  /** Has a channel count: an IO module, written DI-8. */
  channels: boolean;
  /** Can have channels (v0.6 E24): an IO module, and a host with IO of its own; not a power supply or an adapter. */
  io: boolean;
}[] = [
  { value: "psu", label: "Power supply", short: "PSU", heading: "Power supply", channels: false, io: false },
  { value: "host", label: "Host", short: "Host", heading: "Host", channels: false, io: true },
  { value: "adapter", label: "Adapter", short: "Adapter", heading: "Adapter", channels: false, io: false },
  { value: "di", label: "Digital inputs", short: "DI", heading: "Digital inputs", channels: true, io: true },
  { value: "do", label: "Digital outputs", short: "DO", heading: "Digital outputs", channels: true, io: true },
  { value: "uio", label: "Universal IO", short: "UIO", heading: "Universal IO", channels: true, io: true },
  { value: "ai", label: "Analogue inputs", short: "AI", heading: "Analogue inputs", channels: true, io: true },
  { value: "ao", label: "Analogue outputs", short: "AO", heading: "Analogue outputs", channels: true, io: true },
];

export const moduleType = (t: ModuleType) => MODULE_TYPES.find((m) => m.value === t) ?? MODULE_TYPES[1]!;

/** The module's type as written: DI-8, UIO-16, Host, PSU. */
export function moduleTypeName(m: Pick<ModuleInfo, "type" | "channels">): string {
  const t = moduleType(m.type);
  return t.channels && m.channels ? `${t.short}-${m.channels}` : t.short;
}

// ---------------------------------------------------------------------------
// The generator

/**
 * A pattern for a module's pins (controller.md §4): so many channels, each
 * with the same pin ids, numbered on from the first pin number, grouped by
 * a name pattern (`AO#` → AO1, AO2…). A shared pin (a common `⊥` or `C`)
 * is one pin for every `shareBy` channels.
 */
export interface ModulePattern {
  channels: number;
  /** Pin ids per channel, in order: "VO RET CO", "IO C", "Y ⊥". A dash uses up a terminal number without making a terminal (A67). */
  ids: string;
  /** The first pin number. */
  first: number;
  /** Group and point name, # for the channel: "DI#" → DI1, DI2… */
  group: string;
  /** The first channel's number (numbering per controller can start later on later modules). */
  start?: number;
  /** Ids of pins shared by several channels, e.g. "⊥". */
  shared?: string;
  /** How many channels share each shared pin (2: channels 1–2 share one, 3–4 the next…). */
  shareBy?: number;
  /** Each channel's form. */
  form: PointForm;
  /**
   * What each pin id does (v0.6 E27), set by hand once for the pattern and
   * given to every channel it makes: "I C" as Input, Common. Unset: none.
   */
  roles?: Record<string, PinRole>;
  /** Each channel is a universal input or a universal IO (v0.6 E24), on a host. */
  universal?: "in" | "io";
  /** Its digital outputs' kind and the most each can switch, amps (v0.8 E338); a power output's most, amps (E339). */
  outType?: OutputType;
  maxA?: number;
}

/** The forms a controller's channel can have (v0.9 E294): an input's or an output's, digital or analogue. */
const CHANNEL_FORMS = new Set<PointForm>(["contact", "powered-out", "dry-in", "powered-in", "analogue-in", "analogue-out"]);

/** A form a digital output has (v0.8 E338): a contact, or a voltage it puts out. */
export const isDigitalOut = (f: PointForm): boolean => f === "contact" || f === "powered-out";

/**
 * A controller module's output as it's judged (v0.8 E338, E339): a digital output's kind and the most it can switch,
 * or a power output's most, amps; each its module's device's where the device holds it (R46), else its own. None for
 * plant, or a point that isn't an output.
 */
export function outputLimit(project: Project, item: PlantItem, pt: IoPoint): { type?: OutputType; maxA?: number; typeFromDevice: boolean; maxFromDevice: boolean; power: boolean } | undefined {
  if (!item.module) return undefined;
  const power = pt.form === "supply-out";
  if (!power && !isDigitalOut(pt.form)) return undefined;
  const dev = item.device ? project.devices?.find((d) => d.id === item.device) : undefined;
  const devType = power ? undefined : dev?.doType;
  const devMax = power ? dev?.outMaxA : dev?.doMaxA;
  const type = devType ?? (power ? undefined : pt.outType);
  const maxA = devMax ?? pt.maxA;
  return { ...(type ? { type } : {}), ...(maxA ? { maxA } : {}), typeFromDevice: !!devType, maxFromDevice: !!devMax, power };
}

/**
 * The roles a point's terminals are offered (v0.9 E61): its form's, but a controller module's relay-like digital output
 * (a contact) as its kind has them: *IN* (its Common: the panel's supply goes in), *NO* (out to the plant) and *NC* on a
 * changeover relay only; with its kind not said, all three. `type` overrides its kind (a pattern's, at Generate).
 */
export function rolesFor(project: Project | undefined, item: PlantItem | undefined, pt: Pick<IoPoint, "form" | "outType"> & Partial<Pick<IoPoint, "signal" | "roles">>, type?: OutputType): { role: PinRole; label: string; does: string }[] {
  const all = POINT_ROLES[pt.form];
  // A power point narrowed to its pair (v0.9 E611, ruled 14:03 and 14:06): by its device (a module's too), else a plant's
  // voltage, else the first power role picked; AC, *Line* and *Neutral*; DC, *+V* and *0V*; either or nothing said, all four.
  if (project && item && VOLTAGE_FORMS.has(pt.form)) {
    const gone = notOffered(narrowKind(project, item, { form: pt.form, signal: pt.signal, roles: pt.roles }));
    return all.filter((r) => !gone.has(r.role));
  }
  if (!item?.module || pt.form !== "contact") return all;
  const kind = type ?? (project ? outputLimit(project, item, pt as IoPoint)?.type : pt.outType);
  const words: Partial<Record<PinRole, [string, string]>> = {
    common: ["IN", "The panel's supply in: joined to NO while the output is on, to NC while it's off"],
    no: ["NO", "Out to the plant: joined to IN while the output is on"],
    nc: ["NC", "Joined to IN while the output is off"],
  };
  return all.filter((r) => r.role !== "nc" || !kind || kind === "relay").map((r) => (words[r.role] ? { role: r.role, label: words[r.role]![0], does: words[r.role]![1] } : r));
}

/** Clears a module output's role its kind no longer offers (v0.9 E61; R10: cleared, not guessed). */
export function tidyOutputRoles(project: Project, only?: PlantItem): void {
  for (const it of only ? [only] : project.plant) {
    if (!it.module) continue;
    for (const pt of it.points ?? []) {
      if (pt.form !== "contact" || !pt.roles) continue;
      const offered = new Set(rolesFor(project, it, pt).map((r) => r.role));
      for (const [t, r] of Object.entries(pt.roles)) if (!offered.has(r)) delete pt.roles[t];
      if (!Object.keys(pt.roles).length) delete pt.roles;
    }
  }
}

/**
 * A controller module's digital inputs as they're judged (v0.9 E61): the voltage it wets a volt-free contact at and the
 * voltages it reads, each its device's where the device holds it (R46), else the module's own.
 */
export function inputsOf(project: Project, item: PlantItem): { wets?: string; reads?: string[]; wetsFromDevice: boolean; readsFromDevice: boolean } {
  const dev = item.device ? project.devices?.find((d) => d.id === item.device) : undefined;
  const wets = dev?.diWets ?? item.module?.diWets;
  // An input wetted at a voltage reads it (v0.9 E133), whatever else it's ticked to read.
  const ticked = dev?.diReads ?? item.module?.diReads;
  const reads = wets ? sortDigital([wets, ...(ticked ?? [])]) : ticked;
  return { ...(wets ? { wets } : {}), ...(reads?.length ? { reads } : {}), wetsFromDevice: !!dev?.diWets, readsFromDevice: !!dev?.diReads?.length };
}

/** What a pattern gives each output it makes (v0.8 E338, E339): a digital output its kind and most; a power output its most. */
function outputSettings(p: Pick<ModulePattern, "form" | "outType" | "maxA">): Pick<IoPoint, "outType" | "maxA"> {
  const a = typeof p.maxA === "number" && p.maxA > 0 ? { maxA: p.maxA } : {};
  if (isDigitalOut(p.form)) return { ...(p.outType ? { outType: p.outType } : {}), ...a };
  return p.form === "supply-out" ? a : {};
}

/**
 * Generate adds to a host's list, a run for each kind of channel it has
 * (v0.6 E24), and replaces an IO module's.
 */
export const generateAdds = (type: ModuleType) => type === "host";

/** What a type usually looks like, as a starting point: always edited to match the datasheet. */
export function defaultPattern(type: ModuleType, channels = 8): ModulePattern {
  switch (type) {
    case "di":
      return { channels, ids: "I C", first: 1, group: "DI#", form: "dry-in", shared: "C", shareBy: 2 };
    case "do":
      return { channels, ids: "C NO", first: 1, group: "DO#", form: "contact" };
    case "uio":
      return { channels, ids: "IO C", first: 1, group: "IO#", form: "dry-in", shared: "C", shareBy: 2 };
    case "ai":
      return { channels, ids: "I C", first: 1, group: "AI#", form: "analogue-in", shared: "C", shareBy: 2 };
    case "ao":
      return { channels, ids: "VO RET", first: 1, group: "AO#", form: "analogue-out" };
    case "psu":
      return { channels: 0, ids: "L N", first: 1, group: "", form: "supply-in" };
    default:
      return { channels: 0, ids: "", first: 1, group: "", form: "dry-in" };
  }
}

/** The pins and points a pattern makes. */
export function generatePins(p: ModulePattern): { terminals: string[]; pins: Record<string, PinInfo>; points: IoPoint[] } {
  const ids = p.ids.split(/\s+/).filter(Boolean);
  const shared = new Set((p.shared ?? "").split(/\s+/).filter(Boolean));
  const by = Math.max(1, Math.floor(p.shareBy ?? 1));
  const n = Math.max(0, Math.min(64, Math.floor(p.channels)));
  const start = Math.floor(p.start ?? 1);
  const terminals: string[] = [];
  const pins: Record<string, PinInfo> = {};
  const points: IoPoint[] = [];
  let next = Math.max(0, Math.floor(p.first));
  const sharedPin = new Map<string, string>();
  for (let i = 0; i < n; i++) {
    const ch = start + i;
    const group = p.group.includes("#") ? p.group.replace("#", String(ch)) : `${p.group}${ch}`;
    const mine: string[] = [];
    const roles: Record<string, PinRole> = {};
    for (const id of ids) {
      if (id === "-") {
        next++;
        continue;
      }
      if (shared.has(id) && i % by !== 0 && sharedPin.has(id)) {
        mine.push(sharedPin.get(id)!);
        if (p.roles?.[id]) roles[sharedPin.get(id)!] = p.roles[id]!;
        continue;
      }
      const num = String(next++);
      terminals.push(num);
      pins[num] = { ...(id ? { id } : {}), ...(group ? { group } : {}) };
      if (shared.has(id)) sharedPin.set(id, num);
      mine.push(num);
      if (p.roles?.[id]) roles[num] = p.roles[id]!;
    }
    // Universal only where it's a channel's form (v0.9 E294): a run of a power or comms form made on a host isn't a channel.
    const universal = p.universal && CHANNEL_FORMS.has(p.form) ? { universal: p.universal } : {};
    if (mine.length) points.push({ name: group || `Ch${ch}`, form: p.form, pins: mine, ...(Object.keys(roles).length ? { roles } : {}), ...universal, ...outputSettings(p) });
  }
  // No channels (a power supply or host): one point of the ids, if any.
  if (!n && ids.length) {
    const roles: Record<string, PinRole> = {};
    const mine = ids.flatMap((id) => {
      const num = String(next++);
      if (id === "-") return [];
      terminals.push(num);
      pins[num] = { id };
      if (p.roles?.[id]) roles[num] = p.roles[id]!;
      return [num];
    });
    points.push({ name: p.group || POINT_FORMS.find((f) => f.value === p.form)?.label || "Pins", form: p.form, pins: mine, ...(Object.keys(roles).length ? { roles } : {}), ...outputSettings(p) });
  }
  return { terminals, pins, points };
}

/** What a pattern will make, said before anything changes (A67): "Makes 16 channels and 4 shared terminals, numbered 1 to 36". */
export function patternSummary(p: ModulePattern, adds = false): string {
  const g = generatePins(p);
  if (!g.terminals.length) return `${adds ? "Adds" : "Makes"} nothing: give it terminal ids`;
  const count = new Map<string, number>();
  for (const pt of g.points) for (const t of pt.pins) count.set(t, (count.get(t) ?? 0) + 1);
  const shared = [...count.values()].filter((n) => n > 1).length;
  const nums = g.terminals.map(Number).filter(Number.isFinite);
  const span = nums.length === g.terminals.length ? `, numbered ${Math.min(...nums)} to ${Math.max(...nums)}` : "";
  const ch = Math.max(0, Math.floor(p.channels));
  const what = ch ? `${ch} channel${ch === 1 ? "" : "s"}` : `${g.terminals.length} terminal${g.terminals.length === 1 ? "" : "s"}`;
  const kind = p.universal === "in" ? " universal input" : p.universal === "io" ? " universal IO" : "";
  const named = kind && ch ? what.replace("channel", `${kind.trim()} channel`) : what;
  return `${adds ? "Adds" : "Makes"} ${named}${shared ? ` and ${shared} shared terminal${shared === 1 ? "" : "s"}` : ""}${span}`;
}

// ---------------------------------------------------------------------------
// Controllers and where things are drawn

const isModule = (item: PlantItem | undefined): item is PlantItem & { module: ModuleInfo } => !!item?.module;

export function controllerById(project: Project, id: string | undefined): Controller | undefined {
  return id ? project.controllers?.find((c) => c.id === id) : undefined;
}

export function controllerOfModule(project: Project, item: PlantItem): Controller | undefined {
  return controllerById(project, item.module?.controller);
}

/** A controller's modules, in rail order (spare slots left out). */
export function modulesOf(project: Project, ctrl: Controller): (PlantItem & { module: ModuleInfo })[] {
  return ctrl.slots.flatMap((s) => {
    const it = s.module ? project.plant.find((p) => p.id === s.module) : undefined;
    return isModule(it) ? [it] : [];
  });
}

/** The module a controller is known by: its host, else its first module. */
function controllerHead(project: Project, ctrl: Controller): PlantItem | undefined {
  const mods = modulesOf(project, ctrl);
  return mods.find((m) => m.module.type === "host") ?? mods[0];
}

/** A controller's tag: its host module's (A2-5), or its prefix and "?" until numbered. */
export function controllerTag(project: Project, ctrl: Controller): string {
  const h = controllerHead(project, ctrl);
  return h?.tag || `${ctrl.prefix || "A"}?`;
}

/** "A2-5 AHU-1 outstation". */
export function controllerName(project: Project, ctrl: Controller): string {
  return [controllerTag(project, ctrl), ctrl.description].filter(Boolean).join(" ");
}

/** Each slot's bus address: set by hand, else its place in rail order (1, 2, 3…). */
export function slotAddress(project: Project, ctrl: Controller, i: number): number {
  const s = ctrl.slots[i];
  if (!s) return i + 1;
  if (s.module) {
    const it = project.plant.find((p) => p.id === s.module);
    if (it?.module?.address) return it.module.address;
  } else if (s.address) return s.address;
  return i + 1;
}

interface ViewAt {
  el: Element;
  page: Page;
  /** Sheet-column, e.g. 3-23. */
  address: string;
}

/** Every view of a plant item, first first: by sheet, column, height (as Renumber orders them). */
/**
 * Where each of a plant's or module's terminals is shown on one of its other
 * views (v0.8 E24): the first other view showing it, by terminal. One piece
 * of code for plant and modules: the greying in both Properties lists, the
 * place beside a greyed box, *Go to*, and the refusal in setPlantViewTerminals.
 */
export function shownElsewhere(project: Project, view: Element): Map<string, ViewAt> {
  const out = new Map<string, ViewAt>();
  const plantId = String(view.params.plant ?? "");
  if (!plantId) return out;
  for (const v of viewsOf(project, plantId)) {
    if (v.el.id === view.id) continue;
    for (const t of String(v.el.params.show ?? "").split(",").filter(Boolean)) if (!out.has(t)) out.set(t, v);
  }
  return out;
}

/**
 * What of a plant item or module is shown on its other views, one line a view
 * (v0.8 E51): plant's terminals and a module's channels by the one piece of code.
 * `items` is the view's tick list in its order, each with the terminals it
 * stands for; an item not shown here whose terminal is on another view goes
 * under that view. The views in drawing order (DR-91); a view with none of
 * these on it isn't listed. `away` is the places in `items` left out of the tick list.
 */
export function elsewhereByView<T extends { name: string; pins: readonly string[] }>(
  project: Project,
  view: Element,
  items: readonly T[],
): { lines: { at: ViewAt; text: string }[]; away: Set<number> } {
  const shown = new Set(String(view.params.show ?? "").split(",").filter(Boolean));
  const where = shownElsewhere(project, view);
  const on = new Map<string, number[]>();
  const away = new Set<number>();
  items.forEach((it, i) => {
    if (it.pins.some((t) => shown.has(t))) return;
    const at = it.pins.map((t) => where.get(t)).find(Boolean);
    if (!at) return;
    away.add(i);
    on.set(at.el.id, [...(on.get(at.el.id) ?? []), i]);
  });
  const lines = viewsOf(project, String(view.params.plant ?? ""))
    .filter((v) => on.has(v.el.id))
    .map((at) => ({ at, text: runs(on.get(at.el.id)!.map((i) => [i, items[i]!.name] as const)) }));
  return { lines, away };
}

/**
 * A module view's tick list for `elsewhereByView` (v0.8 E51, E60, E85): its
 * channels by their own pins, then each shared common a channel this view
 * shows relies on, by its terminal's name, so a common drawn on another view
 * is named on that view's line (*On 5-6: IO1, IO2, IO4, C (5)*).
 */
export function channelItems(item: PlantItem, view: Element, label: (t: string) => string): { name: string; pins: string[] }[] {
  const shown = new Set(String(view.params.show ?? "").split(",").filter(Boolean));
  return [
    ...(item.points ?? []).map((q) => ({ name: q.name, pins: ownPins(item, q) })),
    ...[...sharedPins(item)].filter((t) => showsChannelOn(item, t, shown)).map((t) => ({ name: label(t), pins: [t] })),
  ];
}

/**
 * A channel's own pins (v0.8 E60): those no other channel of its module has,
 * so a shared common isn't one. A channel with none of its own goes by all
 * its pins.
 */
export function ownPins(item: PlantItem, pt: IoPoint): string[] {
  const own = pt.pins.filter((t) => !(item.points ?? []).some((q) => q !== pt && q.pins.includes(t)));
  return own.length ? own : [...pt.pins];
}

/** Is a channel shown on a view: by its own pins, not a common it shares (v0.8 E60). */
export function channelShown(item: PlantItem, pt: IoPoint, shown: ReadonlySet<string>): boolean {
  return ownPins(item, pt).some((t) => shown.has(t));
}

/** What a module's device says of its commons (v0.9 E330, R46): *linked*, *each*, or nothing said. */
export function deviceCommons(project: Project, item: PlantItem): "linked" | "each" | undefined {
  const dev = item.device ? project.devices?.find((d) => d.id === item.device) : undefined;
  return dev?.commons;
}

/** Every module whose device says how its commons are takes it (v0.9 E330, R46): after a device is given or changed. */
export function syncModuleCommons(project: Project): void {
  for (const item of project.plant) {
    if (!item.module) continue;
    const said = deviceCommons(project, item);
    if (!said) continue;
    // Its commons in terminal order, as `controllers.ts` has them.
    const set = sharedPins(item);
    const shared = item.terminals.filter((t) => set.has(t));
    if (said === "linked" && shared.length > 1) item.module.commons = [shared];
    else delete item.module.commons;
  }
}

/** Terminals more than one point of an item has: its shared commons (v0.8 E85). */
export function sharedPins(item: PlantItem): Set<string> {
  const seen = new Set<string>();
  const out = new Set<string>();
  for (const q of item.points ?? []) for (const t of new Set(q.pins)) (seen.has(t) ? out : seen).add(t);
  return out;
}

/** Does a view, by what it shows, show a channel (a point) relying on terminal t (v0.8 E85). */
function showsChannelOn(item: PlantItem, t: string, shown: ReadonlySet<string>): boolean {
  return (item.points ?? []).some((q) => q.pins.includes(t) && channelShown(item, q, shown));
}

/**
 * A module view's run of channels (v0.8 E94): its first channel (0-based, in
 * the module's list of points) and how many it shows. A view placed has every
 * channel no other view has drawn (v0.9 E227), dialled back in its *Channels*.
 * A module with no channels (a host) has no run: its view shows every terminal.
 */
interface Run {
  first: number;
  count: number;
}

export function runOf(view: Element): Run | null {
  const first = view.params.first;
  const count = view.params.count;
  if (typeof first !== "number" || typeof count !== "number" || count < 1) return null;
  return { first, count };
}

/** A module's views with their runs, in channel order (those with none last, in drawing order). */
export function moduleRuns(project: Project, item: PlantItem): { at: ViewAt; run: Run | null }[] {
  return viewsOf(project, item.id)
    .map((at) => ({ at, run: runOf(at.el) }))
    .sort((a, b) => (a.run ? a.run.first : Infinity) - (b.run ? b.run.first : Infinity));
}

/**
 * Keep a module's runs inside it and apart (v0.8 E94): a run past the
 * module's last channel is shortened, one that would overlap the run before
 * it is shortened to end where the next begins, and one left with nothing is
 * blank. Changes the views' params.
 */
export function tidyRuns(project: Project, item: PlantItem): void {
  const n = (item.points ?? []).length;
  const runs = moduleRuns(project, item).filter((r) => r.run);
  for (let i = 0; i < runs.length; i++) {
    const el = runs[i]!.at.el;
    let { first, count } = runs[i]!.run!;
    const next = runs[i + 1]?.run?.first ?? n;
    first = Math.max(0, Math.floor(first));
    count = Math.min(Math.floor(count), n - first, next - first);
    if (count < 1) {
      delete el.params.first;
      delete el.params.count;
    } else {
      el.params.first = first;
      el.params.count = count;
    }
  }
}

/** The first channel no view but `except` draws (v0.8 E94), or the module's channel count with none free. */
function firstFreeChannel(project: Project, item: PlantItem, except?: Element): number {
  const n = (item.points ?? []).length;
  const taken = new Set<number>();
  for (const { at, run } of moduleRuns(project, item)) if (run && at.el.id !== except?.id) for (let i = run.first; i < run.first + run.count; i++) taken.add(i);
  for (let i = 0; i < n; i++) if (!taken.has(i)) return i;
  return n;
}

/**
 * The run a new view of a module lands with (v0.9 E227): from the first channel no view draws, every one after it until
 * the next view's first or the module's end. Null where every channel's drawn, or the module has none.
 */
export function nextRun(project: Project, item: PlantItem): Run | null {
  const left = undrawnChannels(project, item);
  if (!left.length) return null;
  let count = 1;
  while (left[count] === left[0]! + count) count++;
  return { first: left[0]!, count };
}
/** A module with nothing left to draw on another view: every channel drawn, or, a host with none, drawn at all. */
export const moduleDrawn = (project: Project, item: PlantItem): boolean =>
  (item.points ?? []).length ? !undrawnChannels(project, item).length : viewsOf(project, item.id).length > 0;
/** Why another view of a module isn't placed (v0.9 E227): where its channels are, and what frees some. */
function moduleDrawnWhere(project: Project, item: PlantItem): string {
  const at = moduleRuns(project, item).filter((r) => r.run);
  if (!at.length) return `${plantLabel(item)} is drawn already, on ${viewsOf(project, item.id)[0]?.address ?? "a sheet"}, with all its terminals`;
  const where = at.map(({ at: v, run }) => `${channelRuns(item, Array.from({ length: run!.count }, (_, i) => run!.first + i))} on ${v.address}`);
  return `${plantLabel(item)} is all drawn: ${where.join(", ")}. Lower a view's Channels to free some`;
}

/**
 * The most channels a view can show (v0.8 E94): from its first channel (a
 * blank view's would be the first free one) to the next view's first, or to
 * the module's end.
 */
export function channelsFree(project: Project, item: PlantItem, view: Element): { first: number; max: number } {
  const n = (item.points ?? []).length;
  const first = runOf(view)?.first ?? firstFreeChannel(project, item, view);
  let end = n;
  for (const { at, run } of moduleRuns(project, item)) if (run && at.el.id !== view.id && run.first >= first) end = Math.min(end, run.first);
  // A blank view starting inside another's run can't have any (there's none free there).
  for (const { at, run } of moduleRuns(project, item)) if (run && at.el.id !== view.id && run.first < first && run.first + run.count > first) end = first;
  return { first, max: Math.max(0, end - first) };
}

/**
 * The terminals a module view shows (v0.8 E94): every pin of each channel in
 * its run, spares too, but a shared common, which is one terminal drawn once
 * (v0.8 E85): on the view with the first drawn channel that uses it. A pin in
 * no channel goes on the view with the module's first run. A module with no
 * channels shows every terminal on every view.
 */
export function runTerminals(project: Project, item: PlantItem, view: Element): string[] {
  const points = item.points ?? [];
  if (!points.length) return [...item.terminals];
  const runs = moduleRuns(project, item).filter((r) => r.run);
  const mine = runOf(view);
  if (!mine) return [];
  const viewOfChannel = (i: number) => runs.find((r) => i >= r.run!.first && i < r.run!.first + r.run!.count)?.at.el.id;
  const shared = sharedPins(item);
  const out = new Set<string>();
  for (let i = mine.first; i < mine.first + mine.count; i++) {
    for (const t of points[i]!.pins) {
      if (!shared.has(t)) {
        out.add(t);
        continue;
      }
      const home = points.findIndex((q, j) => q.pins.includes(t) && viewOfChannel(j) !== undefined);
      if (viewOfChannel(home) === view.id) out.add(t);
    }
  }
  const inPoints = new Set(points.flatMap((q) => q.pins));
  if (runs[0]?.at.el.id === view.id) for (const t of item.terminals) if (!inPoints.has(t)) out.add(t);
  return item.terminals.filter((t) => out.has(t));
}

/** A run from terminals named (a script, or a file's `show`), for a module (v0.8 E94): from the first channel named to the last. */
export function runFromTerminals(item: PlantItem, names: readonly string[]): Run | null {
  const points = item.points ?? [];
  const hit = points.map((q, i) => (channelShown(item, q, new Set(names)) ? i : -1)).filter((i) => i >= 0);
  if (!hit.length) return null;
  return { first: hit[0]!, count: hit[hit.length - 1]! - hit[0]! + 1 };
}

/** Channels by their names as runs, *IO1–IO6* or *IO1, IO2* (v0.8 E94): a range for three or more in a row, as elsewhere. */
export function channelRuns(item: PlantItem, indices: readonly number[]): string {
  const points = item.points ?? [];
  return runs(indices.map((i) => [i, points[i]?.name ?? String(i + 1)] as const));
}

/** The channels of a module no view draws, by index (v0.8 E94): what To draw lists. */
export function undrawnChannels(project: Project, item: PlantItem): number[] {
  const n = (item.points ?? []).length;
  const taken = new Set<number>();
  for (const { run } of moduleRuns(project, item)) if (run) for (let i = run.first; i < run.first + run.count; i++) taken.add(i);
  return [...Array(n).keys()].filter((i) => !taken.has(i));
}

/** Names in list order, a run of three or more that follow one another in the list written as a range (`IO1–IO8`), the rest with commas. */
export function runs(list: readonly (readonly [number, string])[]): string {
  const out: string[] = [];
  let i = 0;
  while (i < list.length) {
    let j = i;
    while (j + 1 < list.length && list[j + 1]![0] === list[j]![0] + 1) j++;
    if (j - i >= 2) out.push(`${list[i]![1]}–${list[j]![1]}`);
    else for (let k = i; k <= j; k++) out.push(list[k]![1]);
    i = j + 1;
  }
  return out.join(", ");
}

export function viewsOf(project: Project, plantId: string): ViewAt[] {
  const out: ViewAt[] = [];
  for (const page of project.pages) {
    for (const el of page.elements) {
      if (el.symbol === "plant-view" && el.params.plant === plantId) out.push({ el, page, address: `${page.number}-${columnOf(el.pos[0])}` });
    }
  }
  return out.sort(
    (a, b) =>
      a.page.number - b.page.number ||
      columnOf(a.el.pos[0]) - columnOf(b.el.pos[0]) ||
      a.el.pos[1] - b.el.pos[1] ||
      a.el.pos[0] - b.el.pos[0] ||
      a.el.id.localeCompare(b.el.id),
  );
}

/** The places of the other views of a view's plant item or module, in drawing order (v0.6 E28). */
export function otherViewPlaces(project: Project, el: Element): string[] {
  const id = typeof el.params.plant === "string" ? el.params.plant : "";
  if (el.symbol !== "plant-view" || !id) return [];
  return [...new Set(viewsOf(project, id).filter((v) => v.el.id !== el.id).map((v) => v.address))];
}

const shownPins = (el: Element) => String(el.params.show ?? "").split(",").filter(Boolean);

/** The terminals a view draws that are no longer on its plant or module (v0.9 E232), crossed out. */
export const goneOn = (el: Element): string[] => (el.symbol === "plant-view" ? shownPins(el).filter(isGone) : []);
/** The wires still on them. */
export const wiresOnGone = (page: Page, el: Element): Segment[] => {
  const gone = new Set(goneOn(el));
  return gone.size ? page.segments.filter((s) => [s.from, s.to].some(([id, t]) => id === el.id && gone.has(t))) : [];
};
/** *13 isn't on A16-7 any more* (v0.9 E232): what hovering on one says, and why no new wire lands there. */
export function goneText(project: Project, el: Element, key: string): string {
  const item = project.plant.find((p) => p.id === el.params.plant);
  // Its id where it has no number (a port): the row the view keeps of it.
  const row = (JSON.parse(String(el.params.ppins || "[]")) as string[][]).find((r) => r[0] === key);
  return `${terminalNumber(key) || row?.[2] || "This"} isn't on ${item ? plantLabel(item) : "it"} any more`;
}

/**
 * Where a plant's terminal is wired on a sheet (v0.9 E471): the first of its plant's views that draws it with a wire on
 * it. Every terminal of a drawn plant is on one of its views from the moment it's added, so a wire is what holds it.
 */
export function pinWiredAt(project: Project, plantId: string, key: string): ViewAt | undefined {
  return viewsOf(project, plantId).find((v) => shownPins(v.el).includes(key) && v.page.segments.some((s) => [s.from, s.to].some(([id, t]) => id === v.el.id && t === key)));
}
/** What a wired terminal's greyed × says (ruled 17:02, on mock-up 14: where it's drawn). */
export const pinWiredText = (at: ViewAt) => `Drawn on sheet ${at.page.number}, wired: take its wires off the sheet first`;

/** Where a point is drawn: the first view that shows its first pin (else any of its pins). */
export function pointView(project: Project, item: PlantItem, point: IoPoint, views = viewsOf(project, item.id)): ViewAt | undefined {
  const first = point.pins[0];
  return views.find((v) => first && shownPins(v.el).includes(first)) ?? views.find((v) => point.pins.some((t) => shownPins(v.el).includes(t)));
}

/**
 * A point as people say it. A module's: `A3-23:DI2`, adding where it's drawn
 * when that isn't the module's first view, `A3-23:DO5 (4-10)`, so a
 * reference always lands where the point is (controller.md §4). Plant's:
 * `SF-01 Running`.
 */
export function pointLabel(project: Project, item: PlantItem, point: IoPoint, views?: ViewAt[]): string {
  const tag = plantLabel(item);
  if (!item.module) return `${tag} ${point.name}`;
  const vs = views ?? viewsOf(project, item.id);
  const at = pointView(project, item, point, vs);
  const away = at && vs[0] && at.el.id !== vs[0].el.id ? ` (${at.address})` : "";
  return `${tag}:${point.name}${away}`;
}

/** "DO5–8" (or "DO5–IO2"): the first and last points a view shows. */
function pointsRange(item: PlantItem, el: Element): string {
  const show = new Set(shownPins(el));
  const names = (item.points ?? []).filter((p) => channelShown(item, p, show)).map((p) => p.name);
  if (!names.length) return "";
  const a = names[0]!;
  const b = names[names.length - 1]!;
  if (a === b) return a;
  const ma = /^(.*?)(\d+)$/.exec(a);
  const mb = /^(.*?)(\d+)$/.exec(b);
  return ma && mb && ma[1] === mb[1] ? `${a}–${mb[2]}` : `${a}–${b}`;
}

/** A module's number on the rail, as circled on the controller map (v0.4.x T16): `Module 3`, or "" off any rail. */
export function moduleOnRail(project: Project, item: PlantItem): string {
  const ctrlOf = controllerOfModule(project, item);
  const slot = ctrlOf ? ctrlOf.slots.findIndex((s) => s.module === item.id) : -1;
  return ctrlOf && slot >= 0 ? `Module ${slotAddress(project, ctrlOf, slot)}` : "";
}

/**
 * A module view's title row (controller.md §5): its tag, its number on the
 * rail (the controller map's circled number, v0.4.x T16), type, maker and
 * model, and the controller it's part of, `A3-23 · Module 3 · DI-8 · part
 * of A2-5, AHU-1 outstation`. A continuation says where it carries on from:
 * `A3-23 · DO-8 · DO5–8, continued from 3-23`.
 */
export function moduleTitle(project: Project, el: Element): string {
  const item = project.plant.find((p) => p.id === el.params.plant);
  if (!isModule(item)) return "";
  const tag = item.tag || `${item.prefix || "A"}?`;
  // Split across views: where its other views are, after its tag (v0.6 E28).
  const places = otherViewPlaces(project, el);
  const parts = [places.length ? `${tag} (${places.join(", ")})` : tag];
  const at = moduleOnRail(project, item);
  if (at) parts.push(at);
  parts.push(moduleTypeName(item.module));
  const first = viewsOf(project, item.id)[0];
  if (first && first.el.id !== el.id) {
    // A continuation: the points it shows.
    const range = pointsRange(item, el);
    if (range) parts.push(range);
  } else {
    const ctrl = controllerOfModule(project, item);
    if (ctrl) {
      const head = controllerHead(project, ctrl);
      if (head && head.id !== item.id) parts.push(`part of ${[controllerTag(project, ctrl), ctrl.description].filter(Boolean).join(", ")}`);
      else if (ctrl.description) parts.push(ctrl.description);
    }
  }
  // Its maker and model, or *Generic*, at the end (v0.8 E139).
  const who = makerModel(project, item);
  if (who) parts.push(who);
  return parts.join(" · ");
}

/** A plant item's or module's device (v0.5 A70). */
const deviceOf = (project: Project, item: PlantItem) => (item.device ? project.devices?.find((d) => d.id === item.device) : undefined);

/**
 * A plant's or module's maker and model, from its device (v0.5 A38): "Maker A UIO-16X". *Generic* where it has no
 * device, or its device has no maker and no model (v0.8 E247, in place of E139's tick): it's the device's to say.
 */
export function makerModel(project: Project, item: PlantItem): string {
  const d = deviceOf(project, item);
  const said = d ? [d.maker, d.part].filter(Boolean).join(" ") : "";
  return said || "Generic";
}

/** Controllers with their modules, in the order they're listed. */
export function controllersInOrder(project: Project): { ctrl: Controller; modules: (PlantItem & { module: ModuleInfo })[] }[] {
  return (project.controllers ?? []).map((ctrl) => ({ ctrl, modules: modulesOf(project, ctrl) }));
}

/** A controller map's boxes (controller.md §5): its rail, the first controller's when none is named. */
export function controllerMapEntries(project: Project, ctrlId: string): import("./symbols").MapEntry[] {
  const ctrl = controllerById(project, ctrlId) ?? project.controllers?.[0];
  if (!ctrl) return [];
  return ctrl.slots.map((s, i) => {
    const address = slotAddress(project, ctrl, i);
    const it = s.module ? project.plant.find((p) => p.id === s.module) : undefined;
    if (!isModule(it)) return { tag: "", address, maker: "", model: "", type: "", where: "", spare: true };
    return {
      tag: it.tag || `${it.prefix || "A"}?`,
      address,
      maker: deviceOf(project, it)?.maker ?? "",
      model: deviceOf(project, it)?.part ?? "",
      type: moduleTypeName(it.module),
      where: viewsOf(project, it.id).map((v) => v.address).join(", "),
    };
  });
}

// ---------------------------------------------------------------------------
// A plant's sections (v0.8 E112): its power, from the panel, a section of its own

/** A plant's sections: its Power (the points ticked under *From the panel*) and its Controls (the rest). */
export type PlantSection = "power" | "controls";
/** The forms a Power section is ticked from: *Power input*, *Power output*, *Through*. */
const POWER_FORMS: readonly PointForm[] = ["supply-in", "supply-out", "supply-io", "through"];

/** The points a plant's Power section can be ticked from. */
export const powerPointsOf = (item: PlantItem): IoPoint[] => (item.points ?? []).filter((p) => POWER_FORMS.includes(p.form));

/** Its ticks kept to points it has of those forms; ticks without *From the panel* go. True if anything changed. */
export function tidyPower(item: PlantItem): boolean {
  const before = JSON.stringify([item.power, item.powerPoints]);
  if (item.power !== "panel") delete item.powerPoints;
  else {
    const ok = new Set(powerPointsOf(item).map((p) => p.name));
    const kept = (item.powerPoints ?? []).filter((n) => ok.has(n));
    if (kept.length) item.powerPoints = [...new Set(kept)];
    else delete item.powerPoints;
  }
  return JSON.stringify([item.power, item.powerPoints]) !== before;
}

/** The terminals of its Power section, or null where it has none (not from the panel, or nothing ticked). */
export function powerTerminals(item: PlantItem): Set<string> | null {
  if (item.module || item.power !== "panel" || !item.powerPoints?.length) return null;
  const names = new Set(item.powerPoints);
  const out = new Set<string>();
  for (const p of item.points ?? []) if (names.has(p.name) && POWER_FORMS.includes(p.form)) for (const t of p.pins) out.add(t);
  return out.size ? out : null;
}

/** A section's terminals, in the plant's order: Power's ticked points' pins, Controls' the rest. */
export function sectionTerminals(item: PlantItem, sections: readonly PlantSection[]): string[] {
  const power = powerTerminals(item);
  if (!power) return sections.length ? [...item.terminals] : [];
  return item.terminals.filter((t) => (power.has(t) ? sections.includes("power") : sections.includes("controls")));
}

/** What a view of plant asks to show (its *Shows*): both sections, or one. Without a Power section, the whole plant. */
function viewWants(item: PlantItem, el: Element): PlantSection[] {
  if (!powerTerminals(item)) return ["power", "controls"];
  const s = String(el.params.shows ?? "");
  return s === "power" ? ["power"] : s === "controls" ? ["controls"] : ["power", "controls"];
}

/**
 * What each view of a plant draws (v0.8 E112): each section once, on the first view (in drawing order) that asks
 * for it; a later view asking for a section already drawn doesn't draw it. Without a Power section the plant is
 * one, drawn on its first view (E88).
 */
export function viewSections(project: Project, item: PlantItem): Map<string, PlantSection[]> {
  const out = new Map<string, PlantSection[]>();
  const claimed = new Set<PlantSection>();
  for (const v of viewsOf(project, item.id)) {
    const mine = viewWants(item, v.el).filter((s) => !claimed.has(s));
    // Without a Power section the plant is drawn whole, or not at all.
    const got = !powerTerminals(item) && mine.length < 2 ? [] : mine;
    for (const s of got) claimed.add(s);
    out.set(v.el.id, got);
  }
  return out;
}

/** Where each section is drawn, leaving out one view (the one being changed). */
export function sectionsDrawn(project: Project, item: PlantItem, except?: string): Map<PlantSection, ViewAt> {
  const out = new Map<PlantSection, ViewAt>();
  const drawn = viewSections(project, item);
  for (const v of viewsOf(project, item.id)) {
    if (v.el.id === except) continue;
    for (const s of drawn.get(v.el.id) ?? []) if (!out.has(s)) out.set(s, v);
  }
  return out;
}

/** The sections no view draws yet (both, for a plant with no Power section, count as one); one with no terminals isn't there. */
export function freeSections(project: Project, item: PlantItem): PlantSection[] {
  const drawn = sectionsDrawn(project, item);
  const split = !!powerTerminals(item);
  return (["power", "controls"] as PlantSection[]).filter((s) => !drawn.has(s) && (!split || sectionTerminals(item, [s]).length > 0));
}

/** A section as it's said. */
export const SECTION_NAMES: Record<PlantSection, string> = { power: "Power", controls: "Controls" };
/** The section a plant still has to draw (v0.9 E221), the other on a sheet: undefined where both are drawn, or neither. */
export function sectionLeft(project: Project, item: PlantItem): PlantSection | undefined {
  const free = item.module ? [] : freeSections(project, item);
  return free.length === 1 && viewsOf(project, item.id).length ? free[0] : undefined;
}

/**
 * A plant view that shows one of its plant's two sections (v0.8 E120): which the other is, and the view it's on, if
 * any. The view says so beside a break (*CONTROLS ON 5-3*, or *CONTROLS NOT DRAWN*), and Properties has a line for
 * it with *Go to*. Null for a view showing both, a module's, or a plant with no Power section.
 */
export function otherSection(project: Project, el: Element): { other: PlantSection; at?: ViewAt } | null {
  if (el.symbol !== "plant-view" || el.params.pmod) return null;
  const item = project.plant.find((x) => x.id === el.params.plant);
  if (!item || item.module || !powerTerminals(item)) return null;
  const mine = viewSections(project, item).get(el.id) ?? [];
  if (mine.length !== 1) return null;
  const other: PlantSection = mine[0] === "power" ? "controls" : "power";
  // A section with no terminals isn't there (v0.8 E159): power only, or controls only, the view is whole.
  if (!sectionTerminals(item, [other]).length) return null;
  const at = sectionsDrawn(project, item, el.id).get(other);
  return at ? { other, at } : { other };
}

/** A view's place as *To draw*'s page gives it (v0.9 E418): its sheet and its column. */
export interface DrawnAt {
  sheet: number;
  column: number;
}
const placeOf = (v: ViewAt): DrawnAt => ({ sheet: v.page.number, column: columnOf(v.el.pos[0]) });

/** A module's channels each with where a view of it draws that channel (v0.9 E418): none, not drawn yet. */
export function channelsDrawn(project: Project, item: PlantItem): { channel: IoPoint; at?: DrawnAt }[] {
  const runs = moduleRuns(project, item);
  return (item.points ?? []).map((channel, i) => {
    const r = runs.find((x) => x.run && i >= x.run.first && i < x.run.first + x.run.count);
    return r ? { channel, at: placeOf(r.at) } : { channel };
  });
}

/** Where a plant's point is drawn (v0.9 E418): the view of its section, and its channel on its module's view. */
export interface PointDrawn {
  point: IoPoint;
  /** Its section where the plant has two (v0.8 E112): Power for a ticked supply point's, Controls for the rest. */
  section?: PlantSection;
  /** Where the view that draws it is; unset while it isn't, or while it has no terminals to draw. */
  at?: DrawnAt;
  /** Its channel where it's on one, and where its module's view draws that channel. */
  channel?: { module: PlantItem; name: string; at?: DrawnAt };
}

/**
 * Each of a plant's points with what draws it (v0.9 E418, *To draw*'s page): a point is drawn by the view of its
 * section, or by the plant's one view where it has no Power section, and its wires land on its channel, drawn by its
 * module's view. A point with no terminals is drawn by none.
 */
export function pointsDrawn(project: Project, item: PlantItem): PointDrawn[] {
  const power = powerTerminals(item);
  const drawn = sectionsDrawn(project, item);
  return (item.points ?? []).map((point) => {
    const section: PlantSection | undefined = power ? (point.pins.length && point.pins.every((t) => power.has(t)) ? "power" : "controls") : undefined;
    const view = point.pins.length ? drawn.get(section ?? "controls") : undefined;
    const out: PointDrawn = { point };
    if (section) out.section = section;
    if (view) out.at = placeOf(view);
    const ref = point.channel;
    const m = ref ? project.plant.find((x) => x.id === ref.module && x.module) : undefined;
    if (ref && m) {
      const i = (m.points ?? []).findIndex((c) => c.name === ref.point);
      const at = i >= 0 ? channelsDrawn(project, m)[i]?.at : undefined;
      out.channel = at ? { module: m, name: ref.point, at } : { module: m, name: ref.point };
    }
    return out;
  });
}

/** Why another view of plant or a module isn't placed (v0.8 E88, E112, v0.9 E227): where it's drawn. */
export function plantDrawnOnce(project: Project, item: PlantItem): string {
  if (item.module) return moduleDrawnWhere(project, item);
  const drawn = sectionsDrawn(project, item);
  const power = drawn.get("power");
  const controls = drawn.get("controls");
  if (powerTerminals(item) && power && controls && power.el.id !== controls.el.id)
    return `Plant is drawn once, a section at a time: ${plantLabel(item)}'s Power is on ${power.address} and its Controls on ${controls.address}`;
  return `Plant is drawn once: ${plantLabel(item)} is on ${(power ?? controls)?.address ?? "a sheet"}, with all its terminals`;
}
