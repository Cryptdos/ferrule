/**
 * A network's members, its schedule and the network side's own findings; and the addresses and settings a project may
 * hold (v0.7 E22). Since v0.9 E678 (R58) the network side stops where addressing and configuration begin: what a file
 * holds of them (a network's settings, each port's address, *by others*, *used elsewhere*, what's beyond the site's LAN)
 * stays in it, read and written as data, and nothing shows, prints, checks, fills or counts it. Which fields a protocol
 * has is a row of data (`PROTOCOL_FIELDS`), which the file's reading keeps to.
 */
import type { Network, PlantItem, Project } from "./model";
import { isNetSwitch, netOf, networkOrder, wiredOn } from "./network";
import { ethernetGroups, getPlant, OpError, plantLabel, portGroups } from "./ops";
import { netSetDevices, orderedSets, setTags, setTagsTwice, setWhat } from "./runs";

export interface AddressField {
  key: string;
  label: string;
  /** How it's typed and checked: an IPv4 address, a subnet (192.168.10.0/24), a whole number, a pick, or text. */
  kind: "ip" | "subnet" | "int" | "pick" | "text";
  min?: number;
  max?: number;
  /** For a pick. */
  options?: string[];
  /** The usual value, greyed in an empty box; not held unless typed. */
  usual?: string;
  /** No two devices may share it: on its network, or in the project. */
  unique?: "network" | "project";
  /** How it reads in a heading or under a tag ("UDP 47808", "MAC 12"); the value alone when unset. */
  print?: (v: string) => string;
}

interface ProtocolFields {
  network: AddressField[];
  device: AddressField[];
  /** The port's owner is the bus's master and has no address of its own (Modbus RTU). */
  masterHasNone?: boolean;
}

const BAUDS = ["9600", "19200", "38400", "57600", "76800", "115200"];
const subnet: AddressField = { key: "subnet", label: "Subnet", kind: "subnet" };
const gateway: AddressField = { key: "gateway", label: "Gateway", kind: "ip", print: (v) => `gateway ${v}` };
const ip: AddressField = { key: "ip", label: "IP address", kind: "ip", unique: "network" };
const bacnetNet: AddressField = { key: "bacnetNet", label: "BACnet network number", kind: "int", min: 1, max: 65534, print: (v) => `network ${v}` };
const instance: AddressField = { key: "instance", label: "Device instance", kind: "int", min: 0, max: 4194302, unique: "project", print: (v) => `instance ${v}` };
const deviceName: AddressField = { key: "name", label: "Device name", kind: "text" };
const baud: AddressField = { key: "baud", label: "Baud rate", kind: "pick", options: BAUDS };

/** The fields each protocol has, on the network and on each device. A protocol without a row uses *Other*'s. */
export const PROTOCOL_FIELDS: Record<string, ProtocolFields> = {
  "BACnet/IP": {
    network: [subnet, gateway, { key: "udp", label: "UDP port", kind: "int", min: 1, max: 65535, usual: "47808", print: (v) => `UDP ${v}` }, bacnetNet, { key: "bbmd", label: "BBMD address", kind: "ip", print: (v) => `BBMD ${v}` }],
    device: [ip, instance, deviceName],
  },
  "BACnet MS/TP": {
    network: [baud, bacnetNet, { key: "maxMaster", label: "Max master", kind: "int", min: 0, max: 127, print: (v) => `max master ${v}` }],
    // 0 to 127 a master, to 254 a slave.
    device: [{ key: "mac", label: "MAC address", kind: "int", min: 0, max: 254, unique: "network", print: (v) => `MAC ${v}` }, instance, deviceName],
  },
  "Modbus TCP": {
    network: [subnet, gateway, { key: "tcp", label: "TCP port", kind: "int", min: 1, max: 65535, usual: "502", print: (v) => `TCP ${v}` }],
    device: [ip, { key: "unit", label: "Unit id", kind: "int", min: 0, max: 255, print: (v) => `unit ${v}` }],
  },
  "Modbus RTU": {
    network: [baud, { key: "framing", label: "Parity and stop bits", kind: "pick", options: ["8E1", "8N1", "8N2"] }],
    device: [{ key: "unit", label: "Unit id", kind: "int", min: 1, max: 247, unique: "network", print: (v) => `unit ${v}` }],
    masterHasNone: true,
  },
  Other: {
    network: [{ key: "settings", label: "Settings", kind: "text" }],
    device: [{ key: "address", label: "Address", kind: "text", unique: "network" }],
  },
};

/** A protocol's fields: its own row, else *Other*'s (M-Bus, KNX, DALI and the rest, and anything typed). */
export const protocolFields = (protocol: string): ProtocolFields => PROTOCOL_FIELDS[protocol] ?? PROTOCOL_FIELDS.Other!;

/** A network's own fields (v0.8 E300): its protocol's, and on a LAN a *Subnet* where its protocol hasn't one. */
export function networkFields(net: Pick<Network, "protocol" | "kind">): AddressField[] {
  const own = protocolFields(net.protocol).network;
  return net.kind === "lan" && !own.some((f) => f.key === "subnet") ? [subnet, ...own] : own;
}

/** One device on a network, by one of its ports: the port's owner (the host) first, then the devices in order. */
interface NetworkMember {
  item: PlantItem;
  /** The port it's on by: a group of its terminals marked as a port, or nothing for comms plant with none. */
  port: string;
  host: boolean;
  /** A network switch its wires pass through (v0.8 E293): an IP can be typed, none is asked for, and it has no instance. */
  switch?: boolean;
  /** How it's on it (v0.9 E376): *from the drawing*, or *in Design only* until it's wired. Its port's owner has none. */
  by?: "drawing" | "design";
}

/** A network's devices with the port each is on by: its port's owner first (the controller's host, a switch), then its devices in order. */
export function networkMembers(project: Project, net: Network): NetworkMember[] {
  const out: NetworkMember[] = [];
  const owner = net.port ? project.plant.find((p) => p.id === net.port!.plant) : undefined;
  if (owner) out.push({ item: owner, port: net.port!.group, host: true });
  const order = networkOrder(project, net);
  const wired = wiredOn(project);
  const by = (d: PlantItem) => (wired.has(d.id) ? "drawing" : "design") as "drawing" | "design";
  // Its switches next, each headed as the switch (v0.8 E293).
  for (const s of order.switches) out.push({ item: s.item, port: ethernetGroups(s.item)[0] ?? "", host: false, switch: true, by: by(s.item) });
  const portOf = (d: PlantItem) => (net.kind === "lan" ? [...ethernetGroups(d), ...portGroups(d)] : portGroups(d))[0] ?? "";
  for (const d of order.devices) {
    if (d === owner) continue;
    out.push({ item: d, port: portOf(d), host: false, by: by(d) });
  }
  // Design adds what isn't drawn yet (v0.9 E376): on it in Design and wired on no network, after what's drawn.
  if (order.drawn)
    for (const d of project.plant)
      if (!d.module && d !== owner && d.network === net.id && !wired.has(d.id) && !isNetSwitch(project, d)) out.push({ item: d, port: portOf(d), host: false, by: "design" });
  // A switch put on it in Design that nothing's wired through yet is listed too (v0.9 E291), in its place in row order;
  // the diagram's rule stays: it's drawn as a layer only once something's wired through it.
  const at = (it: PlantItem) => project.plant.indexOf(it);
  for (const s of project.plant) {
    if (s.module || netOf(s, wired) !== net.id || !isNetSwitch(project, s) || out.some((m) => m.item.id === s.id)) continue;
    const m: NetworkMember = { item: s, port: ethernetGroups(s)[0] ?? "", host: false, switch: true, by: by(s) };
    const before = order.drawn ? -1 : out.findIndex((x) => !x.host && !x.switch && at(x.item) > at(s));
    if (before < 0) out.push(m);
    else out.splice(before, 0, m);
  }
  // A patch point its cables pass through (E773): on it by the drawing, as one put on it in Design is.
  for (const it of project.plant)
    if (it.equipment === "patch" && wired.get(it.id) === net.id && it !== owner && !out.some((m) => m.item === it)) out.push({ item: it, port: ethernetGroups(it)[0] ?? "", host: false, by: "drawing" });
  return out;
}

/** A device's address on a network: its fields as typed. */
export const addressOf = (item: PlantItem, net: string): Record<string, string> => item.addresses?.[net] ?? {};

/** Set one of a device's address fields on a network (empty clears it). */
export function setAddress(project: Project, plantId: string, netId: string, key: string, value: string): void {
  const net = project.networks?.find((n) => n.id === netId);
  if (!net) throw new OpError("No such network");
  if (!protocolFields(net.protocol).device.some((f) => f.key === key)) throw new OpError(`${net.protocol || "This protocol"} has no "${key}"`);
  const it = getPlant(project, plantId);
  const v = value.trim();
  const all = { ...(it.addresses ?? {}) };
  const mine = { ...(all[netId] ?? {}) };
  if (v) mine[key] = v;
  else delete mine[key];
  if (Object.keys(mine).length) all[netId] = mine;
  else delete all[netId];
  if (Object.keys(all).length) it.addresses = all;
  else delete it.addresses;
}

/** Set one of a network's settings (empty clears it). */
export function setNetworkSetting(project: Project, netId: string, key: string, value: string): void {
  const net = project.networks?.find((n) => n.id === netId);
  if (!net) throw new OpError("No such network");
  if (!networkFields(net).some((f) => f.key === key)) throw new OpError(`${net.protocol || "This protocol"} has no "${key}" setting`);
  const v = value.trim();
  const s = { ...(net.settings ?? {}) };
  if (v) s[key] = v;
  else delete s[key];
  if (Object.keys(s).length) net.settings = s;
  else delete net.settings;
}

/** A network's *Addresses by others* and *Addresses used elsewhere*. */
export function setNetworkAddressing(project: Project, netId: string, patch: { byOthers?: boolean; usedElsewhere?: string }): void {
  const net = project.networks?.find((n) => n.id === netId);
  if (!net) throw new OpError("No such network");
  if (patch.byOthers !== undefined) {
    if (patch.byOthers) net.byOthers = true;
    else delete net.byOthers;
  }
  if (patch.usedElsewhere !== undefined) {
    const v = patch.usedElsewhere.trim();
    if (v) net.usedElsewhere = v;
    else delete net.usedElsewhere;
  }
}

// ---------------------------------------------------------------------------
// The Network schedule

interface NetworkRow {
  network: string;
  protocol: string;
  device: string;
  description: string;
  port: string;
}

/**
 * One row a device on each network (E22), its port's owner first: each network's devices and ports. Its settings and
 * address columns went with v0.9 E678 (R58): addressing is commissioning's, in other documents.
 */
export function networkSchedule(project: Project): { rows: NetworkRow[] } {
  const rows: NetworkRow[] = [];
  for (const net of project.networks ?? []) {
    for (const m of networkMembers(project, net)) rows.push({ network: net.name, protocol: net.protocol, device: plantLabel(m.item), description: m.item.description, port: m.port });
    // A set is one line (v0.8 E295, E299): first tag to last, how many and what it is.
    for (const set of orderedSets(net, Infinity))
      rows.push({ network: net.name, protocol: net.protocol, device: setTags(set), description: [`${set.count} × ${set.device || setWhat(set)}`, set.device ? set.description : ""].filter(Boolean).join(" · "), port: "" });
  }
  return { rows };
}

/** The Network schedule's rows flat, for a CSV. */
export function networkCsvRows(s: ReturnType<typeof networkSchedule>): Record<string, string>[] {
  return s.rows.map((r) => ({ network: r.network, protocol: r.protocol, device: r.device, description: r.description, port: r.port }));
}

// ---------------------------------------------------------------------------
// Check

interface NetworkFinding {
  level: "error" | "warning" | "info";
  message: string;
  plant: string[];
}

/** What a host's device says it can do (E22): the protocols each kind of port speaks, and the most devices a bus port takes. */
export interface DeviceComms {
  ethernet?: string[];
  serial?: string[];
  busMax?: number;
  bacnetProfile?: string;
  bbmd?: boolean;
  router?: boolean;
}

/**
 * Check's findings on the network side's own (v0.7 E22, v0.9 E678): a protocol the port's device doesn't speak; a bus
 * with more devices than its port takes; a set's tag used twice. Its findings on addresses and settings (an address
 * the protocol doesn't allow, out of its subnet, used twice or elsewhere on the job, a BACnet instance used twice, a set
 * past its subnet, *n devices have no address yet*) went with v0.9 E678 (ruled 29 Dec 2026, 01:55; R58): what's typed
 * stays in the file, and Check says nothing of it.
 */
export function networkSideChecks(project: Project, commsOf: (item: PlantItem) => DeviceComms | undefined): NetworkFinding[] {
  const out: NetworkFinding[] = [];
  // Named by name (v0.9 E672, as on the board), its tag after in brackets once it's given: tags come when it's drafted,
  // and may never. The controller by its own name. A finding still points at its plant by id.
  const tag = (it: PlantItem) => {
    const t = plantLabel(it);
    const name = it.module ? (project.controllers ?? []).find((c) => c.slots.some((sl) => sl.module === it.id))?.description?.trim() || "Controller" : it.description?.trim();
    if (!name) return t;
    return !t.endsWith("?") && t !== name ? `${name} (${t})` : name;
  };
  for (const net of project.networks ?? []) {
    const members = networkMembers(project, net);
    // What the port's device can do.
    const host = members.find((m) => m.host);
    const comms = host ? commsOf(host.item) : undefined;
    if (host && comms && net.protocol) {
      const speaks = net.kind === "lan" ? comms.ethernet : comms.serial;
      if (speaks?.length && !speaks.includes(net.protocol)) out.push({ level: "warning", message: `${net.name} is ${net.protocol}, which ${tag(host.item)}'s ${net.kind === "lan" ? "Ethernet" : "serial"} port doesn't speak (${speaks.join(", ")})`, plant: [host.item.id] });
      const devices = members.filter((m) => !m.host && !m.switch).length + netSetDevices(project, net).length;
      if (net.kind === "bus" && comms.busMax && devices > comms.busMax) out.push({ level: "warning", message: `${net.name} has ${devices} devices; ${tag(host.item)}'s port takes ${comms.busMax}`, plant: [host.item.id] });
    }
  }
  // A tag used twice in the project's sets (v0.8 E329), named or counted.
  for (const { tag, nets } of setTagsTwice(project)) out.push({ level: "error", message: `${nets.length} networked devices are tagged ${tag}, on ${[...new Set(nets)].join(" and ")}`, plant: [] });
  return out;
}
