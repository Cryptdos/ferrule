/**
 * The network grid's tables beside its *Devices* (v0.9 E655, ruled 28 Dec 2026, 23:58, as on the network board; R59):
 * **Networks**, a row a network, and **Switches** and **Converters**, a row a piece of network equipment, on a network or
 * not. No table for patch points: a connector, not the network's data. No address, setting, *By others*, *Used
 * elsewhere* or *Beyond it* (v0.9 E678, R58). The cells' values, choices, edits and right-click items are here, each edit
 * through the ops the concept and *Properties* use; the grid that draws them is the one grid (`DataGrid`). The *Devices*
 * table is `netgrid.ts`'s.
 */
import type { Network, PlantItem, Project } from "./model";
import { plantLabel } from "./model";
import { addNetwork, deleteNetwork, netName, netOf, portShown, protocolsFor, setLeavesFrom, updateNetwork, wiredOn } from "./network";
import { NET_PORT_KINDS, addEquipment, deviceFits, kindShown, linkInterfaces, portsText, setUpFrom, takesDevicePorts } from "./equipment";
import { OpError, deletePlant, ethernetGroups, portGroups, setDevices, updatePlant } from "./ops";
import { suitsKind } from "./devices";
import { dropOn, dropRefusal, kindCounts, lanTree, linkUpKind, onlyOnCanvas, settlePorts, takeOff, type PlugNode } from "./nettopo";
import { plugChoices } from "./netgrid";

export interface TCol {
  key: string;
  label: string;
  w: number;
}
export interface TCell {
  text: string;
  strong?: boolean;
  grey?: boolean;
  tick?: boolean;
  wrong?: { says: string };
  title?: string;
}
export interface TMenu {
  label: string;
  run: (p: Project) => void;
  title?: string;
}

const yes = (v: string) => /^(yes|1|true|ticked|on)$/i.test(v.trim());
/** A LAN's *None* (v0.9 E636): plain Ethernet. */
const NONE_LAN = "None: plain Ethernet";
const netById = (project: Project, id: string) => (project.networks ?? []).find((n) => n.id === id);

// ---------------------------------------------------------------------------
// Networks: a row a network.

export function networkCols(project: Project): TCol[] {
  const nets = project.networks ?? [];
  return [
    { key: "name", label: "Name", w: 150 },
    { key: "kind", label: "Kind", w: 70 },
    { key: "protocol", label: "Protocol", w: 150 },
    { key: "from", label: "Leaves from", w: 240 },
    // The site's uplinks (v0.9 E635) where there's a site's LAN; a bus's return leg where there's a bus.
    ...(nets.some((n) => n.sitsOn) ? [{ key: "uplinks", label: "Uplinks", w: 80 }] : []),
    ...(nets.some((n) => n.kind === "bus") ? [{ key: "ret", label: "Return in the panel", w: 130 }] : []),
  ];
}
export function networkCell(project: Project, net: Network, c: string): TCell {
  switch (c) {
    case "name":
      return { text: net.name, strong: true };
    case "kind":
      return { text: net.kind === "lan" ? "LAN" : "Bus" };
    case "protocol":
      // The site's LAN has none (v0.9 E636): the site gives Ethernet.
      if (net.kind === "lan") return net.sitsOn ? { text: "plain Ethernet", grey: true } : { text: net.protocol || NONE_LAN };
      return { text: net.protocol || "None" };
    case "from": {
      if (net.sitsOn) return { text: "the site's", grey: true };
      const box = net.port ? project.plant.find((x) => x.id === net.port!.plant) : undefined;
      // A box and its interface's kind (v0.9 E675): which port is the drawing's.
      return box ? { text: `${netName(project, box)} · ${portShown(project, net)}` } : { text: "" };
    }
    case "uplinks":
      return net.sitsOn ? { text: String(Math.max(1, net.uplinks ?? 1)) } : { text: "–", grey: true };
    case "ret":
      return net.kind === "bus" ? { text: net.returnInPanel ? "Yes" : "No", tick: !!net.returnInPanel } : { text: "–", grey: true };
  }
  return { text: "" };
}
export function networkEditable(_project: Project, net: Network, c: string): boolean {
  if (c === "kind" || c === "protocol" || c === "from") return !net.sitsOn;
  if (c === "uplinks") return !!net.sitsOn;
  if (c === "ret") return net.kind === "bus";
  return c === "name";
}
/** The boxes a network can leave from (v0.9 E675): the controller, as one, and equipment with an interface of its kind. */
function leaveBoxes(project: Project, net: Network): { id: string; name: string }[] {
  const out: { id: string; name: string }[] = [];
  let ctrl = false;
  for (const it of project.plant) {
    const gs = net.kind === "lan" ? ethernetGroups(it) : portGroups(it);
    if (!gs.length || !(it.module || it.equipment)) continue;
    if (it.module) {
      if (ctrl) continue;
      ctrl = true;
      out.push({ id: "ctrl", name: netName(project, it) });
    } else out.push({ id: it.id, name: netName(project, it) });
  }
  return out;
}
export function networkChoices(project: Project, net: Network, c: string): string[] | undefined {
  if (c === "kind") return ["LAN", "Bus"];
  if (c === "protocol") return net.kind === "lan" ? [NONE_LAN, ...protocolsFor("lan")] : ["None", ...protocolsFor("bus")];
  if (c === "from") return ["", ...leaveBoxes(project, net).map((b) => b.name)];
  return undefined;
}
/** A network's cell set, through the ops its properties use; what happened, in words, where something moved with it. */
export function setNetworkCell(project: Project, id: string, c: string, value: string): string | void {
  const net = netById(project, id);
  if (!net) throw new OpError("That network is gone");
  const v = value.trim();
  if (c === "name") {
    if (!v) throw new OpError("A network needs a name");
    return updateNetwork(project, id, { name: v });
  }
  if (c === "kind") return updateNetwork(project, id, { kind: /^bus$/i.test(v) ? "bus" : "lan" });
  if (c === "protocol") return updateNetwork(project, id, { protocol: v === NONE_LAN || v === "None" ? "" : v });
  if (c === "from") {
    if (!v) return setLeavesFrom(project, id, "");
    // Read by what the cell shows, the box's name, or its name and its port (a row copied out comes back as it went).
    const name = v.replace(/ · [^·]*$/, "");
    const box = leaveBoxes(project, net).find((b) => b.name === v || b.name === name);
    if (!box) throw new OpError(`${v} has no ${net.kind === "lan" ? "Ethernet" : "serial"} interface for ${net.name}`);
    return setLeavesFrom(project, id, box.id);
  }
  if (c === "uplinks") {
    const n = Math.max(1, Math.floor(Number(v)) || 1);
    if (n > 1) net.uplinks = n;
    else delete net.uplinks;
    return;
  }
  if (c === "ret") return void updateNetwork(project, id, { returnInPanel: yes(v) });
}
/** A network's right-click: delete it, its devices staying on no network. */
export function networkMenu(net: Network): TMenu[] {
  return [{ label: `Delete ${net.name}`, title: "Its devices stay, on no network", run: (p) => deleteNetwork(p, net.id) }];
}

// ---------------------------------------------------------------------------
// Switches and converters: a row a piece of equipment, on a network or not.

export type EquipTable = "switch" | "converter";
export function equipRows(project: Project, kind: EquipTable): PlantItem[] {
  return project.plant.filter((x) => !!x.equipment && kindShown(x.equipment) === kind);
}
export function equipCols(kind: EquipTable): TCol[] {
  return [
    { key: "name", label: "Name", w: 230 },
    { key: "tag", label: "Tag", w: 100 },
    { key: "device", label: "Device", w: 230 },
    { key: "network", label: "Network", w: 130 },
    { key: "plug", label: "Plugged into", w: 190 },
    ...(kind === "converter" ? [{ key: "up", label: "Links up by", w: 140 }] : []),
    { key: "ifs", label: "Interfaces", w: 180 },
    { key: kind === "switch" ? "use" : "off", label: kind === "switch" ? "Ports used" : "Networks off it", w: 180 },
  ];
}
/** Its place in its LAN's plug tree, where it has one. */
function nodeIn(project: Project, net: Network, id: string): PlugNode | undefined {
  const find = (ks: PlugNode[]): PlugNode | undefined => {
    for (const k of ks) {
      if (k.kind !== "set" && k.item.id === id) return k;
      if (k.kind === "box") {
        const f = find(k.kids);
        if (f) return f;
      }
    }
    return undefined;
  };
  return find(lanTree(project, net).top);
}
const kindWord = (k: string) => NET_PORT_KINDS.find((x) => x.value === k)?.label ?? k;
export function equipCell(project: Project, it: PlantItem, c: string): TCell {
  const netId = netOf(it, wiredOn(project));
  const net = netId ? netById(project, netId) : undefined;
  switch (c) {
    case "name":
      return { text: it.description ?? "", strong: true, ...(it.description?.trim() ? {} : { wrong: { says: "It needs a name: the network side names it by it" } }) };
    case "tag": {
      const t = plantLabel(it);
      return { text: t.endsWith("?") ? "" : t };
    }
    case "device":
      return { text: it.device ? ((project.devices ?? []).find((d) => d.id === it.device)?.name ?? "") : "", ...(it.device ? {} : { title: "None yet" }) };
    case "network":
      return net ? { text: net.name } : { text: "", title: "On no network: in To add" };
    case "plug": {
      if (!net) return { text: "" };
      if (net.kind !== "lan") return { text: "on the bus", grey: true };
      const box = it.pluggedInto ? project.plant.find((x) => x.id === it.pluggedInto) : undefined;
      return { text: box ? netName(project, box) : net.sitsOn ? "straight into the site" : "straight in" };
    }
    case "up": {
      const links = linkInterfaces(it);
      if (links.length < 2) return { text: "–", grey: true };
      const fixed = links.find((x) => x.upstream);
      if (fixed) return { text: `${fixed.name} · its device's`, grey: true };
      if (it.upFrom) {
        const q = links.find((x) => x.name === it.upFrom);
        return { text: q ? `${q.name} · ${kindWord(q.kind)}` : it.upFrom };
      }
      const k = linkUpKind(project, it);
      return { text: `Worked out${k ? `: ${kindWord(k)}` : ""}`, grey: true };
    }
    case "ifs":
      return { text: `${portsText(it)}${takesDevicePorts(project, it) ? " · its device's" : ""}` };
    case "use": {
      if (!net || net.kind !== "lan") return { text: "" };
      const ks = kindCounts(project, it, nodeIn(project, net, it.id));
      const short = ks.filter((k) => k.used > k.total);
      const text = ks.map((k) => `${k.used} of ${k.total} ${k.label}`).join(" · ");
      return { text, ...(short.length ? { wrong: { says: short.map((k) => `${k.used - k.total} ${k.label} short`).join(", ") } } : {}) };
    }
    case "off":
      return { text: (project.networks ?? []).filter((n) => !n.sitsOn && n.port?.plant === it.id).map((n) => n.name).join(", ") };
  }
  return { text: "" };
}
export function equipEditable(project: Project, it: PlantItem, c: string): boolean {
  const wired = wiredOn(project).has(it.id);
  const net = netOf(it, wiredOn(project));
  if (c === "name" || c === "tag" || c === "device") return true;
  // The drawing governs once it's wired (v0.9 E376): its network and what it's plugged into are the drawing's.
  if (c === "network") return !wired;
  if (c === "plug") return !wired && !!net && netById(project, net)?.kind === "lan";
  if (c === "up") {
    const links = linkInterfaces(it);
    return links.length >= 2 && !links.some((x) => x.upstream);
  }
  return false;
}
export function equipChoices(project: Project, it: PlantItem, c: string): string[] | undefined {
  if (c === "device") return ["", ...(project.devices ?? []).filter((d) => suitsKind(d, "netEquipment") && (d.id === it.device || deviceFits(d, it.equipment))).map((d) => d.name)];
  if (c === "network") return ["", ...(project.networks ?? []).filter((n) => !dropRefusal(project, { kind: "item", id: it.id }, { kind: "net", id: n.id })).map((n) => n.name)];
  if (c === "plug") {
    const id = netOf(it, wiredOn(project));
    const net = id ? netById(project, id) : undefined;
    return net ? plugChoices(project, net, it.id).map((x) => x.label) : undefined;
  }
  if (c === "up") return ["Worked out", ...linkInterfaces(it).map((x) => x.name)];
  return undefined;
}
export function setEquipCell(project: Project, id: string, c: string, value: string): string | void {
  const it = project.plant.find((x) => x.id === id);
  if (!it) throw new OpError("That equipment is gone");
  const v = value.trim();
  if (c === "name") {
    // Never left empty (v0.9 E290): the network side names it by it.
    if (!v) throw new OpError("It needs a name: the network side names it by it");
    return updatePlant(project, id, { description: v });
  }
  if (c === "tag") return updatePlant(project, id, { tag: v });
  if (c === "device") {
    const d = v ? (project.devices ?? []).find((x) => x.name === v) : undefined;
    if (v && !d) throw new OpError(`No device ${v}`);
    // Given a device, it takes the device's interfaces (v0.9 E669), as on its card and in its properties.
    setDevices(project, [`plant:${id}`], d?.id ?? null);
    return settlePorts(project, id, true) || undefined;
  }
  if (c === "network") {
    if (!v) return void takeOff(project, id);
    const net = (project.networks ?? []).find((n) => n.name === v);
    if (!net) throw new OpError(`No network ${v}`);
    const why = dropRefusal(project, { kind: "item", id }, { kind: "net", id: net.id });
    if (why) throw new OpError(why);
    return void dropOn(project, { kind: "item", id }, { kind: "net", id: net.id });
  }
  if (c === "plug") {
    const netId = netOf(it, wiredOn(project));
    const net = netId ? netById(project, netId) : undefined;
    if (!net) throw new OpError("It's on no network to be plugged into");
    const box = plugChoices(project, net, id).find((x) => x.label === v || x.name === v);
    if (!box) throw new OpError(`${v} isn't on ${net.name} to plug into`);
    if (box.id) it.pluggedInto = box.id;
    else delete it.pluggedInto;
    return;
  }
  if (c === "up") return setUpFrom(project, id, !v || /^worked out/i.test(v) ? "" : v);
}
/** A piece of equipment's right-click: off its network, or deleted; never what the drawing wires, draws or places. */
export function equipMenu(project: Project, it: PlantItem): TMenu[] {
  const wired = wiredOn(project).has(it.id);
  const netId = netOf(it, wiredOn(project));
  const net = netId ? netById(project, netId) : undefined;
  const name = it.description || plantLabel(it);
  return [
    ...(net && !wired ? [{ label: `Take it off ${net.name}`, title: "Back to To add; what's plugged into it moves up to what it was plugged into", run: (p: Project) => takeOff(p, it.id) }] : []),
    ...(!wired && onlyOnCanvas(project, it.id) ? [{ label: `Delete ${name}`, title: "It's on no sheet and in no panel", run: (p: Project) => deletePlant(p, it.id) }] : []),
  ];
}
/** Why it has no right-click items, where it has none: the drawing governs. */
export function equipMenuWhy(project: Project, it: PlantItem): string {
  return wiredOn(project).has(it.id) ? "It's wired on the drawing: moved or deleted there" : "It's drawn on a sheet or placed in a panel: deleted there";
}

// ---------------------------------------------------------------------------
// Rows pasted back: a table out to a spreadsheet and in again, one for one (R59).

/** A new one by its name: a LAN to start (its kind set after, from its row), or a switch or a converter. */
function makeNamed(project: Project, table: "networks" | EquipTable, name: string): string {
  if (table === "networks") {
    const n = addNetwork(project, "lan", "");
    updateNetwork(project, n.id, { name });
    return n.id;
  }
  const it = addEquipment(project, table);
  updatePlant(project, it.id, { description: name });
  return it.id;
}
/** Its own by its name: a network's, or a piece of the table's equipment's. */
function findNamed(project: Project, table: "networks" | EquipTable, name: string): string | undefined {
  return table === "networks" ? (project.networks ?? []).find((n) => n.name === name)?.id : equipRows(project, table).find((x) => x.description === name)?.id;
}
/**
 * Rows pasted into a table (v0.9 E655, R59): each found by its name and set from its row, made where there's none; a
 * row of the table's heads skipped; a cell that says what's there already left as it is, so a table copied out and
 * pasted back changes only what was changed; a cell that can't take what's pasted left, and counted. `shown` are the
 * table's columns, `c0` the column the first pasted cell goes in. One undo (the caller's).
 */
export function pasteTableRows(project: Project, table: "networks" | EquipTable, text: string, shown: string[], c0: number, heads: string[] = []): { ids: string[]; said: string } {
  const grid = text.replace(/\r?\n$/, "").split(/\r?\n/).map((l) => l.split("\t"));
  const hs = heads.map((h) => h.toLowerCase());
  const lines = grid.filter((cells) => cells.join("").trim() && !(hs.length && cells.every((x, k) => x.trim().toLowerCase() === hs[c0 + k])));
  const ni = shown.indexOf("name") - c0;
  if (ni < 0) return { ids: [], said: "Paste rows with their Name: each is found, or made, by its name" };
  const ids: string[] = [];
  let made = 0;
  let found = 0;
  let left = 0;
  for (const cells of lines) {
    const name = (cells[ni] ?? "").trim();
    if (!name) continue;
    let id = findNamed(project, table, name);
    if (!id) {
      id = makeNamed(project, table, name);
      made++;
    } else found++;
    ids.push(id);
    cells.forEach((v, k) => {
      const col = shown[c0 + k];
      if (!col || col === "name") return;
      const net = table === "networks" ? netById(project, id!) : undefined;
      const it = table === "networks" ? undefined : project.plant.find((x) => x.id === id);
      if (!(net ? networkEditable(project, net, col) : it ? equipEditable(project, it, col) : false)) return;
      if ((net ? networkCell(project, net, col) : equipCell(project, it!, col)).text === v.trim()) return;
      try {
        if (table === "networks") setNetworkCell(project, id!, col, v.trim());
        else setEquipCell(project, id!, col, v.trim());
      } catch {
        left++;
      }
    });
  }
  const what = table === "networks" ? "network" : table === "switch" ? "switch" : "converter";
  const many = (n: number) => `${n} ${what}${n === 1 ? "" : what === "switch" ? "es" : "s"}`;
  const said = !made && !found ? "Nothing pasted: no row had a name" : [made ? `${many(made)} added` : "", found ? `${found} set from their rows` : "", left ? `${left} cell${left === 1 ? "" : "s"} left, not taken` : ""].filter(Boolean).join("; ");
  return { ids, said };
}
