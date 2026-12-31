/**
 * Network as one table (E792, ruled 30 Dec 2026, 18:32: "exist on one table, for each of the types of equipment/network …
 * the goal being for import/export and data driving, like equipment and plant"; R59's four tables turned round). A row a
 * thing, its *Type* saying what it is: a network (the site's LAN, a LAN or a bus), and on it the controller, a switch, a
 * converter, a patch point, a device or a set; then what's on no network yet. Each network's row is first and what's on it
 * after, in the order they're plugged in.
 *
 * One set of columns for all of them: a cell that a type has no use for doesn't apply to it. Each cell's value, choices,
 * edit and why it's not to be changed are here, and each edit goes through what the concept and *Details* use, so the table
 * drives them and they drive it. The table's columns are the sheet's (`netsheet.ts`), out and in.
 */
import { networkMembers } from "./addresses";
import { suitsKind } from "./devices";
import type { DeviceEntry, ProjectDevice } from "./devices";
import { duplicateAsTagged, onNetworkOnly, setPlantDesign } from "./design";
import { columnOf } from "./geometry";
import { EQUIPMENT_KINDS, NET_PORT_KINDS, addEquipment, deviceFits, deviceOfItem, equipmentLabel, kindShown, linkInterfaces, portTerminals, portsAdded, portsText, setEquipmentKind, setEquipmentPorts, setUpFrom, takesDevicePorts } from "./equipment";
import { clone, type EquipmentKind, type NetPort, type NetPortKind, type NetSet, type Network, type PlantItem, type Project } from "./model";
import { controllerTag, viewsOf } from "./modules";
import { nextNameFree, nextTagFree } from "./tagnext";
import { addNetwork, deleteNetwork, givenTag, hostsFor, kindsFor, netName, netOf, portDrawn, portShown, protocolsFor, putOnNetwork, setGroupPlaces, networkOrder, orderNetwork, setLeavesFrom, updateNetwork, wiredOn } from "./network";
import { againstSheets, busCounts, busLoads, controllerHost, dropOn, dropRefusal, figure, kindCounts, lanTree, linkUpKind, moveNetBefore, networkDrawn, plugNodeOf, setDevice, settlePorts, takeOff, type AgainstSheets, type LanTree, type PlugNode } from "./nettopo";
import { withElementIndex } from "./elementindex";
import { OpError, addPlant, deletePlant, setDevices, updatePlant, useLibraryDevice } from "./ops";
import { addNetSet, orderedSets, removeNetSet, setBlockAt, setGroups, setSetTags, setTags, setUplinks, setsCount, siteBlock, siteFrom, tagAt, tagsSaid, updateNetSet, uplinksOf } from "./runs";
import { tagForm } from "./tagform";

export type NCol = "network" | "type" | "name" | "tag" | "count" | "device" | "plug" | "wired" | "protocol" | "ul" | "up" | "ifs" | "used" | "uplinks" | "ret" | "drawn";
/**
 * The table's columns, and the sheet's. `read`: worked out by Ferrule, never set. `rare`: in *Columns*, not shown to start.
 * `also`: other names a pasted column or a file's goes by. *Description* was *Name* till v0.9 E852: it's the plant's, as in Equipment.
 */
export const NET_COLS: { key: NCol; label: string; w: number; least?: number; device?: true; read?: true; rare?: true; also?: string[] }[] = [
  { key: "network", label: "Network", w: 130, least: 96 },
  { key: "type", label: "Type", w: 100, least: 96 },
  { key: "name", label: "Description", w: 200, least: 110, also: ["Name"] },
  { key: "tag", label: "Tag", w: 160, least: 90 },
  { key: "count", label: "How many", w: 82 },
  { key: "device", label: "Device", w: 170, least: 110 },
  { key: "plug", label: "Plugged into", w: 210, least: 120 },
  { key: "wired", label: "Wired as", w: 120, rare: true },
  { key: "protocol", label: "Protocol", w: 130, least: 110 },
  { key: "ul", label: "Unit load", w: 84 },
  { key: "up", label: "Links up by", w: 120, rare: true },
  { key: "ifs", label: "Interfaces", w: 180, least: 96, device: true },
  { key: "used", label: "Used", w: 170, read: true },
  { key: "uplinks", label: "Uplinks", w: 76, rare: true },
  { key: "ret", label: "Returns to the panel", w: 120, rare: true },
  { key: "drawn", label: "Drawn", w: 84, read: true },
];

export type NKind = "net" | "ctrl" | "equip" | "dev" | "set";
/** A row: a network, or a thing on one (`net`), or on none ("" ). */
export interface NRow {
  id: string;
  kind: NKind;
  net: string;
  plant?: string;
  set?: string;
  /** How far down it's plugged in: 1 straight into its network, 2 into a box on it. */
  depth: number;
}
export const rowOfNet = (id: string): string => `n:${id}`;
export const rowOfPlant = (id: string): string => `p:${id}`;
export const rowOfSet = (id: string): string => `s:${id}`;

const netById = (project: Project, id: string) => (project.networks ?? []).find((n) => n.id === id);
const itemOf = (project: Project, id: string | undefined) => (id ? project.plant.find((p) => p.id === id) : undefined);
const setOf = (project: Project, r: Pick<NRow, "net" | "set">) => netById(project, r.net)?.sets?.find((s) => s.id === r.set);

/** Comms plant: on a network, or to be. What talks and does nothing else is on this side alone; the rest is Equipment's too. */
export const isDevice = (project: Project, it: PlantItem): boolean => {
  if (it.module || it.equipment) return false;
  const c = it.device ? project.devices?.find((d) => d.id === it.device)?.comms : undefined;
  return !!(c && (c.ethernet?.length || c.serial?.length)) || it.connects === "comms" || it.connects === "both" || !!it.network || !!project.networks?.some((n) => n.port?.plant === it.id);
};

/** Every row, a network's things after it in the order they're plugged in; what's on none last. */
export function netRows(project: Project): NRow[] {
  const out: NRow[] = [];
  const seen = new Set<string>();
  const item = (it: PlantItem, net: string, depth: number) => {
    if (seen.has(it.id)) return;
    seen.add(it.id);
    out.push({ id: it.module ? `c:${net}` : rowOfPlant(it.id), kind: it.module ? "ctrl" : it.equipment ? "equip" : "dev", net, plant: it.id, depth });
  };
  for (const net of project.networks ?? []) {
    out.push({ id: rowOfNet(net.id), kind: "net", net: net.id, depth: 0 });
    const set = (id: string, depth: number) => out.push({ id: rowOfSet(id), kind: "set", net: net.id, set: id, depth });
    if (net.kind === "lan") {
      const walk = (ks: PlugNode[], depth: number) => {
        for (const k of ks) {
          if (k.kind === "set") set(k.set.id, depth);
          else {
            item(k.item, net.id, depth);
            if (k.kind === "box") walk(k.kids, depth + 1);
          }
        }
      };
      walk(lanTree(project, net).top, 1);
      continue;
    }
    // A bus in its order, its sets where they fall among its devices.
    const them = networkMembers(project, net).filter((m) => !m.host && !m.item.module);
    const places = setGroupPlaces(project, net, networkOrder(project, net));
    const at = (id: string) => places.find((p) => p.group.sets.some((s) => s.id === id))?.at ?? them.length;
    const sets = orderedSets(net, Infinity);
    them.forEach((m, i) => {
      for (const s of sets) if (at(s.id) === i) set(s.id, 1);
      item(m.item, net.id, 1);
    });
    for (const s of sets) if (at(s.id) >= them.length) set(s.id, 1);
  }
  const wired = wiredOn(project);
  for (const it of project.plant) if (!seen.has(it.id) && !it.module && !netOf(it, wired) && (it.equipment || isDevice(project, it))) item(it, "", 0);
  return out;
}

/**
 * What's slow to work out, asked for as it's needed: once a redraw in the app, where the project can't change under it;
 * once for a lot of rows put in together (`atOnce`), where what's wired doesn't change with them.
 */
export interface Known {
  wired: Map<string, string>;
  tree: (net: Network) => LanTree;
}
const live = (project: Project): Known => ({ get wired() { return wiredOn(project); }, tree: (n) => lanTree(project, n) });
export function atOnce(project: Project): Known {
  const trees = new Map<string, LanTree>();
  let wired: Map<string, string> | undefined;
  return {
    get wired() { return (wired ??= wiredOn(project)); },
    tree: (n) => {
      if (!trees.has(n.id)) trees.set(n.id, withElementIndex(project, () => lanTree(project, n)));
      return trees.get(n.id)!;
    },
  };
}
/** A row by its id alone, without the rest of the table. */
export function rowById(project: Project, id: string, known: Known = live(project)): NRow | undefined {
  const [k, x] = [id[0], id.slice(2)];
  if (k === "n") return netById(project, x) && { id, kind: "net", net: x, depth: 0 };
  if (k === "s") { const n = (project.networks ?? []).find((q) => q.sets?.some((s) => s.id === x)); return n && { id, kind: "set", net: n.id, set: x, depth: 1 }; }
  if (k === "c") { const h = controllerHost(project); return h && { id, kind: "ctrl", net: x, plant: h.id, depth: 1 }; }
  const it = itemOf(project, x);
  return it && { id, kind: it.equipment ? "equip" : "dev", net: netOf(it, known.wired) ?? "", plant: x, depth: 1 };
}

export interface NCell {
  text: string;
  strong?: boolean;
  grey?: boolean;
  tick?: boolean;
  wrong?: { says: string; meant?: string };
  /** It has no use for its row's type; or it has, and why it isn't set here. */
  dead?: string;
  held?: string;
  title?: string;
}

const PLAIN = "Plain Ethernet";
const TYPES: Record<Exclude<NKind, "net" | "equip">, string> = { ctrl: "Controller", dev: "Device", set: "Set" };
export const typeOf = (project: Project, r: NRow): string => {
  if (r.kind === "net") {
    const n = netById(project, r.net);
    return n?.sitsOn ? "Site LAN" : n?.kind === "bus" ? "Bus" : "LAN";
  }
  return r.kind === "equip" ? equipmentLabel(itemOf(project, r.plant)!.equipment!) : TYPES[r.kind];
};
const kindWord = (k: string) => NET_PORT_KINDS.find((x) => x.value === k)?.label ?? k;
const ulText = (v: number | undefined) => figure(v ?? 1);
const WIRED = "By its wiring on Draft: moved there";

/** What a set, or what starts a chain, is plugged in as (E677 B): the words the table has. */
const WIRED_AS = { "": "Each plugged in", chain: "Daisy chain", ring: "Ring" } as const;
/** A thing's place in its LAN's tree. */
function nodeOf(ks: readonly PlugNode[], r: NRow): PlugNode | undefined {
  for (const k of ks) {
    if (k.kind === "set" ? k.set.id === r.set : k.item.id === r.plant) return k;
    const f = k.kind === "box" ? nodeOf(k.kids, r) : undefined;
    if (f) return f;
  }
  return undefined;
}

/** What a thing on a LAN is plugged into, in words: a box's name, or the LAN's where it's straight in. */
function pluggedInto(project: Project, net: Network, r: NRow, known: Known): string {
  const top = known.tree(net).top;
  let said = net.name;
  const walk = (ks: PlugNode[], into: string): boolean =>
    ks.some((k) => {
      const mine = k.kind === "set" ? k.set.id === r.set : k.item.id === r.plant;
      if (mine) said = into;
      return mine || (k.kind === "box" && walk(k.kids, netName(project, k.item)));
    });
  walk(top, net.name);
  return said;
}

export function netCell(project: Project, r: NRow, c: NCol, known: Known = live(project)): NCell {
  const net = netById(project, r.net);
  const it = itemOf(project, r.plant);
  const set = r.kind === "set" ? setOf(project, r) : undefined;
  if ((r.kind !== "net" && r.kind !== "set" && !it) || (r.kind === "set" && !set) || (r.kind === "net" && !net)) return { text: "" };
  const is = r.kind;
  switch (c) {
    case "network":
      if (is === "net") return { text: net!.name, strong: true };
      return { text: net?.name ?? "", grey: true, ...(it && known.wired.has(it.id) ? { held: WIRED } : {}) };
    case "type":
      if (is === "dev" && canTurn(project, it!)) return { text: typeOf(project, r) };
      return { text: typeOf(project, r), ...(is === "net" ? { strong: true } : is === "equip" ? {} : { held: is === "dev" ? "It's plant, in Equipment or on a sheet. More than one in How many makes it a set" : is === "set" ? "A set: many of one kind" : "The panel's controller, from Controller" }) };
    case "name":
      if (is === "net") return { text: "", dead: "A network's name is under Network" };
      if (is === "set") return { text: set!.description ?? "" };
      if (is === "ctrl") return { text: netName(project, it!), held: "Its name is on Controller" };
      return { text: it!.description ?? "", ...(is === "equip" && !it!.description?.trim() ? { wrong: { says: "It needs a name: the concept and the network sheet name it by it" } } : {}) };
    case "tag":
      if (is === "net") return { text: "", dead: "A network has no tag" };
      if (is === "set") return { text: setTags(set!) };
      if (is === "ctrl") { const t = project.controllers?.[0] ? controllerTag(project, project.controllers[0]) : ""; return { text: t.endsWith("?") ? "" : t, held: "Its tag is on Controller" }; }
      return { text: givenTag(it!) };
    case "count":
      if (is === "net") { const n = devicesOnIt(project, net!); return { text: n ? String(n) : "", grey: true, held: "Every device on it, a set's each counted" }; }
      if (is === "set") return { text: String(set!.count), ...(set!.names || set!.pattern ? { held: "As many as its tags: change them" } : {}) };
      return { text: "1", grey: true, ...(is === "dev" ? {} : { held: "There's one of it" }) };
    case "device":
      if (is === "net") return { text: "", dead: "A network isn't a device" };
      if (is === "set") return { text: set!.device };
      if (is === "ctrl") return { text: deviceOfItem(project, it!)?.name ?? "", held: "Its host module's, on Controller" };
      return { text: deviceOfItem(project, it!)?.name ?? "" };
    case "plug": {
      if (is === "net") {
        if (net!.sitsOn) return { text: siteFrom(net!), grey: net!.beyond === undefined, title: "Where the site's LAN comes from, printed under its name: by others, or what's typed. Cleared, nothing's printed" };
        const box = itemOf(project, net!.port?.plant);
        return { text: box ? `${netName(project, box)} · ${portShown(project, net!)}` : "", ...(portDrawn(project, net!) ? { held: WIRED } : {}), title: box ? "What it leaves from, and by which kind of port. Which one is Draft's" : "What it leaves from: nothing yet" };
      }
      if (!net) return { text: "", dead: "It's on no network yet" };
      if (net.kind === "bus") return { text: "", dead: "On a bus they're all on the one cable" };
      const drawn = known.tree(net).drawn;
      const by = is === "set" ? drawn.sets.has(setGroups(project, net).find((g) => g.sets.some((s) => s.id === set!.id))?.id ?? "") : drawn.up.has(it!.id);
      return { text: pluggedInto(project, net, r, known), ...(by ? { held: WIRED } : {}) };
    }
    case "wired": {
      if (net?.kind !== "lan" || is === "net") return { text: "", dead: "How a set, or a chain, is plugged into a LAN" };
      if (is === "set") return { text: WIRED_AS[set!.wiredAs ?? ""] };
      if (it!.ringBack) return { text: WIRED_AS.ring };
      return nodeOf(known.tree(net).top, r)?.chain ? { text: WIRED_AS.chain } : { text: "", dead: "A chain's first: one plugged into another starts one" };
    }
    case "protocol":
      if (!net) return { text: "" , dead: "Its network's, once it's on one" };
      if (net.kind === "lan" && !net.protocol) return { text: PLAIN, grey: true, ...(is === "net" && !net.sitsOn ? {} : { held: net.sitsOn ? "The site gives Ethernet" : "Its network's" }) };
      return { text: net.protocol, ...(is === "net" ? {} : { grey: true, held: "Its network's" }) };
    case "ul": {
      const counts = net ? busCounts(project, net) : undefined;
      if (is === "ctrl" || (counts !== "rs485" && counts !== "mbus")) return { text: "", dead: "Counted on an RS-485 or an M-Bus bus" };
      if (is === "net") {
        if (counts !== "rs485" || !net!.port) return { text: "", dead: counts === "mbus" ? "Its master supplies it: only what's on it loads it" : "Its master's, once it leaves from something" };
        const box = itemOf(project, net!.port.plant);
        const of = box ? deviceOfItem(project, box) : undefined;
        if (of?.unitLoad) return { text: ulText(of.unitLoad), grey: true, held: `Its master's: ${of.name}'s, on the device` };
        return { text: ulText(net!.masterUL), title: "Its master's own, counted with its devices'" };
      }
      const dev = is === "set" ? setDevice(project, set!) : deviceOfItem(project, it!);
      if (dev?.unitLoad) return { text: ulText(dev.unitLoad), grey: true, held: `${dev.name}'s, on the device` };
      return { text: ulText(is === "set" ? set!.unitLoad : it!.unitLoad) };
    }
    case "up": {
      const links = is === "equip" ? linkInterfaces(it!) : [];
      if (links.length < 2 || kindShown(it!.equipment) !== "converter") return { text: "", dead: "A converter with two ports to link by says which" };
      const fixed = links.find((x) => x.upstream);
      if (fixed) return { text: fixed.name, grey: true, held: "Its device's" };
      if (it!.upFrom) return { text: it!.upFrom };
      const k = linkUpKind(project, it!);
      return { text: "", title: `Worked out${k ? `: ${kindWord(k)}` : " from what it's plugged into"}` };
    }
    case "ifs":
      if (is !== "equip" && is !== "ctrl") return { text: "", dead: is === "net" ? "A network has none" : "Its device's" };
      if (is === "ctrl") return { text: kindCounts(project, it!).filter((k) => k.total).map((k) => `${k.total} × ${k.label}`).join(", "), held: "Its host module's" };
      return { text: it!.ports?.length ? portsText(it!) : "", ...(takesDevicePorts(project, it!) ? { held: `${deviceOfItem(project, it!)!.name}'s, set in Devices` } : {}) };
    case "used": {
      if (is === "net") {
        if (net!.sitsOn) { const t = known.tree(net!); return { text: `${t.links} of ${t.uplinks} uplink${t.uplinks === 1 ? "" : "s"}`, held: "Worked out", ...(t.links > t.uplinks ? { wrong: { says: `${t.links - t.uplinks} more plugged straight in than the site gives` } } : {}) }; }
        const l = busLoads(project, net!);
        return l ? { text: l.said, held: "Worked out", title: l.why, ...(l.over ? { wrong: { says: `More than the bus takes: ${l.said}` } } : {}) } : { text: "", dead: "A LAN's are its boxes' ports" };
      }
      if (is !== "equip" && is !== "ctrl") return { text: "", dead: "A box's ports" };
      const ks = kindCounts(project, it!, net?.kind === "lan" ? plugNodeOf(project, net, it!.id) : undefined).filter((k) => k.used || k.total);
      const short = ks.filter((k) => k.used > k.total);
      return { text: ks.map((k) => `${k.used} of ${k.total} ${k.label}`).join(", "), held: "Worked out", ...(short.length ? { wrong: { says: `${short.map((k) => `${k.used - k.total} ${k.label}`).join(", ")} short` } } : {}) };
    }
    case "uplinks":
      return is === "net" && net!.sitsOn ? { text: String(uplinksOf(net!)) } : { text: "", dead: "The site's LAN's" };
    case "ret":
      return is === "net" && net!.kind === "bus" ? { text: net!.returnInPanel ? "Yes" : "No", tick: !!net!.returnInPanel } : { text: "", dead: "A bus's" };
    case "drawn": {
      const at = drawnAt(project, r);
      return { text: at?.said ?? "", ...(is === "net" && !net!.sitsOn ? { dead: "Its cables are drawn, on what's on it" } : {}), held: "Where it's drawn" };
    }
  }
}
/** Every device on a network: each thing on it, and as many as each set has. */
export const devicesOnIt = (project: Project, net: Network): number => {
  const rows = networkMembers(project, net).filter((m) => !m.host && !m.item.module && !m.item.equipment).length;
  return rows + setsCount(net.sets ?? []);
};
/** Where a row's thing is on a sheet, to go to; none where it isn't yet. */
export function drawnAt(project: Project, r: NRow): { said: string; el: string } | undefined {
  if (r.kind === "net") {
    const s = netById(project, r.net)?.sitsOn ? siteBlock(project, r.net) : undefined;
    return s ? { said: `${s.page.number}-${columnOf(s.el.pos[0])}`, el: s.el.id } : undefined;
  }
  if (r.kind === "set") return setBlockAt(project, r.net, r.set!);
  const v = viewsOf(project, r.plant!)[0];
  return v ? { said: v.address, el: v.el.id } : undefined;
}
/** Each row's place against the sheets (E773): to draw, to wire, or wired another way; none where nothing's drawn yet. */
export function netAgainst(project: Project): Map<string, AgainstSheets> {
  const out = new Map<string, AgainstSheets>();
  if (!networkDrawn(project)) return out;
  for (const net of project.networks ?? [])
    for (const [id, a] of againstSheets(project, net)) out.set(id === net.id ? rowOfNet(id) : net.sets?.some((s) => s.id === id) ? rowOfSet(id) : itemOf(project, id)?.module ? `c:${net.id}` : rowOfPlant(id), a);
  return out;
}

/** Whether a cell's to be changed: it has a use for its row, and nothing else has the say of it. */
export const netEditable = (project: Project, r: NRow, c: NCol): boolean => {
  if (NET_COLS.find((x) => x.key === c)!.read) return false;
  const x = netCell(project, r, c);
  return x.dead === undefined && x.held === undefined;
};
/** A device's row nothing's set on yet, or one that only talks and is on no sheet: it can still be made something else. */
const canTurn = (project: Project, it: PlantItem): boolean => !it.module && !it.equipment && onNetworkOnly(it) && !viewsOf(project, it.id).length;
const blankDev = (it: PlantItem): boolean => !it.tag && !it.description?.trim() && !it.device;
export const NET_TYPES = ["Site LAN", "LAN", "Bus"];
export const EQUIP_TYPES = EQUIPMENT_KINDS.map((k) => k.label);
export const ALL_TYPES = [...NET_TYPES, ...EQUIP_TYPES, "Device", "Set"];
/** Ports as they're often had, offered: a switch's, a converter's, a patch point's two of a kind. */
const PORTS_OFFERED: Record<"switch" | "converter" | "patch", string[]> = {
  switch: ["5 × Ethernet", "8 × Ethernet", "16 × Ethernet", "24 × Ethernet", "4 × Ethernet, 2 × Fibre", "8 × Ethernet, 2 × Fibre"],
  converter: ["1 × Ethernet, 1 × RS-485", "1 × Ethernet, 2 × RS-485", "2 × Ethernet, 1 × RS-485", "1 × Ethernet, 1 × M-Bus", "1 × Ethernet, 1 × DALI", "1 × Ethernet, 1 × KNX TP", "1 × Ethernet, 1 × Fibre", "2 × RS-485"],
  patch: ["2 × Ethernet", "2 × Fibre"],
};
/** What a cell can be set to, by its row. */
export function netOptions(project: Project, r: NRow, c: NCol): string[] {
  const net = netById(project, r.net);
  const it = itemOf(project, r.plant);
  switch (c) {
    case "network": {
      if (r.kind === "net") return [];
      const what = r.kind === "set" ? ({ kind: "set", id: r.set!, net: r.net } as const) : r.kind === "ctrl" ? ({ kind: "ctrl" } as const) : ({ kind: "item", id: r.plant! } as const);
      return [...(r.kind === "equip" || r.kind === "dev" ? [""] : []), ...(project.networks ?? []).filter((n) => n.id === r.net || !dropRefusal(project, what, { kind: "net", id: n.id })).map((n) => n.name)];
    }
    case "type":
      return r.kind === "net" ? NET_TYPES : r.kind === "equip" ? EQUIP_TYPES : r.kind !== "dev" || !it || !canTurn(project, it) ? [] : (blankDev(it) ? ALL_TYPES : [...EQUIP_TYPES, "Device", "Set"]).filter((t) => t !== "Set" || !!r.net);
    case "ifs":
      return it?.equipment ? PORTS_OFFERED[kindShown(it.equipment) as "switch"] : [];
    case "device": {
      if (r.kind === "set") return deviceNames(project);
      if (!it) return [];
      return ["", ...(project.devices ?? []).filter((d) => (r.kind === "equip" ? suitsKind(d, "netEquipment") && (d.id === it.device || deviceFits(d, it.equipment)) : suitsKind(d, "plant") || d.id === it.device)).map((d) => d.name)];
    }
    case "plug":
      if (!net) return [];
      if (net.sitsOn && r.kind === "net") return ["by others", ""];
      if (r.kind === "net") return ["", ...hostsFor(project, net).map((h) => h.name)];
      return [net.name, ...boxesOn(project, net, r.plant ?? "").map((b) => netName(project, b))];
    case "wired":
      return r.kind === "set" ? Object.values(WIRED_AS) : [WIRED_AS.chain, WIRED_AS.ring];
    case "protocol":
      return net ? (net.kind === "lan" ? [PLAIN, ...protocolsFor("lan")] : protocolsFor("bus")) : [];
    case "up":
      return it ? ["", ...linkInterfaces(it).map((x) => x.name)] : [];
  }
  return [];
}
/** The devices a set can be of, by name: the project's that talk, and any typed for a set already. */
const deviceNames = (project: Project): string[] =>
  [...new Set([...(project.devices ?? []).filter((d) => d.comms && (d.comms.serial?.length || d.comms.ethernet?.length)).map((d) => d.name), ...(project.networks ?? []).flatMap((n) => (n.sets ?? []).map((s) => s.device.trim()))])].filter(Boolean).sort((a, b) => a.localeCompare(b));
/** The boxes on a LAN with a port to plug into, never itself or what's plugged into it. */
function boxesOn(project: Project, net: Network, self: string, known: Known = live(project)): PlantItem[] {
  const out: PlantItem[] = [];
  const walk = (ks: PlugNode[], under: boolean) => {
    for (const k of ks)
      if (k.kind === "box") {
        const mine = under || k.item.id === self;
        if (!mine && (k.ports > 1 || k.ctrl)) out.push(k.item);
        walk(k.kids, mine);
      }
  };
  if (net.kind === "lan") walk(known.tree(net).top, false);
  return out;
}

/** What a cell's for, by its row's type: the panel's help, a line each. */
export function netWhy(project: Project, r: NRow, c: NCol): string {
  const net = netById(project, r.net);
  const isNet = r.kind === "net";
  const loads = () => {
    const l = net ? busLoads(project, net) : undefined;
    return l ? ` ${l.why} (From ${l.cite}.)` : "";
  };
  switch (c) {
    case "network":
      return isNet ? "Its name, said wherever it's listed or drawn" : "The LAN or bus it's on. A name that isn't there yet makes it";
    case "type":
      return isNet
        ? "The site's LAN is the one the site brings to the panel, one at most. A LAN leaves from an Ethernet port, a bus from a serial one"
        : r.kind === "equip"
          ? "A switch's ports are Ethernet and fibre; a converter goes from one kind to another; a patch point passes one cable through"
          : "A row with nothing set on it yet can be made anything; a device that only talks, a box or a set";
    case "name":
      return "What it is, in words: the network side names it by this";
    case "tag":
      return r.kind === "set" ? "Its first tag, counted on; or its tags by ranges: VAV-N-001 to 015, a part in brackets ([N|S]), several between semicolons" : "Its tag, as on a drawing. It can go without";
    case "count":
      return isNet ? "Every device on it, a set's each counted" : "How many of this kind there are. More than one is a set, drawn as one block";
    case "device":
      return "What it is, made and sized: its ports and its unit load are its device's where that says them";
    case "plug":
      return isNet
        ? net?.sitsOn
          ? "Where the site's LAN comes from, as it's printed under its name on a sheet: by others, or what you type (Comms room, level 2). Cleared, nothing's printed"
          : "The box it leaves from. Which of its ports is Draft's: till it's wired they're counted, not named"
        : "The box it's plugged into, or the LAN itself where it's straight in. Ports are counted, not named";
    case "wired":
      return "Each to a port of its own, one into the next as a daisy chain, or that chain closed back as a ring by RSTP";
    case "protocol":
      return "What's spoken on it: picked, or typed where it isn't listed. A LAN with none is plain Ethernet";
    case "ul":
      return `${isNet ? "Its master's unit load, counted with its devices'." : "What each puts on the bus, in unit loads."}${loads()}`;
    case "up":
      return "The port it links up by, where it has two it could: picked, else worked out from what's plugged into it and the box above";
    case "ifs":
      return "Its ports, as many of each kind: 8 × Ethernet, 2 × Fibre. Its device's, where it has one that holds them";
    case "used":
      return isNet ? (net?.sitsOn ? "How many of the site's uplinks are used by what's plugged straight in" : `What's on it, of what it takes.${loads()}`) : "Its ports used, of those it has";
    case "uplinks":
      return "The links the site gives the panel: two for a redundant pair. A lone thing plugged straight in takes them all, else each takes one";
    case "ret":
      return "Ticked where its return leg ends in the panel: its block on a sheet has RETURN terminals";
    case "drawn":
      return "Where it's drawn, by sheet and column";
  }
}

const yes = (v: string) => /^(yes|y|1|true|x|✓)$/i.test(v.trim());
/** A unit load typed or pasted: *0.18*, *0.18 UL*, a fraction (*1/8*). */
function loadOf(t: string): number | undefined {
  const s = t.replace(/\s*UL$/i, "").trim().replace(",", ".");
  const f = /^(\d+)\s*\/\s*(\d+)$/.exec(s);
  const n = f ? Number(f[1]) / Number(f[2]) : s ? Number(s) : Number.NaN;
  return Number.isFinite(n) && n > 0 ? Math.round(n * 1000) / 1000 : undefined;
}
const sameName = (a: string | undefined, b: string) => (a ?? "").trim().toLowerCase() === b.trim().toLowerCase();
/** A network by its name, made where there's none: a bus by what its name or its protocol says, else a LAN. */
export function networkNamed(project: Project, name: string, hint: { type?: string; protocol?: string } = {}): Network {
  const have = (project.networks ?? []).find((n) => sameName(n.name, name));
  if (have) return have;
  const proto = hint.protocol && hint.protocol !== PLAIN ? hint.protocol : "";
  const kind = /^bus$/i.test(hint.type ?? "") ? "bus" : /lan$/i.test(hint.type ?? "") ? "lan" : proto ? kindsFor(proto)[0]! : /bus|485|ms\/?tp|dali|knx|serial/i.test(name) ? "bus" : "lan";
  const n = addNetwork(project, kind, proto && kindsFor(proto).includes(kind) ? proto : "");
  if (!proto) n.protocol = "";
  updateNetwork(project, n.id, { name: name.trim() });
  // One called that, with none yet, is the site's.
  if (kind === "lan" && /^site lan$/i.test(name.trim()) && !project.networks!.some((x) => x.sitsOn)) updateNetwork(project, n.id, { sitsOn: true });
  return netById(project, n.id)!;
}

const KIND_ALSO: Record<string, NetPortKind> = { eth: "ethernet", rj45: "ethernet", lan: "ethernet", fiber: "fibre", sfp: "fibre", "485": "rs485", serial: "rs485", com: "rs485", "232": "rs232", pulse: "pulse", di: "pulse", knx: "knx" };
/** Ports as they're typed: *8 × Ethernet, 2 × Fibre*, *8 ethernet + 1 RS485*, *RS-485 x 2*; a kind twice is counted once over. */
export function portsSaid(text: string): { kind: NetPortKind; n: number }[] {
  const out: { kind: NetPortKind; n: number }[] = [];
  const plain = (s: string) => s.toLowerCase().replace(/ports?$/i, "").replace(/[^a-z0-9]/g, "");
  for (const bit of text.split(/[,;+\n]|\band\b/i)) {
    const t = bit.trim();
    if (!t) continue;
    const m = /^(\d+)\s*[x×*]?\s*(\D.*|\d{3}.*)$/i.exec(t);
    const back = m ? null : /^(.+?)\s*[x×*]\s*(\d+)$/i.exec(t);
    const [n, word] = m ? [Number(m[1]), m[2]!] : back ? [Number(back[2]), back[1]!] : [1, t];
    const kind = NET_PORT_KINDS.find((k) => plain(k.label) === plain(word))?.value ?? KIND_ALSO[plain(word)];
    if (!kind) throw new OpError(`${word.trim()} isn't a kind of port: ${NET_PORT_KINDS.map((k) => k.label).join(", ")}`);
    if (!(n >= 1 && n <= 64)) throw new OpError(`${n} ${word.trim()}: how many is 1 to 64`);
    const have = out.find((x) => x.kind === kind);
    if (have) have.n += n;
    else out.push({ kind, n });
  }
  return out;
}
/** A box's ports made as many of each kind as said: those it has kept, more added after them, fewer taken from the last not wired. */
export function setPortsSaid(project: Project, id: string, text: string): void {
  const it = itemOf(project, id)!;
  const want = portsSaid(text);
  if (it.equipment === "patch") {
    if (want.length !== 1 || want[0]!.n !== 2) throw new OpError("A patch point has two ports, one each side of its cable: 2 × Ethernet, or 2 × Fibre");
    if (it.ports?.[0]?.kind !== want[0]!.kind) setEquipmentPorts(project, id, (it.ports ?? []).map((p) => ({ key: p.key, name: "", kind: want[0]!.kind })).slice(0, 1));
    return;
  }
  const wired = new Set(viewsOf(project, id).flatMap((v) => v.page.segments.flatMap((s) => [s.from, s.to].filter((e) => e[0] === v.el.id).map((e) => e[1]))));
  const isWired = (p: NetPort) => portTerminals(p).some((t) => wired.has(t.key));
  let ports = [...(it.ports ?? [])];
  const kinds = [...want.map((w) => w.kind), ...new Set(ports.map((p) => p.kind).filter((k) => !want.some((w) => w.kind === k)))];
  for (const kind of kinds) {
    const n = want.find((w) => w.kind === kind)?.n ?? 0;
    const have = ports.filter((p) => p.kind === kind);
    const spare = have.filter((p) => !isWired(p));
    if (have.length - n > spare.length) throw new OpError(`${have.filter(isWired).map((p) => p.name).join(", ")} ${have.length - spare.length === 1 ? "is" : "are"} wired on a sheet: it needs ${have.length - spare.length} or more ${kindWord(kind)}`);
    const go = new Set(spare.slice(Math.max(0, spare.length - (have.length - n))));
    if (have.length > n) ports = ports.filter((p) => !go.has(p));
    else if (n > have.length) ports = portsAdded(ports, new Set([...(it.ports ?? []).map((p) => p.key), ...ports.map((p) => p.key), ...it.terminals]), kind, n - have.length).ports;
  }
  setEquipmentPorts(project, id, ports);
}

/** What an edit did besides: what moved with it, in words; the row it's on now, where it's another. */
export interface NetDone {
  said?: string;
  row?: string;
}
/** A cell set, through what the concept and *Details* use. `library`: devices to bring in by name where the project hasn't one. */
export function setNetCell(project: Project, r: NRow, c: NCol, value: string, known: Known = live(project), library: readonly DeviceEntry[] = []): NetDone {
  const v = value.trim();
  const now = netCell(project, r, c, known);
  if (now.dead !== undefined && v) throw new OpError(now.dead);
  if (now.held !== undefined && v !== now.text) throw new OpError(now.held);
  if (now.dead !== undefined || (now.held !== undefined && v === now.text)) return {};
  return putCell(project, r, c, v, known, library) ?? {};
}
/** The project's device of that name, or the library's brought in. */
function deviceNamed(project: Project, name: string, library: readonly DeviceEntry[]): ProjectDevice | undefined {
  const have = (project.devices ?? []).find((x) => sameName(x.name, name));
  const lib = have ? undefined : library.find((x) => sameName(x.name, name));
  return have ?? (lib ? useLibraryDevice(project, lib) : undefined);
}
/** Words an operation gives of what moved with it, as an edit's. */
const so = (said: string | void | undefined): NetDone | undefined => (said ? { said } : undefined);
function putCell(project: Project, r: NRow, c: NCol, v: string, known: Known, library: readonly DeviceEntry[]): NetDone | void {
  const net = netById(project, r.net);
  const it = itemOf(project, r.plant);
  const set = r.kind === "set" ? setOf(project, r) : undefined;
  switch (c) {
    case "network": {
      if (r.kind === "net") return so(updateNetwork(project, r.net, { name: v }));
      if (!v) {
        if (r.kind === "set" || r.kind === "ctrl") throw new OpError(r.kind === "set" ? "A set is always on a network" : "It sits on the site's LAN: put another there first");
        return void takeOff(project, it!.id);
      }
      const to = networkNamed(project, v, { protocol: it?.protocol ?? net?.protocol });
      if (to.id === r.net) return;
      const what = r.kind === "set" ? ({ kind: "set", id: r.set!, net: r.net } as const) : r.kind === "ctrl" ? ({ kind: "ctrl" } as const) : ({ kind: "item", id: it!.id } as const);
      const why = dropRefusal(project, what, { kind: "net", id: to.id });
      if (why) throw new OpError(why);
      return void dropOn(project, what, { kind: "net", id: to.id });
    }
    case "type": {
      if (r.kind === "equip") {
        const k = EQUIPMENT_KINDS.find((x) => sameName(x.label, v));
        if (!k) throw new OpError(`${v} isn't network equipment: ${EQUIP_TYPES.join(", ")}`);
        return setEquipmentKind(project, it!.id, k.value);
      }
      if (r.kind === "dev") return sameName("Device", v) ? undefined : { row: turned(project, r, v) };
      if (sameName("Site LAN", v)) return so(updateNetwork(project, r.net, { kind: "lan", sitsOn: true }));
      if (!/^(lan|bus)$/i.test(v)) throw new OpError(`${v} isn't a network: ${NET_TYPES.join(", ")}`);
      return so(updateNetwork(project, r.net, { kind: /^bus$/i.test(v) ? "bus" : "lan", ...(net!.sitsOn ? { sitsOn: false } : {}) }));
    }
    case "name":
      if (r.kind === "set") return updateNetSet(project, r.net, r.set!, { description: v });
      if (r.kind === "equip" && !v) throw new OpError("It needs a name: the concept and the network sheet name it by it");
      return updatePlant(project, it!.id, { description: v });
    case "tag":
      if (r.kind === "set") {
        const tags = tagsSaid(v);
        if (!tags.length) throw new OpError("A set needs its first tag");
        // One tag is its first, as many counted on as it has.
        return tags.length === 1 && !/ to |,|;|\[/.test(v) ? updateNetSet(project, r.net, r.set!, { tagFrom: tags[0]! }) : setSetTags(project, r.net, r.set!, tags);
      }
      return updatePlant(project, it!.id, { tag: v });
    case "count": {
      const n = Math.floor(Number(v));
      if (!(n >= 1)) throw new OpError(`${v || "Nothing"} isn't how many: a whole number, 1 or more`);
      if (r.kind === "set") return updateNetSet(project, r.net, r.set!, { count: n });
      return n === 1 ? undefined : { row: toSet(project, r, n) };
    }
    case "device": {
      const d = v ? deviceNamed(project, v, library) : undefined;
      if (r.kind === "set") return updateNetSet(project, r.net, r.set!, { device: d?.name ?? v });
      if (v && !d) throw new OpError(`No device called ${v}: make it in Devices, or bring it in from the library`);
      setDevices(project, [`plant:${it!.id}`], d?.id ?? null);
      return r.kind === "equip" ? so(settlePorts(project, it!.id, true)) : undefined;
    }
    case "ifs": {
      setPortsSaid(project, it!.id, v);
      return so(settlePorts(project, it!.id, true));
    }
    case "plug": {
      if (r.kind === "net" && net!.sitsOn) return so(updateNetwork(project, r.net, { beyond: v }));
      if (r.kind === "net") {
        if (!v) return setLeavesFrom(project, r.net, "");
        const name = v.replace(/ · [^·]*$/, "");
        const h = hostsFor(project, net!).find((x) => sameName(x.name, v) || sameName(x.name, name));
        if (!h) throw new OpError(`${name} has no ${net!.kind === "lan" ? "Ethernet" : "serial"} port for ${net!.name} to leave by`);
        return setLeavesFrom(project, r.net, h.controller ? "ctrl" : h.id);
      }
      const target = set ?? it!;
      if (!v || sameName(net!.name, v)) return void delete target.pluggedInto;
      const box = boxesOn(project, net!, r.plant ?? "", known).find((b) => sameName(netName(project, b), v) || sameName(givenTag(b), v));
      if (!box) throw new OpError(`${v} isn't on ${net!.name} with a port to plug into`);
      target.pluggedInto = box.id;
      return;
    }
    case "protocol": {
      const p = v === PLAIN ? "" : protocolsFor(net!.kind).find((x) => sameName(x, v)) ?? v;
      return so(updateNetwork(project, r.net, { protocol: p }));
    }
    case "ul": {
      const n = v ? loadOf(v) : 1;
      if (n === undefined) throw new OpError(`${v} isn't a unit load: a figure above 0, as its data sheet gives it (0.18, say)`);
      if (r.kind === "net") return void (n !== 1 ? (net!.masterUL = n) : delete net!.masterUL);
      const target = set ?? it!;
      if (n !== 1) target.unitLoad = n;
      else delete target.unitLoad;
      return;
    }
    case "wired": {
      const as = /ring/i.test(v) ? "ring" : /chain/i.test(v) ? "chain" : !v || /each/i.test(v) ? "" : undefined;
      if (as === undefined) throw new OpError(`${v} isn't a way it's plugged in: ${Object.values(WIRED_AS).join(", ")}`);
      if (set) return void (as ? (set.wiredAs = as) : delete set.wiredAs);
      return void (as === "ring" ? (it!.ringBack = true) : delete it!.ringBack);
    }
    case "up":
      return setUpFrom(project, it!.id, v);
    case "uplinks": {
      const n = Math.floor(Number(v));
      if (!(n >= 1)) throw new OpError("The site gives one uplink or more");
      return setUplinks(project, r.net, n);
    }
    case "ret":
      return void updateNetwork(project, r.net, { returnInPanel: yes(v) });
  }
}

/** A device made a set of so many, tagged on from its own; it's no plant of its own any more. Its new row. */
function toSet(project: Project, r: NRow, n: number): string {
  const it = itemOf(project, r.plant)!;
  if (!r.net) throw new OpError("Put it on a network first: a set is on one");
  if (viewsOf(project, it.id).length) throw new OpError("It's on a sheet by itself: a set is drawn as one block");
  if ((it.points ?? []).some((q) => q.form !== "comms" && q.pins.length)) throw new OpError("It has IO of its own, in Equipment: a set only talks");
  const dev = deviceOfItem(project, it);
  const [tag, words, into, ul] = [it.tag, it.description, it.pluggedInto, it.unitLoad];
  deletePlant(project, it.id);
  const s = addNetSet(project, r.net, { count: n, ...(tag ? { tagFrom: tag } : {}), device: dev?.name ?? "", ...(words ? { description: words } : {}) });
  if (into) s.pluggedInto = into;
  if (ul) s.unitLoad = ul;
  return rowOfSet(s.id);
}
/** A device's row made another type: a blank one anything, one that only talks a box with its name, tag and place, or a set. */
function turned(project: Project, r: NRow, type: string): string {
  const it = itemOf(project, r.plant)!;
  if (sameName("Set", type)) return toSet(project, r, 2);
  const k = EQUIPMENT_KINDS.find((x) => sameName(x.label, type));
  if (!k) {
    if (!NET_TYPES.some((t) => sameName(t, type))) throw new OpError(`${type} isn't a type: ${ALL_TYPES.join(", ")}`);
    if (!blankDev(it)) throw new OpError("It's a device: a network needs a row of its own");
    deletePlant(project, it.id);
    return netFromEmpty(project, "", "type", type);
  }
  const [tag, words, dev, into] = [it.tag, it.description?.trim(), deviceOfItem(project, it), it.pluggedInto];
  deletePlant(project, it.id);
  const row = newEquipment(project, r.net, k.value);
  const id = row.slice(2);
  if (words) updatePlant(project, id, { description: words });
  if (tag) updatePlant(project, id, { tag });
  if (dev && suitsKind(dev, "netEquipment")) (setDevices(project, [`plant:${id}`], dev.id), settlePorts(project, id, true));
  if (into) itemOf(project, id)!.pluggedInto = into;
  return row;
}

/** What a new row is, by what's typed first in it: a network by its type or a name that isn't there, else a thing on `net`. */
export function netFromEmpty(project: Project, net: string, c: NCol, value: string): string {
  const v = value.trim();
  if (!v) throw new OpError("Nothing typed");
  if (c === "network") {
    const have = (project.networks ?? []).find((n) => sameName(n.name, v));
    return have ? newDevice(project, have.id) : rowOfNet(networkNamed(project, v).id);
  }
  if (c === "protocol") {
    const p = [...protocolsFor("lan"), ...protocolsFor("bus")].find((x) => sameName(x, v)) ?? v;
    return rowOfNet(addNetwork(project, kindsFor(p)[0]!, p).id);
  }
  if (c === "type") {
    if (sameName("Site LAN", v)) {
      const n = networkNamed(project, "Site LAN", { type: "LAN" });
      updateNetwork(project, n.id, { sitsOn: true });
      return rowOfNet(n.id);
    }
    if (/^(lan|bus)$/i.test(v)) return rowOfNet(addNetwork(project, /^bus$/i.test(v) ? "bus" : "lan", "").id);
    const k = EQUIPMENT_KINDS.find((x) => sameName(x.label, v));
    if (k) return newEquipment(project, net, k.value);
    if (sameName("Set", v)) return newSet(project, net);
    if (sameName("Device", v)) return newDevice(project, net);
    throw new OpError(`${v} isn't a type: ${[...NET_TYPES, ...EQUIP_TYPES, "Device", "Set"].join(", ")}`);
  }
  if (c === "count" && Number(v) > 1) {
    const id = newSet(project, net);
    updateNetSet(project, net, id.slice(2), { count: Math.floor(Number(v)) });
    return id;
  }
  if (c === "tag") {
    const tags = tagsSaid(v);
    if (tags.length > 1) {
      const id = newSet(project, net);
      setSetTags(project, net, id.slice(2), tags);
      return id;
    }
    // One that's plant already goes on it.
    const have = project.plant.find((p) => !p.module && p.tag === tagForm(v));
    if (have) {
      if (net) putOnNetwork(project, [have.id], net);
      return rowOfPlant(have.id);
    }
  }
  if (c === "device") {
    const d = (project.devices ?? []).find((x) => sameName(x.name, v));
    if (d && suitsKind(d, "netEquipment")) {
      const k = EQUIPMENT_KINDS.find((x) => deviceFits(d, x.value))?.value ?? "converter";
      const id = newEquipment(project, net, k);
      setDevices(project, [`plant:${id.slice(2)}`], d.id);
      settlePorts(project, id.slice(2), true);
      return id;
    }
  }
  const id = newDevice(project, net);
  if (c === "name" || c === "tag" || c === "device") setNetCell(project, netRows(project).find((r) => r.id === id)!, c, v);
  return id;
}
export function newDevice(project: Project, net: string): string {
  const it = addPlant(project, "", "");
  setPlantDesign(project, it.id, { connects: "comms", ...(net ? { protocol: netById(project, net)?.protocol ?? "", network: net } : {}) });
  return rowOfPlant(it.id);
}
export function newEquipment(project: Project, net: string, kind: EquipmentKind): string {
  const it = addEquipment(project, kind);
  // On the network it's typed under where it can be: a LAN takes any, a bus none till it has a port for it.
  if (net && !dropRefusal(project, { kind: "item", id: it.id }, { kind: "net", id: net })) dropOn(project, { kind: "item", id: it.id }, { kind: "net", id: net });
  return rowOfPlant(it.id);
}
export function newSet(project: Project, net: string): string {
  if (!net) throw new OpError("A set is on a network: put a network in first");
  return rowOfSet(addNetSet(project, net, { count: 2 }).id);
}

/** Rows taken away: a network, its things left on none unless they're picked too; a set; a thing, or off its network where it's Equipment's as well. */
export function dropNetRows(project: Project, rows: readonly NRow[]): { gone: number; off: number; kept: number } {
  const said = { gone: 0, off: 0, kept: 0 };
  for (const r of rows) {
    if (r.kind === "ctrl") said.kept++;
    else if (r.kind === "set") {
      if (setOf(project, r)) (removeNetSet(project, r.net, r.set!), said.gone++);
    } else if (r.kind !== "net") {
      const it = itemOf(project, r.plant);
      if (!it) continue;
      if (r.kind === "dev" && !onNetworkOnly(it)) (takeOff(project, it.id), said.off++);
      else (deletePlant(project, it.id), said.gone++);
    }
  }
  for (const r of rows) if (r.kind === "net" && netById(project, r.net)) (deleteNetwork(project, r.net), said.gone++);
  return said;
}

/** The next free tag and name for a copy of a row's thing. */
export function copyWords(project: Project, r: NRow): { tag: string; name: string } {
  const it = itemOf(project, r.plant);
  const set = r.kind === "set" ? setOf(project, r) : undefined;
  const tags = new Set(project.plant.map((p) => p.tag).filter(Boolean));
  const names = new Set(project.plant.map((p) => (p.description ?? "").toLowerCase()).filter(Boolean));
  if (set) return { tag: tagAt(set.tagFrom, set.count), name: set.description ?? "" };
  return { tag: it?.tag ? (nextTagFree(tags, it.tag) ?? "") : "", name: it?.description ? (r.kind === "equip" ? (nextNameFree(names, it.description) ?? it.description) : it.description) : "" };
}
/**
 * Rows put in another order, before another of their own or after the last: networks off the same box among themselves; a
 * network's things among its own. Where one's order is Draft's, it says so.
 */
export function moveNetRows(project: Project, rows: readonly NRow[], before: NRow | null): void {
  const nets = rows.filter((r) => r.kind === "net");
  if (nets.length) {
    if (nets.length !== rows.length || (before && before.kind !== "net")) throw new OpError("A network goes before another network, with what's on it");
    for (const r of nets) moveNetBefore(project, r.net, before?.net ?? null);
    return;
  }
  const net = rows[0]?.net;
  if (!net || rows.some((r) => r.net !== net) || (before && before.kind !== "net" && before.net !== net)) throw new OpError("Rows are put in order on their own network: change Network to move one to another");
  if (rows.some((r) => r.kind === "ctrl")) throw new OpError("The controller is first on its LAN");
  const its = netRows(project).filter((r) => r.net === net && r.kind !== "net" && r.kind !== "ctrl");
  const moving = new Set(rows.map((r) => r.id));
  const left = its.filter((r) => !moving.has(r.id));
  const at = before && before.kind !== "net" ? left.findIndex((r) => r.id === before.id) : left.length;
  if (at < 0) return;
  const owner = netById(project, net)!.port?.plant;
  const seq = [...left.slice(0, at), ...its.filter((r) => moving.has(r.id)), ...left.slice(at)].filter((r) => r.kind === "set" || r.plant !== owner);
  orderNetwork(project, net, seq.map((r) => (r.kind === "set" ? { kind: "s" as const, id: r.set! } : { kind: "d" as const, id: r.plant! })));
}
/** More of the rows picked: each a copy, its tag and its name the next free, on the same network and plugged in the same. The new rows. */
export function copyNetRows(project: Project, rows: readonly NRow[]): string[] {
  const out: string[] = [];
  for (const r of rows) {
    if (r.kind === "ctrl" || r.kind === "net") continue;
    const w = copyWords(project, r);
    if (r.kind === "set") {
      const s = setOf(project, r)!;
      const { id: _id, names: _n, over: _o, pattern: _p, ...rest } = clone(s) as NetSet & Record<string, unknown>;
      const made = addNetSet(project, r.net, { ...(rest as Partial<NetSet>), tagFrom: w.tag });
      if (s.pluggedInto) made.pluggedInto = s.pluggedInto;
      if (s.unitLoad) made.unitLoad = s.unitLoad;
      if (s.wiredAs) made.wiredAs = s.wiredAs;
      out.push(rowOfSet(made.id));
      continue;
    }
    const it = itemOf(project, r.plant)!;
    const id = r.kind === "equip" ? newEquipment(project, r.net, it.equipment!) : duplicateDevice(project, it, r.net);
    const n = id.slice(2);
    if (r.kind === "equip") {
      if (it.device) (setDevices(project, [`plant:${n}`], it.device), settlePorts(project, n, true));
      if (!takesDevicePorts(project, itemOf(project, n)!)) setEquipmentPorts(project, n, clone(it.ports ?? []));
      if (r.net && !itemOf(project, n)!.network) dropOn(project, { kind: "item", id: n }, { kind: "net", id: r.net });
    }
    updatePlant(project, n, { description: w.name });
    if (w.tag) updatePlant(project, n, { tag: w.tag });
    if (it.pluggedInto) itemOf(project, n)!.pluggedInto = it.pluggedInto;
    if (it.unitLoad) itemOf(project, n)!.unitLoad = it.unitLoad;
    out.push(id);
  }
  return out;
}
/** A device like another, on the same network: a copy of its plant, no tag yet and on no channel, as Equipment's copy is. */
function duplicateDevice(project: Project, it: PlantItem, net: string): string {
  if (onNetworkOnly(it)) {
    const id = newDevice(project, net);
    if (it.device) setDevices(project, [`plant:${id.slice(2)}`], it.device);
    return id;
  }
  const id = duplicateAsTagged(project, [it.id], [[""]]).plant[0]?.id;
  if (!id) throw new OpError("It can't be copied here: copy it in Equipment");
  return rowOfPlant(id);
}
export { PLAIN as PLAIN_ETHERNET };
