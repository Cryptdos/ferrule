/**
 * The network concept (v0.9 E661, E665, E667, E668, E635, E641, E647, E677; ruled 28 Dec 2026, 23:58 and 29 Dec 01:01,
 * as on the network board): the networks as buckets, each holding what's on it; the controller, a switch and a converter
 * boxes with interfaces; a LAN everything switched together at layer 2, one bucket, a tree from its root (the site's
 * cloud, or the interface it leaves from) through the boxes things are plugged into, each box's ports counted, not
 * mapped; a bus's load against what its kind allows; the networks off a box hung under it. Where a thing is plugged in is
 * the wiring's once it's wired (v0.9 E376), else Design's (`pluggedInto`). The ops its + buttons and its drops call are
 * here too, each one undo (the caller's). The project is passed to everything: nothing here is kept between calls.
 */
import type { EquipmentKind, NetPortKind, NetSet, Network, PlantItem, Project } from "./model";
import type { ProjectDevice } from "./devices";
import { addNetwork, freePortOn, givenTag, netName, netOf, offeredFor, portKindsFor, portShown, putOnNetwork, updateNetwork, wiredOn } from "./network";
import { networkMembers } from "./addresses";
import { NET_PORT_KINDS, addEquipment, addEquipmentPorts, upstreamOf } from "./equipment";
import { addNetSet } from "./runs";
import { OpError, ethernetGroups, getPlant, portGroups } from "./ops";

export type TopoNode =
  | { kind: "net"; net: Network; kids: TopoNode[]; devices: PlantItem[]; sets: NetSet[] }
  | { kind: "equip"; item: PlantItem; on?: string; kids: TopoNode[]; devices: PlantItem[]; loose?: boolean }
  | { kind: "controller"; kids: TopoNode[] };

export interface Topology {
  /** The network the controller sits on; none: the controller stands alone. */
  site?: TopoNode & { kind: "net" };
  controller: TopoNode & { kind: "controller" };
  /** Equipment on no network yet, with the networks leaving it. */
  loose: TopoNode[];
  /** Devices that can go on a network and are on none: to be dragged on. */
  looseDevices: PlantItem[];
}

/** What the network side calls a thing (v0.9 E672): its name, a tag standing in only where there's none. */
const nameOf = (project: Project, it: PlantItem): string => netName(project, it);
/** A thing named for a finding (E672): its tag once it's given, else its name. */
const tagOrName = (project: Project, it: PlantItem): string => givenTag(it) || nameOf(project, it);

/**
 * The networks as nodes (v0.9 E661, ruled 16:23): a network holds what's on it, its equipment as boxes with the networks
 * leaving them; what's plugged into what on a LAN is its plug tree's (`lanTree`), not this.
 */
export function topology(project: Project): Topology {
  const nets = project.networks ?? [];
  const site = nets.find((n) => n.sitsOn);
  const byId = new Map(project.plant.map((p) => [p.id, p]));
  const placed = new Set<string>();
  const seen = new Set<string>();
  const netsOff = (id: string) => nets.filter((n) => !n.sitsOn && n.port?.plant === id);
  const members = (net: Network): PlantItem[] => networkMembers(project, net).filter((m) => !m.host).map((m) => m.item);
  function equipNode(it: PlantItem, net: Network | undefined): TopoNode {
    placed.add(it.id);
    return { kind: "equip", item: it, ...(net ? { on: net.id } : {}), kids: netsOff(it.id).map(netNode), devices: [] };
  }
  function netNode(net: Network): TopoNode & { kind: "net" } {
    if (seen.has(net.id)) return { kind: "net", net, kids: [], devices: [], sets: [] };
    seen.add(net.id);
    const all = members(net);
    return { kind: "net", net, kids: all.filter((x) => x.equipment).map((x) => equipNode(x, net)), devices: all.filter((x) => !x.equipment), sets: net.sets ?? [] };
  }
  // The controller: every network leaving its own ports, not the one it sits on.
  const controller: TopoNode & { kind: "controller" } = { kind: "controller", kids: [] };
  controller.kids.push(...nets.filter((n) => !n.sitsOn && !(n.port && byId.get(n.port.plant)?.equipment)).map(netNode));
  let top: (TopoNode & { kind: "net" }) | undefined;
  if (site) {
    seen.add(site.id);
    const all = members(site);
    top = { kind: "net", net: site, kids: [controller, ...all.filter((x) => x.equipment).map((x) => equipNode(x, site))], devices: all.filter((x) => !x.equipment), sets: site.sets ?? [] };
  }
  const loose: TopoNode[] = [];
  for (const it of project.plant) {
    if (!it.equipment || placed.has(it.id)) continue;
    const n = equipNode(it, undefined);
    if (n.kind === "equip") n.loose = true;
    loose.push(n);
  }
  const wired = wiredOn(project);
  const commsOf = (it: PlantItem) => project.devices?.find((d) => d.id === it.device)?.comms;
  const looseDevices = project.plant.filter((it) => {
    if (it.module || it.equipment || netOf(it, wired)) return false;
    const c = commsOf(it);
    return c && (c.ethernet?.length || c.serial?.length) ? true : it.connects === "comms" || it.connects === "both";
  });
  return { ...(top ? { site: top } : {}), controller, loose, looseDevices };
}

// ---------------------------------------------------------------------------
// What the + buttons do (v0.9 E641): only new things, each with the interface it needs.

/**
 * The room a box has for a network off it (the board's 19:16): its serial interfaces no bus leaves from (nor the one it
 * sits on a bus by), and its Ethernet ports not used (by its link up, what's plugged into it, a LAN leaving it).
 */
export function netRoom(project: Project, id: string): { serial: number; eth: number } {
  const it = project.plant.find((p) => p.id === id);
  if (!it) return { serial: 0, eth: 0 };
  const boxes = it.module ? project.plant.filter((p) => p.module) : [it];
  const leaving = (project.networks ?? []).filter((n) => !!n.port && boxes.some((b) => b.id === n.port!.plant));
  const busGroups = new Set(leaving.filter((n) => n.kind === "bus").map((n) => `${n.port!.plant}|${n.port!.group}`));
  const up = it.module ? undefined : upstreamOf(it);
  const on = it.network ? (project.networks ?? []).find((n) => n.id === it.network) : undefined;
  let serial = boxes.flatMap((b) => portGroups(b).map((g) => `${b.id}|${g}`)).filter((g) => !busGroups.has(g) && g !== `${it.id}|${up?.name}`).length;
  if (on?.kind === "bus" && !(up && up.kind !== "ethernet" && up.kind !== "fibre")) serial--;
  const lan = it.module ? (project.networks ?? []).find((n) => n.sitsOn) : on?.kind === "lan" ? on : undefined;
  const find = (ks: PlugNode[]): (PlugNode & { kind: "box" }) | undefined => {
    for (const k of ks) {
      if (k.kind !== "box") continue;
      if (k.item.id === it.id || (it.module && k.ctrl)) return k;
      const f = find(k.kids);
      if (f) return f;
    }
    return undefined;
  };
  const node = lan ? find(lanTree(project, lan).top) : undefined;
  const eth = node ? node.ports - node.used : boxes.reduce((a, b) => a + plugPorts(b), 0) - leaving.filter((n) => n.kind === "lan").length;
  return { serial: Math.max(0, serial), eth: Math.max(0, eth) };
}

/**
 * A network leaving a box (E641): a free port of its kind taken, the drawing picking which (v0.9 E675); a piece of
 * equipment's Ethernet counted, not mapped (E665), one free by count used; one added to equipment with none. `from`
 * empty: the controller's, a module's free port of the kind where one is, else none yet.
 */
export function addNetworkOff(project: Project, from: string, kind: "lan" | "bus"): Network {
  const n = addNetwork(project, kind, "");
  let port: { plant: string; group: string } | undefined;
  if (from) {
    const it = getPlant(project, from);
    let g = freePortOn(project, it, kind);
    if (!g && it.equipment && kind === "lan" && netRoom(project, it.id).eth > 0) g = ethernetGroups(it).find((x) => /ethernet/i.test(x)) ?? ethernetGroups(it)[0];
    if (!g && it.equipment) {
      addEquipmentPorts(project, it.id, kind === "lan" ? "ethernet" : "rs485", 1);
      g = freePortOn(project, getPlant(project, from), kind);
    }
    if (g) port = { plant: it.id, group: g };
  } else {
    for (const m of project.plant.filter((p) => p.module)) {
      const g = freePortOn(project, m, kind);
      if (g) {
        port = { plant: m.id, group: g };
        break;
      }
    }
  }
  if (port) updateNetwork(project, n.id, { port });
  return n;
}

/** The network the controller sits on (v0.9 E635): the site's LAN, plain Ethernet (v0.9 E636), its addresses nobody's here (R58). */
export function addSiteNetwork(project: Project): Network {
  if ((project.networks ?? []).some((n) => n.sitsOn)) throw new OpError("The controller sits on a network already");
  const n = addNetwork(project, "lan", "");
  updateNetwork(project, n.id, { name: "Site LAN", protocol: "", sitsOn: true });
  return n;
}

/** Equipment put on a network (E641: *A switch on it*, *A converter on it*), with the interface it needs to be on it. */
export function addEquipmentOn(project: Project, netId: string, kind: EquipmentKind): PlantItem {
  const it = addEquipment(project, kind);
  const net = (project.networks ?? []).find((n) => n.id === netId);
  if (net) addEquipmentPorts(project, it.id, portKindsFor(net)[0]!, 1);
  putOnNetwork(project, [it.id], netId);
  return it;
}

/**
 * A piece of equipment's interfaces changed (the board's 16:04): with none its network needs now, it comes off that
 * network, what was plugged into it plugged into what it was; a network that left from an interface now gone has none.
 * What happened, in words, for the flash; "" where nothing did.
 */
export function settlePorts(project: Project, id: string, portsGone = true): string {
  const it = project.plant.find((x) => x.id === id);
  if (!it?.equipment) return "";
  const said: string[] = [];
  const net = it.network ? (project.networks ?? []).find((n) => n.id === it.network) : undefined;
  if (net && !wiredOn(project).has(it.id) && !(it.ports ?? []).some((pt) => portKindsFor(net).includes(pt.kind))) {
    takeOff(project, it.id);
    const kinds = net.kind === "lan" ? "Ethernet or fibre" : portKindsFor(net).map((k) => NET_PORT_KINDS.find((x) => x.value === k)?.label ?? k).join(" or ");
    said.push(`${nameOf(project, it)} came off ${net.name}: it has no ${kinds} interface now`);
  }
  if (portsGone)
    for (const n of project.networks ?? []) {
      if (n.port?.plant !== it.id) continue;
      const groups = n.kind === "lan" ? ethernetGroups(it) : portGroups(it);
      if (groups.includes(n.port.group)) continue;
      updateNetwork(project, n.id, { port: null });
      said.push(`${n.name} has no interface now: the one it left ${nameOf(project, it)} from is gone`);
    }
  return said.join("; ");
}

/** Taken off its network (the board's 16:06): what was plugged into it plugged into what it was plugged into (18:27). */
export function takeOff(project: Project, id: string): void {
  const it = getPlant(project, id);
  putOnNetwork(project, [id], "");
  const up = it.pluggedInto;
  for (const x of project.plant) if (x.pluggedInto === id) up ? (x.pluggedInto = up) : delete x.pluggedInto;
  for (const n of project.networks ?? []) for (const st of n.sets ?? []) if (st.pluggedInto === id) up ? (st.pluggedInto = up) : delete st.pluggedInto;
  delete it.pluggedInto;
}

/** Whether it's on the network side alone (the board's 16:06): drawn on no sheet and placed in no panel, so it can be deleted there. */
export function onlyOnCanvas(project: Project, id: string): boolean {
  if (project.pages.some((pg) => pg.elements.some((e) => e.symbol === "plant-view" && e.params.plant === id))) return false;
  return !project.pages.some((pg) => (pg.gaItems ?? []).some((g) => g.module === id));
}

/** A device put on a network, plugged into a box on it where one's given (E668). */
export function plugOn(project: Project, netId: string, itemId: string, into = ""): void {
  putOnNetwork(project, [itemId], netId);
  const it = getPlant(project, itemId);
  if (into) it.pluggedInto = into;
  else delete it.pluggedInto;
}

// ---------------------------------------------------------------------------
// What's plugged into what on a LAN (v0.9 E665, E667, E668): one LAN switched at layer 2, a tree from its root (the
// site's cloud, or the interface it leaves from) through the boxes things are plugged into, each box's ports counted.

/** A chain of devices plugged one into the next (E677 B), counted at its first; a ring where it's closed back by RSTP. */
interface Chained {
  /** At a chain's first: how many are in it, two or more. */
  chain?: number;
  /** At a chain's first: the most its devices say a daisy chain of them takes, the least any says. */
  chainMost?: number;
  /** At a chain's first, closed back into its head: how many are in the ring, its head among them, and the most it takes. */
  ring?: { n: number; most?: number; head: string };
}
export type PlugNode =
  | ({ kind: "box"; item: PlantItem; ctrl: boolean; ports: number; used: number; links: number; kids: PlugNode[]; nets: Network[] } & Chained)
  | ({ kind: "dev"; item: PlantItem; links: number; nets: Network[] } & Chained)
  | ({ kind: "set"; set: NetSet } & Chained);

/** The ports a set takes of what it's plugged into (E677 B): one each; a daisy chain one; a ring two, its ends. */
export function setPorts(st: NetSet): number {
  return st.wiredAs === "chain" ? 1 : st.wiredAs === "ring" ? 2 : st.count;
}
/** A set's device (E677 B): the project's device of the name it's typed with, if there's one. */
export function setDevice(project: Project, st: NetSet): ProjectDevice | undefined {
  const d = st.device.trim();
  return d ? (project.devices ?? []).find((x) => x.name === d || x.id === d) : undefined;
}

export interface LanTree {
  /** It comes in from beyond the panel: the network the controller sits on, the site's cloud at its top. */
  cloud: boolean;
  /** Its links up used: to the site, or into the interface it leaves from. */
  links: number;
  /** The links up there are: the site's uplinks (E668), set on the LAN; one into an interface. */
  uplinks: number;
  top: PlugNode[];
  /** Boxes with more plugged in than they have ports, by kind, as their counters count (*3 Ethernet short*). */
  short: { item: PlantItem; by: number; kind: string }[];
  /** What a box's ports can't do as they're used (E677 B): bridged where they can't be, a ring with no way round. */
  said: string[];
  /** Of those, Check's two (E677 B): things plugged straight into ports that can't be bridged; a LAN off one that is. */
  bridging: { item: PlantItem; message: string }[];
}

/** Its Ethernet and fibre ports by name (E677 B): a module's or a device's groups, a piece of equipment's ports. */
export function plugPortNames(it: PlantItem): string[] {
  if (it.equipment) return (it.ports ?? []).filter((p) => p.kind === "ethernet" || p.kind === "fibre").map((p) => p.name);
  const g = ethernetGroups(it);
  return g.length ? g : ["ETH"];
}
const deviceOf = (project: Project, it: PlantItem): ProjectDevice | undefined => (it.device ? (project.devices ?? []).find((d) => d.id === it.device) : undefined);
/**
 * Which of its ports can be bridged into one LAN, a built-in switch (E677 B): its device's word, else its own; none
 * said, all of them, as most are; a switch's always all.
 */
export function bridgeable(project: Project, it: PlantItem): string[] {
  const names = plugPortNames(it);
  if (it.equipment === "switch") return names;
  const said = deviceOf(project, it)?.bridges ?? it.bridges;
  return said ? names.filter((n) => said.includes(n)) : names;
}
/** The most an RSTP ring off it takes, itself among them (E677 B): its device's figure, else its own; else not said. */
export function ringMostOf(project: Project, it: PlantItem): number | undefined {
  return deviceOf(project, it)?.ringMost ?? it.ringMost;
}
/** The most in a daisy chain of it (E677 B): its device's figure, else its own; else not said. */
export function chainMostOf(project: Project, it: PlantItem): number | undefined {
  return deviceOf(project, it)?.chainMost ?? it.chainMost;
}
/** The rings closed back into a LAN's root (E677 B): each takes a second port of the box it leaves from. */
function rootRings(project: Project, net: Network): number {
  return project.plant.filter((x) => x.network === net.id && x.ringBack && !x.pluggedInto).length;
}
/** Words in a list: *ETH 2 and ETH 3*. */
function andWords(xs: string[]): string {
  return xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
}
/** The node a thing is on its LAN's tree (E677 B): its chain and ring, if it starts one. */
export function plugNodeOf(project: Project, net: Network, itemId: string): Exclude<PlugNode, { kind: "set" }> | undefined {
  const find = (ks: PlugNode[]): Exclude<PlugNode, { kind: "set" }> | undefined => {
    for (const k of ks) {
      if (k.kind === "set") continue;
      if (k.item.id === itemId) return k;
      if (k.kind === "box") {
        const f = find(k.kids);
        if (f) return f;
      }
    }
    return undefined;
  };
  return find(lanTree(project, net).top);
}

/**
 * The controller's module with its Ethernet: what's plugged into the controller hangs from it. With none (a controller of
 * IO modules alone), its first module stands for it, so it's still on the LAN it sits on, an Ethernet interface short.
 */
export function controllerHost(project: Project): PlantItem | undefined {
  return project.plant.find((p) => p.module && ethernetGroups(p).length > 0) ?? project.plant.find((p) => p.module);
}

/** The networks that leave a box, hung off it (E668): the controller's off any of its modules. */
export function netsOffBox(project: Project, it: PlantItem, except = ""): Network[] {
  const from = it.module ? new Set(project.plant.filter((p) => p.module).map((p) => p.id)) : new Set([it.id]);
  return (project.networks ?? []).filter((n) => n.id !== except && !n.sitsOn && !!n.port && from.has(n.port.plant));
}

/** Its Ethernet and fibre ports: a device's one where it says nothing more. */
export function plugPorts(it: PlantItem): number {
  if (it.module) return ethernetGroups(it).length;
  if (it.equipment) return (it.ports ?? []).filter((p) => p.kind === "ethernet" || p.kind === "fibre").length;
  return Math.max(1, ethernetGroups(it).length);
}

/**
 * A LAN's plug tree (E665, E667, E668): what's on it, each by one interface, plugged into its boxes (the controller, a
 * switch, a converter, or a device with ports to spare), each box's ports counted, not mapped; the site's cloud at the top
 * of the LAN the controller sits on, or the interface a LAN of its own leaves from. Chains and rings counted (E677 B).
 */
export function lanTree(project: Project, net: Network): LanTree {
  const host = net.sitsOn ? controllerHost(project) : undefined;
  const ms = networkMembers(project, net)
    .filter((m) => !m.host && !m.item.module)
    .map((m) => m.item);
  const items = host ? [host, ...ms] : ms;
  const byId = new Map(items.map((i) => [i.id, i]));
  const canTake = (id: string) => {
    const b = byId.get(id);
    return !!b && (b === host || !!b.equipment || plugPorts(b) > 1);
  };
  const parentOf = new Map<string, string>();
  for (const it of items) if (it.pluggedInto && it.pluggedInto !== it.id && canTake(it.pluggedInto)) parentOf.set(it.id, it.pluggedInto);
  // No loops: one that would be plugged into itself, round, is at the root.
  for (const it of items) {
    const seen = new Set([it.id]);
    for (let c = parentOf.get(it.id); c; c = parentOf.get(c)) {
      if (seen.has(c)) {
        parentOf.delete(it.id);
        break;
      }
      seen.add(c);
    }
  }
  const sets = net.sets ?? [];
  const setParent = (st: NetSet) => (st.pluggedInto && canTake(st.pluggedInto) ? st.pluggedInto : "");
  const rank = (it: PlantItem) => (it === host ? 0 : it.equipment === "switch" ? 1 : it.equipment ? 2 : 3);
  const order = (a: PlantItem, b: PlantItem) => rank(a) - rank(b);
  const weight = (k: PlugNode) => (k.kind === "set" ? setPorts(k.set) : k.links);
  const short: LanTree["short"] = [];
  const said: string[] = [];
  const bridging: LanTree["bridging"] = [];
  const uplinks = net.sitsOn ? Math.max(1, net.uplinks ?? 1) : 1;
  const roots = items.filter((x) => !parentOf.has(x.id));
  // A lone thing plugged straight into the site takes all its uplinks (the board's 18:49).
  const lone = roots.length === 1 && !sets.some((st) => !setParent(st)) ? roots[0]!.id : "";
  const node = (it: PlantItem): PlugNode => {
    const nets = netsOffBox(project, it, net.id);
    const links = Math.max(1, it.id === lone ? uplinks : 1);
    if (!canTake(it.id)) return { kind: "dev", item: it, links, nets };
    const kids: PlugNode[] = [
      ...items
        .filter((x) => parentOf.get(x.id) === it.id)
        .sort(order)
        .map(node),
      ...sets.filter((st) => setParent(st) === it.id).map((set) => ({ kind: "set" as const, set })),
    ];
    const ports = plugPorts(it);
    const rings = kids.filter((k) => k.kind !== "set" && k.item.ringBack).length;
    const offRings = nets.filter((n) => n.kind === "lan").reduce((a, n) => a + rootRings(project, n), 0);
    const used = links + kids.reduce((a, k) => a + weight(k), 0) + rings + nets.filter((n) => n.kind === "lan").length + offRings;
    const box: PlugNode = { kind: "box", item: it, ctrl: it === host, ports, used, links, kids, nets };
    // Which of its ports can be bridged (E677 B), as it's used: what's plugged straight in, and a ring closed back into
    // it, are switched into its LAN with its link up, on ports that can be bridged; a LAN of its own leaves one alone.
    if (it.equipment !== "switch" && it.equipment !== "patch") {
      const names = plugPortNames(it);
      const b = bridgeable(project, it);
      const k = kids.reduce((a, x) => a + weight(x), 0) + rings;
      const own = nets.filter((n) => n.kind === "lan");
      if (b.length < names.length && k > 0) {
        const say = b.length ? `its ports bridged only ${andWords(b)}` : "its ports never bridged";
        const flag = (message: string) => (said.push(message), bridging.push({ item: it, message }));
        if (links + k > b.length) flag(`${tagOrName(project, it)}: ${k} plugged straight in, ${say}: a switch is wanted`);
        const alone = names.length - b.length;
        for (const n of own.slice(alone)) flag(`${tagOrName(project, it)}: ${n.name} leaves a port that's bridged into ${net.name}: they'd be one LAN`);
      }
    }
    // Short by kind, as its counters say: one line counting the way the counters count.
    for (const c of kindCounts(project, it, box)) if (c.used > c.total) short.push({ item: it, by: c.used - c.total, kind: c.label });
    return box;
  };
  const top: PlugNode[] = [
    ...items
      .filter((x) => !parentOf.has(x.id))
      .sort(order)
      .map(node),
    ...sets.filter((st) => !setParent(st)).map((set) => ({ kind: "set" as const, set })),
  ];
  // Chains and rings (E677 B): devices plugged one into the next, counted at the first; closed back by RSTP, a ring.
  const leaving = net.port ? project.plant.find((x) => x.id === net.port!.plant) : undefined;
  const chainable = (k: PlugNode): k is Exclude<PlugNode, { kind: "set" }> => k.kind !== "set" && !k.item.equipment && k.item !== host;
  const along = (k: PlugNode): (PlugNode & { kind: "box" | "dev" })[] => {
    if (!chainable(k)) return [];
    const next = k.kind === "box" && k.kids.length === 1 && chainable(k.kids[0]!) ? along(k.kids[0]!) : [];
    return [k, ...next];
  };
  const headName = (hd: PlantItem | undefined) => (hd ? tagOrName(project, hd) : net.sitsOn ? "the site" : "where it leaves from");
  const mark = (ks: PlugNode[], head: PlantItem | undefined, headIsChain: boolean) => {
    for (const k of ks) {
      // A set daisy-chained, or that chain closed back by RSTP: its devices in it, its most its own or its device's.
      if (k.kind === "set") {
        const st = k.set;
        if (!st.wiredAs) continue;
        const name = `${st.count} × ${st.description || st.device || "device"}`;
        k.chain = st.count;
        const cm = st.chainMost ?? setDevice(project, st)?.chainMost;
        if (cm) k.chainMost = cm;
        if (st.wiredAs === "chain" && cm && st.count > cm) said.push(`${name}'s chain: ${st.count} in it, ${cm} the most its devices are recommended in one`);
        if (st.wiredAs === "ring") {
          const rm = [head ? ringMostOf(project, head) : undefined, setDevice(project, st)?.ringMost].filter((m): m is number => !!m);
          k.ring = { n: st.count + 1, ...(rm.length ? { most: Math.min(...rm) } : {}), head: headName(head) };
          if (head && bridgeable(project, head).length < 2) said.push(`${name}'s ring: ${tagOrName(project, head)} hasn't two ports that can be bridged to close it`);
          if (k.ring.most && k.ring.n > k.ring.most) said.push(`${name}'s ring: ${k.ring.n} in it, ${k.ring.most} the most it takes`);
        }
        continue;
      }
      const run = headIsChain ? [] : along(k);
      if (run.length >= 2) {
        k.chain = run.length;
        // Its most: the least any device in it says, a radial recommended so long and no longer.
        const mosts = run.map((r) => chainMostOf(project, r.item)).filter((m): m is number => !!m);
        if (mosts.length) {
          k.chainMost = Math.min(...mosts);
          if (!k.item.ringBack && run.length > k.chainMost) said.push(`${tagOrName(project, k.item)}'s chain: ${run.length} in it, ${k.chainMost} the most its devices are recommended in one`);
        }
        if (k.item.ringBack) {
          const rm = [head ? ringMostOf(project, head) : undefined, ...run.map((r) => ringMostOf(project, r.item))].filter((m): m is number => !!m);
          k.ring = { n: run.length + 1, ...(rm.length ? { most: Math.min(...rm) } : {}), head: headName(head) };
          if (head && bridgeable(project, head).length < 2) said.push(`${tagOrName(project, k.item)}'s ring: ${tagOrName(project, head)} hasn't two ports that can be bridged to close it`);
          for (const r of run) if (bridgeable(project, r.item).length < 2) said.push(`${tagOrName(project, r.item)} can't pass the ring on: it hasn't two ports that can be bridged`);
          if (k.ring.most && k.ring.n > k.ring.most) said.push(`${tagOrName(project, k.item)}'s ring: ${k.ring.n} in it, ${k.ring.most} the most it takes`);
        }
      } else if (k.item.ringBack && !headIsChain) said.push(`${tagOrName(project, k.item)}: a ring wants a chain of two or more`);
      if (k.kind === "box") mark(k.kids, k.item, run.length >= 2 || (headIsChain && chainable(k) && k.kids.length === 1));
    }
  };
  // At the top, a chain hangs from where the LAN leaves, or from the site's cloud on the site's LAN.
  mark(top, net.sitsOn ? undefined : leaving, false);
  return { cloud: !!net.sitsOn, links: top.reduce((a, k) => a + weight(k), 0), uplinks, top, short, said, bridging };
}

// ---------------------------------------------------------------------------
// A bus's master and its load (E668): the interface it leaves from is its master, at its head; what it holds counted
// against what its kind allows.

/** What a bus counts its load in: RS-485's unit loads, M-Bus's, DALI's addresses, KNX TP's devices, or RS-232's one device. */
export function busCounts(project: Project, net: Network): "rs485" | "mbus" | "dali" | "rs232" | "knx" | undefined {
  if (net.kind !== "bus") return undefined;
  const box = net.port ? project.plant.find((p) => p.id === net.port!.plant) : undefined;
  const group = net.port?.group ?? "";
  const kind = box?.equipment ? (box.ports ?? []).find((p) => p.name === group)?.kind : /232/.test(group) ? "rs232" : group ? "rs485" : undefined;
  if (net.protocol === "M-Bus" || kind === "mbus") return "mbus";
  if (net.protocol === "DALI" || kind === "dali") return "dali";
  // A KNX twisted-pair line counted in devices a segment, as RS-485's unit loads are.
  if (net.protocol === "KNX" || kind === "knx") return "knx";
  if (kind === "rs232") return "rs232";
  return "rs485";
}

/** A unit load as typed: a decimal, its trailing noughts dropped (E668: *0.125*, *1.5*). */
export const figure = (x: number): string => (Number.isInteger(x) ? String(x) : x.toFixed(3).replace(/0+$/, ""));

/**
 * A bus's load as a line (E668): in unit loads where its standard counts them, short where it's over, the why behind its
 * figure and the standard it's from, for its (?).
 */
export function busLoads(project: Project, net: Network): { master: string; said: string; over: boolean; why: string; cite: string } | undefined {
  const counts = busCounts(project, net);
  if (!counts) return undefined;
  const box = net.port ? project.plant.find((p) => p.id === net.port!.plant) : undefined;
  const group = net.port?.group ?? "";
  const master = group ? `${portShown(project, net)} · master` : "";
  // What its master's device takes, where it says (E669 with E668): an M-Bus converter's rating, a driver's.
  const most = box ? deviceOf(project, box)?.comms?.busMax : undefined;
  const members = networkMembers(project, net).filter((m) => !m.host && !m.item.module);
  const n = members.length + (net.sets ?? []).reduce((a, st) => a + st.count, 0);
  if (counts === "dali") {
    const cap = most ?? 64;
    return { master, said: `${n} of ${cap} addresses`, over: n > cap, why: "DALI gives each device on a bus a short address, 0 to 63: 64 at most. Its supply gives at most 250 mA, each device drawing up to 2 mA.", cite: "IEC 62386" };
  }
  if (counts === "rs232") return { master, said: `${n} of 1 device`, over: n > 1, why: "RS-232 is a link between two: its port and one device.", cite: "TIA-232" };
  if (counts === "knx") {
    const cap = most ?? 64;
    return {
      master,
      said: `${n} of ${cap} devices`,
      over: n > cap,
      why: "A KNX twisted-pair line segment takes 64 devices, on its own power supply. Past that, a line repeater starts another segment with a power supply of its own, or it's another line through a coupler: more kit in the panel.",
      cite: "KNX TP1 topology",
    };
  }
  // Its device's, else its own, else a whole one; a set's each its own.
  const ulOf = (it: PlantItem) => deviceOf(project, it)?.unitLoad ?? it.unitLoad ?? 1;
  const loads = members.reduce((a, m) => a + ulOf(m.item), 0) + (net.sets ?? []).reduce((a, st) => a + st.count * (st.unitLoad ?? 1), 0);
  if (counts === "mbus")
    return {
      master,
      said: most ? `${figure(loads)} of ${most} UL` : `${figure(loads)} UL`,
      over: !!most && loads > most,
      why: `M-Bus counts in unit loads (UL) of 1.5 mA, the most a meter may draw at rest: a meter is 1 UL unless its device says more. The bus's master is rated for so many UL${most ? ", its device's figure here" : "; give its device that figure in Devices to check against it"}.`,
      cite: "EN 13757-2, clause 3.1",
    };
  // RS-485: the master's own transceiver among them, its device's, else the bus's, else a whole one.
  const masterUL = (box && deviceOf(project, box)?.unitLoad) ?? net.masterUL ?? 1;
  const ul = loads + (group ? masterUL : 0);
  const cap = most ?? 32;
  const mstp = net.protocol === "BACnet MS/TP";
  const modbus = net.protocol === "Modbus RTU";
  const addrMost = mstp ? 127 : modbus ? 247 : undefined;
  const past = addrMost !== undefined && n > addrMost ? ` · over ${addrMost} addresses` : "";
  return {
    master,
    said: `${figure(ul)} of ${cap} UL${past}`,
    over: ul > cap || !!past,
    why: [
      "RS-485 rates a driver for 32 unit loads (UL), a UL being what one standard receiver puts on the line, and every device on the bus counts, its master too.",
      "A device is 1 UL unless its device says less, as its data sheet gives it (0.5, 0.25 and 0.125 let 64, 128 and 256 on one segment; 0.18 is as good a figure); past that, a repeater starts another.",
      ...(most ? [`Its master's device rates its port for ${most} UL.`] : []),
      ...(mstp ? ["BACnet MS/TP keeps to 32 UL a segment, and its masters take addresses 0 to 127."] : []),
      ...(modbus ? ["Modbus RTU's devices take addresses 1 to 247."] : []),
    ].join(" "),
    cite: ["TIA/EIA-485-A", ...(mstp ? ["ASHRAE 135, clause 9 (9.2.2)"] : []), ...(modbus ? ["Modbus over Serial Line guide, V1.02"] : [])].join("; "),
  };
}

/** The networks hung off a box (E668): off one in the site's LAN, or off the controller, all the way down; the rest drawn at the top. */
export function hungNets(project: Project): Set<string> {
  const nets = project.networks ?? [];
  const site = nets.find((n) => n.sitsOn);
  const drawn = new Set(project.plant.filter((p) => p.module).map((p) => p.id));
  if (site) for (const m of networkMembers(project, site)) drawn.add(m.item.id);
  const hung = new Set<string>();
  for (let changed = true; changed; ) {
    changed = false;
    for (const n of nets)
      if (!n.sitsOn && !hung.has(n.id) && n.port && drawn.has(n.port.plant)) {
        hung.add(n.id);
        for (const m of networkMembers(project, n)) drawn.add(m.item.id);
        changed = true;
      }
  }
  return hung;
}

// ---------------------------------------------------------------------------
// A box's interfaces by kind (E668), counted, not mapped (E665).

/** A kind of interface on a box, how many it has and how many are used: a counter of its own on its card. */
export interface KindCount {
  kind: NetPortKind;
  label: string;
  used: number;
  total: number;
}
const KIND_ORDER: NetPortKind[] = ["ethernet", "fibre", "rs485", "rs232", "mbus", "dali", "knx"];
/** The kinds a box links by, Ethernet and fibre, how many of each: a device one Ethernet unless it says more. */
function linkKindsOf(it: PlantItem): { ethernet: number; fibre: number } {
  if (it.module) return { ethernet: ethernetGroups(it).length, fibre: 0 };
  if (it.equipment) {
    const ps = it.ports ?? [];
    return { ethernet: ps.filter((x) => x.kind === "ethernet").length, fibre: ps.filter((x) => x.kind === "fibre").length };
  }
  return { ethernet: Math.max(1, ethernetGroups(it).length), fibre: 0 };
}
/** The kind a thing plugged in must link by, where it has only the one (or its upstream interface says); else none yet. */
function fixedKind(it: PlantItem): "ethernet" | "fibre" | null {
  const up = upstreamOf(it);
  if (up && (up.kind === "ethernet" || up.kind === "fibre")) return up.kind;
  const h = linkKindsOf(it);
  return h.fibre && !h.ethernet ? "fibre" : !h.fibre ? "ethernet" : null;
}
/**
 * The kind a box's link up uses (E668), counted, not mapped: its upstream interface's where one's marked or picked
 * (v0.9 E663). Else, where it has both, what's plugged into it that can link only one way takes that kind first, and its
 * link up goes on a kind it has left that the box above has too: a media converter with a switch of Ethernet under it
 * links up by its fibre, into the floor switch's fibre. With both left and both above, fibre, as uplinks are.
 */
function upKindOf(project: Project, it: PlantItem, node: PlugNode | undefined, above: PlantItem | undefined): NetPortKind {
  const fixed = fixedKind(it);
  if (fixed) return fixed;
  const left = linkKindsOf(it);
  if (node && node.kind === "box")
    for (const k of node.kids) {
      const need = k.kind === "box" ? fixedKind(k.item) : k.kind === "set" ? "ethernet" : fixedKind(k.item);
      if (need) left[need] -= k.kind === "set" ? k.set.count : k.links;
    }
  for (const n of project.networks ?? [])
    if (!n.sitsOn && n.port?.plant === it.id) {
      const kd = (it.ports ?? []).find((x) => x.name === n.port!.group)?.kind;
      if (kd === "ethernet" || kd === "fibre") left[kd] -= 1;
    }
  const up = above ? linkKindsOf(above) : { ethernet: 1, fibre: 0 };
  if (left.fibre > 0 && up.fibre > 0) return "fibre";
  if (left.ethernet > 0 && up.ethernet > 0) return "ethernet";
  return up.fibre && !up.ethernet ? "fibre" : "ethernet";
}
/**
 * A box's interfaces by kind (E668), counted, not mapped (E665): its links up and what's plugged into it on the kind
 * each links by, each network leaving it on its interface's kind. The controller is its modules together. A kind it
 * lacks but needs shows as *1 of 0*, short: a converter's wanted.
 */
export function kindCounts(project: Project, it: PlantItem, node?: PlugNode): KindCount[] {
  const add = (m: Map<NetPortKind, number>, k: NetPortKind, n = 1) => m.set(k, (m.get(k) ?? 0) + n);
  const boxes = it.module ? project.plant.filter((p) => p.module) : [it];
  const kindOf = (b: PlantItem, g: string): NetPortKind =>
    b.equipment ? ((b.ports ?? []).find((x) => x.name === g)?.kind ?? "ethernet") : ethernetGroups(b).includes(g) ? "ethernet" : /232/.test(g) ? "rs232" : "rs485";
  const total = new Map<NetPortKind, number>();
  for (const b of boxes) {
    if (b.equipment) for (const q of b.ports ?? []) add(total, q.kind);
    else {
      for (const _g of ethernetGroups(b)) add(total, "ethernet");
      for (const g of portGroups(b)) add(total, kindOf(b, g));
    }
  }
  const used = new Map<NetPortKind, number>();
  for (const n of project.networks ?? []) {
    const b = !n.sitsOn && n.port ? boxes.find((x) => x.id === n.port!.plant) : undefined;
    if (b) add(used, kindOf(b, n.port!.group));
  }
  if (node && node.kind === "box") {
    const above = it.pluggedInto ? project.plant.find((x) => x.id === it.pluggedInto) : undefined;
    add(used, upKindOf(project, it, node, above), node.links);
    for (const k of node.kids) add(used, k.kind === "set" ? "ethernet" : k.kind === "box" ? upKindOf(project, k.item, k, it) : (fixedKind(k.item) ?? "ethernet"), k.kind === "set" ? setPorts(k.set) : k.links);
    // A ring closed back into it takes a second port (E677 B).
    for (const k of node.kids) if (k.kind !== "set" && k.item.ringBack) add(used, "ethernet");
  }
  // And one at the root of a LAN leaving it, for each ring closed back there.
  for (const n of project.networks ?? []) {
    const b = !n.sitsOn && n.kind === "lan" && n.port ? boxes.find((x) => x.id === n.port!.plant) : undefined;
    if (b) for (let r = rootRings(project, n); r > 0; r--) add(used, kindOf(b, n.port!.group));
  }
  return KIND_ORDER.filter((k) => total.has(k) || used.has(k)).map((k) => ({ kind: k, label: NET_PORT_KINDS.find((x) => x.value === k)?.label ?? k, used: used.get(k) ?? 0, total: total.get(k) ?? 0 }));
}

/** The kind a piece of equipment links up by as worked out (E668, for v0.9 E663's *Links up by*), where nothing marks it. */
export function linkUpKind(project: Project, it: PlantItem): NetPortKind | undefined {
  const net = (project.networks ?? []).find((n) => n.id === it.network);
  if (!net || net.kind !== "lan") return undefined;
  const find = (ks: PlugNode[]): PlugNode | undefined => {
    for (const k of ks) {
      if (k.kind !== "set" && k.item.id === it.id) return k;
      if (k.kind === "box") {
        const f = find(k.kids);
        if (f) return f;
      }
    }
    return undefined;
  };
  const above = it.pluggedInto ? project.plant.find((x) => x.id === it.pluggedInto) : undefined;
  return upKindOf(project, it, find(lanTree(project, net).top), above);
}

// ---------------------------------------------------------------------------
// Drag and drop (v0.9 E647): a card let go on another, its refusal said at the pointer. The wiring governs what it's
// wired to (v0.9 E376).

export type Dragged = { kind: "item"; id: string } | { kind: "net"; id: string } | { kind: "ctrl" } | { kind: "newset" } | { kind: "set"; id: string; net: string };
/** `site`: a LAN's root, the site's cloud at its top or the interface it leaves from. */
export type DropAt = { kind: "net"; id: string } | { kind: "equip"; id: string } | { kind: "loose" } | { kind: "controller" } | { kind: "site"; id: string };

/** Where a drop plugs it in: a LAN, and the box on it ("" for its root); or why it can't be. */
function plugAt(project: Project, at: DropAt): { net: Network; parent: string } | string {
  const nets = project.networks ?? [];
  if (at.kind === "site") {
    const n = nets.find((x) => x.id === at.id);
    return n ? { net: n, parent: "" } : "That network's gone";
  }
  if (at.kind === "controller") {
    const site = nets.find((n) => n.sitsOn);
    const host = controllerHost(project);
    if (!site || !host) return "The controller sits on no LAN yet: drop it on one first";
    return { net: site, parent: host.id };
  }
  if (at.kind === "equip") {
    const box = project.plant.find((x) => x.id === at.id);
    if (!box) return "That's gone";
    const n = nets.find((x) => x.id === netOf(box, wiredOn(project)));
    if (!n) return `${nameOf(project, box)} is on no network yet: put it on a LAN first`;
    if (n.kind !== "lan") return `${nameOf(project, box)} is on a bus: Ethernet kit is plugged into a box on a LAN`;
    if (plugPorts(box) < 2) return `${nameOf(project, box)} has one Ethernet interface: its own link`;
    return { net: n, parent: box.id };
  }
  return "";
}

/** Where something put on a LAN is plugged in: its first switch with a port to spare, else its first switch, else its root. */
function plugDefault(project: Project, net: Network): string {
  if (net.kind !== "lan") return "";
  const boxes: (PlugNode & { kind: "box" })[] = [];
  const walk = (ks: PlugNode[]) => {
    for (const k of ks)
      if (k.kind === "box") {
        boxes.push(k);
        walk(k.kids);
      }
  };
  walk(lanTree(project, net).top);
  const sw = boxes.filter((b) => b.item.equipment === "switch");
  return (sw.find((b) => b.used < b.ports) ?? sw[0])?.item.id ?? "";
}

/** It and what's plugged into it, all the way down. */
function withBelow(project: Project, id: string): string[] {
  const out = [id];
  for (let i = 0; i < out.length; i++) for (const x of project.plant) if (x.pluggedInto === out[i] && !out.includes(x.id)) out.push(x.id);
  return out;
}

/**
 * Put on a network where it's dropped: given the interface it needs first; and a switch dropped at the root of a LAN off
 * a box, its one port in use, takes that port's place, what was plugged straight in plugged into the switch.
 */
function placeIt(project: Project, it: PlantItem, to: { net: Network; parent: string }): void {
  const need = portItNeeds(project, it, to.net);
  if (need) addEquipmentPorts(project, it.id, need, 1);
  const takesPlace = it.equipment === "switch" && to.net.kind === "lan" && !!to.net.port && !to.parent;
  const straight = takesPlace ? lanTree(project, to.net).top.filter((k) => !(k.kind !== "set" && k.item.id === it.id)) : [];
  plugIn(project, it.id, to);
  if (!takesPlace || straight.length < 1) return;
  for (const k of straight) {
    if (k.kind === "set") k.set.pluggedInto = it.id;
    else getPlant(project, k.item.id).pluggedInto = it.id;
  }
}

/** Plugged into a box on a LAN, or its root; moved onto that LAN with what's plugged into it where it's on another. */
function plugIn(project: Project, id: string, to: { net: Network; parent: string }): void {
  const it = getPlant(project, id);
  if (it.network !== to.net.id) {
    const ids = withBelow(project, id);
    putOnNetwork(project, ids, to.net.id);
    const moving = new Set(ids);
    for (const n of project.networks ?? []) {
      if (n.id === to.net.id) continue;
      const go = (n.sets ?? []).filter((st) => st.pluggedInto && moving.has(st.pluggedInto));
      if (go.length) {
        n.sets = (n.sets ?? []).filter((st) => !go.includes(st));
        to.net.sets = [...(to.net.sets ?? []), ...go];
      }
    }
  }
  if (to.parent) it.pluggedInto = to.parent;
  else delete it.pluggedInto;
}

/** The project as if it were off its network: a drag moves it, so the interface it's on now is free. */
const moved = (project: Project, it: PlantItem): Project => ({ ...project, plant: project.plant.map((p) => (p.id === it.id ? { ...p, network: undefined, pluggedInto: undefined } : p)) }) as Project;

/**
 * Network equipment with none of a network's interfaces and no device to say what it has: it comes with the one it
 * needs to be on it, an Ethernet port on a LAN, the bus's on a bus. Never a switch on a bus; one whose device holds its
 * interfaces (v0.9 E669) takes its device's.
 */
export function portItNeeds(project: Project, it: PlantItem, net: Network): NetPortKind | undefined {
  if (!it.equipment) return undefined;
  if (deviceOf(project, it)?.ports?.length) return undefined;
  const kinds = portKindsFor(net);
  if (!kinds.length || (it.ports ?? []).some((x) => kinds.includes(x.kind))) return undefined;
  if (it.equipment === "switch" && net.kind !== "lan") return undefined;
  return kinds[0];
}

/** Why it can't go on a network, said by what it speaks where that's the reason: *VSD-02 speaks Modbus RTU, not BACnet MS/TP*. */
function cantGo(project: Project, it: PlantItem, net: Network): string {
  const who = nameOf(project, it);
  const c = deviceOf(project, it)?.comms;
  const speaks = net.kind === "lan" ? c?.ethernet : c?.serial;
  if (net.protocol && speaks?.length && !speaks.includes(net.protocol)) return `${who} speaks ${speaks.join(" and ")}, not ${net.protocol}`;
  if (net.protocol && !speaks?.length && it.protocol && it.protocol !== net.protocol) return `${who} speaks ${it.protocol}, not ${net.protocol}`;
  return `${who} can't go on ${net.name}: ${net.kind === "lan" ? "a LAN needs an Ethernet port" : "a bus needs a serial port"}`;
}

/** A box with an upstream interface sits on a network by it alone (v0.9 E663): a gateway's Ethernet on a LAN, never its bus. */
function upstreamRefusal(project: Project, it: PlantItem, net: Network): string {
  const up = upstreamOf(it);
  if (!up) return "";
  return portKindsFor(net).includes(up.kind) ? "" : `${nameOf(project, it)} sits on a network by its upstream interface, ${up.name}: ${net.kind === "lan" ? "not a LAN" : `not ${net.name}`}`;
}

/** Whether a box is on a network, or on a network leaving from something on it, all the way down. */
function onOrUnder(project: Project, net: Network, boxId: string, seen = new Set<string>()): boolean {
  if (seen.has(net.id)) return false;
  seen.add(net.id);
  const wired = wiredOn(project);
  const on = project.plant.filter((p) => netOf(p, wired) === net.id);
  if (on.some((p) => p.id === boxId)) return true;
  for (const n of project.networks ?? []) if (n.port && on.some((p) => p.id === n.port!.plant) && onOrUnder(project, n, boxId, seen)) return true;
  return false;
}

/** The box a network leaves from, the controller's modules as one: siblings share it. */
const parentBox = (project: Project, n: Network): string => {
  if (!n.port) return "";
  return project.plant.find((p) => p.id === n.port!.plant)?.module ? "ctrl" : n.port.plant;
};

/** Why a drop can't be done, or "" where it can (E647): said at the pointer. */
export function dropRefusal(project: Project, what: Dragged, at: DropAt): string {
  const nets = project.networks ?? [];
  // A new set, or one moved: made or plugged in on the network it's let go on.
  if (what.kind === "newset" || what.kind === "set") {
    if (at.kind === "site" || at.kind === "equip" || at.kind === "controller") {
      const t = plugAt(project, at);
      return typeof t === "string" ? t : "";
    }
    if (at.kind === "loose") return what.kind === "set" ? "A set lives on its network: its ✕ deletes it" : "";
    if (at.kind !== "net") return "Drop it on a network: a set is many of one kind on it";
    const n = nets.find((x) => x.id === at.id);
    if (!n) return "That network's gone";
    return what.kind === "set" && what.net === n.id ? "It's on it already" : "";
  }
  // The controller dropped on the network it sits on (E661): a LAN.
  if (what.kind === "ctrl") {
    if (at.kind === "controller") return "That's itself";
    if (at.kind === "site" || at.kind === "equip") {
      const t = plugAt(project, at);
      if (typeof t === "string") return t;
      if (!t.net.sitsOn) return `The controller sits on ${nets.find((n) => n.sitsOn)?.name ?? "its LAN"}: plug it into a box on that`;
      const host = controllerHost(project);
      return host && t.parent && withBelow(project, host.id).includes(t.parent) ? `That's plugged into the controller` : "";
    }
    if (at.kind !== "net") return "The controller sits on a network: drop it on a LAN";
    const n = nets.find((x) => x.id === at.id);
    if (!n) return "That network's gone";
    if (n.kind !== "lan") return "The controller sits on a LAN";
    if (n.port && project.plant.find((p) => p.id === n.port!.plant)?.module) return `${n.name} leaves from the controller`;
    return n.sitsOn ? "It sits on it already" : "";
  }
  if (what.kind === "item") {
    const it = project.plant.find((p) => p.id === what.id);
    if (!it) return "That's gone";
    const wired = wiredOn(project);
    if (wired.has(it.id)) return `${nameOf(project, it)} is on ${nets.find((n) => n.id === wired.get(it.id))?.name ?? "its network"} by its wiring: move it on the drawing`;
    if (at.kind === "loose") return it.network || it.pluggedInto ? "" : "It's on no network already";
    // Plugged into a box on a LAN, or its root.
    if (at.kind === "site" || at.kind === "equip" || at.kind === "controller") {
      const t = plugAt(project, at);
      if (typeof t === "string") return t;
      const why = upstreamRefusal(project, it, t.net);
      if (why) return why;
      if (t.parent === it.id) return "That's itself";
      if (t.parent && withBelow(project, it.id).includes(t.parent)) return `${nameOf(project, getPlant(project, t.parent))} is plugged into ${nameOf(project, it)}`;
      if (it.network === t.net.id) return (it.pluggedInto ?? "") === t.parent ? "It's plugged in there already" : "";
      return offeredFor(moved(project, it), t.net).some((x) => x.id === it.id) || portItNeeds(project, it, t.net) ? "" : cantGo(project, it, t.net);
    }
    if (at.kind === "net") {
      const target = nets.find((n) => n.id === at.id);
      if (!target) return "That network's gone";
      if (it.network === target.id && !it.pluggedInto) return "It's on it already";
      const why = upstreamRefusal(project, it, target);
      if (why) return why;
      return offeredFor(moved(project, it), target).some((x) => x.id === it.id) || it.network === target.id || portItNeeds(project, it, target) ? "" : cantGo(project, it, target);
    }
    return "Drop it on a network, or on a box on a LAN";
  }
  const net = nets.find((n) => n.id === what.id);
  if (!net) return "That network's gone";
  if (net.sitsOn) return "The network the controller sits on comes in from the site: plug things into it";
  // Networks off the same box put in another order: one dragged onto another takes its place.
  if (at.kind === "net") {
    if (at.id === net.id) return "That's itself";
    const other = nets.find((n) => n.id === at.id);
    if (other && !other.sitsOn && parentBox(project, other) === parentBox(project, net)) return "";
  }
  if (at.kind === "net" || at.kind === "loose") return "Drop a network on a switch, a gateway or the controller";
  if (at.kind === "controller") {
    const free = project.plant.filter((p) => p.module).some((m) => freePortOn(project, m, net.kind));
    return free ? "" : `The controller has no free ${net.kind === "lan" ? "Ethernet" : "RS-485"} interface`;
  }
  const eq = project.plant.find((p) => p.id === at.id);
  if (!eq?.equipment) return "Drop a network on a switch, a gateway or the controller";
  if (net.port?.plant === eq.id) return "It leaves from it already";
  // Never from what's on it, or on a network off it.
  if (onOrUnder(project, net, eq.id)) return `${nameOf(project, eq)} is on ${net.name}: a network can't leave from what's on it`;
  if (eq.equipment === "switch" && net.kind === "bus") return "A bus leaves a serial interface: a gateway's, or the controller's";
  return "";
}

/** The drop done (E647; each one undo, the caller's): call it only where `dropRefusal` is "". A new set's id is returned. */
export function dropOn(project: Project, what: Dragged, at: DropAt): string | void {
  const nets = project.networks ?? [];
  if (what.kind === "newset" || what.kind === "set") {
    if (at.kind === "loose") return;
    let to: { net: Network; parent: string } | undefined;
    if (at.kind === "net") {
      const n = nets.find((x) => x.id === at.id);
      if (n) to = { net: n, parent: plugDefault(project, n) };
    } else {
      const t = plugAt(project, at);
      if (typeof t !== "string") to = t;
    }
    if (!to) return;
    if (what.kind === "newset") {
      const st = addNetSet(project, to.net.id);
      if (to.parent) st.pluggedInto = to.parent;
      return st.id;
    }
    const from = nets.find((x) => x.id === what.net);
    const st = from?.sets?.find((x) => x.id === what.id);
    if (!from || !st) return;
    if (from.id !== to.net.id) {
      from.sets = (from.sets ?? []).filter((x) => x !== st);
      to.net.sets = [...(to.net.sets ?? []), st];
    }
    if (to.parent) st.pluggedInto = to.parent;
    else delete st.pluggedInto;
    return st.id;
  }
  if (what.kind === "ctrl") {
    const host = controllerHost(project);
    if (at.kind === "net") {
      updateNetwork(project, at.id, { sitsOn: true });
      if (host) delete host.pluggedInto;
      return;
    }
    const t = plugAt(project, at);
    if (typeof t === "string" || !host) return;
    if (t.parent) host.pluggedInto = t.parent;
    else delete host.pluggedInto;
    return;
  }
  if (what.kind === "item") {
    const it = getPlant(project, what.id);
    if (at.kind === "loose") return void takeOff(project, it.id);
    if (at.kind === "net") {
      const n = nets.find((x) => x.id === at.id);
      if (!n || it.network === n.id) return;
      const par = plugDefault(project, n);
      return void placeIt(project, it, { net: n, parent: par === it.id ? "" : par });
    }
    if (at.kind === "equip" || at.kind === "site" || at.kind === "controller") {
      const t = plugAt(project, at);
      if (typeof t !== "string") return void placeIt(project, it, t);
    }
    return;
  }
  // A sibling's place taken: moved right past it, or left before it.
  if (at.kind === "net") {
    const list = project.networks ?? [];
    const i = list.findIndex((n) => n.id === what.id);
    const j = list.findIndex((n) => n.id === at.id);
    if (i < 0 || j < 0 || i === j) return;
    const [m] = list.splice(i, 1);
    list.splice(j, 0, m!);
    return;
  }
  const net = nets.find((n) => n.id === what.id);
  if (!net) return;
  if (at.kind === "controller") {
    for (const m of project.plant.filter((p) => p.module)) {
      const g = freePortOn(project, m, net.kind);
      if (g) return void updateNetwork(project, net.id, { port: { plant: m.id, group: g } });
    }
    return;
  }
  if (at.kind === "equip") {
    const eq = getPlant(project, at.id);
    let g = freePortOn(project, eq, net.kind);
    if (!g) {
      addEquipmentPorts(project, eq.id, net.kind === "lan" ? "ethernet" : "rs485", 1);
      g = freePortOn(project, getPlant(project, at.id), net.kind);
    }
    if (g) updateNetwork(project, net.id, { port: { plant: eq.id, group: g } });
  }
}

/** The networks off the same box as this one, the controller's modules as one, in their order (E647). */
export function netSiblings(project: Project, id: string): string[] {
  const net = (project.networks ?? []).find((n) => n.id === id);
  if (!net || net.sitsOn) return [];
  const pb = parentBox(project, net);
  return (project.networks ?? []).filter((n) => !n.sitsOn && parentBox(project, n) === pb).map((n) => n.id);
}
/** A network put before a sibling, or after the last of them (E647): dragged along their row. */
export function moveNetBefore(project: Project, id: string, before: string | null): void {
  const list = project.networks ?? [];
  const sibs = netSiblings(project, id);
  if (before && (before === id || !sibs.includes(before))) return;
  const i = list.findIndex((n) => n.id === id);
  if (i < 0) return;
  const [m] = list.splice(i, 1);
  if (before) list.splice(list.findIndex((n) => n.id === before), 0, m!);
  else {
    const last = [...sibs].reverse().find((x) => x !== id);
    list.splice(last ? list.findIndex((n) => n.id === last) + 1 : list.length, 0, m!);
  }
}
