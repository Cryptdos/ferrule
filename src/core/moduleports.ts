/**
 * What a host, an adapter or a power supply has (E751, ruled 30 Dec 2026, 14:20: setting a host's IO up a terminal at a
 * time "isn't going well"): its power in and out, and how many ports it has of each kind, each a point of its own. A count
 * set makes them, named on from the first with their terminals; a lower one takes the last off. And any module's comms
 * point is a port, one a network can leave, with nothing to tick.
 */
import { OpError, freePinKey, freshNumber, getPlant, plantLabel, renamePin, renamePointRefs, updatePin, updatePlant } from "./ops";
import { renamePointDesign } from "./design";
import { portNamed } from "./points";
import { PORT_KINDS, type IoPoint, type PinInfo, type PinRole, type PlantItem, type PointForm, type PortKind, type Project } from "./model";
import { runOf, viewsOf } from "./modules";

/** A kind of port a module can have. */
export type PortSort = "ethernet" | "rs485" | "rs232" | "usb" | "fibre" | "mbus" | "knx" | "dali";
export const PORT_SORTS: { sort: PortSort; label: string; /** The first one's name, where it has none yet. */ first: string; /** Its terminals, where it isn't a socket. */ terms?: string; shownAs?: PortKind; why: string }[] = [
  { sort: "ethernet", label: "Ethernet", first: "eth0", shownAs: "ethernet", why: "How many Ethernet ports it has. Each is a port a LAN can leave" },
  { sort: "rs485", label: "RS-485", first: "RS485 1", terms: "A- B+ GND", why: "How many RS-485 ports it has. Each is one a bus can leave" },
  { sort: "rs232", label: "RS-232", first: "RS232 1", terms: "TX RX GND", why: "How many RS-232 ports it has" },
  { sort: "usb", label: "USB", first: "USB1", shownAs: "usb-a", why: "How many USB sockets it has" },
  { sort: "fibre", label: "Fibre", first: "SFP1", shownAs: "fibre", why: "How many fibre ports it has" },
  { sort: "mbus", label: "M-Bus", first: "MBUS 1", terms: "M+ M-", why: "How many M-Bus ports it has" },
  { sort: "knx", label: "KNX TP", first: "KNX 1", terms: "KNX+ KNX-", why: "How many KNX lines it has" },
  { sort: "dali", label: "DALI", first: "DALI 1", terms: "DA+ DA-", why: "How many DALI lines it has" },
];
/** The usual terminals of a kind that has some, to pick from. */
export const SORT_TERMS: Partial<Record<PortSort, string[]>> = {
  rs485: ["A- B+ GND", "A- B+", "A- B+ 0V", "+ - G"],
  rs232: ["TX RX GND", "TX RX RTS CTS GND"],
  mbus: ["M+ M-"],
  knx: ["KNX+ KNX-"],
  dali: ["DA+ DA-"],
};
export const sortInfo = (s: PortSort) => PORT_SORTS.find((x) => x.sort === s)!;

export interface ModPort {
  name: string;
  sort: PortSort;
  pins: string[];
  /** The point it is, where it has one of its own. */
  point?: IoPoint;
  /** Named as a port (*eth1*), but a terminal still, or on a point with others. */
  plain?: true;
}
const shownSort = (k: PortKind | undefined): PortSort | undefined => (k === "ethernet" || k === "fibre" ? k : k ? "usb" : undefined);
/** The kind of port some terminals are, by what they're called. */
function sortOf(item: PlantItem, name: string, pins: string[]): PortSort {
  const ids = pins.map((t) => (item.pins?.[t]?.id ?? "").toUpperCase());
  if (ids.some((x) => /^M[+-]$/.test(x)) || /\bM-?BUS\b/i.test(name)) return "mbus";
  if (ids.some((x) => /^DA[+-]$/.test(x)) || /DALI/i.test(name)) return "dali";
  if (ids.some((x) => /^KNX/.test(x)) || /KNX/i.test(name)) return "knx";
  return /232/.test(name) || ids.includes("TX") ? "rs232" : "rs485";
}
/** Every port a module has, in the order its terminals are: each comms point one, but sockets each their own. */
export function portsOf(item: PlantItem): ModPort[] {
  const out: ModPort[] = [];
  const taken = new Set<string>();
  const socket = (t: string): PortSort | undefined => shownSort(item.pins?.[t]?.shownAs ?? portNamed(item.pins?.[t]?.id ?? ""));
  for (const q of item.points ?? []) {
    if (q.form !== "comms" || !q.pins.length) continue;
    const socks = q.pins.filter(socket);
    for (const t of socks) {
      const own = q.pins.length === 1;
      const shown = !!item.pins?.[t]?.shownAs;
      out.push({ name: own && shown ? q.name : item.pins?.[t]?.id?.trim() || q.name, sort: socket(t)!, pins: [t], ...(own ? { point: q } : {}), ...(own && shown ? {} : { plain: true as const }) });
    }
    const rest = q.pins.filter((t) => !socks.includes(t));
    if (rest.length) out.push({ name: q.name, sort: sortOf(item, q.name, rest), pins: rest, point: q });
    q.pins.forEach((t) => taken.add(t));
  }
  const on = new Set((item.points ?? []).flatMap((q) => q.pins));
  for (const t of item.terminals) {
    const s = !on.has(t) && !taken.has(t) ? socket(t) : undefined;
    if (s) out.push({ name: item.pins?.[t]?.id?.trim() || t.replace(/^~/, ""), sort: s, pins: [t], ...(item.pins?.[t]?.shownAs ? {} : { plain: true as const }) });
  }
  const at = (p: ModPort) => item.terminals.indexOf(p.pins[0]!);
  return out.sort((a, b) => at(a) - at(b));
}

/** The name after one: *eth0*, *eth1*; *COM A*, *COM B*; *PRIMARY*, *PRIMARY 2*. */
export function nameAfter(name: string): string {
  const n = /^(.*?)(\d+)(\D*)$/.exec(name);
  if (n) return `${n[1]}${String(Number(n[2]) + 1).padStart(n[2]!.length, "0")}${n[3]}`;
  const l = /^(.*[ _-])([A-Y])$/i.exec(name);
  if (l) return `${l[1]}${String.fromCharCode(l[2]!.charCodeAt(0) + 1)}`;
  return `${name} 2`;
}
const wordsOf = (v: string) => [...new Set(v.trim().split(/\s+/).filter(Boolean))];

/**
 * Its views kept on what they show as its points change: one that ran to the end, or past where some went in, takes the
 * new ones; one drawn while it had no points at all takes them all.
 */
export function keepingRuns(project: Project, item: PlantItem, change: () => void): void {
  const old = (item.points ?? []).map((q) => q.name);
  const views = viewsOf(project, item.id).map((v) => ({ el: v.el, names: (() => { const r = runOf(v.el); return r ? old.slice(r.first, r.first + r.count) : []; })() }));
  change();
  const now = (item.points ?? []).map((q) => q.name);
  if (!now.length) return;
  const had = new Set(old);
  views.forEach((v, i) => {
    if (!old.length) {
      if (i === 0) (v.el.params.first = 0), (v.el.params.count = now.length);
      return;
    }
    const at = v.names.map((n) => now.indexOf(n)).filter((k) => k >= 0);
    if (!at.length) return;
    const first = Math.min(...at);
    let last = Math.max(...at);
    while (last + 1 < now.length && !had.has(now[last + 1]!)) last++;
    v.el.params.first = first;
    v.el.params.count = last - first + 1;
  });
}

/** A point put in its place in a module's list: after another, or at its end. */
function putPoint(item: PlantItem, q: IoPoint, after?: IoPoint): void {
  const list = [...(item.points ?? [])];
  const i = after ? list.indexOf(after) : -1;
  list.splice(i >= 0 ? i + 1 : list.length, 0, q);
  item.points = list;
}
/** A terminal put in its place, with what's said of it. Returns its key. */
function putPin(item: PlantItem, key: string, pin: PinInfo, after?: string): string {
  const i = after ? item.terminals.indexOf(after) : -1;
  const list = [...item.terminals];
  list.splice(i >= 0 ? i + 1 : list.length, 0, key);
  item.terminals = list;
  item.pins = { ...(item.pins ?? {}), [key]: pin };
  return key;
}
const mustBe = (project: Project, id: string): PlantItem => {
  const item = getPlant(project, id);
  if (!item.module) throw new OpError(`${plantLabel(item)} isn't a controller's module`);
  return item;
};
const netsOn = (project: Project, id: string, name: string) => (project.networks ?? []).filter((n) => n.port?.plant === id && n.port.group === name);

/** What a new port of a kind is made with, till it has one to go by. */
export interface PortHow {
  first?: string;
  terms?: string;
  shownAs?: PortKind;
}
/** How many ports of a kind it has, set. */
export function setPorts(project: Project, id: string, sort: PortSort, n: number, how: PortHow = {}): void {
  const item = mustBe(project, id);
  plainPorts(project, id, sort);
  const want = Math.max(0, Math.min(48, Math.floor(n)));
  const have = portsOf(item).filter((p) => p.sort === sort);
  const info = sortInfo(sort);
  if (want < have.length) {
    const off = have.slice(want);
    for (const p of off) {
      const net = netsOn(project, id, p.name)[0];
      if (net) throw new OpError(`${net.name} leaves ${p.name}: move it to another port first`);
    }
    const pins = new Set(off.flatMap((p) => p.pins));
    keepingRuns(project, item, () => {
      item.points = (item.points ?? []).map((q) => ({ ...q, pins: q.pins.filter((t) => !pins.has(t)) })).filter((q) => q.pins.length || !off.some((p) => p.point?.name === q.name));
      item.terminals = item.terminals.filter((t) => !pins.has(t));
      for (const t of pins) delete item.pins?.[t];
    });
  } else if (want > have.length) {
    const shown = info.shownAs && (item.pins?.[have[0]?.pins[0] ?? ""]?.shownAs ?? how.shownAs ?? info.shownAs);
    const terms = have.length ? have[0]!.pins.map((t) => item.pins?.[t]?.id ?? "") : wordsOf(how.terms ?? info.terms ?? "");
    const taken = new Set([...(item.points ?? []).map((q) => q.name), ...have.map((p) => p.name)].map((x) => x.toLowerCase()));
    let name = have.length ? nameAfter(have[have.length - 1]!.name) : how.first?.trim() || info.first;
    let last = have[have.length - 1];
    keepingRuns(project, item, () => {
      for (let i = have.length; i < want; i++) {
        while (taken.has(name.toLowerCase())) name = nameAfter(name);
        taken.add(name.toLowerCase());
        const pins: string[] = [];
        let after = last?.pins[last.pins.length - 1];
        if (shown) pins.push(putPin(item, freePinKey(item, `~${name.replace(/\s+/g, "")}`), { id: name, group: name, shownAs: shown }, after));
        else for (const t of terms) pins.push((after = putPin(item, freshNumber(item), { ...(t ? { id: t } : {}), group: name, port: true }, after)));
        const q: IoPoint = { name, form: "comms", pins };
        putPoint(item, q, last?.point && item.points?.find((x) => x.name === last!.point!.name));
        last = { name, sort, pins, point: q };
        name = nameAfter(name);
      }
    });
  }
  updatePlant(project, id, {});
}

/** A port renamed: its point, what's written over it and on it, and the network that leaves it. */
export function renamePort(project: Project, item: PlantItem, port: ModPort, to: string): void {
  const v = to.trim();
  if (!v || v === port.name) return;
  if ((item.points ?? []).some((q) => q !== port.point && q.name === v)) throw new OpError(`There's already a point ${v}`);
  const socket = !!item.pins?.[port.pins[0]!]?.shownAs;
  if (port.point) nameFollows(project, item, port.name, v);
  if (socket) {
    const key = port.pins[0]!;
    const k = freePinKey(item, `~${v.replace(/\s+/g, "")}`, key);
    if (k !== key) renamePin(project, item, key, k);
    item.pins = { ...item.pins, [k]: { ...item.pins![k]!, id: v } };
  }
}
/** What goes by a module's point's name, as it's renamed: what names it, its terminals' group, the network on it. */
export function nameFollows(project: Project, item: PlantItem, from: string, to: string): void {
  const q = item.points?.find((x) => x.name === from);
  if (!q) return;
  renamePointRefs(project, item.id, from, to);
  renamePointDesign(project, item.id, from, to);
  groupFollows(project, item, from, to);
  q.name = to;
}
/** A module's terminals headed by a point's name go on being, as it's renamed; a network that leaves it with them. */
export function groupFollows(project: Project, item: PlantItem, from: string, to: string): void {
  for (const pin of Object.values(item.pins ?? {})) if (pin.group === from) pin.group = to;
  for (const n of netsOn(project, item.id, from)) n.port = { plant: item.id, group: to };
}
/** The first of a kind's named, the rest counted on from it. */
export function namePorts(project: Project, id: string, sort: PortSort, first: string): void {
  const item = mustBe(project, id);
  plainPorts(project, id, sort);
  const ports = portsOf(item).filter((p) => p.sort === sort);
  const names: string[] = [];
  let n = first.trim();
  if (!n) throw new OpError("A port needs a name");
  for (const _p of ports) names.push(n), (n = nameAfter(n));
  const others = new Set((item.points ?? []).filter((q) => !ports.some((p) => p.point === q)).map((q) => q.name.toLowerCase()));
  const clash = names.find((x) => others.has(x.toLowerCase()));
  if (clash) throw new OpError(`There's already a point ${clash}`);
  // Aside first, so one can take another's name.
  ports.forEach((p, i) => p.point && (nameFollows(project, item, p.name, `\u0001${i}`), (p.name = `\u0001${i}`)));
  ports.forEach((p, i) => renamePort(project, item, p, names[i]!));
  updatePlant(project, id, {});
}

/** The terminals some ports have, by name: theirs renamed in order, more put after them, or their last taken off. */
function setTerms(item: PlantItem, q: IoPoint, words: string[], pin: (name: string) => PinInfo): void {
  const own = [...q.pins];
  words.forEach((w, i) => {
    if (own[i]) item.pins = { ...(item.pins ?? {}), [own[i]!]: { ...(item.pins?.[own[i]!] ?? {}), id: w } };
    else own.push(putPin(item, freshNumber(item), pin(w), own[own.length - 1]));
  });
  const off = new Set(own.slice(words.length).filter((t) => !(item.points ?? []).some((x) => x !== q && x.pins.includes(t))));
  item.terminals = item.terminals.filter((t) => !off.has(t));
  for (const t of off) delete item.pins?.[t];
  q.pins = own.slice(0, words.length);
}
/** What each port of a kind has for terminals. */
export function setPortTerms(project: Project, id: string, sort: PortSort, text: string): void {
  const item = mustBe(project, id);
  const words = wordsOf(text);
  if (!words.length) throw new OpError("A port has at least one terminal");
  for (const p of portsOf(item)) if (p.sort === sort && p.point && !item.pins?.[p.pins[0]!]?.shownAs) setTerms(item, p.point, words, (w) => ({ id: w, group: p.name, port: true }));
  updatePlant(project, id, {});
}
/** What a kind's sockets are drawn as: a USB port's A, B, Micro-B or C. */
export function setSockets(project: Project, id: string, sort: PortSort, kind: PortKind): void {
  const item = mustBe(project, id);
  for (const p of portsOf(item)) if (p.sort === sort) for (const t of p.pins) item.pins = { ...item.pins, [t]: { ...item.pins![t]!, shownAs: kind } };
  updatePlant(project, id, {});
}

/** Its terminals named as ports that aren't yet (*eth1* typed as a name, or two on one point). */
export const namedAsPorts = (item: PlantItem): ModPort[] => portsOf(item).filter((p) => p.plain);
/** Those made ports: each a socket on a point of its own, its number let go; their wires and views stay. */
export function plainPorts(project: Project, id: string, sort?: PortSort): void {
  const item = mustBe(project, id);
  const some = portsOf(item).filter((p) => p.plain && (!sort || p.sort === sort));
  if (!some.length) return;
  for (const p of some) {
    const t = p.pins[0]!;
    const kind = item.pins?.[t]?.shownAs ?? portNamed(item.pins?.[t]?.id ?? "")!;
    const { port: _p, ...pin } = item.pins?.[t] ?? {};
    item.pins = { ...(item.pins ?? {}), [t]: { ...pin, shownAs: kind } };
    ownPoint(project, item, t, p.name);
  }
  updatePlant(project, id, {});
}
/** A socket on a point of its own, named as it is: off any it shared, which goes with its last. Its number's let go. */
function ownPoint(project: Project, item: PlantItem, t: string, as: string): void {
  keepingRuns(project, item, () => {
    const was = (item.points ?? []).find((q) => q.pins.includes(t));
    let name = as;
    while ((item.points ?? []).some((q) => q !== was && q.name.toLowerCase() === name.toLowerCase())) name = nameAfter(name);
    const key = freePinKey(item, `~${name.replace(/\s+/g, "")}`, t);
    if (key !== t) renamePin(project, item, t, key);
    const { port: _p, ...pin } = item.pins?.[key] ?? {};
    item.pins = { ...item.pins, [key]: { ...pin, id: name, group: name } };
    if (was && was.pins.length === 1) {
      nameFollows(project, item, was.name, name);
      was.form = "comms";
      return;
    }
    if (was) was.pins = was.pins.filter((x) => x !== key);
    putPoint(item, { name, form: "comms", pins: [key] }, was ?? before(item, key));
  });
}
/** The point the nearest terminal before one is on, so a point goes where its terminal is. */
function before(item: PlantItem, key: string): IoPoint | undefined {
  for (let i = item.terminals.indexOf(key) - 1; i >= 0; i--) {
    const q = (item.points ?? []).find((x) => x.pins.includes(item.terminals[i]!));
    if (q) return q;
  }
  return undefined;
}

/** What a power terminal does, by its name, where that says it. */
export function powerRole(name: string): PinRole | undefined {
  const n = name.trim().toUpperCase().replace(/−/g, "-");
  if (/^(\+|\+V|V\+|\+?24V|\+?12V|=\/~|~\/=|DC\+|P)$/.test(n)) return "+v";
  if (/^(-|0V|0|V-|-V|DC-|GND|M)$/.test(n)) return "0v";
  if (/^(L|L1|L2|L3|G|~|U|V|W)$/.test(n)) return "line";
  if (/^(N|G0)$/.test(n)) return "neutral";
  if (/^(E|PE|⏚|⊥|EARTH)$/.test(n)) return "earth";
  return n === "FE" ? "fe" : undefined;
}
/** A module's power sets, to pick from. */
export const POWER_SETS: { text: string; says: string }[] = [
  { text: "+V 0V ⏚", says: "DC, with its earth" },
  { text: "+V 0V", says: "DC" },
  { text: "G G0 ⏚", says: "24 V AC, with its earth" },
  { text: "G G0", says: "24 V AC" },
  { text: "L N E", says: "mains" },
];
const DIRS: Record<"in" | "out", { form: PointForm; name: string }> = { in: { form: "supply-in", name: "Power" }, out: { form: "supply-out", name: "Power out" } };
export const powerPoint = (item: PlantItem, dir: "in" | "out"): IoPoint | undefined => (item.points ?? []).find((q) => q.form === DIRS[dir].form);
/** A module's power terminals in words, *+V 0V ⏚*; none, "". */
export const powerText = (item: PlantItem, dir: "in" | "out"): string => (powerPoint(item, dir)?.pins ?? []).map((t) => item.pins?.[t]?.id?.trim() || t).join(" ");
/** Its power in, or out, set by its terminals' names; what each does by its name, where that says; none, taken off. */
export function setModulePower(project: Project, id: string, dir: "in" | "out", text: string): void {
  const item = mustBe(project, id);
  const words = wordsOf(text);
  const { form, name } = DIRS[dir];
  keepingRuns(project, item, () => {
    let q = powerPoint(item, dir);
    if (!words.length) {
      if (!q) return;
      const off = new Set(q.pins.filter((t) => !(item.points ?? []).some((x) => x !== q && x.pins.includes(t))));
      item.points = (item.points ?? []).filter((x) => x !== q);
      item.terminals = item.terminals.filter((t) => !off.has(t));
      for (const t of off) delete item.pins?.[t];
      return;
    }
    if (!q) {
      let n = name;
      while ((item.points ?? []).some((x) => x.name === n)) n = nameAfter(n);
      q = { name: n, form, pins: [] };
      // Power goes first, as it's drawn and as most datasheets have it; power out after it.
      const after = dir === "out" ? powerPoint(item, "in") : undefined;
      const list = [...(item.points ?? [])];
      list.splice(after ? list.indexOf(after) + 1 : 0, 0, q);
      item.points = list;
      const first = after?.pins[after.pins.length - 1];
      const made: string[] = [];
      for (const w of words) made.push(putPin(item, freshNumber(item), { id: w, group: n }, made[made.length - 1] ?? first));
      if (!first) item.terminals = [...made, ...item.terminals.filter((t) => !made.includes(t))];
      q.pins = made;
    } else setTerms(item, q, words, (w) => ({ id: w, group: q!.name }));
    // Each does what its name says; one renamed to a name that doesn't, what it did.
    const roles: Record<string, PinRole> = {};
    q.pins.forEach((t, i) => { const r = powerRole(words[i]!) ?? q!.roles?.[t]; if (r) roles[t] = r; });
    if (Object.keys(roles).length) q.roles = roles;
    else delete q.roles;
  });
  updatePlant(project, id, {});
}

/**
 * A module's comms points kept as the ports they are: each terminal in the point's group, and marked as a serial port's
 * where it isn't a socket, so a network can leave it. A group typed by hand stays; a point that's no longer comms is no
 * port, and a network that left it leaves it.
 */
export function modulePorts(project: Project, item: PlantItem): void {
  if (!item.module) return;
  const names = new Set((item.points ?? []).map((q) => q.name));
  for (const q of item.points ?? [])
    for (const t of q.pins) {
      const pin = item.pins?.[t] ?? {};
      if (q.form === "comms") {
        const group = pin.group || q.name;
        const port = !pin.shownAs;
        if (pin.group === group && !!pin.port === port) continue;
        const { port: _was, ...rest } = pin;
        item.pins = { ...(item.pins ?? {}), [t]: { ...rest, group, ...(port ? { port: true as const } : {}) } };
      } else if (pin.port && names.has(pin.group ?? "")) {
        delete pin.port;
        for (const n of netsOn(project, item.id, pin.group!)) delete n.port;
      }
    }
}

/** A terminal of a module named: one named as a port is one, at once, on a point of its own; a port renamed takes its point along. */
export function nameTerminal(project: Project, id: string, key: string, name: string): string {
  const item = mustBe(project, id);
  const port = portsOf(item).find((p) => p.pins.includes(key) && item.pins?.[key]?.shownAs);
  const v = name.trim();
  if (port?.point && port.point.pins.length === 1 && v) {
    renamePort(project, item, port, v);
    updatePlant(project, id, {});
    return item.terminals.find((t) => item.pins?.[t]?.id === v && !!item.pins[t]!.shownAs) ?? key;
  }
  const at = item.terminals.indexOf(key);
  updatePin(project, id, key, { id: v });
  key = item.terminals[at] ?? key;
  const now = portsOf(item).find((p) => p.pins.includes(key) && p.plain);
  if (!now || !portNamed(v)) return key;
  // Named so only where nothing else says what it is: on no point, or on a comms one.
  const q = (item.points ?? []).find((x) => x.pins.includes(key));
  if (q && q.form !== "comms" && q.form !== "none") return key;
  plainPorts(project, id, now.sort);
  return item.terminals[at] ?? key;
}
export const socketKinds = (sort: PortSort) => PORT_KINDS.filter((k) => shownSort(k.value) === sort);

/** Terminals of a module taken off (its grid's rows deleted): one wired on a sheet is crossed out there (v0.9 E232), a point with none left goes. */
export function deleteTerminals(project: Project, id: string, keys: string[]): void {
  const item = mustBe(project, id);
  const off = new Set(keys);
  const gone = (item.points ?? []).filter((q) => q.pins.length && q.pins.every((t) => off.has(t)));
  for (const q of gone) {
    const net = q.form === "comms" ? netsOn(project, id, q.name)[0] : undefined;
    if (net) throw new OpError(`${net.name} leaves ${q.name}: move it to another port first`);
  }
  keepingRuns(project, item, () => {
    item.terminals = item.terminals.filter((t) => !off.has(t));
    item.points = (item.points ?? []).filter((q) => !gone.includes(q)).map((q) => ({ ...q, pins: q.pins.filter((t) => !off.has(t)) }));
    for (const t of off) delete item.pins?.[t];
  });
  updatePlant(project, id, {});
}
/** A terminal shown as a socket, or as a terminal again, by hand: a socket has a point of its own. */
export function showAs(project: Project, id: string, key: string, kind: PortKind | null): string {
  const item = mustBe(project, id);
  const at = item.terminals.indexOf(key);
  updatePin(project, id, key, { shownAs: kind });
  const k = item.terminals[at] ?? key;
  if (!kind) return k;
  const q = (item.points ?? []).find((x) => x.pins.includes(k));
  if (q && q.pins.length === 1 && q.form === "comms") return k;
  if (q && q.form !== "comms" && q.form !== "none") return k;
  ownPoint(project, item, k, item.pins?.[k]?.id?.trim() || PORT_SORTS.find((s) => s.sort === shownSort(kind))!.first);
  updatePlant(project, id, {});
  return item.terminals[at] ?? k;
}
