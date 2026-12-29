/**
 * Design (design-v0.4 §2, §4, §6, §7): what a panel has, recorded before
 * it's drawn. Plant in systems, points with a signal and where they go,
 * module channels they're allocated to, interlocks and networks. Nothing
 * here decides anything for the engineer: allocation is by hand, and a
 * reference to something that's gone is let go, never guessed.
 */
import { channelRuns, inputsOf, isDigitalOut, moduleType, SECTION_NAMES, sectionLeft, tidyOutputRoles, undrawnChannels } from "./modules";
import { RESISTANCE_CURVES, POWER_VOLTAGES, VOLTAGE_FORMS, isPowerVoltage, powerVoltage, isDigitalVoltage, sortDigital, DIGITAL_GROUPS, DIGITAL_SIGNALS, DRIVEN_GROUPS, DRIVEN_SIGNALS, READ_GROUPS, READ_SIGNALS, SENSOR_KINDS, VOLT_FREE, clone, isOtherSignal, isOutputType, signalFamily, type OutputType, type SignalGroup, type SensorKind, markLetters, newId, type ChannelRef, type Condition, type DesignTemplate, type Interlock, type IoPoint, type PlantItem, type PlantMark, type PointForm, type Project, type SuggestAnswers, plantLabel } from "./model";
import { OpError, deletePlant, getPlant, renamePointRefs, syncPlantViews } from "./ops";
import { MAX_CONDITIONS, newInterlock, syncInterlocks } from "./interlocks";
import { things, tidyRoles } from "./points";
import { PASSIVE_SIGNALS, type ChannelCaps } from "./devices";
import { tagForm } from "./tagform";
import { sortPlant } from "./plantsort";
import { followTag, patternOf } from "./descfromtag";
import { tidyPowerRoles } from "./voltage";

/** What the controller needs for a point (design-v0.4 §2, Type): shown, never stored. */
export type IoType = "DI" | "DO" | "AI" | "AO";

/**
 * Worked out from the form, which is from the plant's side: a plant contact
 * needs a DI; a plant input needs a DO; a plant analogue out needs an AI;
 * a plant analogue in needs an AO. Supplies and comms need no channel.
 */
export function pointType(form: PointForm): IoType | undefined {
  switch (form) {
    case "contact":
    case "powered-out":
      return "DI";
    case "dry-in":
    case "powered-in":
      return "DO";
    case "analogue-out":
      return "AI";
    case "analogue-in":
      return "AO";
    default:
      return undefined;
  }
}

/** Where a point goes; unset is straight to a channel. */
export const goesTo = (p: IoPoint): "channel" | "relay" | "panel" => p.goesTo ?? "channel";

/** A point that needs a controller channel: it has a type and doesn't stay in the panel. */
export const needsChannel = (p: IoPoint): boolean => !!pointType(p.form) && goesTo(p) !== "panel";

/** A point named as a supply (v0.9 E299): *24V*, *24V out*, *0V*, *+V*, *V-*, *230 V AC*. */
export const supplyNamed = (name: string): boolean => /(^|[^A-Za-z0-9])([+-]?\d+(?:\.\d+)?\s?V(?:AC|DC)?|[+-]V|V[+-])(?![A-Za-z0-9])/i.test(name);

/**
 * What a module's channel is, from the controller's side: a module input
 * (a DI channel) takes a plant contact, and so on. A universal input takes
 * a DI or an AI, a universal IO any of the four (v0.6 E24); a UIO module's
 * channels are all universal IO. A power supply and an adapter have none,
 * whatever their points' forms (v0.5 A68); a host can (E24). A power or
 * comms point is never a channel.
 */
export function channelTypes(module: PlantItem, channel: IoPoint): IoType[] {
  if (!module.module || !moduleType(module.module.type).io) return [];
  // A point named as a supply (*24V out*, *0V*, *+V*) isn't a channel, whatever its form, until its form is set by hand
  // (v0.9 E299): *Generate* gave one a channel's form, and *Suggest* put sensors on it.
  if (supplyNamed(channel.name) && !channel.formByHand) return [];
  const own = ((): IoType[] => {
    switch (channel.form) {
      case "dry-in":
      case "powered-in":
        return ["DI"];
      case "contact":
      case "powered-out":
        return ["DO"];
      case "analogue-in":
        return ["AI"];
      case "analogue-out":
        return ["AO"];
      default:
        return [];
    }
  })();
  if (!own.length) return [];
  if (module.module.type === "uio" || channel.universal === "io") return ["DI", "DO", "AI", "AO"];
  if (channel.universal === "in") return ["DI", "AI"];
  return own;
}

/**
 * The signals a point can have (v0.6 E41), by its form: a volt-free contact
 * or dry input, Volt-free; a digital one, its voltage; an analogue one, the
 * list for its side, what the controller reads (a plant's analogue output)
 * or drives (a plant's analogue input). A controller's channel has the list
 * for each type it takes. Power and comms points have none.
 */
export function signalsFor(item: PlantItem, p: IoPoint): string[] {
  if (item.module) {
    const out = channelTypes(item, p).flatMap((t) => (t === "AI" ? READ_SIGNALS : t === "AO" ? DRIVEN_SIGNALS : [VOLT_FREE, ...DIGITAL_SIGNALS]));
    return [...new Set(out)];
  }
  switch (p.form) {
    case "contact":
    case "dry-in":
      return [VOLT_FREE];
    case "powered-in":
    case "powered-out":
      return DIGITAL_SIGNALS;
    case "analogue-out":
      return READ_SIGNALS;
    case "analogue-in":
      return DRIVEN_SIGNALS;
    // A power point's voltage (v0.9 E611, ruled 14:32 and 14:40): a fixed list, never the project's own supplies.
    case "supply-in":
    case "supply-out":
    case "supply-io":
      return POWER_VOLTAGES;
    default:
      return [];
  }
}

/**
 * A universal channel's capabilities (v0.8 E340), from its module's device: its own where the device sets it apart,
 * else all its universal channels'. None where nothing is set, there's no device, or the channel isn't universal:
 * it then takes everything.
 */
export function channelCaps(project: Project, module: PlantItem, channel: IoPoint): ChannelCaps | undefined {
  if (channelTypes(module, channel).length < 2 || !module.device) return undefined;
  const set = (project.devices ?? []).find((d) => d.id === module.device)?.channelCaps;
  return set ? (set.by?.[channel.name] ?? set.all) : undefined;
}

/** The types a channel takes with its device's capabilities applied (v0.8 E340): a type with nothing ticked is gone. */
export function takenTypes(project: Project, module: PlantItem, channel: IoPoint): IoType[] {
  const types = channelTypes(module, channel);
  const c = channelCaps(project, module, channel);
  if (!c) return types;
  return types.filter((t) => (t === "DI" ? c.di : t === "DO" ? c.do : t === "AI" ? c.ai.length > 0 : c.ao.length > 0));
}

const TYPE_WORDS: Record<IoType, string> = { DI: "digital inputs", DO: "digital outputs", AI: "analogue inputs", AO: "analogue outputs" };
const isPassive = (s: string) => PASSIVE_SIGNALS.includes(s);
/** What an *Other* is judged as (v0.9 E61), as said after a channel's name. */
const FAMILY_WORDS: Record<string, string> = { voltage: "a voltage", current: "a current", passive: "a passive sensor", pulse: "a pulse" };
/** Whether a channel's list takes a signal (v0.9 E61): a named one as ticked, an *Other* where any of its family is. */
const listTakes = (list: string[], s: string) => (isOtherSignal(s) ? list.some((x) => signalFamily(x) === signalFamily(s)) : list.includes(s));

/**
 * Why a channel won't take a point, by its device's capabilities (v0.8 E340, E341), as said after the channel's name:
 * *doesn't take 4–20 mA*, *doesn't excite a passive sensor*, *reads only passive sensors*; `kind` where it's the
 * sensor's kind (E341) that doesn't suit it. Nothing where it takes it, or nothing is set.
 */
export function channelRefuses(project: Project, module: PlantItem, channel: IoPoint, point: IoPoint): { says: string; kind?: boolean } | undefined {
  const t = pointType(point.form);
  const c = channelCaps(project, module, channel);
  if (!t || !c) return undefined;
  if (!takenTypes(project, module, channel).includes(t)) return { says: `doesn't take ${TYPE_WORDS[t]}` };
  if (t === "AI") {
    if (point.sensor === "passive" && !c.ai.some(isPassive)) return { says: "doesn't excite a passive sensor", kind: true };
    if (point.sensor && point.sensor !== "passive" && !c.ai.some((s) => !isPassive(s))) return { says: "reads only passive sensors", kind: true };
    if (point.signal && !listTakes(c.ai, point.signal)) return { says: isOtherSignal(point.signal) ? `doesn't read ${FAMILY_WORDS[signalFamily(point.signal) ?? ""] ?? point.signal}` : `doesn't take ${point.signal}` };
  }
  if (t === "AO" && point.signal && !listTakes(c.ao, point.signal)) return { says: isOtherSignal(point.signal) ? `doesn't drive ${FAMILY_WORDS[signalFamily(point.signal) ?? ""] ?? point.signal}` : `doesn't take ${point.signal}` };
  return undefined;
}

/**
 * A sensor's kinds as offered for a plant's analogue output (v0.9 E61, turning round v0.8 E341's *never forced*): only
 * those its signal can be. A voltage (0–10 V, 2–10 V, 0–5 V, an *Other*) *Active voltage* only; 4–20 mA, or an *Other*
 * current, *Loop-powered* or *Active current*; 0–20 mA *Active current* only; a resistance or a potentiometer *Passive*
 * only. With no signal, all four.
 */
export function sensorKindsFor(signal: string | undefined): { value: SensorKind; label: string; hint: string }[] {
  const f = signal ? signalFamily(signal) : undefined;
  const ok: SensorKind[] | undefined =
    f === "passive" ? ["passive"] : f === "voltage" ? ["active-v"] : signal === "0–20 mA" ? ["active-i"] : f === "current" ? ["loop", "active-i"] : undefined;
  return ok ? ok.map((v) => SENSOR_KINDS.find((k) => k.value === v)!) : [...SENSOR_KINDS];
}

/** A list's signals in its groups (v0.9 E61), for a list grouped by family: those in `offered`, each group's *Other* last. */
export function signalGroups(offered: string[]): SignalGroup[] {
  const groups = [...DIGITAL_GROUPS, ...READ_GROUPS, ...DRIVEN_GROUPS];
  const out: SignalGroup[] = [];
  const seen = new Set<string>();
  if (offered.includes(VOLT_FREE)) out.push({ label: "Volt-free", list: [VOLT_FREE] });
  for (const g of groups) {
    // A digital voltage off the list (v0.9 E133) goes with its AC or DC.
    const typed = g.label === "DC" || g.label === "AC" ? offered.filter((s) => isDigitalVoltage(s) && s.endsWith(g.label)) : [];
    const list = [...new Set([...sortDigital([...typed, ...g.list.filter((s) => offered.includes(s))]), ...g.list.filter((s) => offered.includes(s))])].filter((s) => !seen.has(`${g.label}|${s}`));
    if (!list.length) continue;
    const same = out.find((x) => x.label === g.label);
    for (const s of list) seen.add(`${g.label}|${s}`);
    if (same) same.list = [...new Set([...same.list, ...list])];
    else out.push({ label: g.label, list });
  }
  for (const g of out) g.list = [...g.list.filter((s) => !isOtherSignal(s)), ...g.list.filter(isOtherSignal)];
  return out;
}

/**
 * The signals a point is offered (v0.9 E61): its form's (`signalsFor`), and a plant's digital voltage point on a
 * controller's digital input only the voltages its channel reads, where its module's device (or the module) says.
 */
export function signalsOffered(project: Project, item: PlantItem, p: IoPoint): string[] {
  const all = signalsFor(item, p);
  if (item.module || p.form !== "powered-out" || !p.channel) return all;
  const m = project.plant.find((x) => x.id === p.channel!.module);
  const reads = m ? inputsOf(project, m).reads : undefined;
  // Any voltage it reads (v0.9 E133), one of the list's or not.
  return reads?.length ? reads : all;
}

/** A named resistance curve (v0.9 E313): an RTD's or a thermistor's, a temperature sensor's (v0.9 E627). */
export const isNamedCurve = (s: string | undefined): boolean => !!s && RESISTANCE_CURVES.some((g) => g.list.includes(s));

/** Whether a point can be given a signal: one of its form's, or on a digital one any voltage with AC or DC (v0.9 E133). */
export const signalFits = (item: PlantItem, p: IoPoint, s: string): boolean => {
  const all = signalsFor(item, p);
  // A power point's *Other*, typed as a device's *Takes* is (v0.9 E611).
  return all.includes(s) || (isDigitalVoltage(s) && all.includes(DIGITAL_SIGNALS[0]!)) || (isPowerVoltage(s) && all.includes(POWER_VOLTAGES[0]!));
};

/**
 * A module device's universal channels by name (v0.8 E340), for its *Universal channels* to set one apart: those of
 * the modules in the project that are this device, else its model's own (a UIO's channels, or those marked
 * universal). Empty where it has none: a device that isn't a module, or one with no universal channel.
 */
export function universalChannels(project: Project | null, dev: { id?: string; module?: { type: string; points?: IoPoint[] } }): string[] {
  const names: string[] = [];
  for (const m of project?.plant ?? []) {
    if (!m.module || !dev.id || m.device !== dev.id) continue;
    for (const ch of m.points ?? []) if (channelTypes(m, ch).length > 1 && !names.includes(ch.name)) names.push(ch.name);
  }
  if (names.length) return names;
  const t = dev.module;
  return (t?.points ?? []).filter((q) => t!.type === "uio" || q.universal).map((q) => q.name);
}

/** A channel as named in a reason (v0.8 E340): its module's tag and its own name, as Check names a channel, *A5-20:IO3*. */
const channelName = (module: PlantItem, channel: IoPoint): string => `${plantLabel(module)}:${channel.name}`;

/** A channel's kind, as its badge says: its one type, UI (a universal input) or UIO (v0.6 E24). */
export function channelKind(module: PlantItem, channel: IoPoint): IoType | "UI" | "UIO" | undefined {
  const t = channelTypes(module, channel);
  return t.length === 4 ? "UIO" : t.length === 2 ? "UI" : t[0];
}

/**
 * Every module channel in the project: module plant items' points that can take a point, with the types they take
 * once their device's capabilities are applied (v0.8 E340), and `n`, how many they'd take with none (1 its own type,
 * 2 a universal input, 4 a universal IO), what Suggest orders them by.
 */
export function channelsOf(project: Project): { module: PlantItem; channel: IoPoint; types: IoType[]; n: number }[] {
  const out: { module: PlantItem; channel: IoPoint; types: IoType[]; n: number }[] = [];
  for (const m of project.plant) {
    if (!m.module) continue;
    for (const ch of m.points ?? []) {
      const n = channelTypes(m, ch).length;
      const types = takenTypes(project, m, ch);
      if (types.length) out.push({ module: m, channel: ch, types, n });
    }
  }
  return out;
}

/** The point allocated to a channel, if any. */
export function pointOnChannel(project: Project, ref: ChannelRef): { plant: PlantItem; point: IoPoint } | undefined {
  for (const plant of project.plant) {
    if (plant.module) continue;
    for (const point of plant.points ?? []) {
      if (point.channel?.module === ref.module && point.channel.point === ref.point) return { plant, point };
    }
  }
  return undefined;
}

export interface Counts {
  DI: number;
  DO: number;
  AI: number;
  AO: number;
  /** Universal inputs (v0.6 E24), counted apart: they make up a shortfall of DI or AI. */
  UI: number;
  /** Universal channels, counted apart: they make up a shortfall of any type. */
  UIO: number;
}

const zero = (): Counts => ({ DI: 0, DO: 0, AI: 0, AO: 0, UI: 0, UIO: 0 });

/**
 * The Needs line (design-v0.4 §2): points that go to a channel, by type;
 * the controller's channels; and what's spare. A shortfall shows as a
 * negative spare; universal inputs cover shortfalls of DI then AI, then
 * universal IO channels any in order DI, DO, AI, AO.
 */
export function needsLine(project: Project): { needs: Counts; have: Counts; spare: Counts } {
  const needs = zero();
  const have = zero();
  for (const it of project.plant) {
    if (it.module) continue;
    for (const p of it.points ?? []) {
      const t = pointType(p.form);
      if (t && goesTo(p) !== "panel") needs[t]++;
    }
  }
  for (const { module, channel } of channelsOf(project)) have[channelKind(module, channel)!]++;
  const spare = zero();
  for (const t of ["DI", "DO", "AI", "AO"] as const) spare[t] = have[t] - needs[t];
  // Universal inputs first, for what only they and UIO can cover; then UIO.
  const cover = (from: "UI" | "UIO", types: ("DI" | "DO" | "AI" | "AO")[]) => {
    let left = have[from];
    for (const t of types) {
      if (spare[t] < 0 && left > 0) {
        const take = Math.min(left, -spare[t]);
        left -= take;
        spare[t] += take;
      }
    }
    spare[from] = left;
  };
  cover("UI", ["DI", "AI"]);
  cover("UIO", ["DI", "DO", "AI", "AO"]);
  return { needs, have, spare };
}

/** *Spare IO wanted* (v0.9 E317): the panel's controller's, a percentage; none where it asks for none. */
export const spareWanted = (project: Project): number | undefined => project.controllers?.[0]?.spareWanted;

/**
 * Each kind of channel's spare as a share of what there is (v0.9 E317), %, for the kinds the controller has: the Needs
 * line's figure (*UIO 8 · 40 %*), and whether it's below the share wanted. A shortfall is none spare.
 */
export function spareShares(project: Project, n = needsLine(project)): { type: keyof Counts; spare: number; have: number; share: number; below: boolean }[] {
  const wanted = spareWanted(project);
  const out: { type: keyof Counts; spare: number; have: number; share: number; below: boolean }[] = [];
  for (const t of ["DI", "DO", "AI", "AO", "UI", "UIO"] as const) {
    if (!n.have[t]) continue;
    const spare = Math.max(0, n.spare[t]);
    const share = (spare / n.have[t]) * 100;
    out.push({ type: t, spare, have: n.have[t], share: Math.round(share), below: wanted !== undefined && share < wanted });
  }
  return out;
}

/**
 * How near a kind's spare is to what's wanted (v0.9 E359): *near* once three quarters of what can be used before the
 * spare wanted is used, *past* once fewer are spare than wanted; "" with plenty, or nothing wanted.
 */
export function spareLevel(sh: { spare: number; have: number; below: boolean }, wanted: number | undefined): "" | "near" | "past" {
  if (wanted === undefined || !sh.have) return "";
  if (sh.below) return "past";
  return sh.have - sh.spare >= 0.75 * sh.have * (1 - wanted / 100) ? "near" : "";
}

/**
 * Put a point on a channel, or take it off (null). By hand only
 * (design-v0.4 §4): the channel must be a module's, able to serve the
 * point's type, and not already taken; a panel-only point takes none.
 */
export function allocate(project: Project, plantId: string, pointName: string, channel: ChannelRef | null): void {
  const plant = getPlant(project, plantId);
  if (plant.module) throw new OpError("A module's points are its channels");
  const point = plant.points?.find((p) => p.name === pointName);
  if (!point) throw new OpError(`No point "${pointName}" on that plant`);
  delete point.confirmed;
  delete point.channelWas;
  if (!channel) {
    delete point.channel;
    syncPlantViews(project);
    return;
  }
  const type = pointType(point.form);
  if (!type) throw new OpError(`${point.name} needs no controller channel`);
  if (goesTo(point) === "panel") throw new OpError(`${point.name} is panel only: it doesn't reach the controller`);
  const m = project.plant.find((p) => p.id === channel.module);
  if (!m?.module) throw new OpError("That isn't a controller module");
  const ch = m.points?.find((q) => q.name === channel.point);
  if (!ch) throw new OpError(`No channel "${channel.point}" on that module`);
  if (!channelTypes(m, ch).includes(type)) throw new OpError(`${ch.name} can't take ${point.name}: it needs a ${type}`);
  // Its device's capabilities (v0.8 E340, E341).
  const no = channelRefuses(project, m, ch, point);
  if (no) throw new OpError(`${channelName(m, ch)} ${no.says}`);
  const taken = pointOnChannel(project, channel);
  if (taken && !(taken.plant === plant && taken.point === point)) throw new OpError(`${ch.name} already has ${taken.point.name} on it`);
  point.channel = { module: m.id, point: ch.name };
  syncPlantViews(project);
}

/**
 * Design's references kept true: systems named by plant are listed; a
 * network, channel or interlock naming something that's gone is let go;
 * expectations generated by interlocks follow them. Run on opening a file
 * and after edits that can orphan them.
 */
export function tidyDesign(project: Project): void {
  const systems = project.systems ?? [];
  for (const it of project.plant) if (it.system && !systems.includes(it.system)) systems.push(it.system);
  if (systems.length) project.systems = systems;
  else delete project.systems;
  if (project.networks && !project.networks.length) delete project.networks;
  const nets = new Set((project.networks ?? []).map((n) => n.id));
  const byId = new Map(project.plant.map((p) => [p.id, p]));
  const interlocks = new Set<string>();
  const taken = new Set<string>();
  // A channel its module lost and has again takes back the point it had (v0.9 E232), if nothing else is on it.
  for (const it of project.plant)
    for (const pt of it.points ?? []) {
      const was = pt.channelWas;
      const m = was && byId.get(was.module);
      if (was && (pt.channel || !m?.module)) delete pt.channelWas;
      else if (was && m!.points?.some((q) => q.name === was.point) && !pointOnChannel(project, was)) {
        pt.channel = was;
        delete pt.channelWas;
      }
    }
  for (const it of project.plant) {
    if (it.network && !nets.has(it.network)) delete it.network;
    for (const pt of it.points ?? []) {
      if (!pt.channel) continue;
      const m = byId.get(pt.channel.module);
      const key = `${pt.channel.module}\u0000${pt.channel.point}`;
      // A module's own points are its channels; a panel-only point has none; one point to a channel.
      if (it.module || pt.goesTo === "panel" || !m?.module || !m.points?.some((q) => q.name === pt.channel!.point) || taken.has(key)) {
        if (!it.module && pt.goesTo !== "panel" && m?.module && !taken.has(key)) pt.channelWas = pt.channel;
        else delete pt.confirmed;
        delete pt.channel;
      } else taken.add(key);
    }
    if (it.interlocks) {
      it.interlocks = it.interlocks.filter((x) => it.points?.some((q) => q.name === x.point));
      if (!it.interlocks.length) delete it.interlocks;
    }
    for (const x of it.interlocks ?? []) interlocks.add(x.id);
  }
  // Generated expectations follow their interlocks: made, rewritten, or gone with them (design-v0.4 §6).
  syncInterlocks(project);
}

/** A point renamed on a plant item: channels on it (a module) and its interlocks follow. */
export function renamePointDesign(project: Project, plantId: string, from: string, to: string): void {
  for (const it of project.plant) {
    for (const pt of it.points ?? []) if (pt.channel?.module === plantId && pt.channel.point === from) pt.channel.point = to;
    if (it.id === plantId) for (const x of it.interlocks ?? []) if (x.point === from) x.point = to;
  }
}

// ---------------------------------------------------------------------------
// The table (design-v0.4 §2, §3): systems, plant and points, made from parts.

/** Field plant, in table order: everything but controller modules. */
export const fieldPlant = (project: Project): PlantItem[] => project.plant.filter((p) => !p.module);

/** The table's groups: each system in order, then plant with none (the unnamed group), if any or if there are no systems. */
export function systemGroups(project: Project): { name: string; plant: PlantItem[]; panel?: true }[] {
  // Network equipment (v0.8 E324) isn't plant here: it's kept in the Network view.
  const all = fieldPlant(project).filter((p) => !p.equipment);
  // Panel devices (v0.4.x T3) first, under a fixed group of their own, whatever their system.
  const inPanel = all.filter((p) => p.inPanel);
  const field = all.filter((p) => !p.inPanel);
  const out: { name: string; plant: PlantItem[]; panel?: true }[] = (project.systems ?? []).map((name) => ({ name, plant: field.filter((p) => p.system === name) }));
  const none = field.filter((p) => !p.system || !(project.systems ?? []).includes(p.system));
  if (none.length || !out.length) out.push({ name: "", plant: none });
  if (inPanel.length) out.unshift({ name: "Panel", plant: inPanel, panel: true });
  return out;
}

/**
 * Design's list's groups (v0.9 E676, as drafted, ruled 28 Dec 2026, 20:53; turning round in part v0.8 E324): the
 * systems' as `systemGroups` has them, with network equipment under a group of its own, *Network equipment*, after
 * *Panel*, so it's found by the list's search and its page opens as any part's. Its set-up stays the Network view's.
 */
export function designGroups(project: Project): { name: string; plant: PlantItem[]; panel?: true; equipment?: true }[] {
  const out: { name: string; plant: PlantItem[]; panel?: true; equipment?: true }[] = systemGroups(project);
  const eq = fieldPlant(project).filter((p) => !!p.equipment);
  if (eq.length) out.splice(out[0]?.panel ? 1 : 0, 0, { name: "Network equipment", plant: eq, equipment: true });
  return out;
}

/** Add a system, named or the next free "System n"; returns its name. */
export function addSystem(project: Project, name = ""): string {
  const list = project.systems ?? [];
  let n = name.trim();
  if (n && list.includes(n)) throw new OpError(`There's already a system "${n}"`);
  if (!n) for (let i = list.length + 1; ; i++) if (!list.includes((n = `System ${i}`))) break;
  project.systems = [...list, n];
  return n;
}

/** Rename a system: its plant follows. */
export function renameSystem(project: Project, from: string, to: string): void {
  const n = to.trim();
  const list = project.systems ?? [];
  if (!list.includes(from)) throw new OpError(`No system "${from}"`);
  if (!n) throw new OpError("A system needs a name");
  if (n !== from && list.includes(n)) throw new OpError(`There's already a system "${n}"`);
  project.systems = list.map((s) => (s === from ? n : s));
  for (const it of project.plant) if (it.system === from) it.system = n;
}

/** Remove a system: its plant stays, in the unnamed group. */
export function deleteSystem(project: Project, name: string): void {
  project.systems = (project.systems ?? []).filter((s) => s !== name);
  for (const it of project.plant) if (it.system === name) delete it.system;
  tidyDesign(project);
}

/** A system's own plant (v0.9 E310), as the list shows it under its heading: not plant in the panel, not network equipment. */
export const systemPlant = (project: Project, name: string): PlantItem[] => fieldPlant(project).filter((p) => !p.equipment && !p.inPanel && p.system === name);

/**
 * What a system's *Delete its plant too* takes (v0.9 E310), said before it's done: its plant, how many views of them are
 * drawn and on which sheets. *14 plant, their points' channels freed, and 9 views of them drawn on sheets 3 and 4.*
 */
export function systemTakes(project: Project, name: string): { plant: number; views: number; sheets: number[]; said: string } {
  const plant = systemPlant(project, name);
  const ids = new Set(plant.map((p) => p.id));
  const sheets = new Set<number>();
  let views = 0;
  for (const pg of project.pages)
    for (const el of pg.elements)
      if (el.symbol === "plant-view" && ids.has(String(el.params.plant))) {
        views++;
        sheets.add(pg.number);
      }
  const list = [...sheets].sort((a, b) => a - b);
  const onSheets = list.length === 1 ? `sheet ${list[0]}` : `sheets ${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
  const viewsSaid = views ? `, and ${views} view${views === 1 ? "" : "s"} of them drawn on ${onSheets}` : ", none of them drawn";
  const channels = plant.some((p) => (p.points ?? []).some((q) => q.channel)) ? ", their points' channels freed" : "";
  return { plant: plant.length, views, sheets: list, said: `${plant.length} plant${channels}${viewsSaid}` };
}

/** A system deleted with its plant (v0.9 E310): each plant with its views and its points' channels, then the system. */
export function deleteSystemAndPlant(project: Project, name: string): void {
  for (const p of systemPlant(project, name)) deletePlant(project, p.id);
  deleteSystem(project, name);
}

/**
 * Plant moved into a system (v0.9 E315): by *Move to* with several picked, or dragged onto a system's header. Only its
 * system changes: a plant drawn on a sheet is untouched. "" is *No system*.
 */
export function movePlantToSystem(project: Project, ids: string[], system: string): void {
  if (system && !(project.systems ?? []).includes(system)) throw new OpError(`There's no system "${system}"`);
  for (const id of ids) setPlantDesign(project, id, { system });
}

/**
 * A plant's place in your order (v0.9 E315): dragged up or down, put just before another plant, or at the end of its
 * system with none. The list shows it so under *Your order* (E297); nothing else reads the order.
 */
export function placePlant(project: Project, id: string, before: string | null): void {
  const it = project.plant.find((p) => p.id === id);
  if (!it || id === before) return;
  const rest = project.plant.filter((p) => p.id !== id);
  let at = before ? rest.findIndex((p) => p.id === before) : -1;
  if (at < 0) {
    // At the end of its system: after the last plant in it, else where it was.
    const last = rest.map((p, i) => [p, i] as const).filter(([p]) => !p.module && p.system === it.system && !p.inPanel === !it.inPanel).pop();
    at = last ? last[1] + 1 : project.plant.indexOf(it);
  }
  rest.splice(at, 0, it);
  project.plant = rest;
}

/** A system dragged in the list (v0.9 E315, in place of *Move up* and *Move down*): put just before another, or last. */
export function placeSystem(project: Project, name: string, before: string | null): void {
  const list = project.systems ?? [];
  if (!list.includes(name) || name === before) return;
  const rest = list.filter((s) => s !== name);
  const at = before ? rest.indexOf(before) : -1;
  rest.splice(at < 0 ? rest.length : at, 0, name);
  project.systems = rest;
}

/** Move a system up (-1) or down (+1) in the table. */
export function moveSystem(project: Project, name: string, by: -1 | 1): void {
  const list = [...(project.systems ?? [])];
  const i = list.indexOf(name);
  const j = i + by;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j]!, list[i]!];
  project.systems = list;
}

export interface PlantDesign {
  system?: string;
  connects?: "hardwired" | "comms" | "both";
  protocol?: string;
  network?: string;
  /** In the panel (v0.4.x T3). */
  inPanel?: boolean;
  /** The picture inside its view (v0.4.x M1); empty clears it. */
  mark?: PlantMark | "";
  /** With *Other*: up to four letters (v0.5 A66). */
  markText?: string;
}

/** Set a plant item's Design fields; an empty value clears one. */
const MODULE_NOT_PLANT = "A module's points are its channels: change them in the controller";

/**
 * Plant, never a module (v0.8 E349): what Equipment edits a plant with refuses a module, as
 * `addDesignPoint` always has. What Controller edits a module with is its own.
 */
function plantOnly(project: Project, id: string): PlantItem {
  const it = getPlant(project, id);
  if (it.module) throw new OpError(MODULE_NOT_PLANT);
  return it;
}
export function setPlantDesign(project: Project, id: string, patch: PlantDesign): void {
  const it = plantOnly(project, id);
  for (const k of ["system", "protocol", "network"] as const) {
    const v = patch[k];
    if (v === undefined) continue;
    if (v.trim()) it[k] = v.trim();
    else delete it[k];
  }
  if (patch.connects !== undefined) {
    if (patch.connects === "hardwired") delete it.connects;
    else it.connects = patch.connects;
  }
  if (patch.mark !== undefined || patch.markText !== undefined) {
    if (patch.mark !== undefined) {
      if (patch.mark) it.mark = patch.mark;
      else delete it.mark;
    }
    const letters = markLetters(patch.markText ?? it.markText ?? "");
    if (it.mark === "other" && letters) it.markText = letters;
    else delete it.markText;
    syncPlantViews(project);
  }
  if (patch.inPanel !== undefined) {
    if (patch.inPanel) {
      // Drawn below a boundary, it can't be in the panel.
      const below = project.pages.find((pg) => pg.boundaryY !== null && pg.elements.some((e) => e.symbol === "plant-view" && e.params.plant === it.id && e.pos[1] > pg.boundaryY!));
      if (below) throw new OpError(`${it.tag || "It"} is drawn below the panel boundary on sheet ${below.number}: move it above, then mark it in the panel`);
      it.inPanel = true;
    } else delete it.inPanel;
    // Its views' wires follow it (v0.8 E353): field wires out of the panel, panel wires in it, unless given a Kind.
    syncPlantViews(project);
  }
  if (it.network && !(project.networks ?? []).some((n) => n.id === it.network)) throw new OpError("No such network");
  tidyDesign(project);
}

/**
 * Add an empty plant row (design-v0.4 §3, `+ Plant`): in a system, after a
 * given plant item or at the end of its system. Renumber tags it, unless a
 * tag is typed.
 */
export function addDesignPlant(project: Project, system = "", after?: string): PlantItem {
  if (system && !(project.systems ?? []).includes(system)) throw new OpError(`No system "${system}"`);
  const it: PlantItem = { id: newId("p"), tag: "", prefix: "", description: "", terminals: [], ...(system ? { system } : {}) };
  insertPlant(project, it, after);
  return it;
}

/** Put plant into the project's list after a given item, or after the last of its system, or at the end. */
function insertPlant(project: Project, it: PlantItem, after?: string): void {
  let i = after ? project.plant.findIndex((p) => p.id === after) : -1;
  if (i < 0) {
    for (let k = project.plant.length - 1; k >= 0; k--) {
      const p = project.plant[k]!;
      if (!p.module && (p.system ?? "") === (it.system ?? "")) {
        i = k;
        break;
      }
    }
  }
  if (i < 0) project.plant.push(it);
  else project.plant.splice(i + 1, 0, it);
}

/** Move plant to just after another (or to the top of its system, `null`), changing its system to that one's. */
export function movePlant(project: Project, id: string, after: string | null, system?: string): void {
  const it = getPlant(project, id);
  if (after === id) return;
  project.plant = project.plant.filter((p) => p !== it);
  if (after) {
    const a = getPlant(project, after);
    if (a.system) it.system = a.system;
    else delete it.system;
    project.plant.splice(project.plant.indexOf(a) + 1, 0, it);
  } else {
    if (system) it.system = system;
    else delete it.system;
    const first = project.plant.findIndex((p) => !p.module && (p.system ?? "") === (system ?? ""));
    if (first < 0) insertPlant(project, it);
    else project.plant.splice(first, 0, it);
  }
}

export interface PointDesign {
  name?: string;
  form?: PointForm;
  signal?: string;
  goesTo?: "channel" | "relay" | "panel";
  /** A plant's analogue output's sensor kind (v0.8 E341); empty clears it. */
  sensor?: SensorKind | "";
  /** A module's digital output's kind (v0.8 E338); empty clears it. */
  outType?: OutputType | "";
  /** A module's digital output's or power output's most, amps (v0.8 E338, E339); 0 clears it. */
  maxA?: number;
  /** A reading point's *Measures* and *Type* (v0.9 E61), typed for reference; empty clears it. */
  measures?: string;
  sensorType?: string;
}

/** Add a point with no pins (design-v0.4 §2, `+ Point`): a form, a name and a signal. */
/** A point on a plant (A69): `+ Point` adds an empty one, its form not chosen yet, named Point n. */
export function addDesignPoint(project: Project, plantId: string, p: { name?: string; form?: PointForm; signal?: string } = {}): IoPoint {
  const it = plantOnly(project, plantId);
  const have = new Set((it.points ?? []).map((q) => q.name));
  let name = (p.name ?? "").trim();
  if (name && have.has(name)) throw new OpError(`${plantLabelOf(it)} already has a point "${name}"`);
  if (!name) for (let i = have.size + 1; ; i++) if (!have.has((name = `Point ${i}`))) break;
  const point: IoPoint = { name, form: p.form ?? "none", pins: [] };
  if (p.signal?.trim()) {
    if (!signalsFor(it, point).includes(p.signal.trim())) throw new OpError(`${p.signal.trim()} isn't a signal ${point.name} can have`);
    point.signal = p.signal.trim();
  } else if (signalsFor(it, point).length === 1) point.signal = signalsFor(it, point)[0]!;
  it.points = [...(it.points ?? []), point];
  return point;
}

const plantLabelOf = (it: PlantItem) => plantLabel(it);

/** Change a point's Design fields. Renaming follows its references; a form or goes-to its channel can't serve lets the channel go. */
export function updateDesignPoint(project: Project, plantId: string, name: string, patch: PointDesign): void {
  editDesignPoint(project, plantOnly(project, plantId), name, patch);
}

/**
 * A module's channel, as Controller edits it (its signal; v0.8 E349): the same as `updateDesignPoint`, for a module
 * only. Equipment's op refuses a module; this one refuses plant.
 */
export function updateChannel(project: Project, moduleId: string, name: string, patch: PointDesign): void {
  const it = getPlant(project, moduleId);
  if (!it.module) throw new OpError(`${plantLabelOf(it)} isn't a module`);
  editDesignPoint(project, it, name, patch);
}

function editDesignPoint(project: Project, it: PlantItem, name: string, patch: PointDesign): void {
  const p = it.points?.find((q) => q.name === name);
  if (!p) throw new OpError(`No point "${name}"`);
  if (patch.name !== undefined) {
    const n = patch.name.trim();
    if (!n) throw new OpError("A point needs a name");
    if (n !== name) {
      if (it.points!.some((q) => q.name === n)) throw new OpError(`${plantLabelOf(it)} already has a point "${n}"`);
      p.name = n;
      renamePointRefs(project, it.id, name, n);
      renamePointDesign(project, it.id, name, n);
    }
  }
  if (patch.form !== undefined) {
    p.form = patch.form;
    // The roles the new form also has stay; the rest are cleared, to be set again (v0.6 E27).
    const kept = tidyRoles(p);
    if (kept.roles) p.roles = kept.roles;
    else delete p.roles;
    // A signal the new form hasn't goes (v0.6 E41); a form with one is given it, the step set and skipped (v0.9 E61).
    if (p.signal && !signalFits(it, p, p.signal)) delete p.signal;
    if (!p.signal && signalsFor(it, p).length === 1) p.signal = signalsFor(it, p)[0]!;
    // A point that can't be on or off (analogue, comms) can't be interlocked.
    if (!interlockable(p.form)) for (const x of project.plant) if (x.interlocks) x.interlocks = x.interlocks.filter((il) => !(x.id === it.id && il.point === p.name) && !il.when.some((c) => c.ref === `plant:${it.id}:${p.name}`));
  }
  if (patch.signal !== undefined) {
    // Picked from its form's list (v0.6 E41), never typed; but a power point's *Other*, typed as a device's *Takes* is
    // (v0.9 E611), held as the list has it (*110 V AC*).
    const typed = patch.signal.trim();
    const sig = VOLTAGE_FORMS.has(p.form) && !it.module ? (powerVoltage(typed) ?? typed) : typed;
    const was = p.signal;
    if (sig && !signalFits(it, p, sig)) {
      const offered = signalsFor(it, p);
      throw new OpError(offered.length ? `${sig} isn't a signal for ${p.name}: ${offered.join(", ")}` : `${p.name} has no signal: its form takes none`);
    }
    if (sig) p.signal = sig;
    else delete p.signal;
    // A power point's roles follow its voltage (v0.9 E611): one it no longer offers is cleared (R10).
    tidyPowerRoles(project, it);
    // Its sensor follows (v0.9 E61): one its signal can't be is cleared, and where one kind is left it's set.
    if (p.form === "analogue-out" && !it.module) {
      const kinds = sensorKindsFor(p.signal);
      if (p.sensor && !kinds.some((k) => k.value === p.sensor)) delete p.sensor;
      if (!p.sensor && p.signal && kinds.length === 1 && patch.sensor === undefined) p.sensor = kinds[0]!.value;
      // A named curve says what it measures and its type (v0.9 E627, ruled 01:19): a temperature sensor of that curve.
      // What it filled follows the curve; what was typed over it stays.
      if (isNamedCurve(p.signal)) {
        if (!p.measures) p.measures = "Temperature";
        if (!p.sensorType || p.sensorType === was) p.sensorType = p.signal!;
      } else if (p.sensorType && p.sensorType === was && isNamedCurve(was)) delete p.sensorType;
    }
  }
  if (patch.goesTo !== undefined) {
    if (patch.goesTo === "channel") delete p.goesTo;
    else p.goesTo = patch.goesTo;
  }
  // A sensor's kind (v0.8 E341): a plant's analogue output only; a point that stops being one loses it.
  if (patch.sensor !== undefined) {
    if (!patch.sensor) delete p.sensor;
    else if (it.module || p.form !== "analogue-out") throw new OpError(`${p.name} isn't a sensor: only a plant's analogue output is`);
    else if (!SENSOR_KINDS.some((k) => k.value === patch.sensor)) throw new OpError(`No such kind of sensor: ${patch.sensor}`);
    else if (!sensorKindsFor(p.signal).some((k) => k.value === patch.sensor))
      throw new OpError(`A ${p.signal} sensor can't be ${SENSOR_KINDS.find((k) => k.value === patch.sensor)!.label.toLowerCase()}: ${sensorKindsFor(p.signal).map((k) => k.label).join(" or ")}`);
    else p.sensor = patch.sensor;
  }
  if (p.sensor && p.form !== "analogue-out") delete p.sensor;
  // What a reading point measures and its exact type (v0.9 E61): typed, for reference; a plant's analogue output only.
  for (const k of ["measures", "sensorType"] as const) {
    if (patch[k] === undefined) continue;
    const v = patch[k]!.trim();
    if (!v) delete p[k];
    else if (it.module || p.form !== "analogue-out") throw new OpError(`${p.name} isn't a reading point: only a plant's analogue output is`);
    else p[k] = v;
  }
  if (p.form !== "analogue-out") {
    delete p.measures;
    delete p.sensorType;
  }
  // A module's output's own kind and most (v0.8 E338, E339), each overridden from what Generate gave.
  if (patch.outType !== undefined) {
    if (!patch.outType) delete p.outType;
    else if (!it.module || !isDigitalOut(p.form)) throw new OpError(`${p.name} isn't a controller's digital output`);
    else if (!isOutputType(patch.outType)) throw new OpError(`No such kind of output: ${patch.outType}`);
    else p.outType = patch.outType;
    tidyOutputRoles(project, it);
  }
  if (patch.maxA !== undefined) {
    if (!(patch.maxA > 0)) delete p.maxA;
    else if (!it.module || (!isDigitalOut(p.form) && p.form !== "supply-out")) throw new OpError(`${p.name} isn't a controller's output`);
    else if (!Number.isFinite(patch.maxA)) throw new OpError("Give a number of amps");
    else p.maxA = patch.maxA;
  }
  if (p.outType && !isDigitalOut(p.form)) delete p.outType;
  // What it now is: a channel that can't take it lets it go.
  if (p.channel) {
    const m = project.plant.find((x) => x.id === p.channel!.module);
    const ch = m?.points?.find((q) => q.name === p.channel!.point);
    const t = pointType(p.form);
    if (!t || goesTo(p) === "panel" || !m || !ch || !channelTypes(m, ch).includes(t)) delete p.channel;
  } else delete p.channelWas;
  tidyDesign(project);
  syncPlantViews(project);
}

/** Remove a point; references to it are left for Check, as when one goes in Draft. */
export function deleteDesignPoint(project: Project, plantId: string, name: string): void {
  const it = plantOnly(project, plantId);
  it.points = (it.points ?? []).filter((q) => q.name !== name);
  if (!it.points.length) delete it.points;
  tidyDesign(project);
  syncPlantViews(project);
}

/** A channel as people say it: the module's tag and the channel's name, "A3-23 DI2". */
export function channelText(project: Project, ref: ChannelRef | undefined): string {
  if (!ref) return "";
  const m = project.plant.find((p) => p.id === ref.module);
  return m ? `${plantLabelOf(m)} ${ref.point}` : "";
}

// ---------------------------------------------------------------------------
// Duplicate ×n and Design templates (design-v0.4 §3): general tools that
// copy rows, with no idea what kind of plant they are.

/** Which number of a tag Duplicate steps (v0.4.x T8), or none: tags left for Renumber. */
type TagStep = "last" | "first" | "blank";

/**
 * A tag moved on by `by`: its last number plus `by`, keeping leading zeros
 * (P1 → P2, AHU-01 → AHU-02); or its first (P1-12 → P2-12); or, `blank`,
 * no tag. A tag with no number, or an empty one, gives an empty tag, for
 * Renumber or typing.
 */
export function stepTag(tag: string, by: number, at: TagStep = "last"): string {
  if (at === "blank") return "";
  const m = at === "first" ? /^(\D*)(\d+)(.*)$/.exec(tag) : /^(.*?)(\d+)(\D*)$/.exec(tag);
  if (!m) return "";
  const n = Number(m[2]) + by;
  if (n < 0) return "";
  return `${m[1]}${String(n).padStart(m[2]!.length, "0")}${m[3]}`;
}

/** What copying would give each source row's tag, copy by copy, and whether it's free. */
export function tagPlan(project: Project, tags: string[], copies: number, step: number, first: number, at: TagStep = "last"): { tag: string; taken: boolean }[][] {
  const used = new Set(project.plant.map((p) => p.tag).filter(Boolean));
  const out: { tag: string; taken: boolean }[][] = [];
  for (let k = 0; k < copies; k++) {
    out.push(
      tags.map((t) => {
        const tag = stepTag(t, step * (first + k), at);
        const taken = !!tag && used.has(tag);
        if (tag && !taken) used.add(tag);
        return { tag, taken };
      }),
    );
  }
  return out;
}

/** Tags given copy by copy (v0.9 E314), each as kept (E301), and whether it's free: one in the project, or given an earlier copy, isn't. */
function givenPlan(project: Project, tags: string[][]): { tag: string; taken: boolean }[][] {
  const used = new Set(project.plant.map((p) => p.tag).filter(Boolean));
  return tags.map((row) =>
    row.map((t) => {
      const tag = tagForm(t);
      const taken = !!tag && used.has(tag);
      if (tag && !taken) used.add(tag);
      return { tag, taken };
    }),
  );
}

/**
 * Copies of plant rows, `copies` times, each copy's tags moved on by
 * `step` more (copy k by step × (first + k)). Within the group, points
 * that follow or interlock on each other follow the copies; anything
 * outside the group is kept. Copies aren't on channels (allocation is by
 * hand) and aren't drawn. A tag that's taken is left empty.
 */
function copyRows(
  project: Project,
  source: PlantItem[],
  opts: { copies: number; step: number; first: number; system?: string; after?: string; at?: TagStep; blank?: boolean; tags?: string[][] },
): { plant: PlantItem[]; untagged: number } {
  const copies = Math.max(1, Math.min(200, Math.floor(opts.copies)));
  const plan = opts.tags ? givenPlan(project, opts.tags) : tagPlan(project, source.map((p) => p.tag), copies, opts.step, opts.first, opts.at);
  const made: PlantItem[] = [];
  let untagged = 0;
  let after = opts.after;
  for (let k = 0; k < copies; k++) {
    const ids = new Map(source.map((p) => [p.id, newId("p")]));
    const remap = (ref: string) => {
      const m = /^plant:([^:]+):(.*)$/.exec(ref);
      const to = m && ids.get(m[1]!);
      return to ? `plant:${to}:${m![2]}` : ref;
    };
    source.forEach((src, i) => {
      const { module: _m, ...rest } = plain(src);
      const it: PlantItem = { ...rest, id: ids.get(src.id)! };
      const t = plan[k]![i]!;
      it.tag = t.taken ? "" : t.tag;
      // A copy's description is worked out from its tag (v0.9 E296, reversing v0.5 A74: it started empty), grey till
      // it's kept; with no pattern for its tag's shape, it keeps the description as typed.
      if (opts.blank) {
        delete it.descByTag;
        if (it.tag && patternOf(project, it.tag)) {
          it.descByTag = "worked";
          followTag(project, it);
        }
      }
      if (src.tag && !it.tag && opts.at !== "blank") untagged++;
      if (it.tag) it.locked = true;
      else delete it.locked;
      if (opts.system !== undefined) {
        if (opts.system) it.system = opts.system;
        else delete it.system;
      }
      for (const pt of it.points ?? []) {
        delete pt.channel;
        delete pt.channelWas;
        for (const c of pt.follows ?? []) c.ref = remap(c.ref);
      }
      for (const x of it.interlocks ?? []) {
        x.id = newId("il");
        for (const c of x.when) c.ref = remap(c.ref);
      }
      insertPlant(project, it, after);
      after = it.id;
      made.push(it);
    });
  }
  if (opts.system && !(project.systems ?? []).includes(opts.system)) project.systems = [...(project.systems ?? []), opts.system];
  tidyDesign(project);
  return { plant: made, untagged };
}

/** Plain data from a reactive proxy or a plain object alike. */
function plain<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

/** Plant rows by id, in table order. */
function rowsOf(project: Project, ids: string[]): PlantItem[] {
  const set = new Set(ids);
  // Duplicate ×n and Save as template are Equipment's: a module among the picked is refused (v0.8 E349).
  if (project.plant.some((p) => set.has(p.id) && p.module)) throw new OpError(MODULE_NOT_PLANT);
  const rows = project.plant.filter((p) => set.has(p.id));
  if (!rows.length) throw new OpError("Pick plant rows first");
  return rows;
}

/**
 * Duplicate ×n (design-v0.4 §3): any picked rows, one item or a group,
 * copied n times after the last of them, tags stepping (P1 → P2, P3…).
 */
export function duplicatePlant(project: Project, ids: string[], copies = 1, step = 1, at: TagStep = "last"): { plant: PlantItem[]; untagged: number } {
  const rows = rowsOf(project, ids);
  return copyRows(project, rows, { copies, step, first: 1, after: rows[rows.length - 1]!.id, at, blank: true });
}

/**
 * Duplicate by ranges (v0.9 E314): the picked plant copied once for each row of tags, `tags[k][i]` copy k's tag for
 * picked plant i, as the window's ranges give them ("" leaves one empty, for typing or Renumber). Made after the last
 * of them, as one undo, with their points; not on any channel, not drawn, their descriptions worked out from their tags
 * where a pattern knows their shape, else as typed (v0.9 E296, reversing v0.5 A74's empty descriptions). A tag
 * already in the project, or given an earlier copy, is left empty on that copy: the window skips such a copy.
 */
export function duplicateAsTagged(project: Project, ids: string[], tags: string[][]): { plant: PlantItem[]; untagged: number } {
  const rows = rowsOf(project, ids);
  if (!tags.length) throw new OpError("Nothing to make: every copy is skipped or dropped");
  if (tags.length > 200) throw new OpError("200 copies at most at once");
  if (tags.some((t) => t.length !== rows.length)) throw new OpError("Each copy needs a tag for each plant picked");
  return copyRows(project, rows, { copies: tags.length, step: 0, first: 0, after: rows[rows.length - 1]!.id, blank: true, tags });
}

/** Save picked rows as a Design template: copies, with no module, channels or system. */
export function designTemplateOf(project: Project, ids: string[], name: string): DesignTemplate {
  const n = name.trim();
  if (!n) throw new OpError("A template needs a name");
  const rows = rowsOf(project, ids);
  const plant = rows.map((src) => {
    const { module: _m, system: _s, ...rest } = plain(src);
    for (const pt of rest.points ?? []) {
      delete pt.channel;
      delete pt.channelWas;
    }
    return rest as PlantItem;
  });
  // Its devices come with it (v0.5 A70).
  const devices = (project.devices ?? []).filter((d) => plant.some((p) => p.device === d.id));
  return { name: n, plant, ...(devices.length ? { devices: clone(devices) } : {}) };
}

/**
 * Insert a Design template into a system: `copies` copies, the first with
 * the template's own tags, each next moved on by `step`. Nothing links
 * back to the template.
 */
export function insertDesignTemplate(
  project: Project,
  t: DesignTemplate,
  opts: { system?: string; copies?: number; step?: number; after?: string } = {},
): { plant: PlantItem[]; untagged: number } {
  if (!t.plant.length) throw new OpError("That template has no rows");
  if (opts.system && !(project.systems ?? []).includes(opts.system)) throw new OpError(`No system "${opts.system}"`);
  for (const d of t.devices ?? []) {
    if (project.devices?.some((x) => x.id === d.id)) continue;
    project.devices ??= [];
    project.devices.push(clone(d));
  }
  return copyRows(project, t.plant, { copies: opts.copies ?? 1, step: opts.step ?? 1, first: 0, system: opts.system ?? "", after: opts.after });
}

/** What a template's rows need from the controller: its DI, DO, AI, AO, row by row and in all. */
export function templateCounts(t: DesignTemplate): { rows: { tag: string; description: string; points: string; counts: Counts }[]; total: Counts } {
  const total = zero();
  const rows = t.plant.map((p) => {
    const counts = zero();
    for (const q of p.points ?? []) {
      const ty = pointType(q.form);
      if (ty && goesTo(q) !== "panel") {
        counts[ty]++;
        total[ty]++;
      }
    }
    return { tag: p.tag, description: p.description, points: (p.points ?? []).map((q) => q.name).join(", "), counts };
  });
  return { rows, total };
}

// ---------------------------------------------------------------------------
// Allocation views (design-v0.4 §4): what's left to put on a channel, and
// which channels a point can go on. Nothing here allocates.

/** Points that go to a channel and have none, in table order. */
export function unallocated(project: Project): { plant: PlantItem; point: IoPoint }[] {
  const out: { plant: PlantItem; point: IoPoint }[] = [];
  for (const g of systemGroups(project)) for (const plant of g.plant) for (const point of plant.points ?? []) if (needsChannel(point) && !point.channel) out.push({ plant, point });
  return out;
}

/** Channels a point could go on: of a type it needs, and free (or already its own), in rail order. */
export function channelsFor(project: Project, point: IoPoint): { module: PlantItem; channel: IoPoint }[] {
  const t = pointType(point.form);
  if (!t || goesTo(point) === "panel") return [];
  const out: { module: PlantItem; channel: IoPoint }[] = [];
  for (const { module, channel, types } of channelsOfInRailOrder(project)) {
    if (!types.includes(t) || channelRefuses(project, module, channel, point)) continue;
    const on = pointOnChannel(project, { module: module.id, point: channel.name });
    if (!on || on.point === point) out.push({ module, channel });
  }
  return out;
}

/** Every module channel, its controller's rail order first. */
export function channelsOfInRailOrder(project: Project): { module: PlantItem; channel: IoPoint; types: IoType[]; n: number }[] {
  const all = channelsOf(project);
  const order: string[] = [];
  for (const c of project.controllers ?? []) for (const s of c.slots) if (s.module) order.push(s.module);
  const rank = (id: string) => {
    const i = order.indexOf(id);
    return i < 0 ? order.length : i;
  };
  return all.map((x, i) => ({ ...x, i })).sort((a, b) => rank(a.module.id) - rank(b.module.id) || a.i - b.i);
}

/**
 * Why a point can't be allocated at all, if it can't: no channel of its type on the controller; or, where its free
 * channels' devices don't take it (v0.8 E340, E341), the first of them and why (*U5-20 IO3 doesn't take 4–20 mA*).
 */
export function noChannelReason(project: Project, point: IoPoint): string | undefined {
  const t = pointType(point.form);
  if (!t || goesTo(point) === "panel") return undefined;
  if (channelsFor(project, point).length) return undefined;
  const free = (c: { module: PlantItem; channel: IoPoint }) => {
    const on = pointOnChannel(project, { module: c.module.id, point: c.channel.name });
    return !on || on.point === point;
  };
  // A free channel of its type that its device's capabilities refuse: the first, in rail order, says why.
  for (const c of channelsOfInRailOrder(project)) {
    if (!channelTypes(c.module, c.channel).includes(t) || !free(c)) continue;
    const r = channelRefuses(project, c.module, c.channel, point);
    if (r) return `${channelName(c.module, c.channel)} ${r.says}`;
  }
  const raw = project.plant.some((m) => m.module && (m.points ?? []).some((ch) => channelTypes(m, ch).includes(t)));
  if (!raw) return `the panel has no ${TYPE_WORDS[t]}`;
  return `every ${t} channel is taken`;
}

/**
 * A module channel's label (design-v0.4 §4): it follows the point on it
 * ("DPS1 flow"); a channel with no point keeps a label typed by hand.
 */
export function channelLabel(project: Project, module: PlantItem, channel: IoPoint): string {
  if (!module.module) return channel.label ?? "";
  const on = pointOnChannel(project, { module: module.id, point: channel.name });
  return on ? `${plantLabelOf(on.plant)} ${on.point.name}` : (channel.label ?? "");
}

// ---------------------------------------------------------------------------
// To draw (design-v0.4 §8): what Design has that isn't on a sheet yet.

/** Sheet numbers a plant item or module has a view on. */
export function drawnOn(project: Project, plantId: string): number[] {
  return project.pages.filter((pg) => pg.elements.some((e) => e.symbol === "plant-view" && e.params.plant === plantId)).map((pg) => pg.number);
}

export interface ToDraw {
  item: PlantItem;
  sheets: number[];
  /** What of it isn't on a sheet yet (v0.9 E221), as `notDrawn` says it; "" once it's all drawn. */
  left: string;
}

/**
 * Comms-only plant (design-v0.4.x F3): connected by comms and with no point
 * that has pins. It belongs on the network sheet, not a schematic, so it
 * isn't "not drawn".
 */
export const onNetworkOnly = (item: PlantItem): boolean => item.connects === "comms" && !(item.points ?? []).some((p) => p.pins.length);

/**
 * What of a plant or a module isn't on a sheet yet (v0.9 E221), the one reading for *To draw*, Design's list and the
 * plant's page: *not drawn* where none of it is, *Controls not drawn* where only its power is, *IO9–IO16 not drawn* for
 * a module's channels; "" where it's all drawn, or is drawn on the network sheet alone.
 */
export function notDrawn(project: Project, item: PlantItem): string {
  if (onNetworkOnly(item)) return "";
  if (!drawnOn(project, item.id).length) return "not drawn";
  const channels = item.module ? undrawnChannels(project, item) : [];
  if (channels.length) return `${channelRuns(item, channels)} not drawn`;
  const left = sectionLeft(project, item);
  return left ? `${SECTION_NAMES[left]} not drawn` : "";
}
const drawing = (project: Project) => (item: PlantItem): ToDraw => ({ item, sheets: drawnOn(project, item.id), left: notDrawn(project, item) });

/**
 * Field plant and modules, each with the sheets it's drawn on (none: still
 * to draw), in table and rail order; comms-only plant apart, under `network`,
 * with its network's name (unset: not on a network).
 */
export function toDraw(project: Project): { plant: ToDraw[]; panel: ToDraw[]; modules: ToDraw[]; network: { item: PlantItem; net?: string }[]; equipment: ToDraw[] } {
  const groups = systemGroups(project);
  // Panel devices (T3) are counted apart from field plant.
  const panel = groups.filter((g) => g.panel).flatMap((g) => g.plant).map(drawing(project));
  const all = groups.filter((g) => !g.panel).flatMap((g) => g.plant);
  const network = all.filter(onNetworkOnly).map((item) => {
    const net = (project.networks ?? []).find((n) => n.id === item.network)?.name;
    return net ? { item, net } : { item };
  });
  const plant = all.filter((it) => !onNetworkOnly(it)).map(drawing(project));
  const order: string[] = [];
  for (const c of project.controllers ?? []) for (const s of c.slots) if (s.module) order.push(s.module);
  const modules = order
    .map((id) => project.plant.find((p) => p.id === id))
    .filter((p): p is PlantItem => !!p?.module)
    .map(drawing(project));
  // Network equipment (v0.8 E324): under *Networked Devices*, a block each.
  const equipment = project.plant.filter((p) => !!p.equipment).map(drawing(project));
  return { plant, panel, modules, network, equipment };
}

/** How many pins a point of each form is given when none were: what's usual, numbered. */
const PIN_COUNT: Record<PointForm, number> = {
  contact: 2,
  "powered-out": 2,
  "dry-in": 2,
  "powered-in": 2,
  "analogue-in": 2,
  "analogue-out": 2,
  "supply-in": 3,
  "supply-out": 2,
  "supply-io": 2,
  through: 2,
  none: 2,
  comms: 3,
};

/**
 * Pins for drawing it, as a quick-entry line (`Mains: L N E | fault: 1 2`):
 * the pins it has, then numbered pins for each point that has none, carrying
 * on from its highest number. Only a suggestion, edited before placing:
 * pins come from the datasheet.
 */
export function suggestPins(item: PlantItem): string {
  const runs: string[] = [];
  const pointOf = new Map<string, string>();
  for (const p of item.points ?? []) for (const t of p.pins) if (!pointOf.has(t)) pointOf.set(t, p.name);
  let cur: { name: string; terms: string[] } | null = null;
  for (const t of item.terminals) {
    const name = pointOf.get(t) ?? "";
    // Each terminal as the one-line entry writes it: its id, else its number (v0.7 E4).
    const shown = t.startsWith("~") && !t.startsWith("~#") ? t : item.pins?.[t]?.id?.trim() || t;
    if (cur && cur.name === name) cur.terms.push(shown);
    else {
      if (cur) runs.push(cur.name ? `${cur.name}: ${cur.terms.join(" ")}` : cur.terms.join(" "));
      cur = { name, terms: [shown] };
    }
  }
  if (cur) runs.push(cur.name ? `${cur.name}: ${cur.terms.join(" ")}` : cur.terms.join(" "));
  let next = Math.max(0, ...item.terminals.map((t) => Number(t)).filter((n) => Number.isFinite(n))) + 1;
  for (const p of item.points ?? []) {
    if (p.pins.length) continue;
    const pins = Array.from({ length: PIN_COUNT[p.form] }, () => String(next++));
    runs.push(`${p.name}: ${pins.join(" ")}`);
  }
  return runs.join(" | ");
}

/** Plant with a point that has no pins, or no pins at all, needs pins before it's drawn. */
export const needsPins = (item: PlantItem): boolean => !item.terminals.length || (item.points ?? []).some((p) => !p.pins.length);

// ---------------------------------------------------------------------------
// Interlocks (design-v0.4 §6), on a plant item: each generates an expectation.

/** Points that can be on or off: not analogue, not comms. */
/** A point that's on or off, which an interlock can be on or name: an analogue one too (v0.6 E11), not comms. */
export const interlockable = (form: PointForm): boolean => !["comms", "through", "none"].includes(form);

/** A condition an interlock can name: a point already in the table, that can be on or off. */
/**
 * A condition an interlock can name: a field plant's point that can be on or off, or (v0.8 E347) a part on the drawing
 * that can (a coil, a contact, a push button, a selector, an isolator, a fuse, a lamp), as an expectation can name.
 */
function checkCondition(project: Project, c: Condition, self: string): void {
  if (c.ref === self) throw new OpError("A point can't be interlocked against itself");
  const m = /^plant:([^:]+):(.+)$/.exec(c.ref);
  if (!m) {
    if (!things(project).some((t) => t.kind === "part" && t.ref === c.ref)) throw new OpError("Pick a point or a part that can be on or off for the condition");
    return;
  }
  const plant = project.plant.find((p) => p.id === m[1] && !p.module);
  const point = plant?.points?.find((q) => q.name === m[2]);
  if (!point || !interlockable(point.form)) throw new OpError("Pick a point in the table for the condition");
}

/** Add an interlock to a plant item: its point, never on while the condition holds. */
export function addInterlock(project: Project, plantId: string, point: string, when: Condition): Interlock {
  const it = getPlant(project, plantId);
  const p = it.points?.find((q) => q.name === point);
  if (!p || !interlockable(p.form)) throw new OpError("An interlock is on one of the plant's own points that can be on or off");
  checkCondition(project, when, `plant:${it.id}:${point}`);
  const il = newInterlock(point, { ref: when.ref, on: when.on !== false });
  it.interlocks = [...(it.interlocks ?? []), il];
  syncInterlocks(project);
  return il;
}

/**
 * Change an interlock's point, a condition (`when`, the `at`th; default the
 * first), or how its conditions join (v0.4.x T1); its expectations follow.
 */
export function updateInterlock(project: Project, plantId: string, id: string, patch: { point?: string; when?: Condition; at?: number; join?: "and" | "or" }): void {
  const it = getPlant(project, plantId);
  const il = it.interlocks?.find((x) => x.id === id);
  if (!il) throw new OpError("No such interlock");
  const point = patch.point ?? il.point;
  const p = it.points?.find((q) => q.name === point);
  if (!p || !interlockable(p.form)) throw new OpError("An interlock is on one of the plant's own points that can be on or off");
  const at = patch.at ?? 0;
  if (!il.when[at]) throw new OpError("No such condition");
  const when = il.when.map((c, i) => (i === at && patch.when ? { ref: patch.when.ref, on: patch.when.on !== false } : c));
  for (const c of when) checkCondition(project, c, `plant:${it.id}:${point}`);
  il.point = point;
  il.when = when;
  if (patch.join) il.join = patch.join;
  if (il.when.length < 2) delete il.join;
  syncInterlocks(project);
}

/** Add a condition to an interlock (v0.4.x T1): any of them (or), unless set to all of them (and). */
export function addInterlockCondition(project: Project, plantId: string, id: string, when: Condition): void {
  const it = getPlant(project, plantId);
  const il = it.interlocks?.find((x) => x.id === id);
  if (!il) throw new OpError("No such interlock");
  if (il.when.length >= MAX_CONDITIONS) throw new OpError(`An interlock has up to ${MAX_CONDITIONS} conditions`);
  checkCondition(project, when, `plant:${it.id}:${il.point}`);
  il.when = [...il.when, { ref: when.ref, on: when.on !== false }];
  il.join ??= "or";
  syncInterlocks(project);
}

/** Take a condition off an interlock; its last one stays. */
export function removeInterlockCondition(project: Project, plantId: string, id: string, at: number): void {
  const it = getPlant(project, plantId);
  const il = it.interlocks?.find((x) => x.id === id);
  if (!il) throw new OpError("No such interlock");
  if (il.when.length < 2) throw new OpError("An interlock needs a condition: delete the interlock instead");
  il.when = il.when.filter((_, i) => i !== at);
  if (il.when.length < 2) delete il.join;
  syncInterlocks(project);
}

/** Remove an interlock, and the expectation it made. */
export function deleteInterlock(project: Project, plantId: string, id: string): void {
  const it = getPlant(project, plantId);
  it.interlocks = (it.interlocks ?? []).filter((x) => x.id !== id);
  if (!it.interlocks.length) delete it.interlocks;
  syncInterlocks(project);
}

// ---------------------------------------------------------------------------
// Suggest (design-v0.4 §4): a proposal, to accept, change or throw away. It
// never runs by itself, and nothing is allocated until it's accepted.

export interface Proposed {
  plant: string;
  point: string;
  /** The channel proposed; unset when nothing free can take it. */
  channel?: ChannelRef;
}

/**
 * A proposed allocation for the points still to allocate, in table order:
 * each onto the first free channel of its type in rail order, a module of
 * its own type before a universal one, so universal channels are kept for
 * what nothing else can take. Points already on channels are left alone.
 */
export function suggestAllocation(project: Project, answers: SuggestAnswers = suggestAnswersOf(project)): Proposed[] {
  const key = (m: string, c: string) => `${m}\u0000${c}`;
  const taken = new Set<string>();
  for (const it of project.plant) for (const p of it.points ?? []) if (p.channel) taken.add(key(p.channel.module, p.channel.point));
  const channels = channelsOfInRailOrder(project);
  // Each module leaves its spare (v0.9 E317, E298): as many of its channels as *Spare IO wanted* asks, rounded up.
  const wanted = spareWanted(project) ?? 0;
  const room = new Map<string, number>();
  for (const c of channels) room.set(c.module.id, (room.get(c.module.id) ?? 0) + (taken.has(key(c.module.id, c.channel.name)) ? 0 : 1));
  for (const id of room.keys()) {
    const all = channels.filter((c) => c.module.id === id).length;
    room.set(id, Math.max(0, room.get(id)! - Math.ceil((all * wanted) / 100)));
  }
  /** A free channel for a point: its own type first, then a universal input, then a universal IO (v0.6 E24); its device's capabilities applied (v0.8 E340); on `only` where given. */
  const pick = (point: IoPoint, used: Set<string>, left: Map<string, number>, only?: string) => {
    const t = pointType(point.form)!;
    const free = (n: number) => channels.find((c) => (!only || c.module.id === only) && c.types.includes(t) && c.n === n && (left.get(c.module.id) ?? 0) > 0 && !used.has(key(c.module.id, c.channel.name)) && !channelRefuses(project, c.module, c.channel, point));
    return free(1) ?? free(2) ?? free(4);
  };
  const out: Proposed[] = [];
  const place = (plant: PlantItem, point: IoPoint, c: ReturnType<typeof pick>) => {
    if (!c) return void out.push({ plant: plant.id, point: point.name });
    taken.add(key(c.module.id, c.channel.name));
    room.set(c.module.id, room.get(c.module.id)! - 1);
    out.push({ plant: plant.id, point: point.name, channel: { module: c.module.id, point: c.channel.name } });
  };
  const modules = [...new Set(channels.map((c) => c.module.id))];
  for (const { points: group } of suggestGroups(project, answers)) {
    if (answers.fill === "together") {
      // The system on one module where it all fits, the first in rail order that takes it (v0.9 E298).
      const home = modules.find((m) => {
        const used = new Set(taken);
        const left = new Map(room);
        return group.every(({ point }) => {
          const c = pick(point, used, left, m);
          if (!c) return false;
          used.add(key(c.module.id, c.channel.name));
          left.set(m, left.get(m)! - 1);
          return true;
        });
      });
      if (home) {
        for (const { plant, point } of group) place(plant, point, pick(point, taken, room, home));
        continue;
      }
    }
    for (const { plant, point } of group) place(plant, point, pick(point, taken, room));
  }
  return out;
}

/** What *Suggest* asks first (v0.9 E298): its systems' order, the order within each, how the modules fill. */
export const SUGGEST_WITHIN: { key: SuggestAnswers["within"]; label: string }[] = [
  { key: "tag", label: "Tag" },
  { key: "description", label: "Description" },
  { key: "type", label: "Type" },
];
export const SUGGEST_FILL: { key: SuggestAnswers["fill"]; label: string; hint: string }[] = [
  { key: "together", label: "Each system together", hint: "Each system kept together on one module where it fits; one that doesn't fit any fills on in order" },
  { key: "order", label: "Modules in order", hint: "Each point on the first free channel of its type, the modules filled in rail order" },
];
/** A system's key in *Suggest*'s order: its name, `""` for *No system*, the panel's own apart. */
export const PANEL_GROUP = "\u0000panel";
const groupKey = (g: { name: string; panel?: true }) => (g.panel ? PANEL_GROUP : g.name);

/**
 * *Suggest*'s answers (v0.9 E298): the project's, kept from its last *Apply*, its systems as they are now, a system
 * since added after them in tag order; to start, the systems in tag order (numbers as numbers), each system's plant by
 * tag, each system together on one module where it fits.
 */
export function suggestAnswersOf(project: Project): SuggestAnswers {
  const names = systemGroups(project).map(groupKey);
  const tagOrder = (list: string[]) => [...list].sort((a, b) => rankOf(a) - rankOf(b) || a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));
  const saved = project.suggest;
  const systems = saved ? [...saved.systems.filter((n) => names.includes(n)), ...tagOrder(names.filter((n) => !saved.systems.includes(n)))] : tagOrder(names);
  return { systems, within: saved?.within ?? "tag", fill: saved?.fill ?? "together" };
}
/** The panel's own first, *No system* last, in tag order. */
const rankOf = (n: string) => (n === PANEL_GROUP ? 0 : n === "" ? 2 : 1);

/** Each system's points still to place (v0.9 E298), by its key, the systems in the answers' order, each system's plant in its order. */
export function suggestGroups(project: Project, answers: SuggestAnswers): { key: string; points: { plant: PlantItem; point: IoPoint }[] }[] {
  const groups = systemGroups(project);
  const rank = new Map(answers.systems.map((n, i) => [n, i]));
  const ordered = groups.map((g, i) => ({ g, i })).sort((a, b) => (rank.get(groupKey(a.g)) ?? 1e6 + a.i) - (rank.get(groupKey(b.g)) ?? 1e6 + b.i));
  return ordered
    .map(({ g }) => ({ key: groupKey(g), points: sortPlant(project, g.plant, answers.within).flatMap((plant) => (plant.points ?? []).filter((point) => needsChannel(point) && !point.channel).map((point) => ({ plant, point }))) }))
    .filter((x) => x.points.length);
}

/**
 * Accept a proposal, or the lines of it kept: each is allocated by hand, as if picked. Its answers are kept in the
 * project (v0.9 E298), so the next *Suggest* goes the same way.
 */
export function acceptSuggestion(project: Project, lines: Proposed[], answers?: SuggestAnswers): number {
  if (answers) project.suggest = { systems: [...answers.systems], within: answers.within, fill: answers.fill };
  let n = 0;
  for (const l of lines) {
    if (!l.channel) continue;
    allocate(project, l.plant, l.point, l.channel);
    n++;
  }
  return n;
}
