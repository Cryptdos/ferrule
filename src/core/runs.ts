/**
 * A network's sets (v0.8 E295, E299): many field devices on a network with no plant made for each. A set is how many
 * of one kind of device, tagged and addressed counting on from its first, and sits in the network's order among its
 * plant: moved as a row while the port isn't wired, placed where its block is once it is. Sets next to each other in
 * the order are one block on a sheet, *Networked Devices*; sets parted by plant make a block each. Its devices are
 * on its network only: the address table, the diagram, the network schedule and Check's address checks. Never plant
 * (R17), never a Parts row, never on the bill of materials. (The block's symbol is still `run` inside the code.)
 */
import { tagForm } from "./tagform";
import { countValues } from "./tagranges";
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
  project.plant.filter((p) => !p.module && p.network === net.id && p.equipment !== "switch");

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
interface SetDevice {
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

/** A set's devices' tags, in order (v0.8 E329): its list's where it's *Named*, else counted on from *Tags from*. */
const tagsOf = (set: NetSet): string[] => (set.names ? set.names.map((n) => n.tag) : Array.from({ length: set.count }, (_v, i) => tagAt(set.tagFrom, i)));

/** A list of sets' devices, set by set, as listed. */
export function devicesOfSets(net: Network, sets: NetSet[]): SetDevice[] {
  const counted = countedField(net.protocol)?.key;
  const out: SetDevice[] = [];
  for (const set of sets) {
    const tags = tagsOf(set);
    for (let i = 0; i < tags.length; i++) {
      const over = set.over?.[String(i)] ?? {};
      const address: Record<string, string> = {};
      if (counted && set.firstAddress) address[counted] = addressAt(set.firstAddress, i * (set.step ?? 1));
      for (const [k, v] of Object.entries(over)) address[k] = v;
      const typed = Object.keys(over);
      // A named row's own address (v0.8 E329): typed in its list, in the counted field.
      const own = set.names?.[i]?.address;
      if (counted && own) {
        address[counted] = own;
        if (!typed.includes(counted)) typed.push(counted);
      }
      out.push({ set, index: i, key: `${set.id}#${i}`, tag: tags[i]!, description: set.description ?? "", address, typed });
    }
  }
  return out;
}

/** A network's sets' devices, in the network's order. */
export const netSetDevices = (project: Project, net: Network): SetDevice[] => devicesOfSets(net, orderedSets(net, plantOn(project, net).length));

/** How many devices some sets have. */
export const setsCount = (sets: NetSet[]): number => sets.reduce((n, s) => n + s.count, 0);

/**
 * A set as one line: *VAV-S-001 to VAV-S-017*; a named set its first and last tags (v0.8 E329), *HM-CHW-01 … HM-DHW-01*,
 * as they needn't count on.
 */
export function setTags(set: NetSet): string {
  const tags = tagsOf(set);
  if (tags.length <= 1) return tags[0] ?? "";
  return `${tags[0]} ${set.names ? "…" : "to"} ${tags[tags.length - 1]}`;
}

/**
 * A block's lines (v0.8 E295, E301): a line a set, in wiring order, its tags, how many and what it is
 * (*VAV-S-001 to VAV-S-016 · 16 · VAV controller*: its addresses with them till v0.9 E678, R58); past eight sets the
 * first seven and *and n more sets*; then the network's name and protocol (*Bus 1 · Modbus RTU*).
 */
export function blockLines(project: Project, groupId: string): string[] {
  const f = findGroup(project, groupId);
  if (!f) return ["Networked Devices (gone)"];
  const { net, group } = f;
  const line = (s: NetSet) => [setTags(s), String(s.count), s.device].filter(Boolean).join(" · ");
  const sets = group.sets.length > 8 ? [...group.sets.slice(0, 7).map(line), `and ${group.sets.length - 7} more sets`] : group.sets.map(line);
  return [...sets, [net.name, net.protocol].filter(Boolean).join(" · ")];
}

/** One part of a block (v0.8 E329): a set's line, or a set ticked *List each on its block*, its heading and a row a device. */
type BlockPart = { line: string } | { head: string; rows: { tag: string }[]; perCol?: number };

/**
 * A block's listing (v0.8 E337): the sets it lists, each with its *Rows* (v0.8 E345, in place of *Columns*; 0: twelve),
 * kept on the block as its `list` param, `set=rows` by commas (`s1=0,s2=5`). A set not in it is a line.
 */
export function blockListing(el: Pick<Element, "params">): Map<string, number> {
  const out = new Map<string, number>();
  for (const part of String(el.params.list ?? "").split(",")) {
    const [id, n] = part.split("=");
    if (!id) continue;
    const r = Math.floor(Number(n));
    out.set(id, r >= 1 && r <= 999 ? r : 0);
  }
  return out;
}
/** A listing as its param says it. */
export const listingParam = (m: Map<string, number>): string => [...m].map(([id, n]) => `${id}=${n}`).join(",");

/**
 * A block's parts (v0.8 E329, E337): as `blockLines`, but a set its block lists is its heading (*5 × Heat meter*, its
 * description after it) and a row a device, its tag (its address with it till v0.9 E678), each with a box to tick on
 * paper, in its *Columns* (unset: Auto); the last part is the network's line. With no set listed, the lines alone.
 */
export function blockParts(project: Project, groupId: string, listing: Map<string, number> = new Map()): BlockPart[] {
  const f = findGroup(project, groupId);
  const lines = blockLines(project, groupId);
  if (!f || !f.group.sets.some((s) => listing.has(s.id))) return lines.map((line) => ({ line }));
  const { net, group } = f;
  const shown = group.sets.length > 8 ? group.sets.slice(0, 7) : group.sets;
  const out: BlockPart[] = shown.map((s, i) => {
    if (!listing.has(s.id)) return { line: lines[i]! };
    const rows = devicesOfSets(net, [s]).map((d) => ({ tag: d.tag }));
    const perCol = listing.get(s.id)!;
    return { head: [`${s.count} × ${s.device || "device"}`, s.description ?? ""].filter(Boolean).join(" · "), rows, ...(perCol ? { perCol } : {}) };
  });
  return [...out, ...lines.slice(shown.length).map((line) => ({ line }))];
}

/** List a set on its block, or not (`null`), with its *Rows* (0: twelve) (v0.8 E337, E345): the block's, in Draft. */
export function setBlockListing(project: Project, pageId: string, elId: string, setId: string, rows: number | null): void {
  const el = project.pages.find((p) => p.id === pageId)?.elements.find((e) => e.id === elId);
  if (!el || el.symbol !== "run") throw new OpError("That isn't a Networked Devices block");
  const m = blockListing(el);
  if (rows === null) m.delete(setId);
  else m.set(setId, Math.max(0, Math.min(999, Math.floor(rows))));
  const v = listingParam(m);
  if (v) el.params.list = v;
  else delete el.params.list;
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
export function dropOrphanBlocks(project: Project): void {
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
  const lastTag = last?.names?.[last.names.length - 1]?.tag;
  const tagFrom = (init.tagFrom !== undefined ? tagForm(init.tagFrom) : "") || (lastTag ? tagAt(lastTag, 1) : last ? tagAt(last.tagFrom, last.count) : "D-001");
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

export function updateNetSet(
  project: Project,
  netId: string,
  setId: string,
  patch: Partial<Pick<NetSet, "device" | "count" | "tagFrom" | "firstAddress" | "step" | "description">>,
): void {
  const set = setOf(netOf(project, netId), setId);
  if (patch.device !== undefined) set.device = patch.device.trim();
  if (patch.count !== undefined && set.names) throw new OpError("A named set has as many as its list");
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
    // Capitals and hyphens (v0.9 E301).
    const v = tagForm(patch.tagFrom);
    if (!v) throw new OpError("A set needs its first tag");
    set.tagFrom = v;
  }
  // Its tags counted on by hand: the ranges they came from no longer say them (v0.9 E671).
  if (patch.count !== undefined || patch.tagFrom !== undefined) delete set.pattern;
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
  // A named set's counted field is its row's own address (v0.8 E329), typed in its list or here alike.
  if (set.names && field === countedField(net.protocol)?.key) {
    setNamedAddress(net, set, Number(idx), value);
    return;
  }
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

// ---------------------------------------------------------------------------
// Named sets (v0.8 E329)

/** A named row's address: typed over, or back to what it counts to (then no longer typed over). */
function setNamedAddress(net: Network, set: NetSet, i: number, value: string): void {
  const row = set.names?.[i];
  if (!row) throw new OpError("No such device in a set");
  const v = value.trim();
  const worked = set.firstAddress ? addressAt(set.firstAddress, i * (set.step ?? 1)) : undefined;
  if (v && v !== worked) row.address = v;
  else delete row.address;
  void net;
}

/** `over` with its rows moved as the list's are: `from[i]` is the old place of what's now at i. */
function remapOver(set: NetSet, from: number[]): void {
  if (!set.over) return;
  const over: Record<string, Record<string, string>> = {};
  from.forEach((old, i) => {
    const o = set.over![String(old)];
    if (o) over[String(i)] = o;
  });
  if (Object.keys(over).length) set.over = over;
  else delete set.over;
}

/**
 * A set's *Tags* (v0.8 E329): *Counted* or *Named*. Made named, its list is its tags as they count now, each with any
 * address typed over in the counted field. Made counted again, *Tags from* is its first row's tag, *How many* its
 * list's length, and a row's typed address goes back to being typed over.
 */
export function setNetSetTags(project: Project, netId: string, setId: string, named: boolean): void {
  const net = netOf(project, netId);
  const set = setOf(net, setId);
  const counted = countedField(net.protocol)?.key;
  // A set by ranges (v0.9 E671) is counted already; made named, its tags stand as they are, a row each, its ranges gone.
  if (set.pattern) {
    if (!named) return;
    delete set.pattern;
  }
  if (named && !set.names) {
    set.names = tagsOf(set).map((tag, i) => {
      const a = counted ? set.over?.[String(i)]?.[counted] : undefined;
      return a ? { tag, address: a } : { tag };
    });
    if (counted && set.over) {
      for (const k of Object.keys(set.over)) {
        delete set.over[k]![counted];
        if (!Object.keys(set.over[k]!).length) delete set.over[k];
      }
      if (!Object.keys(set.over).length) delete set.over;
    }
  } else if (!named && set.names) {
    const names = set.names;
    delete set.names;
    set.tagFrom = names[0]?.tag || set.tagFrom;
    set.count = Math.max(1, names.length);
    if (counted)
      names.forEach((n, i) => {
        if (!n.address) return;
        set.over = { ...(set.over ?? {}), [String(i)]: { ...(set.over?.[String(i)] ?? {}), [counted]: n.address } };
      });
  }
}

/** A named set's row changed: its tag (never empty) or its address. */
export function updateNetSetName(project: Project, netId: string, setId: string, i: number, patch: { tag?: string; address?: string }): void {
  const net = netOf(project, netId);
  const set = setOf(net, setId);
  const row = set.names?.[i];
  if (!row) throw new OpError("No such row");
  if (patch.tag !== undefined) {
    // Capitals and hyphens (v0.9 E301).
    const v = tagForm(patch.tag);
    if (!v) throw new OpError("A row needs its tag");
    row.tag = v;
    // Its tags typed one by one aren't its ranges any more (v0.9 E671).
    delete set.pattern;
  }
  if (patch.address !== undefined) setNamedAddress(net, set, i, patch.address);
}

/** A row added at the end of a named set: its tag counted on from the last row's. */
export function addNetSetName(project: Project, netId: string, setId: string): void {
  const set = setOf(netOf(project, netId), setId);
  if (!set.names) throw new OpError("That set's tags are counted");
  const last = set.names[set.names.length - 1]?.tag;
  set.names.push({ tag: last ? tagAt(last, 1) : set.tagFrom });
  set.count = set.names.length;
  delete set.pattern;
}

/** A named set's row removed (never its last), what's typed over the rows after it moved up with them. */
export function removeNetSetName(project: Project, netId: string, setId: string, i: number): void {
  const set = setOf(netOf(project, netId), setId);
  if (!set.names?.[i]) throw new OpError("No such row");
  if (set.names.length === 1) throw new OpError("A set has at least one");
  const from = set.names.map((_n, k) => k).filter((k) => k !== i);
  set.names.splice(i, 1);
  set.count = set.names.length;
  delete set.pattern;
  remapOver(set, from);
}

/** A named set's row moved one place earlier (-1) or later (+1), what's typed over it with it. */
export function moveNetSetName(project: Project, netId: string, setId: string, i: number, by: -1 | 1): void {
  const set = setOf(netOf(project, netId), setId);
  const j = i + by;
  if (!set.names?.[i] || !set.names[j]) return;
  const from = set.names.map((_n, k) => (k === i ? j : k === j ? i : k));
  [set.names[i], set.names[j]] = [set.names[j]!, set.names[i]!];
  delete set.pattern;
  remapOver(set, from);
}

/**
 * A column of tags pasted in (v0.8 E329): a tag a line, blank lines dropped, filling the named set's list from the top;
 * the list is then as long as what's pasted, each row keeping the address typed at its place.
 */
export function pasteNetSetNames(project: Project, netId: string, setId: string, text: string): void {
  const set = setOf(netOf(project, netId), setId);
  const tags = text
    .split(/\r?\n/)
    .map((l) => l.split("\t")[0]!.trim())
    .filter(Boolean);
  if (!tags.length) throw new OpError("Nothing to paste: a tag a line");
  const was = set.names ?? [];
  set.names = tags.map((tag, i) => (was[i]?.address ? { tag, address: was[i]!.address } : { tag }));
  set.count = set.names.length;
  delete set.pattern;
  if (set.over) {
    for (const k of Object.keys(set.over)) if (Number(k) >= set.count) delete set.over[k];
    if (!Object.keys(set.over).length) delete set.over;
  }
}

/** A set's tags, every one, in order (v0.9 E671): counted on from its first, or its list's. */
export const setTagList = (set: NetSet): string[] => tagsOf(set);

/** Tags taken already, but a set's own (v0.9 E671): a plant's, or another set's. */
export function takenTags(project: Project, exceptSet = ""): Set<string> {
  const out = new Set(project.plant.map((x) => x.tag).filter((t): t is string => !!t));
  for (const n of project.networks ?? []) for (const st of n.sets ?? []) if (st.id !== exceptSet) for (const t of tagsOf(st)) out.add(t);
  return out;
}

/** Every set's tag used more than once in the project (v0.8 E329), with the networks it's on. */
export function setTagsTwice(project: Project): { tag: string; nets: string[] }[] {
  const seen = new Map<string, string[]>();
  for (const net of project.networks ?? []) for (const s of net.sets ?? []) for (const t of tagsOf(s)) seen.set(t, [...(seen.get(t) ?? []), net.name]);
  return [...seen].filter(([, nets]) => nets.length > 1).map(([tag, nets]) => ({ tag, nets }));
}

/** Place a group's block on a schematic sheet (v0.8 E295, E299): once, from To draw's *Networked Devices*. */
export function placeSetBlock(project: Project, pageId: string, groupId: string, at: Vec): Element {
  const f = findGroup(project, groupId);
  if (!f) throw new OpError("No such sets");
  const where = blockSheets(project, groupId);
  if (where.length) throw new OpError(`Its block is drawn already, on sheet ${where[0]}`);
  const page = project.pages.find((p) => p.id === pageId);
  if (!page || page.ga) throw new OpError("Networked Devices go on a schematic sheet");
  return addElement(project, pageId, "run", at, { params: blockParams(project, groupId) });
}


// ---------------------------------------------------------------------------
// A set's tags by ranges (v0.9 E671, ruled 28 Dec 2026, 23:58, as on the board), as Duplicate ×n makes its copies'
// (`tagranges.ts`): a tag with its parts in brackets, a range (*[001..050]*, *[01..20/2]*, *[A..D]*) or a list
// (*[N|S]*), each a part of every tag in turn; several, each its own, between semicolons.

/** The tags a set's ranges give, in capitals and hyphens as every tag; or why there are none. At most 2000. */
export function expandTags(pattern: string, most = 2000): { tags: string[]; error?: string } {
  const out: string[] = [];
  for (const seg of pattern.split(/[;\n]/).map((x) => x.trim()).filter(Boolean)) {
    let acc = [""];
    for (const piece of seg.split(/(\[[^\]]*\])/).filter((x) => x !== "")) {
      let opts: string[];
      if (piece.startsWith("[") && piece.endsWith("]")) {
        const inner = piece.slice(1, -1).trim();
        const m = /^([^.]+)\.\.([^/]+)(?:\/(\d+))?$/.exec(inner);
        opts = m ? countValues(m[1]!.trim(), m[2]!.trim(), Number(m[3] ?? 1)) : inner.split(/[|,]/).map((x) => x.trim().toUpperCase()).filter(Boolean);
        if (!opts.length) return { tags: [], error: `Nothing in ${piece}` };
      } else opts = [piece.toUpperCase()];
      const next: string[] = [];
      for (const a of acc)
        for (const o of opts) {
          next.push(a + o);
          if (out.length + next.length > most) return { tags: [], error: `More than ${most} tags` };
        }
      acc = next;
    }
    out.push(...acc.map((t) => tagForm(t)).filter(Boolean));
  }
  return { tags: out };
}

/** A set's tags set (E671): counted on from the first where they count by one, else named a row each (v0.8 E329), the addresses typed in its list kept by place. */
function giveTags(set: NetSet, tags: string[]): void {
  set.tagFrom = tags[0]!;
  set.count = tags.length;
  if (tags.every((t, i) => t === tagAt(tags[0]!, i))) delete set.names;
  else set.names = tags.map((tag, i) => ({ tag, ...(set.names?.[i]?.address ? { address: set.names[i]!.address } : {}) }));
  // What was typed over its devices past its new end goes, as *How many* drops it.
  if (set.over) {
    for (const k of Object.keys(set.over)) if (Number(k) >= tags.length) delete set.over[k];
    if (!Object.keys(set.over).length) delete set.over;
  }
}

/**
 * A set's *Tags* typed (E671): ranges give its tags, kept as typed (`pattern`); a plain tag is its first, *How many*
 * counting on from it, as before.
 */
export function setSetPattern(project: Project, netId: string, setId: string, pattern: string): void {
  const set = setOf(netOf(project, netId), setId);
  const p = pattern.trim();
  if (!/[[;]/.test(p)) {
    const v = tagForm(p);
    if (!v) throw new OpError("A set needs its first tag");
    delete set.pattern;
    delete set.names;
    set.tagFrom = v;
    return;
  }
  const { tags, error } = expandTags(p);
  if (error) throw new OpError(error);
  if (!tags.length) throw new OpError("Those ranges give no tags");
  set.pattern = p;
  giveTags(set, tags);
}

/** A set's tags as the Duplicate window gives them (E671, its *Ranges…*): its tags alone, as Duplicate counts tags alone (v0.9 E678). */
export function setSetTags(project: Project, netId: string, setId: string, tags: string[]): void {
  const set = setOf(netOf(project, netId), setId);
  const ts = tags.map((t) => tagForm(t)).filter(Boolean);
  if (!ts.length) throw new OpError("A set has at least one");
  delete set.pattern;
  giveTags(set, ts);
}
