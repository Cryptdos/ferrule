/**
 * Networks (design-v0.4 §7): comms plant names its network, a LAN or a bus off
 * the controller; order on a bus is the row order. A LAN is drawn as it's wired
 * (v0.8 E293): straight off the controller or its own ports, or through a plant
 * marked *Network switch*, drawn as a box of its own with what's wired on from
 * it. The Network view's Draft and the network sheet both draw `draftDiagram`
 * (`netdraft.ts`, v0.9 E666), from the concept; `networkDiagram`, the drawing
 * before it, is drawn on no sheet.
 */ 
import { ensureComms } from "./design";
import { projectMemo } from "./elementindex";
import { PROTOCOLS, newId, type NetPortKind, type Network, type Page, type PlantItem, type Project, plantLabel } from "./model";
import { addElement, addLayoutSheet, ethernetGroups, getPlant, movePage, OpError, portGroups } from "./ops";
import type { NetworkData, NetworkRun } from "./networkdraw";
import type { DeviceComms } from "./addresses";
import { controllerTag } from "./modules";
import { requireSymbol } from "./symbols";
import { dropOrphanBlocks, setGroups, setTags, setWhat, syncSetBlocks, type SetGroup } from "./runs";
import { lanReach } from "./netdrawn";
import { elementTexts } from "./tags";
import { portGroupOf, upstreamOf, upstreamRefusal, upstreamTakes } from "./equipment";

const tagOf = (p: PlantItem) => plantLabel(p);

/** A plant that's a network switch (v0.8 E293): its device's tick where the device says, else its own (R46). */
export function isNetSwitch(_project: Project, item: PlantItem): boolean {
  // Network equipment made a switch (v0.8 E324), in place of E293's tick on a plant or its device.
  return item.equipment === "switch";
}

/**
 * A network's plant as its list shows it (v0.9 E291): its devices and its switches, in row order. A switch isn't one of
 * its devices on the diagram (`devicesOn`), where it's a layer once something's wired through it, but it's listed as
 * one, to move and to take off.
 */
export function onNetworkList(project: Project, net: string): PlantItem[] {
  const wired = wiredOn(project);
  return project.plant.filter((p) => !p.module && netOf(p, wired) === net);
}

/** A network's devices, in row order. A switch isn't one of them (v0.8 E293). */
export function devicesOn(project: Project, net: string): PlantItem[] {
  const wired = wiredOn(project);
  return project.plant.filter((p) => !p.module && netOf(p, wired) === net && !isNetSwitch(project, p));
}

/**
 * Design follows Draft on networks (v0.9 E376, over v0.9 E321): each plant the wiring puts on a network, by its id, the
 * network's: from every network whose port is wired, its devices and the switches its wires pass through.
 */
export const wiredOn = (project: Project): Map<string, string> => projectMemo(project, project, "wiredOn", () => wiredOnOf(project));
function wiredOnOf(project: Project): Map<string, string> {
  const out = new Map<string, string>();
  for (const n of project.networks ?? []) {
    const ch = networkChain(project, n);
    if (!ch.drawn) continue;
    for (const d of ch.devices) if (!out.has(d.id)) out.set(d.id, n.id);
    for (const s of ch.switches) if (!out.has(s.item.id)) out.set(s.item.id, n.id);
  }
  // What a LAN's cables reach besides (E773): a patch point, and all on the site's LAN, which leaves from no port here.
  const host = project.plant.find((p) => p.module && ethernetGroups(p).length > 0);
  for (const n of project.networks ?? [])
    if (n.kind === "lan") for (const id of lanReach(project, n, host)) if (!out.has(id) && project.plant.some((p) => p.id === id && !p.module)) out.set(id, n.id);
  return out;
}
/** The network a plant is on (v0.9 E376): the one the wiring puts it on, else the one Design puts it on. */
export const netOf = (item: PlantItem, wired: Map<string, string>): string | undefined => wired.get(item.id) ?? (item.network || undefined);

/** A network as the drawing has it (v0.8 E293): its devices in order, the switches its wires pass through, and which each hangs from. */
interface NetworkChain {
  drawn: boolean;
  devices: PlantItem[];
  /** The switches reached, nearest first, each with the switch it hangs from ("": the controller). */
  switches: { item: PlantItem; via: string }[];
  /** Each device's switch, by id ("": straight off the controller or its port). */
  via: Map<string, string>;
  /**
   * Its runs' blocks reached by the wiring (v0.8 E295), nearest first: each run, how many of the devices come before
   * it (its place in the order), and the switch it hangs from on a LAN ("": the controller).
   */
  runs?: { run: string; at: number; via: string }[];
}

/**
 * A network on a serial port that has wires on it (v0.4.x M7): its devices
 * and their order, from the drawing. Followed from the port's pins along
 * wires, terminals passed straight through (and other bridged parts), links
 * to other sheets and plant views joined to their device's pins, to each
 * device reached at a pin of one of its own serial ports, and on through
 * that port to the next. Order is by how many devices the conductors pass
 * through to get there, then by length of the path, then row order. A
 * device's pins that aren't a serial port end the trail (so a shared 0 V
 * doesn't bring in everything on it), and so does a module.
 *
 * `drawn` is false when the port has no wires on it: the order is Design's.
 */
export const networkChain = (project: Project, net: Network): NetworkChain => projectMemo(project, net, "chain", () => networkChainOf(project, net));
function networkChainOf(project: Project, net: Network): NetworkChain {
  const none: NetworkChain = { drawn: false, devices: [], switches: [], via: new Map() };
  const owner = net.port && project.plant.find((p) => p.id === net.port!.plant);
  if (!owner || !net.port) return none;
  const group = net.port.group;
  // A LAN's ports are its Ethernet ports too (v0.6 E48): Ethernet wires to a switch put a device on that LAN.
  const lan = net.kind === "lan";
  const isPortPin = (it: PlantItem | undefined, pin: string) => {
    const g = it?.pins?.[pin];
    return !!g && (!!g.port || (lan && (g.shownAs === "ethernet" || g.shownAs === "fibre")));
  };
  const startPins = owner.terminals.filter((t) => owner.pins?.[t]?.group === group && isPortPin(owner, t));
  if (!startPins.length) return none;

  const pinKey = (plant: string, pin: string) => `p\u0000${plant}\u0000${pin}`;
  const termKey = (el: string, t: string) => `t\u0000${el}\u0000${t}`;
  const adj = new Map<string, Set<string>>();
  const join = (a: string, b: string) => {
    if (a === b) return;
    if (!adj.has(a)) adj.set(a, new Set());
    if (!adj.has(b)) adj.set(b, new Set());
    adj.get(a)!.add(b);
    adj.get(b)!.add(a);
  };
  /** A node that's a device's pin: drawn on a plant view, or the pin itself. */
  const devOf = new Map<string, { plant: string; pin: string }>();
  /** A run's block's OUT terminals (v0.8 E295): reached, its devices take its place in the order. */
  const runEnd = new Map<string, string>();
  const plantById = new Map(project.plant.map((p) => [p.id, p]));
  let drawn = false;
  for (const pg of project.pages) {
    if (pg.ga) continue;
    const byId = new Map(pg.elements.map((e) => [e.id, e]));
    for (const seg of pg.segments) {
      join(termKey(...seg.from), termKey(...seg.to));
      for (const [id, t] of [seg.from, seg.to]) {
        const el = byId.get(id);
        if (el?.symbol === "plant-view" && el.params.plant === owner.id && startPins.includes(t)) drawn = true;
      }
    }
    for (const el of pg.elements) {
      if (el.symbol === "plant-view") {
        const plant = String(el.params.plant);
        for (const t of String(el.params.show ?? "").split(",").filter(Boolean)) {
          devOf.set(termKey(el.id, t), { plant, pin: t });
          join(termKey(el.id, t), pinKey(plant, t));
        }
      }
      if (el.symbol === "link") {
        for (const other of el.links) join(termKey(el.id, "1"), termKey(other, "1"));
        continue;
      }
      if (el.symbol === "run" && String(el.params.run ?? "").startsWith(`${net.id}#`)) for (const t of ["O+", "O-", "OG", "OS", "OE"]) runEnd.set(termKey(el.id, t), String(el.params.run));
      const sym = requireSymbol(el.symbol);
      for (const g of sym.bridged?.(el, project) ?? []) for (const n of g.slice(1)) join(termKey(el.id, g[0]!), termKey(el.id, n));
    }
  }
  if (!drawn) return none;
  for (const it of project.plant) {
    for (const t of it.terminals) {
      devOf.set(pinKey(it.id, t), { plant: it.id, pin: t });
      // A serial port's pins are one way through the device, on to the next.
      const g = it.pins?.[t];
      if (g?.group && isPortPin(it, t)) for (const u of it.terminals) if (u !== t && it.pins?.[u]?.group === g.group && isPortPin(it, u)) join(pinKey(it.id, t), pinKey(it.id, u));
    }
  }

  const isPort = (d: { plant: string; pin: string }) => isPortPin(plantById.get(d.plant), d.pin);
  const PASS = 1e6;
  const cost = new Map<string, number>();
  const found = new Map<string, number>();
  // The switch each node was reached through (v0.8 E293), "" for none; and the switches found, with theirs.
  const through = new Map<string, string>();
  const switchFound = new Map<string, { cost: number; via: string }>();
  const runFound = new Map<string, { cost: number; via: string }>();
  const isSwitch = (id: string) => lan && id !== owner.id && !!plantById.get(id) && isNetSwitch(project, plantById.get(id)!);
  let frontier = startPins.map((t) => pinKey(owner.id, t));
  for (const k of frontier) {
    cost.set(k, 0);
    through.set(k, "");
  }
  // Small graphs: a plain Dijkstra over a sorted list.
  const done = new Set<string>();
  while (frontier.length) {
    frontier.sort((a, b) => cost.get(a)! - cost.get(b)!);
    const u = frontier.shift()!;
    if (done.has(u)) continue;
    done.add(u);
    const c = cost.get(u)!;
    const du = devOf.get(u);
    const ru = runEnd.get(u);
    if (ru && !runFound.has(ru)) runFound.set(ru, { cost: c, via: through.get(u) ?? "" });
    if (du) {
      const item = plantById.get(du.plant);
      if (du.plant === owner.id) {
        if (owner.pins?.[du.pin]?.group !== group || !isPort(du)) continue;
      } else {
        if (!item || item.module || !isPort(du)) continue;
        // A patch point (v0.8 E324) passes a cable straight through, port to port: never a device or a box.
        if (item.equipment === "patch") {
          // on through it, below
        } else if (isSwitch(du.plant)) {
          if (!switchFound.has(du.plant)) switchFound.set(du.plant, { cost: c, via: through.get(u) ?? "" });
        } else if (!found.has(du.plant)) found.set(du.plant, c);
      }
    }
    for (const v of adj.get(u) ?? []) {
      if (done.has(v)) continue;
      const dv = devOf.get(v);
      // On through a run's block as through a device (v0.8 E295): what's past it comes after it.
      const patch = (d: typeof du) => !!d && plantById.get(d.plant)?.equipment === "patch";
      const w = du && dv && du.plant === dv.plant ? 0 : (du && du.plant !== owner.id && !patch(du)) || ru ? PASS + 1 : 1;
      if (c + w < (cost.get(v) ?? Infinity)) {
        cost.set(v, c + w);
        // Out of a switch onto its wires, what's reached hangs from it; within it, or through anything else, as before.
        through.set(v, du && isSwitch(du.plant) && dv?.plant !== du.plant ? du.plant : (through.get(u) ?? ""));
        frontier.push(v);
      }
    }
  }
  const row = new Map(project.plant.map((p, i) => [p.id, i]));
  const devices = [...found.keys()].sort((a, b) => found.get(a)! - found.get(b)! || row.get(a)! - row.get(b)!).map((id) => plantById.get(id)!);
  // Each device's switch: the one its first-found pin was reached through.
  const via = new Map<string, string>();
  for (const [k, c] of cost) {
    const d = devOf.get(k);
    if (d && found.get(d.plant) === c && !via.has(d.plant) && done.has(k)) via.set(d.plant, through.get(k) ?? "");
  }
  const switches = [...switchFound.entries()].sort((a, b) => a[1].cost - b[1].cost || row.get(a[0])! - row.get(b[0])!).map(([id, s]) => ({ item: plantById.get(id)!, via: s.via }));
  const runs = [...runFound.entries()]
    .sort((a, b) => a[1].cost - b[1].cost)
    .map(([run, f]) => ({ run, at: devices.filter((d) => found.get(d.id)! < f.cost).length, via: f.via }));
  return { drawn: true, devices, switches, via, ...(runs.length ? { runs } : {}) };
}

/** A network's devices in the order the sheet draws them: from the drawing when its port is wired, else Design's. */
export function networkOrder(project: Project, net: Network): NetworkChain {
  const ch = networkChain(project, net);
  return ch.drawn ? ch : { drawn: false, devices: devicesOn(project, net.id), switches: [], via: new Map() };
}

/**
 * Where each group of a network's sets sits among its devices (v0.8 E299): after this many of them. Wired, where the
 * wiring reaches its block (after them all where it doesn't); not wired, where its sets were put.
 */
export function setGroupPlaces(project: Project, net: Network, o: NetworkChain = networkOrder(project, net)): { group: SetGroup; at: number; via: string }[] {
  const placed = new Map((o.runs ?? []).map((r) => [r.run, r]));
  const n = o.devices.length;
  return setGroups(project, net).map((group) => {
    const p = placed.get(group.id);
    return { group, at: p ? p.at : o.drawn ? n : Math.min(group.sets[0]!.at ?? n, n), via: p?.via ?? "" };
  });
}

/**
 * The kinds a protocol's network can be (v0.9 E53): an Ethernet protocol a LAN, a serial one a bus; KNX, which runs on
 * both (TP and IP), and a protocol typed under *Other*, either. Before E53 *Kind* offered LAN and Bus whatever the
 * protocol, so M-Bus could be a LAN.
 */
export function kindsFor(protocol: string): ("lan" | "bus")[] {
  if (["BACnet/IP", "Modbus TCP", "OPC UA", "MQTT"].includes(protocol)) return ["lan"];
  if (["BACnet MS/TP", "Modbus RTU", "M-Bus", "DALI", "LonWorks"].includes(protocol)) return ["bus"];
  return ["lan", "bus"];
}

/**
 * The protocols that run on a kind of network (v0.9 E309): `kindsFor()` read the other way, so a network's *Protocol*
 * step, after its *Kind*, offers only these. One that runs on both (KNX) is offered on both; one typed under *Other*
 * fits either.
 */
export function protocolsFor(kind: "lan" | "bus"): string[] {
  return PROTOCOLS.filter((p) => kindsFor(p).includes(kind));
}

/**
 * A network's protocol as the network side says it (v0.9 E636): the site's LAN has none of its own, the site giving
 * Ethernet; a LAN with none is plain Ethernet, its devices speaking what they speak; a bus with none says nothing.
 */
export function protocolWords(net: Pick<Network, "kind" | "protocol" | "sitsOn">): string {
  return net.kind === "lan" && (net.sitsOn || !net.protocol) ? "plain Ethernet" : net.protocol;
}
/** A network's *Protocol* answered (v0.9 E636): *None* is an answer, a LAN's *None: plain Ethernet*. */
export const protocolAnswer = (net: Pick<Network, "kind" | "protocol">): string => net.protocol || (net.kind === "lan" ? "None: plain Ethernet" : "None");
/** Whether a network has a *Protocol* to set (v0.9 E636): the site's LAN hasn't, the site giving plain Ethernet. */
export const asksProtocol = (net: Pick<Network, "kind" | "sitsOn">): boolean => !(net.kind === "lan" && net.sitsOn);

/**
 * Add a network: "LAN 1", "Bus 1"… with its kind and protocol (a kind its protocol can't be is its protocol's, v0.9 E53).
 * A LAN with none given starts plain Ethernet, *None* (v0.9 E636: BACnet/IP before it); a bus Modbus RTU.
 */
export function addNetwork(project: Project, kind: "lan" | "bus" = "lan", protocol = ""): Network {
  const list = project.networks ?? [];
  const base = kind === "lan" ? "LAN" : "Bus";
  let i = 1;
  while (list.some((n) => n.name === `${base} ${i}`)) i++;
  const name = `${base} ${i}`;
  const proto = protocol || (kind === "lan" ? "" : "Modbus RTU");
  const n: Network = { id: newId("net"), name, protocol: proto, kind: kindsFor(proto).includes(kind) ? kind : kindsFor(proto)[0]! };
  project.networks = [...list, n];
  return n;
}

/** What changing a network said (v0.9 E321): a note where its kind took it off a port it can't be on. */
export function updateNetwork(project: Project, id: string, patch: Partial<Omit<Network, "id" | "port" | "returnInPanel" | "sitsOn">> & { port?: Network["port"] | null; returnInPanel?: boolean; sitsOn?: boolean }): string | undefined {
  let note: string | undefined;
  const n = project.networks?.find((x) => x.id === id);
  if (!n) throw new OpError("No such network");
  // Its kind is one its protocol can be (v0.9 E53): a protocol with one sets it. The kind is asked first since v0.9 E309:
  // changed to one its protocol doesn't run on, the protocol is cleared, to be picked again from those that do; a
  // protocol and a kind it can't be, given together, are refused before anything changes.
  if (patch.kind !== undefined && patch.protocol === undefined && !kindsFor(n.protocol).includes(patch.kind === "lan" ? "lan" : "bus")) patch = { ...patch, protocol: "" };
  const proto = patch.protocol !== undefined ? patch.protocol.trim() : n.protocol;
  const allowed = kindsFor(proto);
  if (patch.kind !== undefined && !allowed.includes(patch.kind === "lan" ? "lan" : "bus")) throw new OpError(`${proto} can't be a ${patch.kind === "lan" ? "LAN" : "bus"}`);
  if (patch.kind === undefined && patch.protocol !== undefined && !allowed.includes(n.kind)) patch = { ...patch, kind: allowed[0]! };
  if (patch.name !== undefined) {
    const v = patch.name.trim();
    if (!v) throw new OpError("A network needs a name");
    if (project.networks!.some((x) => x !== n && x.name === v)) throw new OpError(`There's already a network "${v}"`);
    n.name = v;
  }
  if (patch.protocol !== undefined) n.protocol = patch.protocol.trim();
  // The serial port it's on (v0.4.x T5): a group marked as a port.
  if (patch.port !== undefined) {
    if (!patch.port) delete n.port;
    else {
      const it = project.plant.find((p) => p.id === patch.port!.plant);
      // A LAN can be on a group of Ethernet ports, a switch's (v0.6 E48).
      const lan = (patch.kind ?? n.kind) === "lan";
      if (!it || !(portGroups(it).includes(patch.port.group) || (lan && ethernetGroups(it).includes(patch.port.group))))
        throw new OpError(lan ? "Pick a group of Ethernet ports, or of terminals marked as a serial port" : "Pick a group of terminals marked as a serial port");
      n.port = { plant: it.id, group: patch.port.group };
    }
  }
  if (patch.kind !== undefined) {
    n.kind = patch.kind === "lan" ? "lan" : "bus";
    // A kind it can't be on takes it off its port (v0.9 E321, ruled 22 Dec 2026), said so: a bus's serial port once it's
    // a LAN, which goes on Ethernet ports; a LAN's Ethernet ports once it's a bus, which goes on a serial port.
    if (n.port && patch.port === undefined) {
      const it = project.plant.find((p) => p.id === n.port!.plant);
      const fits = !!it && (n.kind === "lan" ? ethernetGroups(it).includes(n.port.group) : portGroups(it).includes(n.port.group));
      if (!fits) {
        note = `${n.name} taken off ${it ? plantLabel(it) : "its port"}'s ${n.port.group}: a ${n.kind === "lan" ? "LAN" : "bus"} can't be on it`;
        delete n.port;
      }
    }
    // Its sets' blocks follow (v0.8 E295): a LAN's has one Ethernet port and no return.
    syncSetBlocks(project);
  }
  // *The controller sits on this* (v0.8 E323): one network at most; ticking one unticks the rest. The site's LAN has no
  // protocol of its own (v0.9 E636): the site gives plain Ethernet, so ticked on a LAN its protocol goes.
  if (patch.sitsOn !== undefined) {
    for (const x of project.networks ?? []) delete x.sitsOn;
    if (patch.sitsOn) {
      n.sitsOn = true;
      if (n.kind === "lan") n.protocol = "";
    }
  }
  if (patch.beyond !== undefined) {
    // Unsaid, it's *by others* (E796); kept empty, nothing's printed.
    const v = patch.beyond.trim();
    if (/^by others$/i.test(v)) delete n.beyond;
    else n.beyond = v;
  }
  // *Its return leg ends in the panel* (v0.8 E299): the network's, a bus's; its blocks take RETURN terminals.
  if (patch.returnInPanel !== undefined) {
    if (patch.returnInPanel) n.returnInPanel = true;
    else delete n.returnInPanel;
    syncSetBlocks(project);
  }
  return note;
}

/** Remove a network: its devices stay, on no network. */
export function deleteNetwork(project: Project, id: string): void {
  // Its runs' blocks go with it (v0.8 E295), and their wires.
  for (const pg of project.pages) {
    const gone = new Set(pg.elements.filter((e) => e.symbol === "run" && String(e.params.run ?? "").startsWith(`${id}#`)).map((e) => e.id));
    if (!gone.size) continue;
    pg.elements = pg.elements.filter((e) => !gone.has(e.id));
    pg.segments = pg.segments.filter((sg) => !gone.has(sg.from[0]) && !gone.has(sg.to[0]));
  }
  project.networks = (project.networks ?? []).filter((n) => n.id !== id);
  if (!project.networks.length) delete project.networks;
  for (const p of project.plant) if (p.network === id) delete p.network;
}

/**
 * Move a device along its network (-1 earlier, +1 later): the row order,
 * so it swaps places with its neighbour on the network in the table too.
 */
export function moveOnNetwork(project: Project, plantId: string, by: -1 | 1): void {
  const it = getPlant(project, plantId);
  if (!it.network) throw new OpError("It isn't on a network");
  const n = project.networks?.find((x) => x.id === it.network);
  if (n && networkChain(project, n).drawn) throw new OpError(`${n.name}'s order comes from the drawing`);
  // Its switches move among its devices as any device (v0.9 E291).
  const list = onNetworkList(project, it.network);
  const i = list.indexOf(it);
  const other = list[i + by];
  if (!other) return;
  const a = project.plant.indexOf(it);
  const b = project.plant.indexOf(other);
  project.plant[a] = other;
  project.plant[b] = it;
}

/**
 * A network's devices, switches and sets put in a new order (v0.9 E321): the order of the rows of *Devices on it*, its
 * port's owner left out, as a row dragged by its handle leaves them. Its plant takes the rows it had in the plant list,
 * in the new order (as ↑ and ↓ swapped two), and each set sits after as many of its devices as come before it, a switch
 * not counted (v0.8 E299). Refused where the order is the drawing's.
 */
export function orderNetwork(project: Project, netId: string, seq: { kind: "d" | "s"; id: string }[]): void {
  const net = project.networks?.find((n) => n.id === netId);
  if (!net) throw new OpError("No such network");
  if (networkChain(project, net).drawn) throw new OpError(`${net.name}'s order comes from the drawing`);
  // Its port's owner heads the table and isn't dragged: on the network too, it keeps its row and isn't counted.
  const owner = net.port?.plant;
  const items = onNetworkList(project, netId).filter((x) => x.id !== owner);
  const ids = seq.filter((x) => x.kind === "d").map((x) => x.id);
  const sets = seq.filter((x) => x.kind === "s").map((x) => x.id);
  const same = (a: string[], b: string[]) => a.length === b.length && new Set(a).size === a.length && a.every((x) => b.includes(x));
  if (!same(ids, items.map((x) => x.id)) || !same(sets, (net.sets ?? []).map((s) => s.id))) throw new OpError(`That isn't ${net.name}'s devices and sets`);
  const slots = items.map((x) => project.plant.indexOf(x)).sort((a, b) => a - b);
  ids.forEach((id, k) => (project.plant[slots[k]!] = items.find((x) => x.id === id)!));
  if (net.sets?.length) {
    let k = 0;
    const at = new Map<string, number>();
    for (const x of seq) {
      if (x.kind === "s") at.set(x.id, k);
      else if (!isNetSwitch(project, getPlant(project, x.id))) k++;
    }
    net.sets = sets.map((id) => net.sets!.find((s) => s.id === id)!);
    for (const s of net.sets) s.at = at.get(s.id)!;
    // Brought together, or parted: blocks follow their groups; one left over goes.
    dropOrphanBlocks(project);
  }
}

/** Put devices on a network (or none, ""), as comms plant. */
export function putOnNetwork(project: Project, ids: string[], net: string): void {
  if (net && !project.networks?.some((n) => n.id === net)) throw new OpError("No such network");
  for (const id of ids) {
    const it = getPlant(project, id);
    if (it.module) continue;
    if (!net) {
      delete it.network;
      continue;
    }
    const n = project.networks!.find((x) => x.id === net)!;
    // A converter with an upstream interface sits on a network by it alone (v0.9 E663).
    const why = it.equipment ? upstreamRefusal(it, n) : "";
    if (why) throw new OpError(why);
    it.network = net;
    if (!it.connects) it.connects = "comms";
    ensureComms(it);
    if (!it.protocol && n.protocol) it.protocol = n.protocol;
  }
}

/** The kinds of port a network can be on (v0.8 E328): Ethernet or fibre for a LAN; for a bus, the port its protocol runs on. */
export function portKindsFor(net: Network): NetPortKind[] {
  if (net.kind === "lan") return ["ethernet", "fibre"];
  if (net.protocol === "M-Bus") return ["mbus"];
  // A lighting loop (v0.8 E330) leaves a DALI port.
  if (net.protocol === "DALI") return ["dali"];
  // A KNX twisted-pair line leaves a KNX port (v0.9 E662's *KNX TP*).
  if (net.protocol === "KNX") return ["knx"];
  return ["rs485", "rs232"];
}

/**
 * Whether a plant can go on a network (v0.8 E328), for *Put a device on it*. Never a module, or one on it already. Network equipment with a free port of the network's kind (one no network leaves from, and not the one it's on
 * another network by). Plant whose device says what it speaks, where it speaks the network's protocol (on Ethernet for a
 * LAN, serial for a bus). With no device, or a device that says nothing of comms, plant that connects by comms, where
 * what it has says it can: its own protocol, where set, the network's; its own ports, where it has any, the network's
 * kind (an Ethernet or fibre port for a LAN, a serial port for a bus). Hardwired plant never.
 */
function canGoOn(project: Project, item: PlantItem, net: Network, commsOf: (item: PlantItem) => DeviceComms | undefined): boolean {
  if (item.module || item.network === net.id) return false;
  if (item.equipment) {
    const kinds = portKindsFor(net);
    // A patch point is plugged in on a LAN as anything else is (E764), a cable in and one on; never on a bus.
    if (item.equipment === "patch") return net.kind === "lan" && (item.ports ?? []).some((p) => kinds.includes(p.kind));
    const leaving = new Set((project.networks ?? []).filter((n) => n.port?.plant === item.id).map((n) => n.port!.group));
    // With an upstream interface (v0.9 E663) it sits on a network by that one alone, its others for networks off it.
    const up = upstreamOf(item);
    if (up) return kinds.includes(up.kind) && !(leaving.has(portGroupOf(up)) && upstreamTakes(item, portGroupOf(up)));
    let free = (item.ports ?? []).filter((p) => kinds.includes(p.kind) && !leaving.has(p.name)).length;
    // On another network of the same kind: one of those ports is that one's.
    const on = item.network ? project.networks?.find((n) => n.id === item.network) : undefined;
    if (on && portKindsFor(on).some((k) => kinds.includes(k))) free--;
    return free > 0;
  }
  const comms = commsOf(item);
  if (comms && (comms.ethernet?.length || comms.serial?.length)) {
    const says = net.kind === "lan" ? comms.ethernet : comms.serial;
    return !!says?.length && (!net.protocol || says.includes(net.protocol));
  }
  if (item.connects !== "comms" && item.connects !== "both") return false;
  if (item.protocol && net.protocol && item.protocol !== net.protocol) return false;
  const eth = ethernetGroups(item).length > 0;
  const serial = portGroups(item).length > 0;
  if (eth || serial) return net.kind === "lan" ? eth : serial;
  return true;
}

/** What *Put a device on it* offers (v0.8 E328), in plant order: only what can go on the network. */
export function offeredFor(project: Project, net: Network): PlantItem[] {
  const commsOf = (it: PlantItem) => project.devices?.find((d) => d.id === it.device)?.comms;
  return project.plant.filter((p) => canGoOn(project, p, net, commsOf));
}

// ---------------------------------------------------------------------------
// The drawing

/** A network's port, as printed at the controller end (v0.4.x T5): its group, and whose it is when that isn't the controller's host. */
export function portName(project: Project, net: Network): string {
  if (!net.port) return "";
  const it = project.plant.find((p) => p.id === net.port!.plant);
  if (!it) return "";
  const c = project.controllers?.[0];
  const host = c ? controllerTag(project, c) : "";
  const tag = plantLabel(it);
  return tag === host ? net.port.group : `${tag} ${net.port.group}`;
}

/**
 * What the network side calls a box or a device (v0.9 E672): its name, as network work starts before tags do; the
 * controller by its own name, else *Controller*; a tag standing in only where there's no description.
 */
export function netName(project: Project, it: PlantItem): string {
  if (it.module) {
    const c = (project.controllers ?? []).find((x) => x.slots.some((sl) => sl.module === it.id));
    return c?.description?.trim() || "Controller";
  }
  return it.description?.trim() || plantLabel(it);
}
/** Its tag once it's given (v0.9 E672): tags come when it's drafted, and may never; none, "". */
export const givenTag = (it: PlantItem): string => {
  const t = it.module ? "" : plantLabel(it);
  return t && !t.endsWith("?") ? t : "";
};
/** Its name, its tag after it once given (v0.9 E672): *Gateway, BACnet/IP · GW-01*. */
export function netNamed(project: Project, it: PlantItem): string {
  const name = netName(project, it);
  const tag = givenTag(it);
  return tag && tag !== name ? `${name} · ${tag}` : name;
}

/** Whether the drawing has picked a network's port (v0.9 E675): its port wired. */
export const portDrawn = (project: Project, net: Network): boolean => !!net.port && networkChain(project, net).drawn;

/** An interface's kind in words (v0.9 E675): *Ethernet*, *RS-485*, *M-Bus*. */
const KIND_WORDS: Record<string, string> = { ethernet: "Ethernet", fibre: "Fibre", rs485: "RS-485", rs232: "RS-232", mbus: "M-Bus", pulse: "Pulse", dali: "DALI", knx: "KNX TP" };

/**
 * The port a network leaves from, as the network side shows it (v0.9 E675): the drawing picks which, so till its port
 * is wired it's its kind (*Ethernet*, *RS-485*), the box's ports counted, not mapped; wired, the port drawn.
 */
export function portShown(project: Project, net: Network): string {
  if (!net.port) return "";
  if (portDrawn(project, net)) return net.port.group;
  const it = project.plant.find((x) => x.id === net.port!.plant);
  const k = it?.equipment ? (it.ports ?? []).find((x) => x.name === net.port!.group)?.kind : undefined;
  if (k) return KIND_WORDS[k] ?? k;
  if (it && ethernetGroups(it).includes(net.port.group)) return "Ethernet";
  return /232/.test(net.port.group) ? "RS-232" : /485/.test(net.port.group) ? "RS-485" : net.port.group.replace(/\s*\d+$/, "");
}

/** A box's groups a network of a kind can leave (v0.9 E675, as on the board): a LAN its Ethernet ports, a bus its serial ports. */
const groupsFor = (it: PlantItem, kind: "lan" | "bus"): string[] => (kind === "lan" ? ethernetGroups(it) : portGroups(it));

/** A box's port of a network's kind that no other network leaves from yet (v0.9 E675: one taken by count, the drawing picking which). */
export function freePortOn(project: Project, it: PlantItem, kind: "lan" | "bus", except = ""): string | undefined {
  const used = new Set((project.networks ?? []).filter((n) => n.id !== except && n.port?.plant === it.id).map((n) => n.port!.group));
  // Never its upstream interface (v0.9 E663), the one it sits on a network by: a group it takes whole.
  return groupsFor(it, kind).find((g) => !used.has(g) && (it.module || !upstreamTakes(it, g)));
}

/**
 * The boxes a network can leave from (v0.9 E675, as on the board): the controller (its modules, as one) and network
 * equipment with an interface of its kind, each with how many of them are free (*Plant room controller · 2 of 3 Ethernet
 * free*). Which port is the drawing's.
 */
export function leavesFromOptions(project: Project, net: Network): { value: string; label: string; group: string }[] {
  const word = net.kind === "lan" ? "Ethernet" : "serial";
  const free = (boxes: PlantItem[]) => {
    const all = boxes.flatMap((b) => groupsFor(b, net.kind).map((g) => `${b.id}|${g}`));
    const used = new Set((project.networks ?? []).filter((n) => n.id !== net.id && n.port).map((n) => `${n.port!.plant}|${n.port!.group}`));
    // A converter's upstream interface (v0.9 E663) is its link up: a group it takes whole is never free.
    for (const b of boxes) for (const g of b.module ? [] : groupsFor(b, net.kind)) if (upstreamTakes(b, g)) used.add(`${b.id}|${g}`);
    return { have: all.length, left: all.filter((x) => !used.has(x)).length };
  };
  const out: { value: string; label: string; group: string }[] = [];
  const mods = project.plant.filter((p) => p.module && groupsFor(p, net.kind).length);
  if (mods.length) {
    const c = project.controllers?.[0];
    const f = free(mods);
    out.push({ value: "ctrl", label: `${c?.description?.trim() || "Controller"} · ${f.left} of ${f.have} ${word} free`, group: "Controller" });
  }
  for (const it of project.plant.filter((p) => !p.module && p.equipment && groupsFor(p, net.kind).length)) {
    const f = free([it]);
    out.push({ value: it.id, label: `${it.description?.trim() || plantLabel(it)} · ${f.left} of ${f.have} ${word} free`, group: "Network equipment" });
  }
  return out;
}

/** What `leavesFromOptions` has picked for a network: the controller's, a box's, or none. */
export const leavesFromValue = (project: Project, net: Network): string => {
  if (!net.port) return "";
  return project.plant.find((p) => p.id === net.port!.plant)?.module ? "ctrl" : net.port.plant;
};

/** The boxes a network could leave from (v0.9 E675), the controller first as one: its interfaces of the network's kind, and those free. */
export function hostsFor(project: Project, net: Network): { id: string; name: string; free: number; of: number; controller: boolean }[] {
  const out: ReturnType<typeof hostsFor> = [];
  const seen = new Set<string>();
  for (const it of project.plant) {
    const gs = net.kind === "lan" ? ethernetGroups(it) : portGroups(it);
    if (!gs.length || !(it.module || it.equipment)) continue;
    const key = it.module ? "ctrl" : it.id;
    if (seen.has(key)) continue;
    seen.add(key);
    const used = (project.networks ?? []).filter((n) => n.id !== net.id && n.port?.plant === it.id).length;
    out.push({ id: it.id, name: netName(project, it), free: Math.max(0, gs.length - used), of: gs.length, controller: !!it.module });
  }
  return out.sort((a, b) => Number(b.controller) - Number(a.controller));
}
/**
 * A network set to leave a box (v0.9 E675): the controller's (`ctrl`) or a piece of equipment's; "" none. The port it
 * has is kept where it's that box's; else a free one of its kind is taken, the drawing picking which once it's wired.
 * Refused where the box has none free.
 */
export function setLeavesFrom(project: Project, netId: string, box: string): void {
  const net = project.networks?.find((n) => n.id === netId);
  if (!net) throw new OpError("No such network");
  if (portDrawn(project, net)) throw new OpError(`${net.name}'s port is the drawing's: it's moved on the drawing`);
  if (!box) return void updateNetwork(project, netId, { port: null });
  const boxes = box === "ctrl" ? project.plant.filter((p) => p.module) : project.plant.filter((p) => p.id === box);
  if (!boxes.length) throw new OpError("That's gone");
  if (net.port && boxes.some((b) => b.id === net.port!.plant)) return;
  for (const b of boxes) {
    const g = freePortOn(project, b, net.kind, net.id);
    if (g) return void updateNetwork(project, netId, { port: { plant: b.id, group: g } });
  }
  const name = box === "ctrl" ? project.controllers?.[0]?.description?.trim() || "The controller" : boxes[0]!.description?.trim() || plantLabel(boxes[0]!);
  throw new OpError(`${name} has no ${net.kind === "lan" ? "Ethernet" : "serial"} interface free`);
}

/**
 * A network's interface named as whose it is (v0.9 E643): the controller's as the controller's (*Building controller
 * A15-21 · Ethernet*), a box's by its description, its tag after it once given (names first, v0.9 E672), else by its
 * tag; then its port as `portShown` says it (v0.9 E675: its kind till it's wired, *ETH 2* once it is).
 */
export function interfaceName(project: Project, net: Network): string {
  if (!net.port) return "";
  const it = project.plant.find((p) => p.id === net.port!.plant);
  if (!it) return "";
  const tag = plantLabel(it);
  const given = (t: string) => !!t && !t.endsWith("?");
  // Its port by its kind till the drawing wires it (v0.9 E675): the drawing picks which.
  const shown = portShown(project, net);
  const c = it.module ? (project.controllers ?? []).find((x) => x.slots.some((sl) => sl.module === it.id)) : undefined;
  if (c) {
    const ct = controllerTag(project, c);
    const name = `${c.description?.trim() || "Controller"}${given(ct) ? ` ${ct}` : ""}`;
    return tag === ct || !given(tag) ? `${name} · ${shown}` : `${name} · ${tag} ${shown}`;
  }
  return it.description?.trim() ? `${it.description.trim()}${given(tag) ? ` ${tag}` : ""} · ${shown}` : `${tag} · ${shown}`;
}

export function networkData(project: Project): NetworkData {
  const portOf = (n: Network) => {
    const p = portName(project, n);
    return p ? { port: p } : {};
  };
  const c = project.controllers?.[0];
  const nets = project.networks ?? [];
  const order = new Map(nets.map((n) => [n.id, networkOrder(project, n)]));
  const chained = new Set([...order.values()].filter((o) => o.drawn).flatMap((o) => [...o.devices, ...o.switches.map((s) => s.item)].map((d) => d.id)));
  // No address under a device's tag, nor settings in a heading (v0.9 E678, R58: v0.7 E22's, turned round).
  const run = (net: Network): NetworkRun => {
    const o = order.get(net.id)!;
    const devices = o.devices;
    // Its switches (v0.8 E293), each joined to the controller or the switch it hangs from.
    const sw = o.switches.map((s) => s.item.id);
    const switches = o.switches.map((s) => ({ tag: tagOf(s.item), id: s.item.id, description: s.item.description, via: sw.indexOf(s.via) }));
    const via = devices.map((d) => sw.indexOf(o.via.get(d.id) ?? ""));
    // Its sets (v0.8 E295, E299), a group of them where the wiring reaches its block; not wired, where they sit
    // among its plant (drawn: after it). A box for each set.
    const runs = setGroupPlaces(project, net, o).map(({ group: g, at, via: v }) => {
      return {
        at,
        via: v ? sw.indexOf(v) : -1,
        count: g.sets.reduce((a, x) => a + x.count, 0),
        sets: g.sets.map((x) => ({ tags: setTags(x), what: `${x.count} × ${setWhat(x)}` })),
      };
    });
    const descriptions = devices.map((d) => d.description);
    const back = net.kind === "bus" ? backInPanel(project, net) : "";
    // Leaving a gateway's or level converter's port (v0.8 E324): drawn from its box, where it's drawn.
    const src = net.port ? project.plant.find((p) => p.id === net.port!.plant) : undefined;
    // By the item (v0.9 E290): its id, never its tag, so two not yet drawn (both *U?*) aren't one.
    return {
      net,
      ...(src?.equipment ? { from: src.id } : {}),
      devices: devices.map(tagOf),
      ids: devices.map((d) => d.id),
      ...(descriptions.some(Boolean) ? { descriptions } : {}),
      ...(runs.length ? { runs } : {}),
      ...(back ? { back } : {}),
      ...portOf(net),
      ...(switches.length ? { switches, via } : {}),
    };
  };
  // The network the controller sits on (v0.8 E323): above it, not a column under it.
  const on = nets.find((n) => n.sitsOn);
  const above = on
    ? (() => {
        const r = run(on);
        const others = r.devices.map((tag, i) => ({ tag, ...(r.ids?.[i] ? { id: r.ids[i]! } : {}), ...(r.descriptions?.[i] ? { description: r.descriptions[i]! } : {}) }));
        return {
          net: on.id,
          // The site's LAN, plain Ethernet (v0.9 E636).
          heading: [on.name, protocolWords(on)].filter(Boolean).join(" · "),
          ...(on.port ? { port: on.port.group } : {}),
          others,
        };
      })()
    : undefined;
  return {
    ...(c ? { controller: { tag: controllerTag(project, c), description: c.description } } : {}),
    ...(above ? { above } : {}),
    lans: nets.filter((n) => n.kind === "lan" && !n.sitsOn).map(run),
    buses: nets.filter((n) => n.kind === "bus" && !n.sitsOn).map(run),
    // Network equipment (v0.8 E324) isn't loose: a switch is drawn where its wires are, a patch point never.
    loose: project.plant.filter((p) => !p.module && !p.equipment && (p.connects === "comms" || p.connects === "both") && !p.network && !chained.has(p.id)).map(tagOf),
  };
}


/**
 * Place as sheet (design-v0.4 §7): a spare sheet at the end of the set (one
 * that holds annotations only) titled Network, with a network diagram on
 * it, redrawn from the data as the networks change. Returns the sheet.
 */
/**
 * The network diagram by itself (v0.8 E294), for its own PDF: a copy of the project with the diagram's sheet added, the
 * one to print, with the set's title block, titled *Network diagram*, *1 of 1*. Nothing is added to the project.
 */
export function networkSheetOnly(project: Project): { project: Project; pages: string[] } {
  // The set's sheets stay in the copy, as the diagram traces the wiring on them; only the diagram's are printed, a
  // page a part (v0.8 E325).
  // A plain copy (an editor's project is a proxy, which structuredClone can't take).
  const copy = JSON.parse(JSON.stringify(project)) as Project;
  const pages = placeNetworkSheets(copy);
  for (const page of pages) page.alone = true;
  return { project: copy, pages: pages.map((p) => p.id) };
}

/** How many sheets the diagram takes (v0.8 E325), at a sheet's width and height. */
// The Draft's sheets since v0.9 E666: the network sheet prints it, a part a sheet.
export const networkParts = (project: Project): number => draftDiagram(project, 146, { height: NET_SHEET_H }).parts;

/** A sheet the network diagram takes (E800): its part of how many, the networks on it, and the sheets that part's on already. */
export interface NetSheetPart {
  part: number;
  of: number;
  title: string;
  nets: string[];
  on: number[];
}
/** The sheets the network diagram takes, a part each (E800), for *Place sheets* to show before they're made. */
export function netSheetParts(project: Project): NetSheetPart[] {
  const of = networkParts(project);
  const names = new Map((project.networks ?? []).map((n) => [n.id, n.name]));
  return Array.from({ length: of }, (_, i) => {
    const part = i + 1;
    const nets = [...new Set(draftDiagram(project, 146, { height: NET_SHEET_H, part }).prims.flatMap((p) => ("net" in p && p.net ? [p.net] : [])))].flatMap((id) => names.get(id) ?? []);
    const on = project.pages.filter((p) => !p.surface && p.elements.some((e) => e.symbol === "netmap" && (Number(e.params.part) || 1) === part)).map((p) => p.number);
    return { part, of, title: of > 1 ? `Network diagram ${part} of ${of}` : "Network diagram", nets, on };
  });
}
/** Where they'd go by themselves: after the last sheet with the diagram on it, else at the set's end. */
export function usualNetSheet(project: Project): number {
  const sheets = project.pages.filter((p) => !p.surface);
  return (sheets.reduce((at, p, i) => (p.elements.some((e) => e.symbol === "netmap") ? i + 1 : at), 0) || sheets.length) + 1;
}

/** *Place as sheet* (v0.8 E325): as many sheets as the diagram takes, each drawing its part. The first is returned. */
export function placeNetworkSheet(project: Project): Page {
  return placeNetworkSheets(project)[0]!;
}

/** The sheets made: every part at the set's end, or the parts asked for, with their titles, from sheet `at` on (E800). */
export function placeNetworkSheets(project: Project, rows: readonly Pick<NetSheetPart, "part" | "title">[] = netSheetParts(project), at?: number): Page[] {
  const out: Page[] = [];
  for (const { part, title } of rows) {
    const page = addLayoutSheet(project, title);
    if (at !== undefined) movePage(project, page.id, at - 1 + out.length);
    addElement(project, page.id, "netmap", [2, 3], { params: { width: 146, ...(part > 1 ? { part } : {}) } });
    out.push(page);
  }
  return out;
}

export { networkDiagram } from "./networkdraw";
import { NET_SHEET_H } from "./networkdraw";
import { draftDiagram } from "./netdraft";

/**
 * Where a bus comes back into the panel (v0.8 E294): its runs' RETURN wired (v0.8 E295), the terminals those wires land
 * on, by strip and number (*X20 : 20-44 20-45 20-47*). Nothing where no return is drawn.
 */
export function backInPanel(project: Project, net: Network): string {
  if (!net.returnInPanel || !net.sets?.length) return "";
  const ids = new Set(setGroups(project, net).map((g) => g.id));
  const byStrip = new Map<string, string[]>();
  for (const pg of project.pages) {
    const byId = new Map(pg.elements.map((e) => [e.id, e]));
    for (const sg of pg.segments) {
      const ends = [sg.from, sg.to];
      const blk = ends.find((r) => byId.get(r[0])?.symbol === "run" && ids.has(String(byId.get(r[0])!.params.run)) && r[1].startsWith("R"));
      if (!blk) continue;
      const other = ends.find((r) => r !== blk)!;
      const t = byId.get(other[0]);
      if (t?.symbol !== "terminal") continue;
      const strip = String(t.params.strip ?? "X1");
      const num = elementTexts(t, project).tag;
      byStrip.set(strip, [...(byStrip.get(strip) ?? []), num].filter((x, i, a) => a.indexOf(x) === i));
    }
  }
  return [...byStrip].map(([s, ns]) => `${s} : ${ns.join(" ")}`).join(", ");
}
