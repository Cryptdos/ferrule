/**
 * Networks as a grid (v0.9 E420, N1's board 2, ruled 23 Dec 2026 18:47, as drawn, with E419's rulings, as it's the same
 * grid): one row a device on its network, grouped by network, each group headed with its protocol, its kind and what it
 * hangs off; *From* the drawing or in Design only (v0.9 E376); a set as one row (its tags), opening to a row each (v0.8
 * E299); *On, at its port*; *Design only* rows flagged. Its address columns (IP address, Device instance, Unit · MAC),
 * a clash flagged with the next free, its *Check* chip and the subnet or baud in a heading went with v0.9 E678 (R58).
 * The cells' values, choices and checks are here; the grid that draws them is E419's (`DataGrid`).
 */
import type { Network, NetSet, PlantItem, Project } from "./model";
import { plantLabel } from "./model";
import { networkMembers } from "./addresses";
import { givenTag, netName, networkOrder, portShown, protocolWords, putOnNetwork, setGroupPlaces } from "./network";
import { devicesOfSets, orderedSets, setTags, updateNetSet } from "./runs";
import { equipmentLabel } from "./equipment";
import { OpError, setDevices, updatePlant } from "./ops";
import { suitsKind } from "./devices";
import { deviceKeySuits } from "./ops";
import { busCounts, lanTree, type PlugNode } from "./nettopo";

export type NCol = "network" | "from" | "tag" | "description" | "kind" | "on" | "ul" | "device";
/**
 * The *Devices* table's columns (v0.9 E655, as on the network board): its name first, its tag once it's drafted,
 * *Plugged into* in place of *On, at its port*, its unit load where a bus counts them, its device. Switches and
 * converters have tables of their own (`nettables.ts`); no address column (v0.9 E678, R58).
 */
export function deviceCols(project: Project): { key: NCol; label: string; w: number }[] {
  const loads = (project.networks ?? []).some((n) => !!busUnit(project, n));
  return [
    { key: "network", label: "Network", w: 160 },
    { key: "from", label: "From", w: 110 },
    { key: "description", label: "Name", w: 240 },
    { key: "tag", label: "Tag", w: 130 },
    { key: "kind", label: "Kind", w: 90 },
    { key: "on", label: "Plugged into", w: 200 },
    ...(loads ? [{ key: "ul" as NCol, label: "Unit load", w: 90 }] : []),
    { key: "device", label: "Device", w: 160 },
  ];
}
/** What a bus counts unit loads in, if it does (RS-485's, M-Bus's: v0.9 E668). */
function busUnit(project: Project, net: Network): "rs485" | "mbus" | undefined {
  if (net.kind !== "bus") return undefined;
  const k = busCounts(project, net);
  return k === "rs485" || k === "mbus" ? k : undefined;
}
/** A unit load as the grid shows it: a decimal, as a data sheet gives it; unset, a whole one. */
const ulText = (v: number | undefined) => `${Math.round((v ?? 1) * 1000) / 1000} UL`;
const UL_FRACTIONS: Record<string, number> = { "½": 0.5, "¼": 0.25, "⅛": 0.125 };
/** A unit load typed or pasted: *0.18*, *0.18 UL*, a fraction (*1/8*, *⅛*); none if it isn't a figure above 0. */
export const ulValue = (t: string): number | undefined => {
  const s = t.replace(/\s*UL$/i, "").trim();
  const frac = /^(\d+)\s*\/\s*(\d+)$/.exec(s);
  const n = s in UL_FRACTIONS ? UL_FRACTIONS[s]! : frac ? Number(frac[1]) / Number(frac[2]) : s ? Number(s) : Number.NaN;
  return Number.isFinite(n) && n > 0 ? Math.round(n * 1000) / 1000 : undefined;
};
/**
 * What a device, a set or a box on a LAN can be plugged into (v0.9 E668, E655), as its properties offer: straight in,
 * or a box on it with more than one port (the controller among them), never one under itself.
 */
export function plugChoices(project: Project, net: Network, self: string): { id: string; name: string; label: string; used: number; ports: number }[] {
  if (net.kind !== "lan") return [];
  const boxes: (PlugNode & { kind: "box" })[] = [];
  const walk = (ks: PlugNode[], under: boolean) => {
    for (const k of ks)
      if (k.kind === "box") {
        const mine = under || k.item.id === self;
        if (!mine) boxes.push(k);
        walk(k.kids, mine);
      }
  };
  walk(lanTree(project, net).top, false);
  return [
    { id: "", name: "", label: net.sitsOn ? "straight into the site" : "straight in", used: 0, ports: 0 },
    ...boxes.filter((b) => b.ports > 1 || b.ctrl).map((b) => ({ id: b.item.id, name: netName(project, b.item), label: netName(project, b.item), used: b.used, ports: b.ports })),
  ];
}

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

/** A network's heading's words (board 2): its protocol, kind and what it hangs off (*by others*, its subnet or baud till v0.9 E678). */
export function netSub(project: Project, net: Network): string {
  const owner = net.port ? project.plant.find((p) => p.id === net.port!.plant) : undefined;
  // A LAN with none, or the site's, plain Ethernet (v0.9 E636). Where it leaves from as *box · its port* (v0.9 E675: the
  // port by its kind till the drawing wires it), never *box's port*; the site's LAN the site's.
  return [protocolWords(net) || "no protocol yet", net.kind === "lan" ? "LAN" : "Bus", net.sitsOn ? "the site's" : owner ? `off ${netName(project, owner)} · ${portShown(project, net)}` : "on no port yet"]
    .filter(Boolean)
    .join(" · ");
}

/**
 * Each network's rows, in its order: its port's owner, its switches and devices, its sets (opened ones a row each).
 * `devicesOnly`, the *Devices* table (v0.9 E655): switches and converters have tables of their own, where a network
 * leaves from staying.
 */
export function netGroups(project: Project, opened: ReadonlySet<string> = new Set(), devicesOnly = false): NGroup[] {
  return (project.networks ?? []).map((net) => {
    const order = networkOrder(project, net);
    const rows: NRow[] = networkMembers(project, net).filter((m) => !devicesOnly || m.host || (!m.switch && !m.item.equipment)).map((m) => ({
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

/** A row's kind in words: *Controller*, *Switch*, *Gateway*, *Device*, *Set*. */
function kindWords(it: PlantItem | undefined, r: NRow): string {
  if (r.kind === "set") return "Set";
  if (r.kind === "setdev") return "";
  if (r.switch) return "Switch";
  // Its kind of three (v0.9 E662): an older kind reads as a converter.
  if (it?.equipment) return equipmentLabel(it.equipment);
  if (r.host) return it?.module ? "Controller" : "Device";
  return "Device";
}

/** Where a row is on its network: its port's owner at its own port; through a switch; off the owner; not wired yet. */
function onWords(project: Project, net: Network, r: NRow): string {
  const owner = plantById(project, net.port?.plant);
  // Its port by its kind till the drawing wires it (v0.9 E675).
  if (r.host) return `its ${portShown(project, net)}`;
  if (r.kind === "setdev") return "";
  if (r.by === "design" && r.kind === "member") return "not wired yet";
  if (r.via) {
    const sw = plantById(project, r.via);
    return sw ? `through ${netName(project, sw)}${r.port ? `, its ${r.port}` : ""}` : "";
  }
  return owner ? `off ${netName(project, owner)} · ${portShown(project, net)}${r.port && r.kind === "member" ? `, its ${r.port}` : ""}` : "";
}

export interface NCell {
  text: string;
  chip?: { text: string; dashed?: boolean; title?: string };
  strong?: boolean;
  /** What isn't the grid's to set here (the drawing's, the bus's): greyed. */
  grey?: boolean;
}
/**
 * Where it's plugged in (v0.9 E655: *Plugged into*, E668's, in place of *On, at its port*): on a LAN in Design only,
 * the box it's plugged into, or straight in, as a copy pasted back reads it; wired, the drawing's words; on a bus, the
 * bus; the network's port's owner, its port.
 */
function plugWords(project: Project, net: Network, r: NRow): { text: string; grey?: boolean } {
  if (r.kind === "setdev") return { text: "" };
  if (r.host) return { text: `its ${portShown(project, net)}`, grey: true };
  if (net.kind !== "lan") return { text: "on the bus", grey: true };
  if (r.by === "drawing") return { text: onWords(project, net, r), grey: true };
  const into = r.kind === "set" ? setById(net, r.set)?.pluggedInto : plantById(project, r.plant)?.pluggedInto;
  const box = plantById(project, into);
  return { text: box ? netName(project, box) : net.sitsOn ? "straight into the site" : "straight in" };
}
/** A cell as the grid shows it: its value, and a chip for *From*. */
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
      if (r.kind === "set" && set) return { text: setTags(set) };
      if (r.kind === "setdev" && set) return { text: devicesOfSets(net, [set])[r.index!]?.tag ?? "" };
      // A tag once it's given (v0.9 E672): none shown till then; the controller's row by its name, in *Name*.
      return { text: it ? givenTag(it) : "" };
    case "description":
      if (r.kind === "set" && set) return { text: `${set.description || set.device || "a device"} · a set of ${set.count}`, strong: true };
      if (r.kind === "setdev" && set) return { text: set.description || set.device };
      // Its name (v0.9 E672): the controller by its own, else its description, a tag standing in where it has none.
      return { text: it ? netName(project, it) : "", strong: true };
    case "kind":
      return { text: kindWords(it, r) };
    case "on":
      return plugWords(project, net, r);
    case "ul":
      // Its unit load where its bus counts them (v0.9 E668): a decimal, a whole one unset.
      if (!busUnit(project, net) || r.host || r.kind === "setdev") return r.host || r.kind === "setdev" ? { text: "" } : { text: "–", grey: true };
      return { text: ulText(r.kind === "set" ? set?.unitLoad : it?.unitLoad) };
    case "device":
      if (r.kind === "set") return { text: set?.device ?? "" };
      if (r.kind === "setdev") return { text: "" };
      return { text: it?.device ? (project.devices?.find((d) => d.id === it.device)?.name ?? "") : "" };
  }
}
/** Whether a cell takes an edit (board 2): a device's tag, description and device; a set's own; never *From*, *Kind* or *On*. */
export function netEditable(project: Project, r: NRow, c: NCol): boolean {
  const net = netById(project, r.net);
  if (!net) return false;
  if (c === "from" || c === "kind") return false;
  // What it's plugged into, on a LAN, where it's on it in Design only (v0.9 E655, E668): wired, it's the drawing's.
  if (c === "on") return net.kind === "lan" && !r.host && r.kind !== "setdev" && r.by === "design";
  if (c === "ul") return !!busUnit(project, net) && !r.host && r.kind !== "setdev";
  if (c === "network") return r.kind === "member" && !r.host && !r.switch && r.by === "design";
  if (r.kind === "setdev") return false;
  // The controller's row reads its name and no tag (v0.9 E672): renamed in its properties, not here.
  if (r.host && plantById(project, r.plant)?.module && (c === "description" || c === "tag")) return false;
  if (c === "tag") return r.kind === "member" || !setById(net, r.set)?.names;
  return true;
}
/** A cell's choices, filtered by its row: the networks a device in Design only can go on; the devices that suit it. */
export function netOptions(project: Project, r: NRow, c: NCol): string[] {
  const it = plantById(project, r.plant);
  if (c === "network") return (project.networks ?? []).map((n) => n.name);
  const net = netById(project, r.net);
  if (c === "on" && net) return plugChoices(project, net, r.plant ?? "").map((x) => x.label);
  if (c === "device" && it) {
    const suits = deviceKeySuits(project, `plant:${it.id}`) ?? [];
    return ["", ...(project.devices ?? []).filter((d) => suits.some((k) => suitsKind(d, k))).map((d) => d.name)];
  }
  return [];
}

/** A cell set (board 2): through the network's own ops, each one undo (the caller's). */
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
  if (c === "on") {
    const box = plugChoices(project, net, r.plant ?? "").find((x) => x.label === v || x.name === v);
    if (!box) throw new OpError(`${v} isn't on ${net.name} to plug into`);
    const target = r.kind === "set" ? setById(net, r.set) : it;
    if (!target) return;
    if (box.id) target.pluggedInto = box.id;
    else delete target.pluggedInto;
    return;
  }
  if (c === "ul") {
    const n = v ? ulValue(v) : 1;
    if (n === undefined) throw new OpError(`${v} isn't a unit load: a figure above 0, as its data sheet gives it (0.18, say)`);
    const target = r.kind === "set" ? setById(net, r.set) : it;
    if (!target) return;
    if (n !== 1) target.unitLoad = n;
    else delete target.unitLoad;
  }
}

/** What the grid's chips count (board 2): from the drawing and in Design only (its *Check* chip went with v0.9 E678). */
export function netCounts(project: Project): { drawing: number; design: number } {
  // The *Devices* table's rows (v0.9 E655): switches and converters are counted in their own tables.
  const all = netGroups(project, new Set(), true).flatMap((g) => g.rows);
  return { drawing: all.filter((r) => r.by === "drawing").length, design: all.filter((r) => r.by === "design").length };
}

/**
 * What a paste into the *Devices* table reads (v0.9 E654): the rows pasted as a network sheet's lines (*Network*, *Tag*,
 * *Description*), for the import's review (E422), each read by the columns from the one it's pasted on. `whole` where
 * every line is a whole row of the table, which then reads from its first column wherever it's pasted, on the network
 * the cursor's in, with what the sheet can't say (its kind, its device, its description) by line.
 */
export function gridPasteSheet(shown: NCol[], text: string, atCol: NCol, cursorNet: string): { whole: boolean; sheet: string; meta: Record<number, { kind: string; device: string; description: string }> } {
  const grid = text.replace(/\r?\n$/, "").split(/\r?\n/).map((l) => l.split("\t"));
  // Rows copied whole (picked by their numbers): each line every column's cell, read from the first wherever it's pasted.
  const whole = shown.length > 1 && grid.length > 0 && grid.every((cells) => cells.length === shown.length);
  const from = whole ? 0 : Math.max(0, shown.indexOf(atCol));
  const q = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  const meta: Record<number, { kind: string; device: string; description: string }> = {};
  const lines = grid
    .filter((cells) => cells.join("").trim())
    .map((cells, i) => {
      const v: Partial<Record<NCol, string>> = {};
      cells.forEach((x, k) => {
        const c = shown[from + k];
        if (c) v[c] = x.trim();
      });
      // What the sheet can't say (its kind: equipment's named by its description, v0.9 E290; its device), by its line.
      if (whole) meta[i + 2] = { kind: v.kind ?? "", device: v.device ?? "", description: v.description ?? "" };
      // A row copied whole goes on the network the cursor's in.
      return [whole ? cursorNet : v.network || cursorNet, v.tag ?? "", v.description ?? ""].map(q).join(",");
    });
  return { whole, sheet: ["Network,Tag,Description", ...lines].join("\n"), meta };
}

/** The next tag counted on from one taken (*DSP-01* to *DSP-02*), its digits' width kept; offered, never put in (v0.9 E654). */
export function nextTagFree(used: ReadonlySet<string>, tag: string): string | undefined {
  const m = /^(.*?)(\d+)(\D*)$/.exec(tag);
  if (!m) {
    for (let i = 2; i < 1000; i++) if (!used.has(`${tag}-${i}`)) return `${tag}-${i}`;
    return undefined;
  }
  const [, pre, num, post] = m;
  for (let n = Number(num) + 1; n < Number(num) + 10000; n++) {
    const t = `${pre}${String(n).padStart(num!.length, "0")}${post}`;
    if (!used.has(t)) return t;
  }
  return undefined;
}
/** The next description counted on from one taken (*Switch 1* to *Switch 2*), as names are kept in lower case in `used`. */
export function nextNameFree(used: ReadonlySet<string>, d: string): string | undefined {
  const m = /^(.*?)(\d+)(\D*)$/.exec(d);
  for (let n = m ? Number(m[2]) + 1 : 2; n < 10000; n++) {
    const t = m ? `${m[1]}${n}${m[3]}` : `${d} ${n}`;
    if (!used.has(t.toLowerCase())) return t;
  }
  return undefined;
}
