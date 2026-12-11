/**
 * Network equipment (v0.8 E324): a switch, a gateway, a level converter or a patch point, made and kept in the Network
 * view, in a list of its own above the networks (none is one network's: a gateway sits on one and drives another).
 * Underneath it's a plant item (R8: drawing, terminals, devices and the backplate shared), marked `equipment`, made,
 * edited and deleted only here (R6): nothing in Equipment, no points, nothing generated (R17). It's a panel item,
 * placed on the backplate and counted on the bill of materials by its device. Its power terminals (+ and −, but a
 * patch point's) are its own; its port terminals are worked out from its ports, a row each.
 */
import { newId, type EquipmentKind, type NetPort, type NetPortKind, type PinInfo, type PlantItem, type Project } from "./model";
import { OpError, getPlant, updatePlant } from "./ops";

export const EQUIPMENT_KINDS: { value: EquipmentKind; label: string; word: string }[] = [
  { value: "switch", label: "Switch", word: "Network switch" },
  { value: "gateway", label: "Gateway", word: "Gateway" },
  { value: "converter", label: "Level converter", word: "Level converter" },
  { value: "patch", label: "Patch point", word: "Patch point" },
];
export const NET_PORT_KINDS: { value: NetPortKind; label: string; short: string }[] = [
  { value: "ethernet", label: "Ethernet", short: "ETH" },
  { value: "fibre", label: "Fibre", short: "SFP" },
  { value: "rs485", label: "RS-485", short: "COM" },
  { value: "rs232", label: "RS-232", short: "RS232-" },
  { value: "mbus", label: "M-Bus", short: "MBUS" },
];
export const isEquipmentKind = (v: unknown): v is EquipmentKind => EQUIPMENT_KINDS.some((k) => k.value === v);
export const equipmentLabel = (k: EquipmentKind) => EQUIPMENT_KINDS.find((x) => x.value === k)!.label;

/** A serial or M-Bus port's cores, each a terminal: RS-485 and RS-232 three, M-Bus two. Ethernet and fibre are one socket. */
const coresOf = (kind: NetPortKind): string[] => (kind === "mbus" ? ["+", "-"] : kind === "rs485" || kind === "rs232" ? ["+", "-", "G"] : []);

/** A port's terminals, by key, and each one's pin: a socket shown as one; a serial port's cores grouped as its port. */
export function portTerminals(port: NetPort): { key: string; pin: PinInfo }[] {
  if (port.kind === "ethernet" || port.kind === "fibre") return [{ key: port.key, pin: { id: port.name, group: port.kind === "fibre" ? "Fibre" : "Ethernet", shownAs: port.kind } }];
  return coresOf(port.kind).map((c) => ({ key: `${port.key}${c}`, pin: { id: c === "G" ? "GND" : c === "-" ? "−" : "+", group: port.name, port: true as const } }));
}

/** Every equipment item in the project. */
export const equipmentOf = (project: Project): PlantItem[] => project.plant.filter((p) => !!p.equipment);

/** The terminal keys its ports make. */
const portKeys = (it: PlantItem): Set<string> => new Set((it.ports ?? []).flatMap((p) => portTerminals(p).map((t) => t.key)));

/** A port key not taken on it: `~P1`, `~P2`… */
function nextKey(it: PlantItem, taken: Set<string>): string {
  for (let i = 1; ; i++) if (!taken.has(`~P${i}`) && !it.terminals.includes(`~P${i}`)) return `~P${i}`;
}

/** A name not taken among its ports: *ETH1*, *ETH2*, *COM A*… */
function nextName(it: PlantItem, kind: NetPortKind, taken: string[]): string {
  const short = NET_PORT_KINDS.find((k) => k.value === kind)!.short;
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
  if (it.equipment === "patch" && ports.some((p) => p.kind !== ports[0]!.kind)) {
    // A patch point passes a cable straight through, port to port of one kind (E324): mixed kinds are allowed, each
    // passing to its own kind; nothing to refuse.
  }
  const old = portKeys(it);
  const own = it.terminals.filter((t) => !old.has(t));
  const made = ports.flatMap((p) => portTerminals({ ...p, name: p.name.trim() }));
  const pins: Record<string, PinInfo> = {};
  for (const t of own) if (it.pins?.[t]) pins[t] = it.pins[t]!;
  for (const m of made) pins[m.key] = m.pin;
  it.ports = ports.map((p) => ({ ...p, name: p.name.trim() }));
  if (!it.ports.length) delete it.ports;
  updatePlant(project, id, { terminals: [...own, ...made.map((m) => m.key)] });
  it.pins = pins;
  updatePlant(project, id, {});
}

/** *Add* several ports of one kind at the end (v0.8 E324): *8 × Ethernet*, named on. */
export function addEquipmentPorts(project: Project, id: string, kind: NetPortKind, n = 1): NetPort[] {
  const it = getPlant(project, id);
  const ports = [...(it.ports ?? [])];
  // Taken: its ports' own keys and every terminal it has (a serial port's cores are its key and a core).
  const keys = new Set([...(it.ports ?? []).map((p) => p.key), ...it.terminals]);
  const added: NetPort[] = [];
  for (let i = 0; i < Math.max(1, Math.floor(n)); i++) {
    const key = nextKey(it, keys);
    keys.add(key);
    const p: NetPort = { key, kind, name: nextName(it, kind, ports.map((x) => x.name)) };
    ports.push(p);
    added.push(p);
  }
  setEquipmentPorts(project, id, ports);
  return added;
}

/** A port renamed, its kind changed, moved (a drag by its handle, E303) or removed: the list set again. */
export function updateEquipmentPort(project: Project, id: string, key: string, patch: { name?: string; kind?: NetPortKind }): void {
  const it = getPlant(project, id);
  setEquipmentPorts(project, id, (it.ports ?? []).map((p) => (p.key === key ? { ...p, ...patch } : p)));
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
 * *Add equipment* (v0.8 E324): one of its kind, in the panel, a comms device, its power terminals + and − (but a
 * patch point's), with no ports yet. Tagged on its drawing as any panel part is.
 */
export function addEquipment(project: Project, kind: EquipmentKind): PlantItem {
  const word = EQUIPMENT_KINDS.find((k) => k.value === kind)!.word;
  const power = kind === "patch" ? [] : ["1", "2"];
  const it: PlantItem = {
    id: newId("p"),
    tag: "",
    prefix: kind === "patch" ? "X" : "U",
    description: word,
    terminals: power,
    ...(power.length ? { pins: { "1": { id: "+" }, "2": { id: "−" } } } : {}),
    connects: "comms",
    inPanel: true,
    equipment: kind,
  } as PlantItem;
  project.plant.push(it);
  return it;
}

/** Its kind changed (v0.8 E324): a patch point has no power; made one, its power terminals go (and their wires). */
export function setEquipmentKind(project: Project, id: string, kind: EquipmentKind): void {
  const it = getPlant(project, id);
  if (!it.equipment) throw new OpError("That isn't network equipment");
  it.equipment = kind;
  const ports = portKeys(it);
  if (kind === "patch") updatePlant(project, id, { terminals: it.terminals.filter((t) => ports.has(t)) });
  else if (!it.terminals.some((t) => !ports.has(t))) {
    updatePlant(project, id, { terminals: ["1", "2", ...it.terminals] });
    it.pins = { ...(it.pins ?? {}), "1": { id: "+" }, "2": { id: "−" } };
  }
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
    out.push({ key: o.key, kind: o.kind as NetPortKind, name: o.name.trim() });
  }
  return out;
}
