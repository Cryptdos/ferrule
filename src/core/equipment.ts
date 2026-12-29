/**
 * Network equipment (v0.8 E324): a switch, a gateway, a level converter or a patch point, made and kept in the Network
 * view, in a list of its own above the networks (none is one network's: a gateway sits on one and drives another).
 * Underneath it's a plant item (R8: drawing, terminals, devices and the backplate shared), marked `equipment`, made,
 * edited and deleted only here (R6): nothing in Equipment, no points, nothing generated (R17). It's a panel item,
 * placed on the backplate and counted on the bill of materials by its device. Its power terminals (+ and −, but a
 * patch point's) are its own; its port terminals are worked out from its ports, a row each.
 */
import { FIBRE_CONNECTORS, newId, type EquipmentKind, type FibreConnector, type NetPort, type NetPortKind, type PinInfo, type PlantItem, type Project } from "./model";
import { OpError, getPlant, updatePlant } from "./ops";

/**
 * Every kind a file may hold (v0.8 E324, E330): a gateway and the converters read as a converter since v0.9 E662, each
 * kept as it is in the file.
 */
const ALL_KINDS: { value: EquipmentKind; label: string; word: string }[] = [
  { value: "switch", label: "Switch", word: "Network switch" },
  { value: "gateway", label: "Gateway", word: "Gateway" },
  { value: "converter", label: "Level converter", word: "Level converter" },
  { value: "serial", label: "Serial converter", word: "Serial converter" },
  { value: "pulse", label: "Pulse converter", word: "Pulse converter" },
  { value: "dali", label: "DALI converter", word: "DALI converter" },
  { value: "media", label: "Media converter", word: "Media converter" },
  { value: "patch", label: "Patch point", word: "Patch point" },
];
/**
 * The kinds offered (v0.9 E662, ruled 28 Dec 2026, 16:23): a switch (Ethernet and fibre only), a converter (any
 * interfaces: a gateway, a media, level, serial, pulse or DALI converter, said by its description) and a patch point.
 */
export const EQUIPMENT_KINDS: { value: EquipmentKind; label: string; word: string; icon: "netswitch" | "converter" | "patchpoint" }[] = [
  { value: "switch", label: "Switch", word: "Network switch", icon: "netswitch" },
  { value: "converter", label: "Converter", word: "Converter", icon: "converter" },
  { value: "patch", label: "Patch point", word: "Patch point", icon: "patchpoint" },
];
/** A kind as it's shown (v0.9 E662): a switch, a patch point, or else a converter. */
export const kindShown = (k: EquipmentKind | undefined): EquipmentKind => (k === "switch" || k === "patch" ? k : "converter");
/** The interfaces a switch takes (v0.9 E662): Ethernet and fibre. */
export const SWITCH_PORT_KINDS: NetPortKind[] = ["ethernet", "fibre"];
/** A kind's icon (v0.9 E662): generic, one each. */
export const equipmentIcon = (k: EquipmentKind | undefined) => EQUIPMENT_KINDS.find((x) => x.value === kindShown(k))!.icon;
export const NET_PORT_KINDS: { value: NetPortKind; label: string; short: string }[] = [
  { value: "ethernet", label: "Ethernet", short: "ETH" },
  { value: "fibre", label: "Fibre", short: "SFP" },
  { value: "rs485", label: "RS-485", short: "COM" },
  { value: "rs232", label: "RS-232", short: "RS232-" },
  { value: "mbus", label: "M-Bus", short: "MBUS" },
  // v0.8 E330: a pulse or digital input, wired as any terminal (not a network's port); a DALI port, a bus's.
  { value: "pulse", label: "Pulse / digital input", short: "DI" },
  { value: "dali", label: "DALI", short: "DALI" },
  // A KNX twisted-pair line's port (v0.9 E662's interfaces, the board's 23:13): its devices counted a segment (E668).
  { value: "knx", label: "KNX TP", short: "KNX" },
];
export const isEquipmentKind = (v: unknown): v is EquipmentKind => ALL_KINDS.some((k) => k.value === v);
export const equipmentLabel = (k: EquipmentKind) => EQUIPMENT_KINDS.find((x) => x.value === kindShown(k))!.label;

/**
 * A serial, M-Bus, pulse or DALI port's cores, each a terminal: RS-485 and RS-232 three, M-Bus and a pulse input two,
 * DALI two (DA+ and DA−, v0.8 E330). Ethernet and fibre are one socket.
 */
const coresOf = (kind: NetPortKind): string[] =>
  kind === "mbus" || kind === "pulse" || kind === "knx" ? ["+", "-"] : kind === "dali" ? ["DA+", "DA-"] : kind === "rs485" || kind === "rs232" ? ["+", "-", "G"] : [];

/** A fibre port's group (v0.8 E330): what's written by it, from its connector. SFP stays *Fibre*. */
export const fibreGroup = (c: FibreConnector | undefined): string => (c === "sc" ? "Fibre SC" : c === "lc" ? "Fibre LC" : "Fibre");

/**
 * A port's terminals, by key, and each one's pin: a socket shown as one (a fibre port drawn by its connector); a
 * serial port's cores grouped as its port. A pulse input's two are grouped as its port too, but aren't a network's
 * port (v0.8 E330): they're wired as any terminal.
 */
export function portTerminals(port: NetPort): { key: string; pin: PinInfo }[] {
  if (port.kind === "ethernet") return [{ key: port.key, pin: { id: port.name, group: "Ethernet", shownAs: "ethernet" } }];
  if (port.kind === "fibre")
    return [{ key: port.key, pin: { id: port.name, group: fibreGroup(port.connector), shownAs: "fibre", ...(port.connector && port.connector !== "sfp" ? { connector: port.connector } : {}) } }];
  return coresOf(port.kind).map((c) => ({
    key: `${port.key}${c}`,
    pin: { id: c === "G" ? "GND" : c.replace("-", "−"), group: port.name, ...(port.kind === "pulse" ? {} : { port: true as const }) },
  }));
}

/** Every equipment item in the project. */
export const equipmentOf = (project: Project): PlantItem[] => project.plant.filter((p) => !!p.equipment);

/** The terminal keys its ports make. */
const portKeys = (it: PlantItem): Set<string> => new Set((it.ports ?? []).flatMap((p) => portTerminals(p).map((t) => t.key)));

/** A port key not taken on it: `~P1`, `~P2`… */
function nextKey(it: PlantItem, taken: Set<string>): string {
  for (let i = 1; ; i++) if (!taken.has(`~P${i}`) && !it.terminals.includes(`~P${i}`)) return `~P${i}`;
}

/** A name not taken among its ports: *ETH1*, *ETH2*, *COM A*…; a duplex fibre port *FX1*… (v0.8 E330). */
function nextName(_it: PlantItem, kind: NetPortKind, taken: string[], connector?: FibreConnector): string {
  const short = kind === "fibre" && connector && connector !== "sfp" ? "FX" : NET_PORT_KINDS.find((k) => k.value === kind)!.short;
  if (kind === "rs485") {
    for (let i = 0; i < 26; i++) if (!taken.includes(`COM ${String.fromCharCode(65 + i)}`)) return `COM ${String.fromCharCode(65 + i)}`;
  }
  for (let i = 1; ; i++) if (!taken.includes(`${short}${i}`)) return `${short}${i}`;
}

/**
 * Its ports set (v0.8 E324), in order: its port terminals are worked out from them, after its power terminals, which
 * stay as they are. A wire on a terminal that goes goes with it, as on any plant.
 */
export function setEquipmentPorts(project: Project, id: string, ports: NetPort[]): void {
  const it = getPlant(project, id);
  if (!it.equipment) throw new OpError("That isn't network equipment");
  const names = ports.map((p) => p.name.trim());
  if (names.some((n) => !n)) throw new OpError("A port needs a name");
  const dup = names.find((n, i) => names.indexOf(n) !== i);
  if (dup) throw new OpError(`Two ports are named ${dup}`);
  // A switch's interfaces are Ethernet and fibre alone (v0.9 E662).
  const odd = it.equipment === "switch" ? ports.find((p) => !SWITCH_PORT_KINDS.includes(p.kind)) : undefined;
  if (odd) throw new OpError(`A switch's interfaces are Ethernet and fibre: ${odd.name} is ${NET_PORT_KINDS.find((k) => k.value === odd.kind)!.label}`);
  if (it.equipment === "patch" && ports.some((p) => p.kind !== ports[0]!.kind)) {
    // A patch point passes a cable straight through, port to port of one kind (E324): mixed kinds are allowed, each
    // passing to its own kind; nothing to refuse.
  }
  const old = portKeys(it);
  // Its + and − (v0.8 E330): none on a patch point or where a port *Powers it* (PoE), else there. Any other terminal of
  // its own stays.
  const powered = it.equipment === "patch" || ports.some((p) => p.powers);
  const others = it.terminals.filter((t) => !old.has(t) && t !== "1" && t !== "2");
  const own = powered ? others : ["1", "2", ...others];
  const made = ports.flatMap((p) => portTerminals({ ...p, name: p.name.trim() }));
  const pins: Record<string, PinInfo> = {};
  for (const t of own) if (it.pins?.[t]) pins[t] = it.pins[t]!;
  if (!powered) Object.assign(pins, { "1": it.pins?.["1"] ?? { id: "+" }, "2": it.pins?.["2"] ?? { id: "−" } });
  for (const m of made) pins[m.key] = m.pin;
  it.ports = ports.map((p) => {
    const q: NetPort = { key: p.key, kind: p.kind, name: p.name.trim() };
    if (p.kind === "fibre" && p.connector && p.connector !== "sfp") q.connector = p.connector;
    if (p.kind === "ethernet" && p.powers) q.powers = true;
    return q;
  });
  if (!it.ports.length) delete it.ports;
  updatePlant(project, id, { terminals: [...own, ...made.map((m) => m.key)] });
  it.pins = pins;
  updatePlant(project, id, {});
}

/** *Add* several ports of one kind at the end (v0.8 E324): *8 × Ethernet*, named on. */
export function addEquipmentPorts(project: Project, id: string, kind: NetPortKind, n = 1, connector?: FibreConnector): NetPort[] {
  const it = getPlant(project, id);
  const ports = [...(it.ports ?? [])];
  // Taken: its ports' own keys and every terminal it has (a serial port's cores are its key and a core).
  const keys = new Set([...(it.ports ?? []).map((p) => p.key), ...it.terminals]);
  const added: NetPort[] = [];
  for (let i = 0; i < Math.max(1, Math.floor(n)); i++) {
    const key = nextKey(it, keys);
    keys.add(key);
    const c = kind === "fibre" && connector && connector !== "sfp" ? connector : undefined;
    const p: NetPort = { key, kind, name: nextName(it, kind, ports.map((x) => x.name), c), ...(c ? { connector: c } : {}) };
    ports.push(p);
    added.push(p);
  }
  setEquipmentPorts(project, id, ports);
  return added;
}

/**
 * A port renamed, its kind changed, its connector or *Powers it* set (v0.8 E330), moved (a drag by its handle, E303)
 * or removed: the list set again. *Powers it* on one port takes it off any other (one an item at most). A fibre port's
 * name that's its connector's own (*SFP2*, *FX1*) follows a change of connector.
 */
export function updateEquipmentPort(project: Project, id: string, key: string, patch: { name?: string; kind?: NetPortKind; connector?: FibreConnector; powers?: boolean }): void {
  const it = getPlant(project, id);
  const ports = (it.ports ?? []).map((p) => ({ ...p }));
  const p = ports.find((x) => x.key === key);
  if (!p) throw new OpError("No such port");
  if (patch.name !== undefined) p.name = patch.name;
  if (patch.kind !== undefined) p.kind = patch.kind;
  if (patch.connector !== undefined) {
    const was = p.connector && p.connector !== "sfp";
    const now = patch.connector !== "sfp";
    p.connector = patch.connector;
    if (was !== now && /^(SFP|FX)\d+$/.test(p.name)) p.name = nextName(it, "fibre", ports.filter((x) => x !== p).map((x) => x.name), patch.connector);
  }
  if (patch.powers !== undefined) {
    if (patch.powers) for (const x of ports) delete x.powers;
    if (patch.powers) p.powers = true;
    else delete p.powers;
  }
  setEquipmentPorts(project, id, ports);
}
export function moveEquipmentPort(project: Project, id: string, key: string, to: number): void {
  const ports = [...(getPlant(project, id).ports ?? [])];
  const from = ports.findIndex((p) => p.key === key);
  if (from < 0) throw new OpError("No such port");
  const [p] = ports.splice(from, 1);
  ports.splice(Math.max(0, Math.min(ports.length, to)), 0, p!);
  setEquipmentPorts(project, id, ports);
}
export function removeEquipmentPort(project: Project, id: string, key: string): void {
  setEquipmentPorts(project, id, (getPlant(project, id).ports ?? []).filter((p) => p.key !== key));
}

/**
 * A new piece of equipment's description to change (v0.9 E290: network equipment always has one): its kind and the
 * next number not taken among them, *Gateway 2*, *Switch 1*.
 */
function genericDescription(project: Project, kind: EquipmentKind): string {
  // The three kinds' own words (v0.9 E662: *Converter 1*); an older kind's, as a file holds it (*Gateway 3*).
  const label = EQUIPMENT_KINDS.find((x) => x.value === kind)?.label ?? ALL_KINDS.find((x) => x.value === kind)!.label;
  const taken = new Set(equipmentOf(project).map((q) => (q.description ?? "").trim().toLowerCase()));
  for (let n = 1; ; n++) if (!taken.has(`${label} ${n}`.toLowerCase())) return `${label} ${n}`;
}

/**
 * *+ Equipment ▾* (v0.8 E324; a menu button since v0.9 E324): one of its kind, in the panel, a comms device, its power terminals + and − (but a
 * patch point's), with no ports yet. Tagged on its drawing as any panel part is.
 */
export function addEquipment(project: Project, kind: EquipmentKind): PlantItem {
  const power = kind === "patch" ? [] : ["1", "2"];
  const it: PlantItem = {
    id: newId("p"),
    tag: "",
    prefix: kind === "patch" ? "X" : "U",
    description: genericDescription(project, kind),
    terminals: power,
    ...(power.length ? { pins: { "1": { id: "+" }, "2": { id: "−" } } } : {}),
    connects: "comms",
    inPanel: true,
    equipment: kind,
  } as PlantItem;
  project.plant.push(it);
  return it;
}

/**
 * Its kind changed (v0.8 E324): a patch point has no power; made one, its power terminals go (and their wires), and
 * any *Powers it* with them; made something else, they come back unless a port *Powers it* (v0.8 E330).
 */
export function setEquipmentKind(project: Project, id: string, kind: EquipmentKind): void {
  const it = getPlant(project, id);
  if (!it.equipment) throw new OpError("That isn't network equipment");
  // Made a switch, its interfaces must be a switch's (v0.9 E662): refused, saying which aren't.
  const odd = kind === "switch" ? (it.ports ?? []).filter((p) => !SWITCH_PORT_KINDS.includes(p.kind)) : [];
  if (odd.length) throw new OpError(`A switch's interfaces are Ethernet and fibre: ${odd.map((p) => p.name).join(", ")} ${odd.length === 1 ? "isn't" : "aren't"}`);
  it.equipment = kind;
  setEquipmentPorts(project, id, (it.ports ?? []).map((p) => (kind === "patch" ? { key: p.key, kind: p.kind, name: p.name, ...(p.connector ? { connector: p.connector } : {}) } : p)));
}

/** Its ports as one line: *8 × Ethernet, 2 × Fibre*. */
export function portsText(it: PlantItem): string {
  const n = new Map<NetPortKind, number>();
  for (const p of it.ports ?? []) n.set(p.kind, (n.get(p.kind) ?? 0) + 1);
  return [...n].map(([k, c]) => `${c} × ${NET_PORT_KINDS.find((x) => x.value === k)!.label}`).join(", ") || "no ports yet";
}

/** Read from a file (v0.8 E324): a port with a key, a kind and a name; one with none of them dropped. */
export function netPortsOf(v: unknown[]): NetPort[] {
  const out: NetPort[] = [];
  for (const x of v) {
    if (!x || typeof x !== "object") continue;
    const o = x as Record<string, unknown>;
    if (typeof o.key !== "string" || !o.key || typeof o.name !== "string" || !o.name.trim() || !NET_PORT_KINDS.some((k) => k.value === o.kind)) continue;
    if (out.some((p) => p.key === o.key || p.name === o.name)) continue;
    const kind = o.kind as NetPortKind;
    const connector = kind === "fibre" ? FIBRE_CONNECTORS.find((c) => c.value === o.connector && c.value !== "sfp")?.value : undefined;
    out.push({ key: o.key, kind, name: o.name.trim(), ...(connector ? { connector } : {}), ...(kind === "ethernet" && o.powers === true ? { powers: true as const } : {}) });
  }
  return out;
}
