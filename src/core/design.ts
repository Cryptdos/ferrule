/**
 * Design (design-v0.4 §2, §4, §6, §7): what a panel has, recorded before
 * it's drawn. Plant in systems, points with a signal and where they go,
 * module channels they're allocated to, interlocks and networks. Nothing
 * here decides anything for the engineer: allocation is by hand, and a
 * reference to something that's gone is let go, never guessed.
 */
import { channelRuns, giveChannelRoles, inPieces, inputsOf, isDigitalOut, moduleType, moduleTypeName, pointsLeft, SECTION_NAMES, sectionLeft, tidyOutputRoles, undrawnChannels } from "./modules";
import { onTag } from "./owntag";
import { isLead } from "./model";
import { PULSE, POWER_VOLTAGES, VOLTAGE_FORMS, isPowerVoltage, powerVoltage, DRIVEN_SIGNALS, READ_SIGNALS, SENSOR_KINDS, clone, isOutputType, type OutputType, type SensorKind, markLetters, newId, type ChannelRef, type Condition, type DesignTemplate, type Interlock, type IoPoint, type PlantItem, type PlantMark, type PointForm, type Project, type SuggestAnswers, plantLabel } from "./model";
import { SIGNALS, ownSignal, powerSignal, readSignal, ioTypeOf } from "./iotype";
import { modulePorts } from "./moduleports";
import { OpError, deletePlant, getPlant, renamePointRefs, syncPlantViews } from "./ops";
import { MAX_CONDITIONS, newInterlock, syncInterlocks } from "./interlocks";
import { isAnalogueForm, things, tidyRoles } from "./points";
import type { ChannelCaps } from "./devices";
import { tagForm } from "./tagform";
import { sortPlant } from "./plantsort";
import { followTag, patternOf } from "./descfromtag";
import { pointVoltage, tidyPowerRoles } from "./voltage";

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

/** Where a point goes; unset is straight to a channel, as an analogue one always is (E797: a relay can't carry its value). */
export const goesTo = (p: IoPoint): "channel" | "relay" | "panel" => (straightOnly(p) ? "channel" : (p.goesTo ?? "channel"));
/**
 * A point that only goes straight to its channel: an analogue one (E797, ruled 19:49), and a pulse, which a relay would
 * bounce, miss and wear out on (ruled 30 Dec 2026, 21:59).
 */
export const straightOnly = (p: Pick<IoPoint, "form" | "signal">): boolean => isAnalogueForm(p.form) || (p.form === "contact" && p.signal === PULSE);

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
  // E696: a universal channel is no digital output unless its device says so (`takenTypes` adds it).
  if (module.module.type === "uio" || channel.universal === "io") return ["DI", "AI", "AO"];
  if (channel.universal === "in") return ["DI", "AI"];
  return own;
}

/**
 * What a point's `signal` can hold (E797), by its form: an analogue one's how it's carried, a power one's its voltage
 * (v0.9 E611, ruled 14:32 and 14:40: a fixed list, never the project's own supplies). None for the rest: a digital
 * point's form says it, and a controller's channel is read from the point on it (E788).
 */
export function signalsFor(item: PlantItem, p: Pick<IoPoint, "form">): string[] {
  if (item.module) return [];
  const t = ioTypeOf(p.form);
  return t === "AI" || t === "AO" ? SIGNALS[t].map((x) => x.value) : VOLTAGE_FORMS.has(p.form) ? POWER_VOLTAGES : p.form === "contact" ? [PULSE] : [];
}

/**
 * A point's *Signal* as it's said everywhere (E797): *Volt-free*, *Voltage*, *Current*, *Resistance*, *Relay*; a power
 * point's voltage and which way (*24 V AC in*), its device's voltage where that says; what a comms point speaks.
 */
export function signalSaid(project: Project, item: PlantItem, p: IoPoint): string {
  if (p.form === "comms") return protocolOf(item, p);
  return ioTypeOf(p.form) === "PWR" ? powerSignal(p.form, pointVoltage(project, item, p)?.text) : ownSignal(p);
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

/** E696: every type a channel might take: its own, and a digital output where its device says so. */
export function mightTake(project: Project, module: PlantItem, channel: IoPoint): IoType[] {
  return [...new Set([...channelTypes(module, channel), ...takenTypes(project, module, channel)])];
}

/** The types a channel takes with its device's capabilities applied (v0.8 E340): a type with nothing ticked is gone. */
export function takenTypes(project: Project, module: PlantItem, channel: IoPoint): IoType[] {
  const base = channelTypes(module, channel);
  const c = channelCaps(project, module, channel);
  if (!c) return base;
  const types: IoType[] = base.length === 3 && base.includes("AO") ? ["DI", "DO", "AI", "AO"] : base;
  return types.filter((t) => (t === "DI" ? c.di : t === "DO" ? c.do : t === "AI" ? c.ai.length > 0 : c.ao.length > 0));
}

const TYPE_WORDS: Record<IoType, string> = { DI: "digital inputs", DO: "digital outputs", AI: "analogue inputs", AO: "analogue outputs" };
const isPassive = (s: string) => s === "Resistance";

/**
 * Why a channel won't take a point, by its device's capabilities (v0.8 E340, E341), as said after the channel's name:
 * *doesn't read a current*, *doesn't excite a passive sensor*, *reads only passive sensors*; `kind` where it's the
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
    if (point.signal && !c.ai.includes(point.signal)) return { says: `doesn't read a ${point.signal.toLowerCase()}` };
  }
  if (t === "AO" && point.signal && !c.ao.includes(point.signal)) return { says: `doesn't drive a ${point.signal.toLowerCase()}` };
  return undefined;
}

/**
 * A sensor's kinds as offered for a plant's analogue output (v0.9 E61, turning round v0.8 E341's *never forced*): only
 * those its signal can be. A voltage *Active voltage* only; a current *Loop-powered* or *Active current*; a resistance
 * *Passive* only. With no signal, all four.
 */
export function sensorKindsFor(signal: string | undefined): { value: SensorKind; label: string; hint: string }[] {
  const ok = ({ Resistance: ["passive"], Voltage: ["active-v"], Current: ["loop", "active-i"] } as Record<string, SensorKind[]>)[signal ?? ""];
  return ok ? ok.map((v) => SENSOR_KINDS.find((k) => k.value === v)!) : [...SENSOR_KINDS];
}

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
  return t.length > 2 ? "UIO" : t.length === 2 ? "UI" : t[0];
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
  // E696: only the universal channels whose device says they switch an output cover a DO.
  const uioDo = channelsOf(project).filter(({ module, channel }) => channelKind(module, channel) === "UIO" && takenTypes(project, module, channel).includes("DO")).length;
  if (uioDo && spare.DO < 0) {
    const take = Math.min(uioDo, -spare.DO);
    spare.DO += take;
    have.UIO -= take;
    cover("UIO", ["DI", "AI", "AO"]);
    have.UIO += take;
  } else cover("UIO", ["DI", "AI", "AO"]);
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
  // E710: the limit alone decides: amber below it, plain at or above.
  return sh.below ? "near" : "";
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
  if (!mightTake(project, m, ch).includes(type)) throw new OpError(`${ch.name} can't take ${point.name}: it needs a ${type}`);
  // Its device's capabilities (v0.8 E340, E341).
  const no = channelRefuses(project, m, ch, point);
  if (no) throw new OpError(`${channelName(m, ch)} ${no.says}`);
  const taken = pointOnChannel(project, channel);
  if (taken && !(taken.plant === plant && taken.point === point)) throw new OpError(`${ch.name} already has ${taken.point.name} on it`);
  point.channel = { module: m.id, point: ch.name };
  syncPlantViews(project);
}

/**
 * A module's channels kept in step with its terminals (E747, E748): what each terminal does where nothing's been said, and
 * how many channels it has as many as its terminals make, typed, pasted or deleted.
 */
export function channelsKept(module: PlantItem): void {
  giveChannelRoles(module);
  const n = (module.points ?? []).filter((q) => channelTypes(module, q).length).length;
  if (n && module.module && moduleType(module.module.type).channels) module.module.channels = n;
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
  for (const it of project.plant) if (it.module) (channelsKept(it), modulePorts(project, it));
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

/** Rename a system: its plant follows, and *Suggest*'s order. `join`, to a name another has: the two are one from then on. */
export function renameSystem(project: Project, from: string, to: string, join = false): void {
  const n = to.trim();
  const list = project.systems ?? [];
  if (!list.includes(from)) throw new OpError(`No system "${from}"`);
  if (!n) throw new OpError("A system needs a name");
  if (n !== from && list.includes(n) && !join) throw new OpError(`There's already a system "${n}"`);
  const as = (l: string[]) => [...new Set(l.includes(n) && n !== from ? l.filter((s) => s !== from) : l.map((s) => (s === from ? n : s)))];
  project.systems = as(list);
  if (project.suggest) project.suggest = { ...project.suggest, systems: as(project.suggest.systems) };
  for (const it of project.plant) if (it.system === from) it.system = n;
}

/** The systems put in an order, *Suggest*'s with them; `rows`, the plant in that order too, each system's as they were. */
export function orderSystems(project: Project, order: string[], rows = false): void {
  project.systems = [...order, ...(project.systems ?? []).filter((s) => !order.includes(s))];
  if (project.suggest) {
    const rest = project.suggest.systems.filter((s) => !order.includes(s));
    project.suggest = { ...project.suggest, systems: [...rest.filter((s) => s !== ""), ...order, ...rest.filter((s) => s === "")] };
  }
  if (!rows) return;
  const list = project.systems;
  const rank = (x: PlantItem) => (x.module ? -1 : x.system ? list.indexOf(x.system) : list.length);
  project.plant = project.plant.map((x, i) => ({ x, i })).sort((a, b) => rank(a.x) - rank(b.x) || a.i - b.i).map((y) => y.x);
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

/**
 * **How a plant connects is what its points are** (E724): a *Comms* point puts it on comms, an IO point hardwires it, both
 * are both. It's never asked: `connects` is kept for what reads it (Network's *To add*, the counts), worked out here. Its
 * protocol and its network are its comms point's, and go with it.
 */
export const commsPoint = (it: Pick<PlantItem, "points">): IoPoint | undefined => it.points?.find((q) => q.form === "comms" && !isLead(q.signal));
/**
 * What a comms point speaks, so a plant can have an IP port and a USB one. The point it's on its network by, its first
 * that's no lead, speaks the plant's own `protocol`, as Network reads it: kept there alone (R6). Any other's is its signal.
 */
export const protocolOf = (it: Pick<PlantItem, "points" | "protocol">, q: IoPoint): string => (q.form !== "comms" ? "" : commsPoint(it) === q ? (it.protocol ?? q.signal ?? "") : (q.signal ?? ""));
export function setProtocol(project: Project, plantId: string, name: string, protocol: string): void {
  const it = plantOnly(project, plantId);
  const q = it.points?.find((x) => x.name === name);
  if (q?.form !== "comms") return;
  const had = !!commsPoint(it);
  const v = protocol.trim();
  // The one it was on its network by takes what it spoke with it, so another that takes its place says its own.
  if (commsPoint(it) === q) delete it.protocol;
  if (v) q.signal = v;
  else delete q.signal;
  tidyConnects(it, had);
}
export function tidyConnects(it: PlantItem, had = false): void {
  if (it.module || it.equipment) return;
  const main = commsPoint(it);
  if (main) {
    it.connects = (it.points ?? []).some((q) => pointType(q.form)) ? "both" : "comms";
    // What it speaks is the plant's, in the one place: brought from its device's point, or from the point's own.
    if (main.signal) ((it.protocol = main.signal), delete main.signal);
  } else if (had) {
    delete it.connects;
    delete it.network;
    delete it.protocol;
  }
}
/** A comms point made on plant put on comms another way: dragged onto a network, imported, its device on one. */
export function ensureComms(it: PlantItem): void {
  if (it.module || it.equipment) return;
  if (!commsPoint(it)) {
    const blank = (it.points ?? []).find((q) => q.form === "none" && !q.pins.length && /^Point \d+$/.test(q.name));
    const have = new Set((it.points ?? []).filter((q) => q !== blank).map((q) => q.name));
    let name = "Comms";
    for (let i = 2; have.has(name); i++) name = `Comms ${i}`;
    if (blank) Object.assign(blank, { name, form: "comms" });
    else it.points = [...(it.points ?? []), { name, form: "comms", pins: [] }];
  }
  tidyConnects(it);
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
  if ((patch.connects && patch.connects !== "hardwired") || patch.network?.trim() || patch.protocol?.trim()) ensureComms(it);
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
  if (p.signal?.trim()) putSignal(point, p.signal);
  it.points = [...(it.points ?? []), point];
  tidyConnects(it);
  return point;
}

const plantLabelOf = (it: PlantItem) => plantLabel(it);

/**
 * A point's *Signal* put on it, in any usual way of saying it (E797, `readSignal`): the form it gives, and an analogue or a
 * power point's own word held with it. One that says nothing Ferrule knows is refused, with what it takes.
 */
function putSignal(p: IoPoint, typed: string): void {
  const t = ioTypeOf(p.form);
  const got = readSignal(t, typed, p.form);
  if (!got) {
    const list = t === "AI" || t === "AO" || t === "DI" || t === "DO" ? SIGNALS[t].map((x) => x.value) : t === "PWR" ? POWER_VOLTAGES : [];
    throw new OpError(list.length ? `${typed.trim()} isn't a signal for ${p.name}: ${list.join(", ")}` : `${p.name} has no signal: its form takes none`);
  }
  p.form = got.form;
  if (got.signal) p.signal = got.signal;
  else delete p.signal;
}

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
      // Named otherwise than its device has it, it's still that one of its points (30 Dec 2026, 12:37).
      const theirs = project.devices?.find((d) => d.id === it.device)?.points ?? [];
      const was = theirs.find((d) => d.name.toLowerCase() === (p.of ?? name).toLowerCase());
      if (theirs.some((d) => d.name.toLowerCase() === n.toLowerCase())) delete p.of;
      else if (was) p.of = was.name;
      renamePointRefs(project, it.id, name, n);
      renamePointDesign(project, it.id, name, n);
    }
  }
  if (patch.form !== undefined) {
    const had = p.form === "comms";
    p.form = patch.form;
    // A comms point has a network, not a channel.
    if (p.form === "comms") {
      delete p.channel;
      delete p.goesTo;
    }
    tidyConnects(it, had);
    // The roles the new form also has stay; the rest are cleared, to be set again (v0.6 E27).
    const kept = tidyRoles(p);
    if (kept.roles) p.roles = kept.roles;
    else delete p.roles;
    // A signal the new form hasn't goes (v0.6 E41), and an analogue point's always straight to its channel (E797).
    if (p.signal && p.form !== "comms" && !(VOLTAGE_FORMS.has(p.form) ? isPowerVoltage(p.signal) : signalsFor(it, p).includes(p.signal))) delete p.signal;
    if (straightOnly(p)) delete p.goesTo;
    // A point that can't be on or off (analogue, comms) can't be interlocked.
    if (!interlockable(p.form)) for (const x of project.plant) if (x.interlocks) x.interlocks = x.interlocks.filter((il) => !(x.id === it.id && il.point === p.name) && !il.when.some((c) => c.ref === `plant:${it.id}:${p.name}`));
  }
  if (patch.signal !== undefined) {
    // Any usual way of saying it (E797): a digital point's gives its form, the rest hold their word.
    const was = p.form;
    if (!patch.signal.trim()) delete p.signal;
    else if (it.module) throw new OpError(`${p.name} has no signal of its own: it's read from the point on it`);
    else putSignal(p, patch.signal);
    if (p.form !== was) {
      const kept = tidyRoles(p);
      if (kept.roles) p.roles = kept.roles;
      else delete p.roles;
    }
    // Made a pulse, it goes straight to its channel.
    if (straightOnly(p)) delete p.goesTo;
    // A power point's roles follow its voltage (v0.9 E611): one it no longer offers is cleared (R10).
    tidyPowerRoles(project, it);
    // Its sensor follows (v0.9 E61): one its signal can't be is cleared, and where one kind is left it's set.
    if (p.form === "analogue-out" && !it.module) {
      const kinds = sensorKindsFor(p.signal);
      if (p.sensor && !kinds.some((k) => k.value === p.sensor)) delete p.sensor;
      if (!p.sensor && p.signal && kinds.length === 1 && patch.sensor === undefined) p.sensor = kinds[0]!.value;
    }
  }
  if (patch.goesTo !== undefined) {
    if (patch.goesTo === "channel" || straightOnly(p)) delete p.goesTo;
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
    if (!t || goesTo(p) === "panel" || !m || !ch || !mightTake(project, m, ch).includes(t)) delete p.channel;
  } else delete p.channelWas;
  tidyDesign(project);
  syncPlantViews(project);
}

/** Remove a point; references to it are left for Check, as when one goes in Draft. */
export function deleteDesignPoint(project: Project, plantId: string, name: string): void {
  const it = plantOnly(project, plantId);
  const had = !!commsPoint(it);
  it.points = (it.points ?? []).filter((q) => q.name !== name);
  if (!it.points.length) delete it.points;
  tidyConnects(it, had);
  tidyDesign(project);
  syncPlantViews(project);
}

/** E698: a module by its tag, or, not drawn yet, its slot and type: *3 · UIO-16*. */
export function moduleLabel(project: Project, m: PlantItem): string {
  if (m.tag || !m.module) return plantLabelOf(m);
  const c = project.controllers?.find((x) => x.slots.some((s) => s.module === m.id));
  return c ? `${c.slots.findIndex((s) => s.module === m.id) + 1} · ${moduleTypeName(m.module)}` : plantLabelOf(m);
}

/** A channel as people say it: the module's tag and the channel's name, "A3-23 DI2". */
export function channelText(project: Project, ref: ChannelRef | undefined): string {
  if (!ref) return "";
  const m = project.plant.find((p) => p.id === ref.module);
  return m ? `${moduleLabel(project, m)} ${ref.point}` : "";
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
      // As typed, it says its own tag where the one it's copied from said that one's (E759).
      if (!it.descByTag && it.tag) it.description = onTag(it.description, src.tag, it.tag);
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
 * the template's own tags, each next moved on by `step`; or, `untagged`, one
 * with every tag left to give (v0.9 E823: the grid's). Nothing links back to
 * the template, nor to where it was saved from: what a plant in it was
 * plugged into there isn't here.
 */
export function insertDesignTemplate(
  project: Project,
  t: DesignTemplate,
  opts: { system?: string; copies?: number; step?: number; after?: string; untagged?: boolean } = {},
): { plant: PlantItem[]; untagged: number } {
  if (!t.plant.length) throw new OpError("That template has no rows");
  if (opts.system && !(project.systems ?? []).includes(opts.system)) throw new OpError(`No system "${opts.system}"`);
  for (const d of t.devices ?? []) {
    if (project.devices?.some((x) => x.id === d.id)) continue;
    project.devices ??= [];
    project.devices.push(clone(d));
  }
  const rows = t.plant.map((p) => {
    const it = plain(p);
    if (it.pluggedInto && !project.plant.some((x) => x.id === it.pluggedInto)) delete it.pluggedInto;
    return it;
  });
  return copyRows(project, rows, { copies: opts.copies ?? 1, step: opts.step ?? 1, first: 0, system: opts.system ?? "", after: opts.after, ...(opts.untagged ? { copies: 1, at: "blank" as const, tags: [rows.map(() => "")] } : {}) });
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
    if (!mightTake(project, c.module, c.channel).includes(t) || !free(c)) continue;
    const r = channelRefuses(project, c.module, c.channel, point);
    if (r) return `${channelName(c.module, c.channel)} ${r.says}`;
  }
  const raw = project.plant.some((m) => m.module && (m.points ?? []).some((ch) => mightTake(project, m, ch).includes(t)));
  if (!raw) return `the panel has no ${TYPE_WORDS[t]}`;
  return `every ${t} channel is taken`;
}

/**
 * A module channel's label (design-v0.4 §4): it follows the point on it
 * ("DPS1 flow"); a channel with no point keeps a label typed by hand.
 */
export function channelLabel(project: Project, module: PlantItem, channel: IoPoint): string {
  if (!module.module) return channel.label ?? "";
  // A port says the network that leaves it (E751), as a channel says its point.
  const net = channel.form === "comms" ? project.networks?.find((n) => n.port?.plant === module.id && n.port.group === channel.name) : undefined;
  if (net) return net.name;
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
  if (inPieces(project, item)) {
    const some = pointsLeft(project, item);
    return some.length ? `${some.map((q) => q.name).join(", ")} not drawn` : "";
  }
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

/** An interlock's conditions, all of them as they're to be (E810): one at least. */
export function setInterlockWhen(project: Project, plantId: string, id: string, when: Condition[], join: "and" | "or"): void {
  const it = getPlant(project, plantId);
  const il = it.interlocks?.find((x) => x.id === id);
  if (!il) throw new OpError("No such interlock");
  if (!when.length) throw new OpError("An interlock needs a condition: delete the interlock instead");
  if (when.length > MAX_CONDITIONS) throw new OpError(`An interlock has up to ${MAX_CONDITIONS} conditions`);
  for (const c of when) checkCondition(project, c, `plant:${it.id}:${il.point}`);
  il.when = when.map((c) => ({ ref: c.ref, on: c.on !== false }));
  if (il.when.length > 1) il.join = join;
  else delete il.join;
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
// Suggest (design-v0.4 §4): a proposal, shown on the channels themselves and worked with there (E731). It never runs by
// itself, and nothing's allocated until it's taken: all of it, a module's, or a point.

export interface Proposed {
  plant: string;
  point: string;
  /** The channel proposed; unset when nothing free can take it. */
  channel?: ChannelRef;
  /** Why it has none. */
  why?: string;
}
/** A point as *Suggest* keeps it: its plant and its name. */
export const pointKey = (plant: string, point: string) => `${plant}:${point}`;

/** What *Suggest* plans beside its answers. */
export interface SuggestFor {
  /** These points alone, as if they were all there is to place. */
  only?: ReadonlySet<string>;
  /** These left out, by hand or with their system. */
  out?: ReadonlySet<string>;
  /** Everything again, from nothing, but these, which stay on the channels they have. */
  again?: ReadonlySet<string>;
}

/**
 * A channel for each point still to allocate (or for them all again), as `answers` say (E731, turning round v0.9 E317's
 * *each module leaves its spare* as what it starts with): a type's own channels first, universal ones last (E699).
 *
 * - ***Systems together*:** each system whole on one module, on after the last along the rail, the next module where the one
 *   it's come to hasn't room (ruled 30 Dec 2026, 14:40: *in the order they go on*); one that has some on a module already
 *   goes there. Where that leaves some with no channel or parts more than it need, a system goes back to the first gap
 *   with room for it, on as few modules as it can be; and where their order would still part some, they're fitted the
 *   biggest first if that parts fewer, each module's still in their order.
 * - ***Modules in order*:** each point on the first free channel that takes it, each module full before the next.
 * - **The spare wanted** is kept over the controller, each kind of channel by itself, or on each module.
 */
export function suggestAllocation(project: Project, answers: SuggestAnswers = suggestAnswersOf(project), given: ReadonlySet<string> | SuggestFor = {}): Proposed[] {
  const { only, out: leave, again }: SuggestFor = given instanceof Set ? { only: given as ReadonlySet<string> } : (given as SuggestFor);
  const key = (m: string, c: string) => `${m}\u0000${c}`;
  const stays = (plant: PlantItem, q: IoPoint) => !!q.channel && (!again || again.has(pointKey(plant.id, q.name)));
  const had = new Set<string>();
  /** How many of each system's points each module has: its rest go there first. */
  const homes = new Map<string, Map<string, number>>();
  const settle = (of: typeof homes, system: string, module: string) => {
    const by = of.get(system) ?? of.set(system, new Map()).get(system)!;
    by.set(module, (by.get(module) ?? 0) + 1);
  };
  for (const g of systemGroups(project)) for (const it of g.plant) for (const q of it.points ?? []) if (stays(it, q)) (had.add(key(q.channel!.module, q.channel!.point)), settle(homes, groupKey(g), q.channel!.module));
  for (const it of project.plant) if (!it.module) for (const q of it.points ?? []) if (stays(it, q)) had.add(key(q.channel!.module, q.channel!.point));
  const channels = channelsOfInRailOrder(project).map((c) => ({ ...c, id: key(c.module.id, c.channel.name), rank: c.n === 1 ? 1 : c.n === 2 ? 2 : 3 }));
  type Ch = (typeof channels)[number];
  // The spare wanted, held back: counted over each kind of channel, or on each module, rounded up.
  const wanted = spareWanted(project) ?? 0;
  const lot = (c: Ch) => (answers.spare === "module" ? c.module.id : (channelKind(c.module, c.channel) ?? ""));
  const rooms = new Map<string, number>();
  for (const l of new Set(channels.map(lot))) {
    const its = channels.filter((c) => lot(c) === l);
    rooms.set(l, Math.max(0, its.filter((c) => !had.has(c.id)).length - Math.ceil((its.length * wanted) / 100)));
  }
  const takes = (c: Ch, q: IoPoint) => c.types.includes(pointType(q.form)!) && !channelRefuses(project, c.module, c.channel, q);
  type At = { plant: PlantItem; point: IoPoint };
  const keyOf = (x: At) => pointKey(x.plant.id, x.point.name);
  const groups = suggestGroups(project, answers, (plant, q) => !stays(plant, q) && !leave?.has(pointKey(plant.id, q.name)) && (!only || only.has(pointKey(plant.id, q.name))));
  const slot = new Map([...new Set(channels.map((c) => c.module.id))].map((id, i) => [id, i] as const));
  /**
   * One way of it: the systems fitted in the order given; each point's channel, and how many modules more than one each
   * they're over. `on`: never back past the module the one before it is on, for its kind of channel.
   */
  const fit = (order: typeof groups, on = false): { at: Map<string, Ch>; parted: number } => {
    const come = new Map<string, number>();
    const [taken, room] = [new Set(had), new Map(rooms)];
    const home = new Map([...homes].map(([k, v]) => [k, new Map(v)] as const));
    const at = new Map<string, Ch>();
    let parted = 0;
    const free = (q: IoPoint, rank: number, on?: string, used: ReadonlySet<string> = taken, left: ReadonlyMap<string, number> = room) =>
      channels.find((c) => c.rank === rank && (!on || c.module.id === on) && !used.has(c.id) && (left.get(lot(c)) ?? 0) > 0 && takes(c, q));
    const put = (x: At, c: Ch, system: string) => {
      taken.add(c.id);
      room.set(lot(c), room.get(lot(c))! - 1);
      settle(home, system, c.module.id);
      at.set(keyOf(x), c);
    };
    /** Those of some points a module has room for, in their order. */
    const onto = (some: At[], m: string, rank: number) => {
      const [used, left] = [new Set(taken), new Map(room)];
      return some.filter(({ point }) => {
        const c = free(point, rank, m, used, left);
        if (c) (used.add(c.id), left.set(lot(c), left.get(lot(c))! - 1));
        return !!c;
      });
    };
    for (const { key: system, points } of order) {
      if (answers.fill === "order") {
        for (const x of points) {
          const c = free(x.point, 1) ?? free(x.point, 2) ?? free(x.point, 3);
          if (c) put(x, c, system);
        }
        continue;
      }
      // Together: its own types' modules first, then what's left of it on universal inputs, then on universal IO.
      let rest = points;
      for (const rank of [1, 2, 3]) {
        const lots = rank === 1 ? (["DI", "DO", "AI", "AO"] as const).map((t) => rest.filter((x) => pointType(x.point.form) === t)) : [rest.filter((x) => channels.some((c) => c.rank === rank && takes(c, x.point)))];
        for (const some of lots) {
          const its = home.get(system);
          const kind = rank === 1 && some.length ? pointType(some[0]!.point.form)! : String(rank);
          let mods = [...new Set(channels.filter((c) => c.rank === rank).map((c) => c.module.id))].map((id, i) => ({ id, i, has: its?.get(id) ?? 0 })).filter((x) => !on || x.has || slot.get(x.id)! >= (come.get(kind) ?? 0)).sort((a, b) => b.has - a.has || a.i - b.i).map((x) => x.id);
          // Whole where one has room for it; else as much as any will take, and the same again for what's over.
          for (let over = some, n = 0; over.length && mods.length; n++) {
            const fits = mods.map((m) => ({ m, some: onto(over, m, rank) }));
            const best = fits.find((f) => f.some.length === over.length) ?? fits.reduce((a, f) => (f.some.length > a.some.length ? f : a));
            if (!best.some.length) break;
            for (const x of best.some) put(x, free(x.point, rank, best.m)!, system);
            come.set(kind, Math.max(come.get(kind) ?? 0, slot.get(best.m)!));
            if (n) parted++;
            over = over.filter((x) => !best.some.includes(x));
            mods = mods.filter((m) => m !== best.m);
          }
        }
        rest = rest.filter((x) => !at.has(keyOf(x)));
      }
    }
    return { at, parted };
  };
  let best = fit(groups);
  if (answers.fill !== "order") {
    if (best.parted) {
      const other = fit([...groups].sort((a, b) => b.points.length - a.points.length));
      if (other.at.size >= best.at.size && other.parted < best.parted) best = { ...other, at: inTheirOrder(other.at) };
    }
    const along = fit(groups, true);
    if (along.at.size >= best.at.size && along.parted <= best.parted) best = along;
  }
  /** Each module's channels given out again in the systems' own order, where each takes what comes to it. */
  function inTheirOrder(at: Map<string, Ch>): Map<string, Ch> {
    const out = new Map(at);
    for (const m of new Set([...at.values()].map((c) => c.module.id))) for (const rank of [1, 2, 3]) {
      const mine = groups.flatMap((g) => g.points).filter((x) => at.get(keyOf(x))?.module.id === m && at.get(keyOf(x))!.rank === rank);
      const slots = channels.filter((c) => mine.some((x) => at.get(keyOf(x)) === c));
      if (mine.every((x, i) => takes(slots[i]!, x.point))) mine.forEach((x, i) => out.set(keyOf(x), slots[i]!));
    }
    return out;
  }
  const used = new Set([...had, ...[...best.at.values()].map((c) => c.id)]);
  return groups.flatMap((g) => g.points).map((x): Proposed => {
    const c = best.at.get(keyOf(x));
    if (c) return { plant: x.plant.id, point: x.point.name, channel: { module: c.module.id, point: c.channel.name } };
    const able = channels.filter((c) => takes(c, x.point));
    const why = !able.length ? (noChannelReason(project, x.point) ?? "no channel here takes it") : able.some((c) => !used.has(c.id)) ? `what's left is your ${wanted} % spare` : "every channel that takes it is taken";
    return { plant: x.plant.id, point: x.point.name, why };
  });
}

/** The systems a plan parts over modules that could have had them whole, with the modules each is on, in rail order. */
export function suggestSplits(project: Project, lines: readonly Proposed[], again?: ReadonlySet<string>): { system: string; modules: string[] }[] {
  const at = new Map(lines.map((l) => [pointKey(l.plant, l.point), l.channel] as const));
  const rail = channelsOfInRailOrder(project);
  const kind = new Map(rail.map((c) => [`${c.module.id}|${c.channel.name}`, channelKind(c.module, c.channel)] as const));
  const order = [...new Set(rail.map((c) => c.module.id))];
  return systemGroups(project).flatMap((g) => {
    const by = new Map<string, Set<string>>();
    for (const p of g.plant) for (const q of p.points ?? []) {
      const k = pointKey(p.id, q.name);
      const ref = at.has(k) ? at.get(k) : !again || again.has(k) ? q.channel : undefined;
      const t = ref && kind.get(`${ref.module}|${ref.point}`);
      if (t) by.set(t, (by.get(t) ?? new Set()).add(ref.module));
    }
    const over = [...by.values()].filter((m) => m.size > 1);
    return over.length ? [{ system: groupKey(g), modules: order.filter((m) => over.some((x) => x.has(m))) }] : [];
  });
}

/** The systems a plan has gone back to a gap for: on a module before one that a system ahead of it is on, for the same kind of channel. */
export function suggestBack(project: Project, answers: SuggestAnswers, lines: readonly Proposed[]): string[] {
  const at = new Map(lines.map((l) => [pointKey(l.plant, l.point), l.channel] as const));
  const rail = channelsOfInRailOrder(project);
  const kind = new Map(rail.map((c) => [`${c.module.id}|${c.channel.name}`, channelKind(c.module, c.channel) ?? ""] as const));
  const slot = new Map([...new Set(rail.map((c) => c.module.id))].map((id, i) => [id, i] as const));
  const come = new Map<string, number>();
  const out: string[] = [];
  for (const g of suggestGroups(project, answers, (p, q) => at.has(pointKey(p.id, q.name)))) {
    const mine = g.points.flatMap((x) => { const ref = at.get(pointKey(x.plant.id, x.point.name)); return ref ? [{ k: kind.get(`${ref.module}|${ref.point}`)!, i: slot.get(ref.module)! }] : []; });
    if (mine.some((x) => x.i < (come.get(x.k) ?? 0))) out.push(g.key);
    for (const x of mine) come.set(x.k, Math.max(come.get(x.k) ?? 0, x.i));
  }
  return out;
}

/** What *Suggest* goes by (v0.9 E298, E731): the order within each system, how the modules fill, where the spare's kept. */
export const SUGGEST_WITHIN: { key: SuggestAnswers["within"]; label: string }[] = [
  { key: "listed", label: "As listed" },
  { key: "tag", label: "Tag" },
  { key: "description", label: "Description" },
  { key: "type", label: "Type" },
];
export const SUGGEST_FILL: { key: SuggestAnswers["fill"]; label: string; hint: string }[] = [
  { key: "together", label: "Systems together", hint: "Each system whole on one module, on after the last. It goes back to a gap only where the modules would run out" },
  { key: "order", label: "Modules in order", hint: "Each module filled before the next, in the systems' order" },
];
export const SUGGEST_SPARE: { key: NonNullable<SuggestAnswers["spare"]>; label: string; hint: string }[] = [
  { key: "over", label: "Over the controller", hint: "Counted over each kind of channel: a module can be full, the spare on whichever has it" },
  { key: "module", label: "On each module", hint: "Every module leaves its share, so each has room for what's added near it" },
];
/** A system's key in *Suggest*'s order: its name, `""` for *No system*, the panel's own apart. */
export const PANEL_GROUP = "\u0000panel";
const groupKey = (g: { name: string; panel?: true }) => (g.panel ? PANEL_GROUP : g.name);

/**
 * *Suggest*'s answers (v0.9 E298, E731): the project's, kept from the last time any of it was taken; to start, the systems
 * in the project's own order, each one's plant as it's listed, each system together, the spare over the controller.
 */
export function suggestAnswersOf(project: Project): SuggestAnswers {
  // To start, the systems in the project's own order (the designer's), the panel's first and *No system* last.
  const names = systemOrder(project);
  const saved = project.suggest;
  // Kept only where it's been dragged into another order: else it's the project's, whatever that becomes.
  const systems = saved ? [...saved.systems.filter((n) => names.includes(n)), ...names.filter((n) => !saved.systems.includes(n))] : names;
  // Answers kept before the spare was one of them were given to the old window: the systems' order alone is taken from them.
  return { systems, within: saved?.spare ? saved.within : "listed", fill: saved?.spare ? saved.fill : "together", spare: saved?.spare ?? "over" };
}
/** The systems as the project has them, the panel's own first and *No system* last. */
const systemOrder = (project: Project): string[] => systemGroups(project).map(groupKey).map((n, i) => ({ n, i })).sort((a, b) => rankOf(a.n) - rankOf(b.n) || a.i - b.i).map((x) => x.n);
/** The panel's own first, *No system* last. */
const rankOf = (n: string) => (n === PANEL_GROUP ? 0 : n === "" ? 2 : 1);

/** Each system's points still to place (v0.9 E298), by its key, the systems in the answers' order, each system's plant in its order. */
export function suggestGroups(project: Project, answers: SuggestAnswers, /** Those to place: any with no channel, unless it says. */ placing: (plant: PlantItem, point: IoPoint) => boolean = (_p, q) => !q.channel): { key: string; points: { plant: PlantItem; point: IoPoint }[] }[] {
  const groups = systemGroups(project);
  const rank = new Map(answers.systems.map((n, i) => [n, i]));
  const ordered = groups.map((g, i) => ({ g, i })).sort((a, b) => (rank.get(groupKey(a.g)) ?? 1e6 + a.i) - (rank.get(groupKey(b.g)) ?? 1e6 + b.i));
  return ordered
    .map(({ g }) => ({ key: groupKey(g), points: (answers.within === "listed" ? g.plant : sortPlant(project, g.plant, answers.within)).flatMap((plant) => (plant.points ?? []).filter((point) => needsChannel(point) && placing(plant, point)).map((point) => ({ plant, point }))) }))
    .filter((x) => x.points.length);
}

/**
 * Take a proposal, or the lines of it picked: each allocated as if it was picked by hand. One already on a channel moves
 * (*Everything again*): they're all off theirs first, so any can have any other's; one with no room keeps its own where
 * nothing's had it. The answers are kept in the project (v0.9 E298), so the next goes the same way.
 */
export function acceptSuggestion(project: Project, lines: readonly Proposed[], answers?: SuggestAnswers): number {
  if (answers) {
    const own = systemOrder(project).join("\n") === answers.systems.join("\n");
    project.suggest = { systems: own ? [] : [...answers.systems], within: answers.within, fill: answers.fill, spare: answers.spare ?? "over" };
  }
  const was = new Map<Proposed, ChannelRef>();
  for (const l of lines) {
    const q = project.plant.find((p) => p.id === l.plant)?.points?.find((x) => x.name === l.point);
    if (q?.channel) (was.set(l, q.channel), allocate(project, l.plant, l.point, null));
  }
  let n = 0;
  for (const l of lines) if (l.channel) (allocate(project, l.plant, l.point, l.channel), n++);
  for (const [l, ref] of was) if (!l.channel && !pointOnChannel(project, ref)) allocate(project, l.plant, l.point, ref);
  return n;
}
