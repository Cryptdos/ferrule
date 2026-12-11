/**
 * A network's sets (v0.8 E295, E299): many field devices on a network with no plant made for each. A set is how many
 * of one kind of device, tagged and addressed counting on from its first, and sits in the network's order among its
 * plant: moved as a row while the port isn't wired, placed where its block is once it is. Sets next to each other in
 * the order are one block on a sheet, *Networked Devices*; sets parted by plant make a block each. Its devices are
 * on its network only: the address table, the diagram, the network schedule and Check's address checks. Never plant
 * (R17), never a Parts row, never on the bill of materials. (The block's symbol is still `run` inside the code.)
 */
import { newId, type Network, type NetSet, type PlantItem, type Project } from "./model";
import { OpError, addElement } from "./ops";
import type { Element } from "./model";
import type { Vec } from "./geometry";
import { protocolFields, type AddressField } from "./addresses";

const netOf = (project: Project, netId: string): Network => {
  const net = project.networks?.find((n) => n.id === netId);
  if (!net) throw new OpError("No such network");
  return net;
};
const setOf = (net: Network, setId: string): NetSet => {
  const s = net.sets?.find((x) => x.id === setId);
  if (!s) throw new OpError("No such set");
  return s;
};

/** The network's plant, as `devicesOn` has it: its order while the port isn't wired. Kept here so nothing imports round. */
const plantOn = (project: Project, net: Network): PlantItem[] =>
  project.plant.filter((p) => {
    if (p.module || p.network !== net.id) return false;
    const dev = p.device ? project.devices?.find((d) => d.id === p.device) : undefined;
    return !(typeof dev?.netSwitch === "boolean" ? dev.netSwitch : p.netSwitch === true);
  });

/** Its sets in the network's order: by where each sits among the plant, then as listed. */
export function orderedSets(net: Network, plantCount: number): NetSet[] {
  const at = (s: NetSet) => Math.min(s.at ?? plantCount, plantCount);
  return (net.sets ?? []).map((s, i) => ({ s, i })).sort((a, b) => at(a.s) - at(b.s) || a.i - b.i).map((x) => x.s);
}

/** Sets next to each other in the order: one block on a sheet (v0.8 E299). `<network id>#<n>`, from 0. */
export interface SetGroup {
  id: string;
  sets: NetSet[];
}

/** A network's groups of sets, in its order. */
export function setGroups(project: Project, net: Network): SetGroup[] {
  const n = plantOn(project, net).length;
  const out: SetGroup[] = [];
  let lastAt: number | null = null;
  for (const s of orderedSets(net, n)) {
    const at = Math.min(s.at ?? n, n);
    if (lastAt === at && out.length) out[out.length - 1]!.sets.push(s);
    else out.push({ id: `${net.id}#${out.length}`, sets: [s] });
    lastAt = at;
  }
  return out;
}

/** Every group of sets in the project, with its network. */
export const allGroups = (project: Project): { net: Network; group: SetGroup }[] => (project.networks ?? []).flatMap((net) => setGroups(project, net).map((group) => ({ net, group })));

/** A group by its id, with its network. */
export function findGroup(project: Project, groupId: string): { net: Network; group: SetGroup } | undefined {
  const [netId] = groupId.split("#");
  const net = project.networks?.find((n) => n.id === netId);
  const group = net ? setGroups(project, net).find((g) => g.id === groupId) : undefined;
  return net && group ? { net, group } : undefined;
}

/** A tag counted on by n in its last group of digits, keeping its width: VAV-S-009 and 1 is VAV-S-010. */
export function tagAt(from: string, n: number): string {
  const m = /^(.*?)(\d+)(\D*)$/.exec(from);
  if (!m) return n ? `${from}-${n + 1}` : from;
  return `${m[1]}${String(Number(m[2]) + n).padStart(m[2]!.length, "0")}${m[3]}`;
}

/** A value counted on by n: an IP address in its last part, a number, or text in its last group of digits. */
export function addressAt(from: string, n: number): string {
  if (!n) return from;
  // An IP counts on in its last part, 1 to 254; past .254 it carries into the part before (v0.8 E300).
  const ip = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(from);
  if (ip) {
    const [a, b, c, d] = ip.slice(1).map(Number) as [number, number, number, number];
    const k = (a * 256 + b) * 256 * 254 + c * 254 + (Math.max(1, d) - 1) + n;
    const last = (k % 254) + 1;
    const third = Math.floor(k / 254) % 256;
    const second = Math.floor(k / 254 / 256) % 256;
    const first = Math.floor(k / 254 / 256 / 256);
    return `${first}.${second}.${third}.${last}`;
  }
  return tagAt(from, n);
}

/** The field a set's *First address* counts on: the protocol's own address, the first of its device fields unique on the network. */
export const countedField = (protocol: string): AddressField | undefined => protocolFields(protocol).device.find((f) => f.unique === "network");

/** One device of a set, worked out. */
export interface SetDevice {
  set: NetSet;
  /** Its place in its set, from 0. */
  index: number;
  /** `<set id>#<index>`: how a row is picked and typed over. */
  key: string;
  tag: string;
  description: string;
  /** Its address fields: the counted one from *First address*, the rest as typed. */
  address: Record<string, string>;
  /** The fields typed over on it. */
  typed: string[];
}

/** A list of sets' devices, set by set, as listed. */
export function devicesOfSets(net: Network, sets: NetSet[]): SetDevice[] {
  const counted = countedField(net.protocol)?.key;
  const out: SetDevice[] = [];
  for (const set of sets)
    for (let i = 0; i < set.count; i++) {
      const over = set.over?.[String(i)] ?? {};
      const address: Record<string, string> = {};
      if (counted && set.firstAddress) address[counted] = addressAt(set.firstAddress, i * (set.step ?? 1));
      for (const [k, v] of Object.entries(over)) address[k] = v;
      out.push({ set, index: i, key: `${set.id}#${i}`, tag: tagAt(set.tagFrom, i), description: set.description ?? "", address, typed: Object.keys(over) });
    }
  return out;
}

/** A network's sets' devices, in the network's order. */
export const netSetDevices = (project: Project, net: Network): SetDevice[] => devicesOfSets(net, orderedSets(net, plantOn(project, net).length));

/** How many devices some sets have. */
export const setsCount = (sets: NetSet[]): number => sets.reduce((n, s) => n + s.count, 0);

/** A set as one line: *VAV-S-001 to VAV-S-017*. */
export const setTags = (set: NetSet): string => (set.count > 1 ? `${tagAt(set.tagFrom, 0)} to ${tagAt(set.tagFrom, set.count - 1)}` : tagAt(set.tagFrom, 0));

/** A set's addresses as one line, in the counted field: *10 to 26*, or nothing where none is typed. */
export function setAddresses(net: Network, set: NetSet): string {
  if (!set.firstAddress) return "";
  const last = addressAt(set.firstAddress, (set.count - 1) * (set.step ?? 1));
  const f = countedField(net.protocol);
  const p = (v: string) => (f && f.kind === "int" && f.print ? f.print(v) : v);
  return set.count > 1 ? `${p(set.firstAddress)} to ${last}` : p(set.firstAddress);
}

/** Some sets' addresses as one line: the first's first to the last's last, a number with its field's word (*unit 10 to 41*). */
export function setsAddresses(net: Network, sets: NetSet[], worded = false): string {
  const ds = devicesOfSets(net, sets);
  const f = countedField(net.protocol);
  const vs = f ? ds.map((d) => d.address[f.key]).filter((v): v is string => !!v) : [];
  if (!vs.length) return "";
  const first = worded && f?.kind === "int" && f.print ? f.print(vs[0]!) : vs[0]!;
  return vs.length > 1 ? `${first} to ${vs[vs.length - 1]}` : first;
}

/**
 * A block's lines (v0.8 E295, E301): a line a set, in wiring order, its tags, how many, what it is and its addresses
 * (*VAV-S-001 to VAV-S-016 · 16 · VAV controller · unit 10 to 25*); past eight sets the first seven and *and n more
 * sets*; then the network's name and protocol (*Bus 1 · Modbus RTU*).
 */
export function blockLines(project: Project, groupId: string): string[] {
  const f = findGroup(project, groupId);
  if (!f) return ["Networked Devices (gone)"];
  const { net, group } = f;
  const line = (s: NetSet) => [setTags(s), String(s.count), s.device, setAddresses(net, s)].filter(Boolean).join(" · ");
  const sets = group.sets.length > 8 ? [...group.sets.slice(0, 7).map(line), `and ${group.sets.length - 7} more sets`] : group.sets.map(line);
  return [...sets, [net.name, net.protocol].filter(Boolean).join(" · ")];
}

/** A block's own settings (v0.8 E295, E299): a LAN's one Ethernet port; RETURN where the network's return leg ends in the panel. */
export function blockParams(project: Project, groupId: string): { run: string; lan: boolean; ret: boolean } {
  const f = findGroup(project, groupId);
  const [netId] = groupId.split("#");
  const net = f?.net ?? project.networks?.find((n) => n.id === netId);
  return { run: groupId, lan: net?.kind === "lan", ret: net?.returnInPanel === true && net.kind !== "lan" };
}

/** Every block brought up to its network (v0.8 E295): its terminals follow the network's kind and its tick. A wire on one that goes goes with it. */
export function syncSetBlocks(project: Project): void {
  for (const pg of project.pages) {
    for (const el of pg.elements) {
      if (el.symbol !== "run") continue;
      const want = blockParams(project, String(el.params.run ?? ""));
      if (el.params.lan === want.lan && el.params.ret === want.ret) continue;
      el.params = { ...el.params, lan: want.lan, ret: want.ret };
      const keep = new Set(blockTerminals(want.lan, want.ret));
      pg.segments = pg.segments.filter((sg) => ![sg.from, sg.to].some((r) => r[0] === el.id && !keep.has(r[1])));
    }
  }
}

/** A block's terminals by name. */
export function blockTerminals(lan: boolean, ret: boolean): string[] {
  const cores = lan ? ["E"] : ["+", "-", "G"];
  return [...cores.map((c) => `O${c}`), ...(ret && !lan ? cores.map((c) => `R${c}`) : [])];
}

/** Which sheets a group's block is on (v0.8 E295), by number: placed once. */
export const blockSheets = (project: Project, groupId: string): number[] =>
  project.pages.flatMap((pg, i) => (pg.elements.some((e) => e.symbol === "run" && e.params.run === groupId) ? [i + 1] : []));

/** Blocks whose group has gone (its sets removed, or brought together with the one before): deleted, with their wires. */
function dropOrphanBlocks(project: Project): void {
  const live = new Set(allGroups(project).map((g) => g.group.id));
  for (const pg of project.pages) {
    const gone = new Set(pg.elements.filter((e) => e.symbol === "run" && !live.has(String(e.params.run))).map((e) => e.id));
    if (!gone.size) continue;
    pg.elements = pg.elements.filter((e) => !gone.has(e.id));
    pg.segments = pg.segments.filter((sg) => !gone.has(sg.from[0]) && !gone.has(sg.to[0]));
  }
}

// ---------------------------------------------------------------------------
// Ops

/** What's been typed for the project's sets (v0.8 E302): offered as a set's *Device* is typed, and nothing else. */
export const setDeviceNames = (project: Project): string[] =>
  [...new Set((project.networks ?? []).flatMap((n) => (n.sets ?? []).map((s) => s.device.trim()).filter(Boolean)))].sort((a, b) => a.localeCompare(b));

/**
 * *Add set*: a set at the end of the network's order, what it is as the last set's (or empty), tagged on from the last
 * set's last tag, its first address on from the last set's last.
 */
export function addNetSet(project: Project, netId: string, init: Partial<Omit<NetSet, "id">> = {}): NetSet {
  const net = netOf(project, netId);
  const sets = orderedSets(net, plantOn(project, net).length);
  const last = sets[sets.length - 1];
  const tagFrom = init.tagFrom ?? (last ? tagAt(last.tagFrom, last.count) : "D-001");
  const firstAddress = init.firstAddress ?? (last?.firstAddress ? addressAt(last.firstAddress, last.count * (last.step ?? 1)) : undefined);
  const set: NetSet = {
    id: newId("set"),
    device: (init.device ?? last?.device ?? "").trim(),
    count: Math.max(1, Math.floor(init.count ?? 1)),
    tagFrom,
    ...(firstAddress ? { firstAddress } : {}),
    ...(init.step && init.step !== 1 ? { step: init.step } : {}),
    ...(init.description ? { description: init.description } : {}),
    ...(init.at !== undefined ? { at: init.at } : {}),
  };
  net.sets = [...(net.sets ?? []), set];
  return set;
}

export function updateNetSet(project: Project, netId: string, setId: string, patch: Partial<Pick<NetSet, "device" | "count" | "tagFrom" | "firstAddress" | "step" | "description">>): void {
  const set = setOf(netOf(project, netId), setId);
  if (patch.device !== undefined) set.device = patch.device.trim();
  if (patch.count !== undefined) {
    const n = Math.floor(patch.count);
    if (!(n >= 1)) throw new OpError("A set has at least one");
    set.count = n;
    if (set.over) {
      for (const k of Object.keys(set.over)) if (Number(k) >= n) delete set.over[k];
      if (!Object.keys(set.over).length) delete set.over;
    }
  }
  if (patch.tagFrom !== undefined) {
    const v = patch.tagFrom.trim();
    if (!v) throw new OpError("A set needs its first tag");
    set.tagFrom = v;
  }
  if (patch.firstAddress !== undefined) {
    const v = patch.firstAddress.trim();
    if (v) set.firstAddress = v;
    else delete set.firstAddress;
  }
  if (patch.step !== undefined) {
    const n = Math.floor(patch.step);
    if (!(n >= 1)) throw new OpError("A step is 1 or more");
    if (n === 1) delete set.step;
    else set.step = n;
  }
  if (patch.description !== undefined) {
    const v = patch.description.trim();
    if (v) set.description = v;
    else delete set.description;
  }
}

/**
 * A set moved one place earlier (-1) or later (+1) in the network's order (v0.8 E299), as a device's row is: past
 * the set or plant next to it. Refused once the port is wired: the drawing's order then.
 */
export function moveNetSet(project: Project, netId: string, setId: string, by: -1 | 1, drawn = false): void {
  const net = netOf(project, netId);
  if (drawn) throw new OpError(`${net.name}'s order comes from the drawing`);
  const n = plantOn(project, net).length;
  const sets = orderedSets(net, n);
  const set = setOf(net, setId);
  const i = sets.indexOf(set);
  const at = Math.min(set.at ?? n, n);
  const other = sets[i + by];
  // A set next to it at the same place: they swap in the list.
  if (other && Math.min(other.at ?? n, n) === at) {
    const list = net.sets!;
    const a = list.indexOf(set);
    const b = list.indexOf(other);
    list[a] = other;
    list[b] = set;
    for (const s of [set, other]) s.at = at;
  } else {
    // Else past the plant next to it.
    const to = at + by;
    if (to < 0 || to > n) return;
    set.at = to;
  }
  // Brought together, or parted: blocks follow their groups; one left over goes.
  dropOrphanBlocks(project);
}

export function removeNetSet(project: Project, netId: string, setId: string): void {
  const net = netOf(project, netId);
  setOf(net, setId);
  net.sets = (net.sets ?? []).filter((s) => s.id !== setId);
  if (!net.sets.length) delete net.sets;
  dropOrphanBlocks(project);
}

/** Type over one device of a set (its key `<set id>#<index>`): one of its address fields or its name. Empty clears it. */
export function setNetSetAddress(project: Project, netId: string, key: string, field: string, value: string): void {
  const net = netOf(project, netId);
  if (!protocolFields(net.protocol).device.some((f) => f.key === field)) throw new OpError(`${net.protocol || "This protocol"} has no "${field}"`);
  const [setId, idx] = key.split("#");
  const set = (net.sets ?? []).find((s) => s.id === setId);
  if (!set || !/^\d+$/.test(idx ?? "") || Number(idx) >= set.count) throw new OpError("No such device in a set");
  const v = value.trim();
  const over = { ...(set.over ?? {}) };
  const mine = { ...(over[idx!] ?? {}) };
  // The counted field typed back to what it counts to isn't typed over.
  const counted = countedField(net.protocol)?.key;
  const worked = field === counted && set.firstAddress ? addressAt(set.firstAddress, Number(idx) * (set.step ?? 1)) : undefined;
  if (v && v !== worked) mine[field] = v;
  else delete mine[field];
  if (Object.keys(mine).length) over[idx!] = mine;
  else delete over[idx!];
  if (Object.keys(over).length) set.over = over;
  else delete set.over;
}

/** Place a group's block on a schematic sheet (v0.8 E295, E299): once, from To draw's *Networked Devices*. */
export function placeSetBlock(project: Project, pageId: string, groupId: string, at: Vec): Element {
  const f = findGroup(project, groupId);
  if (!f) throw new OpError("No such sets");
  const where = blockSheets(project, groupId);
  if (where.length) throw new OpError(`Its block is drawn already, on sheet ${where[0]}`);
  const page = project.pages.find((p) => p.id === pageId);
  if (!page || page.ga || page.spare) throw new OpError("Networked Devices go on a schematic sheet");
  return addElement(project, pageId, "run", at, { params: blockParams(project, groupId) });
}
