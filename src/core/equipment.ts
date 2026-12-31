/**
 * Network equipment (v0.8 E324): a switch, a gateway, a level converter or a patch point, made and kept in the Network
 * view, in a list of its own above the networks (none is one network's: a gateway sits on one and drives another).
 * Underneath it's a plant item (R8: drawing, terminals, devices and the backplate shared), marked `equipment`, made,
 * edited and deleted only here (R6): nothing in Equipment, no points, nothing generated (R17). It's a panel item,
 * placed on the backplate and counted on the bill of materials by its device. Its power terminals (+ and −, but a
 * patch point's) are its own; its port terminals are worked out from its ports, a row each.
 */
import { NET_PORT_KINDS, newId, type EquipmentKind, type FibreConnector, type NetPort, type NetPortKind, type Network, type PinInfo, type PlantItem, type Project } from "./model";
import type { ProjectDevice } from "./devices";
// The kinds of interface, and an interface read from a file, are the model's (v0.9 E669: a device holds them too).
export { NET_PORT_KINDS, netPortsOf } from "./model";
import { OpError, getPlant, updatePlant } from "./ops";
import { portKindsFor } from "./network";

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

/** A port key not taken: `~P1`, `~P2`… (an item's terminals among what's taken). */
function nextKey(taken: Set<string>): string {
  for (let i = 1; ; i++) if (!taken.has(`~P${i}`)) return `~P${i}`;
}

/** A name not taken among its ports: *ETH1*, *ETH2*, *COM A*…; a duplex fibre port *FX1*… (v0.8 E330). */
function nextName(kind: NetPortKind, taken: string[], connector?: FibreConnector): string {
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
  if (it.equipment === "patch") ports = patchPair(ports, [...it.terminals, ...(it.ports ?? []).map((p) => p.key)]);
  // A patch point passes a cable straight through, port to port of one kind (E324): mixed kinds are allowed, each
  // passing to its own kind; nothing to refuse.
  const list = checkedPorts(ports, it.equipment === "switch");
  // Its upstream interface (v0.9 E663): the one it sits on a network by, so none leaves from it, and it's on none its
  // kind can't be on. What it links up by (`upFrom`) goes where it's no longer one of its interfaces, or one is marked.
  const upFrom = it.upFrom && list.some((p) => p.name === it.upFrom) && !list.some((p) => p.upstream) ? it.upFrom : undefined;
  // Checked only as it changes, so nothing held from before blocks another change.
  const up = upstreamIn({ ...it, ports: list, upFrom });
  const was = upstreamIn(it);
  if (up && (!was || was.key !== up.key || portGroupOf(was) !== portGroupOf(up) || was.kind !== up.kind)) {
    const why = upstreamClash(project, { ...it, ports: list, upFrom }, up);
    if (why) throw new OpError(why);
  }
  if (upFrom) it.upFrom = upFrom;
  else delete it.upFrom;
  const old = portKeys(it);
  // Its + and − (v0.8 E330): none on a patch point or where a port *Powers it* (PoE), else there. Any other terminal of
  // its own stays.
  const powered = it.equipment === "patch" || list.some((p) => p.powers);
  const others = it.terminals.filter((t) => !old.has(t) && t !== "1" && t !== "2");
  const own = powered ? others : ["1", "2", ...others];
  const made = list.flatMap((p) => portTerminals(p));
  const pins: Record<string, PinInfo> = {};
  for (const t of own) if (it.pins?.[t]) pins[t] = it.pins[t]!;
  if (!powered) Object.assign(pins, { "1": it.pins?.["1"] ?? { id: "+" }, "2": it.pins?.["2"] ?? { id: "−" } });
  for (const m of made) pins[m.key] = m.pin;
  it.ports = list;
  if (!it.ports.length) delete it.ports;
  updatePlant(project, id, { terminals: [...own, ...made.map((m) => m.key)] });
  it.pins = pins;
  updatePlant(project, id, {});
}

/**
 * **A patch point has two ports, one each side of the one cable, and never more or fewer** (E764, ruled 30 Dec 2026, 16:01):
 * both of a kind. A list of more keeps its first two; of fewer, it's made up.
 */
function patchPair(ports: NetPort[], taken: readonly string[]): NetPort[] {
  const first = ports[0];
  const [kind, connector] = [first?.kind ?? "ethernet", first?.connector];
  const out = ports.slice(0, 2).map((p) => (p.kind === kind ? p : { ...p, kind, name: "" }));
  const more = portsAdded(out, new Set([...taken, ...ports.map((p) => p.key)]), kind, 2, connector).ports.slice(0, 2);
  return more.map((p, i) => (p.name ? p : { ...p, name: nextName(kind, more.filter((_, k) => k !== i).map((x) => x.name), connector) }));
}
const PAIR = "A patch point has two ports, one each side of its cable: add another patch point for another cable";
/** Whether how many ports it has is fixed: a patch point's two. */
export const portsFixed = (it: Pick<PlantItem, "equipment">): boolean => it.equipment === "patch";

/** *Add* several ports of one kind at the end (v0.8 E324): *8 × Ethernet*, named on. */
export function addEquipmentPorts(project: Project, id: string, kind: NetPortKind, n = 1, connector?: FibreConnector): NetPort[] {
  const it = getPlant(project, id);
  if (portsFixed(it) && (it.ports?.length ?? 0) >= 2) throw new OpError(PAIR);
  // Taken: its ports' own keys and every terminal it has (a serial port's cores are its key and a core).
  const { ports, added } = portsAdded(it.ports ?? [], new Set([...(it.ports ?? []).map((p) => p.key), ...it.terminals]), kind, n, connector);
  setEquipmentPorts(project, id, ports);
  return added;
}

/**
 * A port renamed, its kind changed, its connector or *Powers it* set (v0.8 E330), moved (a drag by its handle, E303)
 * or removed: the list set again. *Powers it* on one port takes it off any other (one an item at most). A fibre port's
 * name that's its connector's own (*SFP2*, *FX1*) follows a change of connector.
 */
export function updateEquipmentPort(project: Project, id: string, key: string, patch: PortPatch): void {
  const it = getPlant(project, id);
  const ports = portsPatched(it.ports ?? [], key, patch);
  // A patch point's two are of a kind: one changed, both are.
  const now = ports.find((p) => p.key === key);
  const both = portsFixed(it) && now && (patch.kind || patch.connector) ? ports.map((p) => (p === now ? p : { key: p.key, kind: now.kind, name: p.kind === now.kind ? p.name : nextName(now.kind, [now.name], now.connector), ...(now.connector ? { connector: now.connector } : {}) })) : ports;
  setEquipmentPorts(project, id, both);
}
export function moveEquipmentPort(project: Project, id: string, key: string, to: number): void {
  setEquipmentPorts(project, id, portsMoved(getPlant(project, id).ports ?? [], key, to));
}
export function removeEquipmentPort(project: Project, id: string, key: string): void {
  if (portsFixed(getPlant(project, id))) throw new OpError(PAIR);
  setEquipmentPorts(project, id, (getPlant(project, id).ports ?? []).filter((p) => p.key !== key));
}

/** A change to one interface: renamed, its kind, its connector, *Powers it*, *Upstream* (v0.9 E663). */
export type PortPatch = { name?: string; kind?: NetPortKind; connector?: FibreConnector; powers?: boolean; upstream?: boolean };

/**
 * A list of interfaces checked and cleaned (v0.8 E324, E330; a device's since v0.9 E669): each named, no name twice, a
 * switch's Ethernet and fibre alone (v0.9 E662); a connector kept on fibre, *Powers it* on Ethernet.
 */
export function checkedPorts(ports: NetPort[], switchOnly: boolean): NetPort[] {
  const names = ports.map((p) => p.name.trim());
  if (names.some((n) => !n)) throw new OpError("A port needs a name");
  const dup = names.find((n, i) => names.indexOf(n) !== i);
  if (dup) throw new OpError(`Two ports are named ${dup}`);
  // A switch's interfaces are Ethernet and fibre alone (v0.9 E662).
  const odd = switchOnly ? ports.find((p) => !SWITCH_PORT_KINDS.includes(p.kind)) : undefined;
  if (odd) throw new OpError(`A switch's interfaces are Ethernet and fibre: ${odd.name.trim()} is ${NET_PORT_KINDS.find((k) => k.value === odd.kind)!.label}`);
  // One upstream at most (v0.9 E663): the first marked.
  const up = ports.find((p) => p.upstream)?.key;
  return ports.map((p) => {
    const q: NetPort = { key: p.key, kind: p.kind, name: p.name.trim() };
    if (p.kind === "fibre" && p.connector && p.connector !== "sfp") q.connector = p.connector;
    if (p.kind === "ethernet" && p.powers) q.powers = true;
    if (p.key === up) q.upstream = true;
    return q;
  });
}

/** Several of one kind added at the end, named on (v0.8 E324), each a key not in `taken`. */
export function portsAdded(list: NetPort[], taken: Set<string>, kind: NetPortKind, n: number, connector?: FibreConnector): { ports: NetPort[]; added: NetPort[] } {
  const ports = [...list];
  const keys = new Set(taken);
  const added: NetPort[] = [];
  for (let i = 0; i < Math.max(1, Math.floor(n)); i++) {
    const key = nextKey(keys);
    keys.add(key);
    const c = kind === "fibre" && connector && connector !== "sfp" ? connector : undefined;
    const p: NetPort = { key, kind, name: nextName(kind, ports.map((x) => x.name), c), ...(c ? { connector: c } : {}) };
    ports.push(p);
    added.push(p);
  }
  return { ports, added };
}

/**
 * One interface changed (v0.8 E330): *Powers it* on one port takes it off any other (one an item at most). A fibre
 * port's name that's its connector's own (*SFP2*, *FX1*) follows a change of connector.
 */
export function portsPatched(list: NetPort[], key: string, patch: PortPatch): NetPort[] {
  const ports = list.map((p) => ({ ...p }));
  const p = ports.find((x) => x.key === key);
  if (!p) throw new OpError("No such port");
  if (patch.name !== undefined) p.name = patch.name;
  if (patch.kind !== undefined) p.kind = patch.kind;
  if (patch.connector !== undefined) {
    const was = p.connector && p.connector !== "sfp";
    const now = patch.connector !== "sfp";
    p.connector = patch.connector;
    if (was !== now && /^(SFP|FX)\d+$/.test(p.name)) p.name = nextName("fibre", ports.filter((x) => x !== p).map((x) => x.name), patch.connector);
  }
  if (patch.powers !== undefined) {
    if (patch.powers) for (const x of ports) delete x.powers;
    if (patch.powers) p.powers = true;
    else delete p.powers;
  }
  // *Upstream* (v0.9 E663) on one takes it off any other, as *Powers it* does.
  if (patch.upstream !== undefined) {
    if (patch.upstream) for (const x of ports) delete x.upstream;
    if (patch.upstream) p.upstream = true;
    else delete p.upstream;
  }
  return ports;
}

/** One interface moved to a place in the list (a drag by its handle, v0.9 E303). */
export function portsMoved(list: NetPort[], key: string, to: number): NetPort[] {
  const ports = [...list];
  const from = ports.findIndex((p) => p.key === key);
  if (from < 0) throw new OpError("No such port");
  const [p] = ports.splice(from, 1);
  ports.splice(Math.max(0, Math.min(ports.length, to)), 0, p!);
  return ports;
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
  // A patch point comes with its two (E764).
  if (kind === "patch") setEquipmentPorts(project, it.id, []);
  return project.plant.find((x) => x.id === it.id)!;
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

// ---------------------------------------------------------------------------
// A converter's upstream interface (v0.9 E663, ruled 28 Dec 2026, 23:58, as on the board): the one it sits on a network
// by, its others downstream, networks leaving from them. Marked on an interface where the product fixes it (a gateway's
// Ethernet), on its device where it has one (v0.9 E669); a two-way product's left unmarked, each piece of equipment with
// it saying which interface it links up by (`upFrom`), else worked out. A switch's upstream is any of its ports, and a
// patch point passes them through, so neither is asked.

/** Whether it's asked for an upstream interface: a converter (a gateway among them), not a switch or a patch point. */
export const asksUpstream = (it: Pick<PlantItem, "equipment">): boolean => !!it.equipment && kindShown(it.equipment) === "converter";
/** Its upstream interface, from a list as it would be: the one marked, else the one it links up by. */
function upstreamIn(it: PlantItem): NetPort | undefined {
  if (!asksUpstream(it)) return undefined;
  const ports = it.ports ?? [];
  return ports.find((p) => p.upstream) ?? (it.upFrom ? ports.find((p) => p.name === it.upFrom) : undefined);
}
/** Its upstream interface (v0.9 E663): the one it sits on a network by; none, either way about. */
export const upstreamOf = (it: PlantItem): NetPort | undefined => upstreamIn(it);
/** The interfaces it can link up by (the board's 21:28): its Ethernet and fibre, where it has two or more. */
export const linkInterfaces = (it: PlantItem): NetPort[] => (it.ports ?? []).filter((p) => SWITCH_PORT_KINDS.includes(p.kind));
/** Whether it says which interface it links up by: a converter with two or more to link by, none marked upstream. */
export const asksUpFrom = (it: PlantItem): boolean => asksUpstream(it) && linkInterfaces(it).length >= 2 && !(it.ports ?? []).some((p) => p.upstream);

/**
 * The group a port's terminals are drawn in, which a network leaving from it names (v0.8 E324, E330): Ethernet ports
 * share *Ethernet*, a fibre port's is its connector's (*Fibre*, *Fibre SC*), a serial port's its own name (*COM A*).
 */
export const portGroupOf = (p: NetPort): string => (p.kind === "ethernet" ? "Ethernet" : p.kind === "fibre" ? fibreGroup(p.connector) : p.name);
/**
 * Whether its upstream interface takes a group whole (v0.9 E663): no other port in it for a network to leave from. A
 * serial port's group is the port; Ethernet ports share theirs, so with two a network can still leave by the other.
 */
export function upstreamTakes(it: PlantItem, group: string): boolean {
  const up = upstreamOf(it);
  if (!up || portGroupOf(up) !== group) return false;
  return !(it.ports ?? []).some((p) => p.key !== up.key && portGroupOf(p) === group);
}

/** Why an interface can't be its upstream one: a network leaving from it, or the network it's on one it can't be on by it. */
function upstreamClash(project: Project, it: PlantItem, up: NetPort): string {
  const name = it.description?.trim() || "It";
  const off = (project.networks ?? []).find((n) => n.port?.plant === it.id && upstreamTakes(it, n.port.group));
  if (off) return `${off.name} leaves from ${up.name}: networks leave from ${name}'s other interfaces, the one it sits on a network by never`;
  const on = it.network ? (project.networks ?? []).find((n) => n.id === it.network) : undefined;
  if (on && !portKindsFor(on).includes(up.kind)) return upstreamRefusal(it, on);
  return "";
}
/**
 * Why it can't sit on a network (v0.9 E663): a box with an upstream interface sits on a network by it alone, a
 * gateway's Ethernet on a LAN, never its bus; "" where it can.
 */
export function upstreamRefusal(it: PlantItem, net: Network): string {
  const up = upstreamOf(it);
  if (!up || portKindsFor(net).includes(up.kind)) return "";
  return `${it.description?.trim() || "It"} sits on a network by its upstream interface, ${up.name}: ${net.kind === "lan" ? "not a LAN" : `not ${net.name}`}`;
}
/**
 * What a two-way converter links up by (the board's 21:28), one of its Ethernet or fibre interfaces by name; "" worked
 * out. Refused where one's marked upstream (its device's), or a network leaves from it.
 */
export function setUpFrom(project: Project, id: string, name: string): void {
  const it = getPlant(project, id);
  if (!it.equipment) throw new OpError("That isn't network equipment");
  if (!name) return void delete it.upFrom;
  const fixed = (it.ports ?? []).find((p) => p.upstream);
  if (fixed) throw new OpError(`${it.description?.trim() || "It"} links up by ${fixed.name}, marked upstream`);
  const q = linkInterfaces(it).find((p) => p.name === name);
  if (!q || !asksUpFrom(it)) throw new OpError(`${it.description?.trim() || "It"} has no interface ${name} to link up by`);
  const why = upstreamClash(project, { ...it, upFrom: name }, q);
  if (why) throw new OpError(why);
  it.upFrom = name;
}

// ---------------------------------------------------------------------------
// Interfaces from the device (v0.9 E669, ruled 28 Dec 2026, 23:58, as on the board): a device holds its interfaces;
// equipment given it takes them, edited in Devices alone, its interfaces read only on the network side. What's taken
// is copied onto the equipment, so whatever reads an item's ports reads what it has. Equipment with no device, or
// whose device holds none, keeps its own.

/** Its device, where it has one in the project. */
export function deviceOfItem(project: Project, it: PlantItem): ProjectDevice | undefined {
  return it.device ? (project.devices ?? []).find((d) => d.id === it.device) : undefined;
}
/** Whether it takes its device's interfaces: equipment whose device holds some. */
export function takesDevicePorts(project: Project, it: PlantItem): boolean {
  return !!it.equipment && !!deviceOfItem(project, it)?.ports?.length;
}
/** Its device's interfaces taken, its terminals with them, where it takes them (set as its own list is set). */
export function takeDevicePorts(project: Project, id: string): void {
  const it = project.plant.find((p) => p.id === id);
  if (!it || !takesDevicePorts(project, it)) return;
  setEquipmentPorts(project, id, deviceOfItem(project, it)!.ports!.map((p) => ({ ...p })));
}
/**
 * The kind of equipment a device is (the board's 19:16): as it says, else as its interfaces say (three or more, all
 * Ethernet or fibre: a switch; any other: a converter); none said, none known.
 */
export function deviceKind(d: Pick<ProjectDevice, "equipKind" | "ports">): "switch" | "converter" | "patch" | undefined {
  if (d.equipKind) return d.equipKind;
  if (!d.ports?.length) return undefined;
  return d.ports.length >= 3 && d.ports.every((p) => SWITCH_PORT_KINDS.includes(p.kind)) ? "switch" : "converter";
}
/** Whether a device is offered to a piece of equipment of a kind (19:16): its own kind's, or one whose kind isn't known. */
export function deviceFits(d: Pick<ProjectDevice, "equipKind" | "ports">, kind: EquipmentKind | undefined): boolean {
  const k = deviceKind(d);
  return !k || !kind || k === kindShown(kind);
}

/** A project's device, network equipment. */
function equipmentDevice(project: Project, devId: string): ProjectDevice {
  const d = (project.devices ?? []).find((x) => x.id === devId);
  if (!d) throw new OpError(`No device "${devId}" in this project`);
  if (d.kind !== "netEquipment") throw new OpError(`${d.name} isn't network equipment`);
  return d;
}

/**
 * A device's interfaces set (v0.9 E669), checked as an item's are; each piece of equipment given it takes them. A
 * switch's are Ethernet and fibre alone, the device's own kind's or a switch's given it: refused, naming it.
 */
export function setDevicePorts(project: Project, devId: string, ports: NetPort[]): void {
  const d = equipmentDevice(project, devId);
  const users = equipmentOf(project).filter((it) => it.device === devId);
  const aSwitch = users.find((it) => it.equipment === "switch");
  const odd = d.equipKind === "switch" || aSwitch ? ports.find((p) => !SWITCH_PORT_KINDS.includes(p.kind)) : undefined;
  if (odd)
    throw new OpError(
      `A switch's interfaces are Ethernet and fibre: ${odd.name.trim()} is ${NET_PORT_KINDS.find((k) => k.value === odd.kind)!.label}${aSwitch && d.equipKind !== "switch" ? `, and ${aSwitch.description || "a switch"} is given it` : ""}`,
    );
  const list = checkedPorts(ports, false);
  if (list.length) d.ports = list;
  else delete d.ports;
  followDevice(project, devId);
}
/** Every piece of equipment given the device takes its interfaces again: after a change to them, here or by a sync. */
export function followDevice(project: Project, devId: string): void {
  for (const it of equipmentOf(project)) if (it.device === devId) takeDevicePorts(project, it.id);
}
/** *Add* several of one kind to a device's (v0.9 E669), as an item's are added. */
export function addDevicePorts(project: Project, devId: string, kind: NetPortKind, n = 1, connector?: FibreConnector): NetPort[] {
  const d = equipmentDevice(project, devId);
  const { ports, added } = portsAdded(d.ports ?? [], new Set((d.ports ?? []).map((p) => p.key)), kind, n, connector);
  setDevicePorts(project, devId, ports);
  return added;
}
export function updateDevicePort(project: Project, devId: string, key: string, patch: PortPatch): void {
  setDevicePorts(project, devId, portsPatched(equipmentDevice(project, devId).ports ?? [], key, patch));
}
export function moveDevicePort(project: Project, devId: string, key: string, to: number): void {
  setDevicePorts(project, devId, portsMoved(equipmentDevice(project, devId).ports ?? [], key, to));
}
export function removeDevicePort(project: Project, devId: string, key: string): void {
  setDevicePorts(project, devId, (equipmentDevice(project, devId).ports ?? []).filter((p) => p.key !== key));
}

/** Its ports as one line: *8 × Ethernet, 2 × Fibre*. */
export function portsText(it: PlantItem): string {
  const n = new Map<NetPortKind, number>();
  for (const p of it.ports ?? []) n.set(p.kind, (n.get(p.kind) ?? 0) + 1);
  return [...n].map(([k, c]) => `${c} × ${NET_PORT_KINDS.find((x) => x.value === k)!.label}`).join(", ") || "no ports yet";
}

