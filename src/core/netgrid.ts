/**
 * Networks as a grid (v0.9 E420, N1's board 2, ruled 23 Dec 2026 18:47, as drawn, with E419's rulings, as it's the same
 * grid): one row a device on its network, grouped by network, each group headed with its protocol, its kind, what it
 * hangs off and its subnet or baud; *From* the drawing or in Design only (v0.9 E376); a set as one row (its tags and its
 * addresses as ranges), opening to a row each (v0.8 E299); *On, at its port*; its addresses in their columns, a clash
 * flagged with the next free offered; *Design only* rows flagged. The cells' values, choices and checks are here; the
 * grid that draws them is E419's (`DataGrid`).
 */
import type { Network, NetSet, PlantItem, Project } from "./model";
import { plantLabel } from "./model";
import { addressOf, fieldProblem, networkFields, networkMembers, protocolFields, setAddress, usedElsewhere, type AddressField } from "./addresses";
import { networkOrder, putOnNetwork, setGroupPlaces } from "./network";
import { addressAt, countedField, devicesOfSets, orderedSets, setNetSetAddress, setTags, updateNetSet } from "./runs";
import { EQUIPMENT_KINDS } from "./equipment";
import { OpError, setDevices, updatePlant } from "./ops";
import { suitsKind } from "./devices";
import { deviceKeySuits } from "./ops";

export type NCol = "network" | "from" | "tag" | "description" | "kind" | "on" | "ip" | "instance" | "unit" | "device";
/** The grid's columns (board 2), *Network* first where it isn't grouped by. */
export const NET_COLS: { key: NCol; label: string; w: number }[] = [
  { key: "network", label: "Network", w: 160 },
  { key: "from", label: "From", w: 110 },
  { key: "tag", label: "Tag", w: 170 },
  { key: "description", label: "Description", w: 240 },
  { key: "kind", label: "Kind", w: 90 },
  { key: "on", label: "On, at its port", w: 190 },
  { key: "ip", label: "IP address", w: 160 },
  { key: "instance", label: "Device instance", w: 120 },
  { key: "unit", label: "Unit · MAC", w: 100 },
  { key: "device", label: "Device", w: 160 },
];

/** A row: a device on a network (its port's owner, a switch, a device), a set, or one of an opened set's devices. */
export interface NRow {
  id: string;
  net: string;
  kind: "member" | "set" | "setdev";
  plant?: string;
  set?: string;
  index?: number;
  host?: boolean;
  switch?: boolean;
  /** How it's on it (v0.9 E376): from the drawing, or in Design only until it's wired. */
  by?: "drawing" | "design";
  /** A device's port on it (its own), and what it hangs off: a switch's id, or "" the network's owner. */
  port?: string;
  via?: string;
}
export interface NGroup {
  net: Network;
  label: string;
  sub: string;
  rows: NRow[];
}

/** A network's heading's words (board 2): its protocol, kind, *by others*, its subnet or baud, what it hangs off. */
export function netSub(project: Project, net: Network): string {
  const fields = networkFields(net);
  const subnet = net.settings?.subnet;
  const baud = net.settings?.baud;
  const owner = net.port ? project.plant.find((p) => p.id === net.port!.plant) : undefined;
  return [
    net.protocol || "no protocol yet",
    net.kind === "lan" ? "LAN" : "Bus",
    net.byOthers ? "by others" : "",
    fields.some((f) => f.key === "subnet") && subnet ? subnet : "",
    baud ? `${baud} baud` : "",
    owner ? `off ${plantLabel(owner)}'s ${net.port!.group}` : "on no port yet",
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Each network's rows, in its order: its port's owner, its switches and devices, its sets (opened ones a row each). */
export function netGroups(project: Project, opened: ReadonlySet<string> = new Set()): NGroup[] {
  return (project.networks ?? []).map((net) => {
    const order = networkOrder(project, net);
    const rows: NRow[] = networkMembers(project, net).map((m) => ({
      id: `${net.id}|m:${m.item.id}`,
      net: net.id,
      kind: "member" as const,
      plant: m.item.id,
      ...(m.host ? { host: true } : {}),
      ...(m.switch ? { switch: true } : {}),
      ...(m.by ? { by: m.by } : {}),
      port: m.port,
      via: m.host ? undefined : (order.via.get(m.item.id) ?? ""),
    }));
    // Its sets, each where its group falls among the devices, a row each when opened.
    const places = setGroupPlaces(project, net, order);
    const drawnRuns = new Set((order.runs ?? []).map((r) => r.run));
    for (const set of orderedSets(net, Infinity)) {
      const place = places.find((p) => p.group.sets.some((s) => s.id === set.id));
      rows.push({ id: `${net.id}|s:${set.id}`, net: net.id, kind: "set", set: set.id, by: place && drawnRuns.has(place.group.id) ? "drawing" : "design", via: place?.via ?? "" });
      if (opened.has(`${net.id}|s:${set.id}`)) for (const d of devicesOfSets(net, [set])) rows.push({ id: `${net.id}|d:${d.key}`, net: net.id, kind: "setdev", set: set.id, index: d.index });
    }
    return { net, label: net.name || "(unnamed)", sub: netSub(project, net), rows };
  });
}

const netById = (project: Project, id: string) => project.networks?.find((n) => n.id === id);
const plantById = (project: Project, id: string | undefined) => (id ? project.plant.find((p) => p.id === id) : undefined);
const setById = (net: Network | undefined, id: string | undefined): NetSet | undefined => (id ? net?.sets?.find((s) => s.id === id) : undefined);

/** The address field a column shows on a network's protocol: *IP address*, *Device instance*, else its unit, MAC or address. */
export function fieldOf(net: Network, c: NCol): AddressField | undefined {
  const fs = protocolFields(net.protocol).device;
  if (c === "ip") return fs.find((f) => f.key === "ip");
  if (c === "instance") return fs.find((f) => f.key === "instance");
  if (c === "unit") return fs.find((f) => f.key === "unit" || f.key === "mac" || f.key === "address");
  return undefined;
}

/** A row's kind in words: *Controller*, *Switch*, *Gateway*, *Device*, *Set*. */
function kindWords(it: PlantItem | undefined, r: NRow): string {
  if (r.kind === "set") return "Set";
  if (r.kind === "setdev") return "";
  if (r.switch) return "Switch";
  if (it?.equipment) return EQUIPMENT_KINDS.find((k) => k.value === it.equipment)?.label ?? "Equipment";
  if (r.host) return it?.module ? "Controller" : "Device";
  return "Device";
}

/** Where a row is on its network: its port's owner at its own port; through a switch; off the owner; not wired yet. */
function onWords(project: Project, net: Network, r: NRow): string {
  const owner = plantById(project, net.port?.plant);
  if (r.host) return `${plantLabel(owner!)} · ${net.port!.group}`;
  if (r.kind === "setdev") return "";
  if (r.by === "design" && r.kind === "member") return "not wired yet";
  if (r.via) {
    const sw = plantById(project, r.via);
    return sw ? `through ${plantLabel(sw)}${r.port ? `, its ${r.port}` : ""}` : "";
  }
  return owner ? `off ${plantLabel(owner)} · ${net.port!.group}${r.port && r.kind === "member" ? `, its ${r.port}` : ""}` : "";
}

/** A value's clash on its network (or, a device instance, the project): who else has it. */
function clashOf(project: Project, net: Network, f: AddressField, v: string, self: string): string | undefined {
  if (!v || !f.unique) return undefined;
  const nets = f.unique === "project" ? (project.networks ?? []) : [net];
  for (const n of nets) {
    for (const m of networkMembers(project, n)) if (`${n.id}|m:${m.item.id}` !== self && (addressOf(m.item, n.id)[f.key] ?? "") === v) return plantLabel(m.item);
    for (const d of devicesOfSets(n, orderedSets(n, Infinity))) if (`${n.id}|d:${d.key}` !== self && d.address[f.key] === v) return d.tag;
  }
  const taken = usedElsewhere(net.usedElsewhere);
  if (f.kind === "ip" && taken.ips.some(([a, b]) => ipNum(v) >= a && ipNum(v) <= b)) return "used elsewhere";
  if (f.kind === "int" && taken.numbers.some(([a, b]) => Number(v) >= a && Number(v) <= b)) return "used elsewhere";
  return undefined;
}
const ipNum = (v: string) => v.split(".").reduce((a, x) => a * 256 + Number(x), 0);

/** The next free value after one that clashes, on its network's range (an IP within its subnet, a number within its field's). */
export function nextFree(project: Project, net: Network, f: AddressField, from: string, self: string): string | undefined {
  let v = from;
  for (let k = 0; k < 2000; k++) {
    v = f.kind === "ip" ? nextIp(v) : String(Number(v) + 1);
    if (!v || fieldProblem(f, v)) return undefined;
    if (f.kind === "ip" && !inSubnet(net, v)) return undefined;
    if (!clashOf(project, net, f, v, self)) return v;
  }
  return undefined;
}
const nextIp = (v: string) => {
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(v);
  if (!m) return "";
  let n = ipNum(v) + 1;
  const out: number[] = [];
  for (let i = 0; i < 4; i++) {
    out.unshift(n % 256);
    n = Math.floor(n / 256);
  }
  return out.join(".");
};
/** Whether an IP is within its network's subnet (*10.10.5.0/24*), where it has one. */
function inSubnet(net: Network, v: string): boolean {
  const m = /^(\d+\.\d+\.\d+\.\d+)\/(\d+)$/.exec(net.settings?.subnet ?? "");
  if (!m) return true;
  const bits = Number(m[2]);
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  return ((ipNum(v) & mask) >>> 0) === ((ipNum(m[1]!) & mask) >>> 0);
}

export interface NCell {
  text: string;
  chip?: { text: string; dashed?: boolean; title?: string };
  wrong?: { says: string; meant?: string };
  strong?: boolean;
}
/** A cell as the grid shows it: its value, a chip for *From*, a wrong address flagged with the next free. */
export function netCell(project: Project, r: NRow, c: NCol): NCell {
  const net = netById(project, r.net);
  if (!net) return { text: "" };
  const it = plantById(project, r.plant);
  const set = setById(net, r.set);
  switch (c) {
    case "network":
      return { text: net.name };
    case "from":
      if (r.kind === "setdev") return { text: "" };
      if (r.host) return net.port ? { text: "~ drawing", chip: { text: "~ drawing", title: "Its port's owner: the network's port" } } : { text: "" };
      return r.by === "design" ? { text: "Design only", chip: { text: "Design only", dashed: true, title: "On it in Design only, until it's wired on the drawing" } } : { text: "~ drawing", chip: { text: "~ drawing", title: "The wiring puts it on this network" } };
    case "tag":
      if (r.kind === "set" && set) return { text: setTags(set), strong: true };
      if (r.kind === "setdev" && set) return { text: devicesOfSets(net, [set])[r.index!]?.tag ?? "" };
      return { text: it ? plantLabel(it) : "", strong: true };
    case "description":
      if (r.kind === "set" && set) return { text: `${set.description || set.device || "a device"} · a set of ${set.count}` };
      if (r.kind === "setdev" && set) return { text: set.description || set.device };
      return { text: it?.description ?? "" };
    case "kind":
      return { text: kindWords(it, r) };
    case "on":
      return { text: onWords(project, net, r) };
    case "ip":
    case "instance":
    case "unit": {
      const f = fieldOf(net, c);
      if (!f) return { text: r.kind === "member" && !r.host ? "–" : "" };
      if (r.host && protocolFields(net.protocol).masterHasNone) return { text: "master" };
      if (r.switch && f.kind !== "ip") return { text: "–" };
      let v = "";
      if (r.kind === "member" && it) v = addressOf(it, net.id)[f.key] ?? "";
      else if (r.kind === "set" && set) {
        if (countedField(net.protocol)?.key !== f.key) return { text: "" };
        const first = set.firstAddress ?? "";
        return { text: first ? (set.count > 1 ? `${first} to ${addressAt(first, (set.count - 1) * (set.step ?? 1))}` : first) : "" };
      } else if (r.kind === "setdev" && set) v = devicesOfSets(net, [set])[r.index!]?.address[f.key] ?? "";
      if (!v) return { text: "" };
      const bad = fieldProblem(f, v);
      if (bad) return { text: v, wrong: { says: bad } };
      const who = clashOf(project, net, f, v, r.id);
      if (who) {
        const next = nextFree(project, net, f, v, r.id);
        return { text: v, wrong: { says: `${v} is ${who === "used elsewhere" ? "used elsewhere on the job" : `${who}'s too`}`, ...(next ? { meant: next } : {}) } };
      }
      return { text: v };
    }
    case "device":
      if (r.kind === "set") return { text: set?.device ?? "" };
      if (r.kind === "setdev") return { text: "" };
      return { text: it?.device ? (project.devices?.find((d) => d.id === it.device)?.name ?? "") : "" };
  }
}
/** The words for a wrong address's flag (board 2): *The next free on 192.168.30.0/24 is 192.168.30.12*. */
export function nextFreeWords(project: Project, r: NRow, meant: string): string {
  const net = netById(project, r.net);
  const subnet = net?.settings?.subnet;
  return subnet && /\./.test(meant) ? `The next free on ${subnet} is ${meant}` : `The next free is ${meant}`;
}

/** Whether a cell takes an edit (board 2): a device's tag, description, addresses and device; a set's own; never *From*, *Kind* or *On*. */
export function netEditable(project: Project, r: NRow, c: NCol): boolean {
  const net = netById(project, r.net);
  if (!net) return false;
  if (c === "from" || c === "kind" || c === "on") return false;
  if (c === "network") return r.kind === "member" && !r.host && !r.switch && r.by === "design";
  if (c === "ip" || c === "instance" || c === "unit") {
    const f = fieldOf(net, c);
    if (!f) return false;
    if (r.host && protocolFields(net.protocol).masterHasNone) return false;
    if (r.switch && f.kind !== "ip") return false;
    if (r.kind === "set") return countedField(net.protocol)?.key === f.key && !setById(net, r.set)?.names;
    return true;
  }
  if (r.kind === "setdev") return false;
  if (c === "tag") return r.kind === "member" || !setById(net, r.set)?.names;
  return true;
}
/** A cell's choices, filtered by its row: the networks a device in Design only can go on; the devices that suit it. */
export function netOptions(project: Project, r: NRow, c: NCol): string[] {
  const it = plantById(project, r.plant);
  if (c === "network") return (project.networks ?? []).map((n) => n.name);
  if (c === "device" && it) {
    const suits = deviceKeySuits(project, `plant:${it.id}`) ?? [];
    return ["", ...(project.devices ?? []).filter((d) => suits.some((k) => suitsKind(d, k))).map((d) => d.name)];
  }
  return [];
}

/** A cell set (board 2): through the network's own ops, each one undo (the caller's). An address is kept as typed, flagged. */
export function setNetCell(project: Project, r: NRow, c: NCol, value: string): void {
  const net = netById(project, r.net);
  if (!net) throw new OpError("That network is gone");
  const v = value.trim();
  const it = plantById(project, r.plant);
  if (c === "tag") {
    if (r.kind === "member" && it) return updatePlant(project, it.id, { tag: v });
    if (r.kind === "set" && r.set) return updateNetSet(project, net.id, r.set, { tagFrom: v });
  }
  if (c === "description") {
    if (r.kind === "member" && it) return updatePlant(project, it.id, { description: v });
    if (r.kind === "set" && r.set) return updateNetSet(project, net.id, r.set, { description: v });
  }
  if (c === "device") {
    if (r.kind === "member" && it) return void setDevices(project, [`plant:${it.id}`], project.devices?.find((d) => d.name === v)?.id ?? null);
    if (r.kind === "set" && r.set) return updateNetSet(project, net.id, r.set, { device: v });
  }
  if (c === "network" && it) {
    const to = project.networks?.find((n) => n.name === v);
    return putOnNetwork(project, [it.id], to?.id ?? "");
  }
  if (c === "ip" || c === "instance" || c === "unit") {
    const f = fieldOf(net, c);
    if (!f) return;
    if (r.kind === "member" && it) return setAddress(project, it.id, net.id, f.key, v);
    if (r.kind === "set" && r.set) return updateNetSet(project, net.id, r.set, { firstAddress: v });
    if (r.kind === "setdev" && r.set) return setNetSetAddress(project, net.id, `${r.set}#${r.index}`, f.key, v);
  }
}

/** How many cells of a row are wrong (a clash, an address that isn't one): Check's mark at its end. */
export function netWrongs(project: Project, r: NRow): number {
  return (["ip", "instance", "unit"] as NCol[]).filter((c) => netCell(project, r, c).wrong).length;
}

/** What the grid's chips count (board 2): from the drawing, in Design only, and with an address Check would flag. */
export function netCounts(project: Project): { drawing: number; design: number; check: number } {
  const all = netGroups(project).flatMap((g) => g.rows);
  return { drawing: all.filter((r) => r.by === "drawing").length, design: all.filter((r) => r.by === "design").length, check: all.filter((r) => netWrongs(project, r)).length };
}
