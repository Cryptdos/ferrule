/**
 * Device addresses and network settings (v0.7 E22). A network holds its
 * settings and each port on it its address; which fields those are comes
 * from its protocol. Each protocol is a row of data (`PROTOCOL_FIELDS`), and
 * the code here reads, checks, fills, prints and schedules all of them alike.
 * Not held: network card MAC addresses, firmware, passwords, object lists
 * and point mapping, which are commissioning.
 */
import type { Network, PlantItem, Project } from "./model";
import { isNetSwitch, netOf, networkOrder, wiredOn } from "./network";
import { ethernetGroups, getPlant, OpError, plantLabel, portGroups, syncPlantViews } from "./ops";
import { countedField, netSetDevices, orderedSets, setNetSetAddress, setTags, setTagsTwice, setAddresses } from "./runs";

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

export interface ProtocolFields {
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
export interface NetworkMember {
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
  // `{address}` in an Information line follows it.
  syncPlantViews(project);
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

/** The next value after one, for fill down: an IP address's last part on one, a number on one, else a trailing number on one. */
export function nextValue(v: string): string {
  const ipm = /^(\d+\.\d+\.\d+\.)(\d+)$/.exec(v);
  if (ipm) return `${ipm[1]}${Number(ipm[2]) + 1}`;
  const t = /^(.*?)(\d+)$/.exec(v);
  if (t) return `${t[1]}${String(Number(t[2]) + 1).padStart(t[2]!.length, "0")}`;
  return v;
}

/**
 * Fill down (E22): with the first picked row's value typed, the rest of the
 * picked rows count on from it, in the network's order (192.168.10.21, .22,
 * .23; unit id 1, 2, 3).
 */
export function fillDown(project: Project, netId: string, plantIds: string[], key: string): void {
  const net = project.networks?.find((n) => n.id === netId);
  if (!net) throw new OpError("No such network");
  // A row that takes no address (a Modbus RTU bus's master) is passed over (v0.8 E10).
  const pf = protocolFields(net.protocol);
  // A set's devices after the plant, by their keys (v0.8 E295, E299), in the network's order.
  const rows: { get: () => string | undefined; put: (v: string) => void }[] = [
    ...networkMembers(project, net)
      .filter((m) => plantIds.includes(m.item.id) && !(m.host && pf.masterHasNone))
      .map((m) => ({ get: () => addressOf(m.item, netId)[key], put: (v: string) => setAddress(project, m.item.id, netId, key, v) })),
    ...netSetDevices(project, net)
      .filter((d) => plantIds.includes(d.key))
      .map((d) => ({ get: () => d.address[key], put: (v: string) => setNetSetAddress(project, netId, d.key, key, v) })),
  ];
  const first = rows[0]?.get();
  if (!first) throw new OpError("Type the first one's, then fill down");
  let v = first;
  for (const r of rows.slice(1)) {
    v = nextValue(v);
    r.put(v);
  }
}

// ---------------------------------------------------------------------------
// Reading what's typed

const ipNumber = (v: string): number | undefined => {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(v.trim());
  if (!m) return undefined;
  const parts = m.slice(1).map(Number);
  if (parts.some((p) => p > 255)) return undefined;
  return ((parts[0]! * 256 + parts[1]!) * 256 + parts[2]!) * 256 + parts[3]!;
};
/** A subnet as typed: 192.168.10.0/24, or with a mask (192.168.10.0 255.255.255.0). */
export function parseSubnet(v: string): { base: number; bits: number } | undefined {
  const m = /^\s*([\d.]+)\s*(?:\/\s*(\d{1,2})|\s+([\d.]+))\s*$/.exec(v);
  if (!m) return undefined;
  const base = ipNumber(m[1]!);
  if (base === undefined) return undefined;
  let bits: number;
  if (m[2] !== undefined) bits = Number(m[2]);
  else {
    const mask = ipNumber(m[3]!);
    if (mask === undefined) return undefined;
    bits = mask.toString(2).replace(/0+$/, "").length;
  }
  if (bits > 32) return undefined;
  return { base, bits };
}
const inSubnet = (addr: number, s: { base: number; bits: number }) => {
  const shift = 32 - s.bits;
  return shift >= 32 || Math.floor(addr / 2 ** shift) === Math.floor(s.base / 2 ** shift);
};

/** What's wrong with a value for its field, if anything: outside what the protocol allows. */
export function fieldProblem(f: AddressField, v: string): string | undefined {
  if (!v) return undefined;
  if (f.kind === "ip" && ipNumber(v) === undefined) return `${v} isn't an IP address`;
  if (f.kind === "subnet" && !parseSubnet(v)) return `${v} isn't a subnet (192.168.10.0/24)`;
  if (f.kind === "int") {
    const n = Number(v);
    if (!/^\d+$/.test(v.trim()) || n < (f.min ?? 0) || n > (f.max ?? Infinity)) return `${f.label} ${v} is outside ${f.min ?? 0} to ${f.max}`;
  }
  if (f.kind === "pick" && f.options && !f.options.includes(v)) return `${f.label} ${v} isn't one of ${f.options.join(", ")}`;
  return undefined;
}

/**
 * Addresses used elsewhere on the job, as typed: a list of values and ranges
 * ("192.168.10.1 to .20, 10000 to 10020, 3"). IP addresses and numbers each
 * stand for themselves; a range's end can be written as its last part.
 */
export function usedElsewhere(text: string | undefined): { ips: [number, number][]; numbers: [number, number][]; texts: string[] } {
  const out = { ips: [] as [number, number][], numbers: [] as [number, number][], texts: [] as string[] };
  for (const raw of (text ?? "").split(/[,;]/)) {
    const part = raw.trim();
    if (!part) continue;
    const [a, b] = part.split(/\s+to\s+|\s*-\s*(?=\.?\d)/).map((x) => x.trim());
    const ia = ipNumber(a ?? "");
    if (ia !== undefined) {
      let ib = ia;
      if (b) ib = b.startsWith(".") ? ipNumber(a!.replace(/\.\d+$/, "") + b) ?? ia : ipNumber(b) ?? ia;
      out.ips.push([Math.min(ia, ib), Math.max(ia, ib)]);
    } else if (/^\d+$/.test(a ?? "")) {
      const na = Number(a);
      const nb = b && /^\d+$/.test(b) ? Number(b) : na;
      out.numbers.push([Math.min(na, nb), Math.max(na, nb)]);
    } else out.texts.push(part);
  }
  return out;
}

// ---------------------------------------------------------------------------
// How it prints

/** A network's settings as one line, in its fields' order ("19200 8E1"; "192.168.10.0/24 gateway 192.168.10.1 UDP 47808"). */
export function settingsText(net: Network): string {
  return protocolFields(net.protocol)
    .network.map((f) => net.settings?.[f.key])
    .map((v, i) => (v ? (protocolFields(net.protocol).network[i]!.print?.(v) ?? v) : ""))
    .filter(Boolean)
    .join(" ");
}

/** A device's address on a network as it prints under its tag: its first field that's typed ("192.168.10.21", "unit 3", "MAC 12"). */
export function addressText(net: Network, item: PlantItem): string {
  const a = addressOf(item, net.id);
  const f = protocolFields(net.protocol).device.find((x) => x.key !== "name" && a[x.key]);
  return f ? (f.kind === "ip" || f.kind === "text" ? a[f.key]! : (f.print?.(a[f.key]!) ?? a[f.key]!)) : "";
}

/** A device's addresses on every network it's on, as `{address}` and its Properties give them ("Bus 1: unit 3"). */
export function deviceAddresses(project: Project, item: PlantItem): { net: Network; text: string; fields: { label: string; value: string }[] }[] {
  return (project.networks ?? []).flatMap((net) => {
    if (!networkMembers(project, net).some((m) => m.item.id === item.id)) return [];
    const a = addressOf(item, net.id);
    const fields = protocolFields(net.protocol).device.filter((f) => a[f.key]).map((f) => ({ label: f.label, value: a[f.key]! }));
    return [{ net, text: addressText(net, item), fields }];
  });
}

/** `{address}` in a plant's Information line: its address on each network, by network when it's on more than one. */
export function addressField(project: Project, item: PlantItem): string {
  const all = deviceAddresses(project, item).filter((x) => x.text);
  return all.length === 1 ? all[0]!.text : all.map((x) => `${x.net.name}: ${x.text}`).join(", ");
}

// ---------------------------------------------------------------------------
// The Network schedule

export interface NetworkRow {
  network: string;
  protocol: string;
  settings: string;
  device: string;
  description: string;
  port: string;
  /** The address fields, by their label. */
  fields: Record<string, string>;
}

/** One row a device on each network (E22), its port's owner first: what a commissioning engineer is handed. */
export function networkSchedule(project: Project): { rows: NetworkRow[]; columns: string[] } {
  const columns: string[] = [];
  const rows: NetworkRow[] = [];
  for (const net of project.networks ?? []) {
    const fields = protocolFields(net.protocol).device;
    for (const f of fields) if (!columns.includes(f.label)) columns.push(f.label);
    for (const m of networkMembers(project, net)) {
      const a = addressOf(m.item, net.id);
      rows.push({
        network: net.name,
        protocol: net.protocol,
        settings: settingsText(net),
        device: plantLabel(m.item),
        description: m.item.description,
        port: m.port,
        fields: Object.fromEntries(fields.filter((f) => a[f.key]).map((f) => [f.label, a[f.key]!])),
      });
    }
    // A set is one line (v0.8 E295, E299): first tag to last, how many, what it is, the addresses.
    for (const set of orderedSets(net, Infinity)) {
        const counted = fields.find((f) => f.unique === "network");
        const addr = setAddresses(net, set);
        rows.push({
          network: net.name,
          protocol: net.protocol,
          settings: settingsText(net),
          device: setTags(set),
          description: [`${set.count} × ${set.device || "device"}`, set.description].filter(Boolean).join(" · "),
          port: "",
          fields: counted && addr ? { [counted.label]: addr } : {},
        });
      }
  }
  return { rows, columns };
}

/** The Network schedule's rows flat, for a CSV. */
export function networkCsvRows(s: ReturnType<typeof networkSchedule>): Record<string, string>[] {
  return s.rows.map((r) => ({ network: r.network, protocol: r.protocol, settings: r.settings, device: r.device, description: r.description, port: r.port, ...Object.fromEntries(s.columns.map((c) => [c, r.fields[c] ?? ""])) }));
}

// ---------------------------------------------------------------------------
// Check

/** A device with an address on a network, for Check: a plant, or a run's device (v0.8 E295), which has none to show. */
interface Addressed {
  label: string;
  ids: string[];
  a: Record<string, string>;
}

export interface AddressFinding {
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
 * Check's findings on addresses (E22): two devices on a network with one
 * address; two in the project with one BACnet instance; an address the
 * protocol doesn't allow, or outside its network's subnet, or used elsewhere
 * on the job; a protocol the port's device doesn't speak; a bus with more
 * devices than its port takes; and how many have no address yet.
 */
export function addressChecks(project: Project, commsOf: (item: PlantItem) => DeviceComms | undefined): AddressFinding[] {
  const out: AddressFinding[] = [];
  const tag = (it: PlantItem) => plantLabel(it);
  const instances = new Map<string, Addressed[]>();
  let missing: string[] = [];
  for (const net of project.networks ?? []) {
    const pf = protocolFields(net.protocol);
    const members = networkMembers(project, net);
    const used = usedElsewhere(net.usedElsewhere);
    // Settings the protocol doesn't allow.
    for (const f of networkFields(net)) {
      const p = fieldProblem(f, net.settings?.[f.key] ?? "");
      if (p) out.push({ level: "warning", message: `${net.name}: ${p}`, plant: [] });
    }
    const sub = net.settings?.subnet ? parseSubnet(net.settings.subnet) : undefined;
    // Its plant, then its sets' devices (v0.8 E295), each checked alike: a set's has no plant to show.
    const runs = netSetDevices(project, net);
    const addrs: Addressed[] = [
      ...members.map((m) => ({ label: tag(m.item), ids: [m.item.id], a: addressOf(m.item, net.id) })),
      ...runs.map((d) => ({ label: d.tag, ids: [] as string[], a: d.address })),
    ];
    for (const f of pf.device) {
      const seen = new Map<string, Addressed[]>();
      for (const m of addrs) {
        const v = m.a[f.key];
        if (!v) continue;
        const p = fieldProblem(f, v);
        if (p) out.push({ level: "warning", message: `${m.label} on ${net.name}: ${p}`, plant: m.ids });
        // An IP typed in a protocol's own Address (one typed under Other) is judged as an IP field's is (v0.8 E300).
        if ((f.kind === "ip" || (f.kind === "text" && ipNumber(v) !== undefined)) && sub && !p && !inSubnet(ipNumber(v)!, sub)) out.push({ level: "warning", message: `${m.label}: ${v} isn't in ${net.name}'s subnet, ${net.settings!.subnet}`, plant: m.ids });
        if (f.unique === "network") seen.set(v, [...(seen.get(v) ?? []), m]);
        if (f.unique === "project") instances.set(v, [...(instances.get(v) ?? []), m].filter((x, i, a) => a.findIndex((y) => y.label === x.label) === i));
        // Used on the job's other panels.
        if (f.unique) {
          const n = ipNumber(v);
          const taken =
            n !== undefined ? used.ips.some(([a, b]) => n >= a && n <= b) : /^\d+$/.test(v) ? used.numbers.some(([a, b]) => Number(v) >= a && Number(v) <= b) : used.texts.includes(v);
          if (taken) out.push({ level: "error", message: `${m.label}'s ${f.label.toLowerCase()} ${v} is used elsewhere on the job (${net.name})`, plant: m.ids });
        }
      }
      for (const [v, items] of seen)
        if (items.length > 1) out.push({ level: "error", message: `${items.map((i) => i.label).join(" and ")} have the same ${f.label.toLowerCase()} on ${net.name}, ${v}`, plant: items.flatMap((i) => i.ids) });
    }
    // A set running past the subnet's last address (v0.8 E300): one finding for the set, beside its devices' own.
    const counted = countedField(net.protocol);
    if (sub && counted)
      for (const set of net.sets ?? []) {
        if (!set.firstAddress || ipNumber(set.firstAddress) === undefined) continue;
        const ds = runs.filter((d) => d.set.id === set.id);
        const first = ipNumber(set.firstAddress)!;
        const lastV = ds[ds.length - 1]?.address[counted.key] ?? "";
        const lastN = ipNumber(lastV);
        if (inSubnet(first, sub) && lastN !== undefined && !inSubnet(lastN, sub)) out.push({ level: "warning", message: `${setTags(set)} on ${net.name} runs past the last address of its subnet, ${net.settings!.subnet}: its last is ${lastV}`, plant: [] });
      }
    // What the port's device can do.
    const host = members.find((m) => m.host);
    const comms = host ? commsOf(host.item) : undefined;
    if (host && comms && net.protocol) {
      const speaks = net.kind === "lan" ? comms.ethernet : comms.serial;
      if (speaks?.length && !speaks.includes(net.protocol)) out.push({ level: "warning", message: `${net.name} is ${net.protocol}, which ${tag(host.item)}'s ${net.kind === "lan" ? "Ethernet" : "serial"} port doesn't speak (${speaks.join(", ")})`, plant: [host.item.id] });
      const devices = members.filter((m) => !m.host && !m.switch).length + runs.length;
      if (net.kind === "bus" && comms.busMax && devices > comms.busMax) out.push({ level: "warning", message: `${net.name} has ${devices} devices; ${tag(host.item)}'s port takes ${comms.busMax}`, plant: [host.item.id] });
    }
    // Nothing is asked of a switch (v0.8 E293): an unmanaged one has no address.
    const asked = members.filter((m) => !(m.host && pf.masterHasNone) && !m.switch);
    if (!net.byOthers)
      missing = [
        ...missing,
        ...asked.filter((m) => !Object.keys(addressOf(m.item, net.id)).some((k) => k !== "name")).map((m) => `${tag(m.item)} (${net.name})`),
        ...runs.filter((d) => !Object.keys(d.address).some((k) => k !== "name")).map((d) => `${d.tag} (${net.name})`),
      ];
  }
  for (const [v, items] of instances)
    if (items.length > 1) out.push({ level: "error", message: `${items.map((i) => i.label).join(" and ")} have the same BACnet device instance, ${v}`, plant: items.flatMap((i) => i.ids) });
  // A tag used twice in the project's sets (v0.8 E329), named or counted.
  for (const { tag, nets } of setTagsTwice(project)) out.push({ level: "error", message: `${nets.length} networked devices are tagged ${tag}, on ${[...new Set(nets)].join(" and ")}`, plant: [] });
  // Counted by port: a host on two networks wants an address on each. The Network view's tables show which.
  if (missing.length) out.push({ level: "info", message: `${missing.length} device${missing.length === 1 ? " has" : "s have"} no address yet (not on a network with Addresses by others)`, plant: [] });
  return out;
}
